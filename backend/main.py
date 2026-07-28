import json
import logging
import re
from pathlib import Path

import httpx
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

import cache
import football_api
import pitch_exit_tracking
from prompt import build_match_tactics_prompt, build_prompt, build_sequence_prompt, build_technique_prompt
from schemas import (
    AskRequest,
    IdentifyTeamsRequest,
    IdentifyTeamsResponse,
    ImageSequenceAnalysisRequest,
    ImageSequenceAnalysisResponse,
    MatchTacticsRequest,
    MatchTacticsResponse,
    PitchExitJobStatus,
    SequenceAnalysisRequest,
    SequenceAnalysisResponse,
    TacticPattern,
    TechniqueAnalysisRequest,
    TechniqueFeedback,
)

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("tactics-ai")

OLLAMA_URL = "http://localhost:11434/api/chat"
MODEL = "qwen3:8b"
# Separate model for the image-based sequence report — qwen3:8b is text-only.
# Must match a model tag already pulled locally (`ollama list` to check).
VISION_MODEL = "qwen2.5vl:7b"
REQUEST_TIMEOUT = 600.0

app = FastAPI(title="Soccer Tactics AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# A deliberately loose JSON schema for Ollama's grammar-constrained decoding.
# The strict fixed-length (11-item) arrays in TacticPattern's real pydantic schema
# blow up the generated grammar and measurably slow local generation; we enforce
# those exact invariants ourselves afterwards instead (see _normalize_pattern_dict).
OLLAMA_FORMAT_SCHEMA = {
    "type": "object",
    "properties": {
        "name": {"type": "string"},
        "objective": {"type": "string"},
        "total": {"type": "number"},
        "freeze": {"type": "number"},
        "phases": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "t": {"type": "number"},
                    "step": {"type": "string"},
                    "label": {"type": "string"},
                },
                "required": ["t", "step", "label"],
            },
        },
        "keyframes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "t": {"type": "number"},
                    "ball": {"type": "array", "items": {"type": "number"}},
                    "atk": {"type": "array", "items": {"type": "array", "items": {"type": "number"}}},
                    "def": {"type": "array", "items": {"type": "array", "items": {"type": "number"}}},
                },
                "required": ["t", "ball", "atk", "def"],
            },
        },
        "passes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "t0": {"type": "number"},
                    "t1": {"type": "number"},
                    "fi": {"type": "integer"},
                    "ti": {"type": "integer"},
                    "col": {"type": "string"},
                },
                "required": ["t0", "t1", "fi", "ti", "col"],
            },
        },
        "runs": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "t0": {"type": "number"},
                    "t1": {"type": "number"},
                    "pi": {"type": "integer"},
                    "col": {"type": "string"},
                },
                "required": ["t0", "t1", "pi", "col"],
            },
        },
    },
    "required": ["name", "objective", "total", "freeze", "phases", "keyframes", "passes", "runs"],
}


def _clamp01(v: float) -> float:
    return max(0.0, min(1.0, v))


def _fix_points(points, fallback) -> list:
    """Force a list of [x,y] pairs to exactly 11 entries, padding/truncating/clamping."""
    out = []
    for p in points[:11]:
        if isinstance(p, list) and len(p) >= 2:
            out.append([_clamp01(float(p[0])), _clamp01(float(p[1]))])
    while len(out) < 11:
        out.append(list(fallback[len(out)]) if len(out) < len(fallback) else [0.5, 0.5])
    return out


def _inject_motion_if_static(fixed_kfs: list, passes: list, runs: list) -> list:
    """qwen3:8b frequently returns correct passes/runs metadata but leaves every
    keyframe's atk/def points frozen (only the ball moves). If we detect that, we
    procedurally animate: the runners named in "runs" drift toward goal over their
    time window, receivers named in "passes" ease toward the ball's arrival spot,
    and everyone else gets a small collective drift/defensive shift so the sequence
    still reads as live football instead of a static diagram."""
    if len(fixed_kfs) < 2:
        return fixed_kfs
    atk0, def0 = fixed_kfs[0]["atk"], fixed_kfs[0]["def"]
    atk_static = all(kf["atk"] == atk0 for kf in fixed_kfs[1:])
    def_static = all(kf["def"] == def0 for kf in fixed_kfs[1:])
    if not atk_static and not def_static:
        return fixed_kfs

    total_t = max(kf["t"] for kf in fixed_kfs) or 1.0
    for kf in fixed_kfs[1:]:
        t = kf["t"]
        touched = set()

        for p in passes:
            if p["t0"] <= t:
                frac = min(1.0, max(0.0, (t - p["t0"]) / max(0.1, p["t1"] - p["t0"])))
                sx, sy = atk0[p["ti"]]
                bx, by = kf["ball"]
                kf["atk"][p["ti"]] = [_clamp01(sx + (bx - sx) * 0.6 * frac), _clamp01(sy + (by - sy) * 0.6 * frac)]
                touched.add(p["ti"])

        for r in runs:
            if r["t0"] <= t:
                frac = min(1.0, max(0.0, (t - r["t0"]) / max(0.1, r["t1"] - r["t0"])))
                sx, sy = atk0[r["pi"]]
                kf["atk"][r["pi"]] = [_clamp01(sx + 0.20 * frac), sy]
                touched.add(r["pi"])

        t_frac = min(1.0, t / total_t)
        for idx in range(1, 11):
            if idx in touched:
                continue
            sx, sy = atk0[idx]
            kf["atk"][idx] = [_clamp01(sx + 0.05 * t_frac), sy]

        bx, by = kf["ball"]
        for idx in range(1, 11):
            sx, sy = def0[idx]
            kf["def"][idx] = [_clamp01(sx + (bx - sx) * 0.08 * t_frac), _clamp01(sy + (by - sy) * 0.08 * t_frac)]

    return fixed_kfs


def _normalize_pattern_dict(data: dict, snapshot_atk: list, snapshot_def: list) -> dict:
    """Repair common small deviations from the LLM before strict validation:
    wrong array lengths, out-of-range coords, non-increasing keyframe times."""
    kfs = data.get("keyframes") or []
    fixed_kfs = []
    last_t = -1.0
    for i, kf in enumerate(kfs):
        t = float(kf.get("t", last_t + 1.0))
        if t <= last_t:
            t = last_t + 0.1
        last_t = t
        ball = kf.get("ball") or [0.5, 0.5]
        ball = [_clamp01(float(ball[0])), _clamp01(float(ball[1]))]
        atk = _fix_points(kf.get("atk") or [], snapshot_atk)
        def_ = _fix_points(kf.get("def") or [], snapshot_def)
        fixed_kfs.append({"t": t, "ball": ball, "atk": atk, "def": def_})
    if fixed_kfs:
        fixed_kfs[0] = {"t": 0.0, "ball": fixed_kfs[0]["ball"], "atk": snapshot_atk, "def": snapshot_def}
    data["keyframes"] = fixed_kfs

    for p in data.get("passes") or []:
        p["fi"] = max(0, min(10, int(p.get("fi", 0))))
        p["ti"] = max(0, min(10, int(p.get("ti", 0))))
        p.setdefault("col", "rgba(140,220,255,1)")
    for r in data.get("runs") or []:
        r["pi"] = max(0, min(10, int(r.get("pi", 0))))
        r.setdefault("col", "rgba(255,120,0,1)")

    data["keyframes"] = _inject_motion_if_static(fixed_kfs, data.get("passes") or [], data.get("runs") or [])

    if fixed_kfs:
        last_kf_t = fixed_kfs[-1]["t"]
        total = float(data.get("total") or 0)
        if total < last_kf_t + 0.5:
            total = last_kf_t + 1.5
        data["total"] = total
        freeze = float(data.get("freeze") or 0)
        if freeze <= 0 or freeze >= total:
            freeze = max(0.5, total - 1.5)
        data["freeze"] = freeze

    data.setdefault("phases", [{"t": 0, "step": "Step 1", "label": data.get("objective", "Tactical sequence")}])
    data.setdefault("passes", [])
    data.setdefault("runs", [])
    data.setdefault("name", "AI Tactical Projection")
    data.setdefault("objective", "AI-generated tactical scenario")
    return data


TECHNIQUE_FORMAT_SCHEMA = {
    "type": "object",
    "properties": {
        "summary": {"type": "string"},
        "overall_score": {"type": "number"},
        "strengths": {"type": "array", "items": {"type": "string"}},
        "issues": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "phase": {"type": "string"},
                    "description": {"type": "string"},
                    "drill": {"type": "string"},
                },
                "required": ["phase", "description", "drill"],
            },
        },
    },
    "required": ["summary", "overall_score", "strengths", "issues"],
}


SEQUENCE_FORMAT_SCHEMA = {
    "type": "object",
    "properties": {"answer": {"type": "string"}},
    "required": ["answer"],
}


async def _call_ollama(prompt: str, extra_instruction: str = "", format_schema: dict = OLLAMA_FORMAT_SCHEMA) -> str:
    payload = {
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt + extra_instruction}],
        "format": format_schema,
        "stream": False,
        "think": False,  # qwen3's reasoning chain is slow locally and unneeded once schema is enforced
        "options": {"temperature": 0.4},
    }
    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
        r = await client.post(OLLAMA_URL, json=payload)
    r.raise_for_status()
    data = r.json()
    return data["message"]["content"]


async def _call_ollama_vision(question: str, images: list[str], format_schema: dict | None = None) -> str:
    """No repair loop, no post-processing by default — the coach reads
    exactly what the vision model said about these frames. format_schema is
    only used internally (team-name identification needs two specific
    fields back); the sequence report itself never passes one."""
    payload = {
        "model": VISION_MODEL,
        "messages": [{"role": "user", "content": question, "images": images}],
        "stream": False,
        "options": {"temperature": 0.2},
    }
    if format_schema is not None:
        payload["format"] = format_schema
    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
        r = await client.post(OLLAMA_URL, json=payload)
    r.raise_for_status()
    data = r.json()
    return data["message"]["content"]


def _raise_ollama_vision_http_error(e: httpx.HTTPStatusError) -> None:
    try:
        detail = e.response.json().get("error", e.response.text)
    except ValueError:
        detail = e.response.text or str(e)
    if e.response.status_code == 404:
        detail = f"{detail} — run `ollama pull {VISION_MODEL}` (or change VISION_MODEL in backend/main.py to a vision-capable model you already have)."
    raise HTTPException(e.response.status_code, f"Ollama vision error: {detail}")


@app.post("/api/analyze-sequence-images", response_model=ImageSequenceAnalysisResponse)
async def analyze_sequence_images(req: ImageSequenceAnalysisRequest):
    try:
        answer = await _call_ollama_vision(req.question, req.images)
    except httpx.HTTPStatusError as e:
        _raise_ollama_vision_http_error(e)
    except httpx.HTTPError as e:
        raise HTTPException(502, f"Ollama unreachable: {e}")
    return ImageSequenceAnalysisResponse(answer=answer)


TEAM_ID_FORMAT_SCHEMA = {
    "type": "object",
    "properties": {
        "team_a_name": {"type": "string"},
        "team_b_name": {"type": "string"},
        "team_a_shirt_color": {"type": "string"},
        "team_a_shorts_color": {"type": "string"},
        "team_b_shirt_color": {"type": "string"},
        "team_b_shorts_color": {"type": "string"},
    },
    "required": [
        "team_a_name", "team_b_name",
        "team_a_shirt_color", "team_a_shorts_color",
        "team_b_shirt_color", "team_b_shorts_color",
    ],
}

TEAM_ID_QUESTION = (
    "These frames are from a broadcast football (soccer) match between two teams. "
    "Broadcasts usually show each team's name, abbreviation, or crest somewhere on "
    "screen — often a scoreboard graphic in a top corner, sometimes only shown "
    "briefly. Look for that first. If the full team name isn't clearly legible, use "
    "the abbreviation, crest, or shirt colors to make your best estimate of the "
    "team name instead. Identify the two teams playing and respond with your best "
    "guess for each one's name — whichever team's graphic/kit appears first or on "
    "the left as team_a, the other as team_b. If you genuinely cannot determine a "
    "team's name from anything visible, respond with \"Team A\" or \"Team B\" "
    "respectively for that team instead of guessing randomly. Also look at the "
    "actual shirt and shorts colors each team is wearing on the pitch and report "
    "them as a 6-digit hex color code (e.g. \"#f4c430\") in team_a_shirt_color, "
    "team_a_shorts_color, team_b_shirt_color, team_b_shorts_color — your best "
    "estimate of the dominant color is fine, it doesn't need to be exact, but it "
    "must be a hex code, not a color name."
)

# A neutral, unmistakably-"not a real detection" gray — used only when the
# model's answer for a field couldn't be parsed at all. Previously this
# fallback was a specific red/blue, which looked exactly like a confident,
# real detection when it was actually just a rejected/missing answer (e.g.
# the model answered with a color *name* like "yellow" instead of hex,
# which the old strict hex-only sanitizer silently discarded and replaced
# with a hardcoded blue that had nothing to do with the actual match).
_UNKNOWN_COLOR = "#5a6472"

# CSS/SVG accepts named colors directly as a fill value, so a plain word
# answer ("yellow", "navy", "gold") is just as usable as a hex code — no
# need to force everything through hex and lose legitimate answers that
# didn't happen to be formatted that way.
_CSS_COLOR_NAME = re.compile(r"[a-zA-Z]{3,20}")


def _sanitize_color(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    v = value.strip()
    if not v:
        return None
    if re.fullmatch(r"#[0-9a-fA-F]{6}", v):
        return v
    if re.fullmatch(r"[0-9a-fA-F]{6}", v):
        return f"#{v}"
    if _CSS_COLOR_NAME.fullmatch(v):
        return v.lower()
    return None


@app.post("/api/identify-teams", response_model=IdentifyTeamsResponse)
async def identify_teams(req: IdentifyTeamsRequest):
    try:
        raw = await _call_ollama_vision(TEAM_ID_QUESTION, req.images, format_schema=TEAM_ID_FORMAT_SCHEMA)
    except httpx.HTTPStatusError as e:
        _raise_ollama_vision_http_error(e)
    except httpx.HTTPError as e:
        raise HTTPException(502, f"Ollama unreachable: {e}")

    team_a, team_b = "Team A", "Team B"
    team_a_shirt = team_a_shorts = team_b_shirt = team_b_shorts = _UNKNOWN_COLOR
    try:
        data = json.loads(raw)
        team_a = str(data.get("team_a_name") or "").strip()[:60] or "Team A"
        team_b = str(data.get("team_b_name") or "").strip()[:60] or "Team B"
        team_a_shirt = _sanitize_color(data.get("team_a_shirt_color")) or _UNKNOWN_COLOR
        team_a_shorts = _sanitize_color(data.get("team_a_shorts_color")) or _UNKNOWN_COLOR
        team_b_shirt = _sanitize_color(data.get("team_b_shirt_color")) or _UNKNOWN_COLOR
        team_b_shorts = _sanitize_color(data.get("team_b_shorts_color")) or _UNKNOWN_COLOR
    except (json.JSONDecodeError, TypeError, AttributeError) as e:
        log.warning("Team identification response invalid, falling back to defaults: %s\nraw=%s", e, raw)

    return IdentifyTeamsResponse(
        team_a_name=team_a, team_b_name=team_b,
        team_a_shirt_color=team_a_shirt, team_a_shorts_color=team_a_shorts,
        team_b_shirt_color=team_b_shirt, team_b_shorts_color=team_b_shorts,
    )


@app.get("/api/health")
async def health():
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get("http://localhost:11434/api/version")
        return {"backend": "ok", "ollama": r.json()}
    except Exception as e:
        raise HTTPException(503, f"Ollama unreachable: {e}")


@app.post("/api/ask", response_model=TacticPattern, response_model_by_alias=True)
async def ask(req: AskRequest):
    prompt = build_prompt(req)

    raw = await _call_ollama(prompt)
    try:
        data = json.loads(raw)
        data = _normalize_pattern_dict(data, req.atk, req.def_)
        pattern = TacticPattern.model_validate(data)
    except (ValidationError, json.JSONDecodeError, TypeError, KeyError, IndexError) as e:
        log.warning("First LLM response failed validation, retrying once: %s", e)
        repair_note = (
            "\n\nIMPORTANT: your previous output was invalid for this schema "
            f"({e}). Re-emit a fully corrected JSON object that strictly matches the schema."
        )
        raw2 = await _call_ollama(prompt, repair_note)
        try:
            data2 = json.loads(raw2)
            data2 = _normalize_pattern_dict(data2, req.atk, req.def_)
            pattern = TacticPattern.model_validate(data2)
        except (ValidationError, json.JSONDecodeError, TypeError, KeyError, IndexError) as e2:
            log.error("LLM response invalid after retry: %s\nraw=%s", e2, raw2)
            raise HTTPException(422, f"LLM produced an invalid tactic pattern: {e2}")

    return pattern


@app.post("/api/analyze-technique", response_model=TechniqueFeedback)
async def analyze_technique(req: TechniqueAnalysisRequest):
    prompt = build_technique_prompt(req)

    raw = await _call_ollama(prompt, format_schema=TECHNIQUE_FORMAT_SCHEMA)
    try:
        data = json.loads(raw)
        feedback = TechniqueFeedback.model_validate(data)
    except (ValidationError, json.JSONDecodeError, TypeError, KeyError) as e:
        log.warning("First technique-feedback response failed validation, retrying once: %s", e)
        repair_note = (
            "\n\nIMPORTANT: your previous output was invalid for this schema "
            f"({e}). Re-emit a fully corrected JSON object that strictly matches the schema."
        )
        raw2 = await _call_ollama(prompt, repair_note, format_schema=TECHNIQUE_FORMAT_SCHEMA)
        try:
            data2 = json.loads(raw2)
            feedback = TechniqueFeedback.model_validate(data2)
        except (ValidationError, json.JSONDecodeError, TypeError, KeyError) as e2:
            log.error("Technique feedback invalid after retry: %s\nraw=%s", e2, raw2)
            raise HTTPException(422, f"LLM produced invalid technique feedback: {e2}")

    return feedback


@app.post("/api/analyze-sequence", response_model=SequenceAnalysisResponse)
async def analyze_sequence(req: SequenceAnalysisRequest):
    prompt = build_sequence_prompt(req)

    raw = await _call_ollama(prompt, format_schema=SEQUENCE_FORMAT_SCHEMA)
    try:
        data = json.loads(raw)
        result = SequenceAnalysisResponse.model_validate(data)
    except (ValidationError, json.JSONDecodeError, TypeError, KeyError) as e:
        log.warning("First sequence-analysis response failed validation, retrying once: %s", e)
        repair_note = (
            "\n\nIMPORTANT: your previous output was invalid for this schema "
            f"({e}). Re-emit a fully corrected JSON object that strictly matches the schema."
        )
        raw2 = await _call_ollama(prompt, repair_note, format_schema=SEQUENCE_FORMAT_SCHEMA)
        try:
            data2 = json.loads(raw2)
            result = SequenceAnalysisResponse.model_validate(data2)
        except (ValidationError, json.JSONDecodeError, TypeError, KeyError) as e2:
            log.error("Sequence analysis invalid after retry: %s\nraw=%s", e2, raw2)
            raise HTTPException(422, f"LLM produced an invalid sequence analysis: {e2}")

    return result


@app.post("/api/analyze-match-tactics", response_model=MatchTacticsResponse)
async def analyze_match_tactics(req: MatchTacticsRequest):
    prompt = build_match_tactics_prompt(req)

    raw = await _call_ollama(prompt, format_schema=SEQUENCE_FORMAT_SCHEMA)
    try:
        data = json.loads(raw)
        result = MatchTacticsResponse.model_validate(data)
    except (ValidationError, json.JSONDecodeError, TypeError, KeyError) as e:
        log.warning("First match-tactics response failed validation, retrying once: %s", e)
        repair_note = (
            "\n\nIMPORTANT: your previous output was invalid for this schema "
            f"({e}). Re-emit a fully corrected JSON object that strictly matches the schema."
        )
        raw2 = await _call_ollama(prompt, repair_note, format_schema=SEQUENCE_FORMAT_SCHEMA)
        try:
            data2 = json.loads(raw2)
            result = MatchTacticsResponse.model_validate(data2)
        except (ValidationError, json.JSONDecodeError, TypeError, KeyError) as e2:
            log.error("Match tactics invalid after retry: %s\nraw=%s", e2, raw2)
            raise HTTPException(422, f"LLM produced invalid match tactics: {e2}")

    return result


@app.get("/api/football/leagues")
async def football_leagues():
    """Static seed of major leagues + national-team tournaments. Costs zero
    api-football quota — the first level of the team picker never needs a
    network call."""
    return {"leagues": football_api.LEAGUE_SEED}


@app.get("/api/football/leagues/{league_id}/teams")
async def football_league_teams(league_id: int, season: int | None = None):
    season = season or football_api.default_season_for_league(league_id)
    try:
        teams = await football_api.get_league_teams(league_id, season)
    except football_api.QuotaExceeded as e:
        raise HTTPException(429, str(e))
    except httpx.HTTPStatusError as e:
        raise HTTPException(e.response.status_code, f"api-football error: {e}")
    except httpx.HTTPError as e:
        raise HTTPException(502, f"api-football unreachable: {e}")
    return {"season": season, "teams": teams}


@app.get("/api/football/teams/search")
async def football_teams_search(q: str):
    q = q.strip()
    if len(q) < 3:
        return {"teams": []}
    try:
        teams = await football_api.search_teams(q)
    except football_api.QuotaExceeded as e:
        raise HTTPException(429, str(e))
    except httpx.HTTPStatusError as e:
        raise HTTPException(e.response.status_code, f"api-football error: {e}")
    except httpx.HTTPError as e:
        raise HTTPException(502, f"api-football unreachable: {e}")
    return {"teams": teams}


@app.get("/api/football/teams/{team_id}/squad")
async def football_team_squad(team_id: int):
    try:
        squad = await football_api.get_squad(team_id)
    except football_api.QuotaExceeded as e:
        raise HTTPException(429, str(e))
    except httpx.HTTPStatusError as e:
        raise HTTPException(e.response.status_code, f"api-football error: {e}")
    except httpx.HTTPError as e:
        raise HTTPException(502, f"api-football unreachable: {e}")
    if not squad["team"]:
        raise HTTPException(404, "Team squad not found")
    return squad


@app.get("/api/football/usage")
async def football_usage():
    """Lets the frontend show a 'requests used today' indicator."""
    return cache.usage_status()


# ── Pitch-exit video segmentation (ball-only, no team/possession tracking) ─
# Uploads the whole video (this is a local dev tool, not a public upload
# endpoint — no size/rate limiting), starts a background thread that works
# through it, and returns a job id immediately. The frontend polls
# GET .../jobs/{id} while it's running; segments already cut show up in that
# response well before the job finishes, and each clip is fetched from
# GET .../jobs/{id}/clips/{filename} once it exists.

@app.post("/api/pitch-exit/jobs")
async def start_pitch_exit_job(file: UploadFile = File(...)):
    data = await file.read()
    if not data:
        raise HTTPException(400, "Empty upload")
    job_id = pitch_exit_tracking.start_job(data, file.filename or "video.mp4")
    return {"job_id": job_id}


@app.get("/api/pitch-exit/jobs/{job_id}", response_model=PitchExitJobStatus)
async def get_pitch_exit_job(job_id: str):
    job = pitch_exit_tracking.get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    return job.snapshot()


@app.get("/api/pitch-exit/jobs/{job_id}/clips/{filename}")
async def get_pitch_exit_clip(job_id: str, filename: str):
    job = pitch_exit_tracking.get_job(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    # Only ever serve a filename this job itself already recorded — cheap
    # defense against path traversal via a crafted filename in the URL.
    known = {seg["clip_url"].rsplit("/", 1)[-1] for seg in job.snapshot()["segments"]}
    if filename not in known:
        raise HTTPException(404, "Clip not found")
    path = job.out_dir / filename
    if not path.exists():
        raise HTTPException(404, "Clip file missing")
    return FileResponse(str(path), media_type="video/mp4")


# Serve the built React app (mine/dist, produced by `npm run build`) so the
# browser and API share an origin (avoids CORS issues). In development the
# app is served by `npm run dev` (Vite, :5173) instead, which proxies /api
# calls back to this server — see mine/vite.config.ts. Keep this mount LAST
# so it doesn't shadow /api routes.
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "mine" / "dist"
if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
