import json

from schemas import AskRequest, MatchTacticsRequest, SequenceAnalysisRequest, TechniqueAnalysisRequest

ATK_LBL = ["GK", "LB", "LCB", "RCB", "RB", "DM", "LCM", "RCM", "LW", "ST", "RW"]
DEF_LBL = ["GK", "LB", "LCB", "RCB", "RB", "LM", "LCM", "RCM", "RM", "LS", "RS"]

# Minimal 2-keyframe example (structure/pacing reference only) kept short so prompt
# processing stays fast on local CPU/GPU inference.
FEW_SHOT_EXAMPLE = {
    "name": "Vertical Line Break",
    "objective": "Break the midfield line with a vertical pass into the pivot",
    "total": 8.0,
    "freeze": 6.5,
    "phases": [
        {"t": 0, "step": "Step 1", "label": "CB builds out, DM scans half-space"},
        {"t": 1.5, "step": "Step 2", "label": "DM plays vertical pass"},
        {"t": 3.5, "step": "Step 3", "label": "ST spins in behind, through ball"},
    ],
    "keyframes": [
        {
            "t": 0.0, "ball": [0.18, 0.62],
            "atk": [[0.05, 0.5], [0.4, 0.84], [0.18, 0.62], [0.18, 0.38], [0.4, 0.16],
                    [0.42, 0.5], [0.52, 0.7], [0.52, 0.3], [0.72, 0.86], [0.76, 0.5], [0.72, 0.14]],
            "def": [[0.94, 0.5], [0.78, 0.82], [0.82, 0.64], [0.82, 0.36], [0.78, 0.18],
                    [0.62, 0.82], [0.6, 0.64], [0.6, 0.36], [0.62, 0.18], [0.28, 0.62], [0.28, 0.38]],
        },
        {
            "t": 3.5, "ball": [0.76, 0.5],
            "atk": [[0.05, 0.5], [0.55, 0.82], [0.2, 0.66], [0.2, 0.36], [0.55, 0.18],
                    [0.46, 0.52], [0.7, 0.56], [0.6, 0.3], [0.78, 0.8], [0.78, 0.44], [0.78, 0.16]],
            "def": [[0.94, 0.5], [0.82, 0.82], [0.86, 0.64], [0.86, 0.38], [0.82, 0.2],
                    [0.68, 0.8], [0.68, 0.6], [0.68, 0.36], [0.68, 0.18], [0.3, 0.56], [0.3, 0.4]],
        },
    ],
    "passes": [
        {"t0": 0.1, "t1": 1.5, "fi": 2, "ti": 5, "col": "rgba(140,220,255,1)"},
        {"t0": 2.6, "t1": 3.5, "fi": 5, "ti": 9, "col": "rgba(0,255,120,1)"},
    ],
    "runs": [
        {"t0": 1.8, "t1": 3.4, "pi": 9, "col": "rgba(255,120,0,1)"},
    ],
}

_ATK_ROLES = json.dumps(dict(enumerate(ATK_LBL)))
_DEF_ROLES = json.dumps(dict(enumerate(DEF_LBL)))
_EXAMPLE_JSON = json.dumps(FEW_SHOT_EXAMPLE)


def build_prompt(req: AskRequest) -> str:
    snapshot_kf0 = {"t": 0.0, "ball": req.ball, "atk": req.atk, "def": req.def_}

    return f"""Football tactics engine. Output ONLY a JSON object (no prose) matching the schema.

COORDINATES: x 0=own goal -> 1=opponent goal. y 0=top touchline -> 1=bottom touchline. Range [0,1].

INDEX CONVENTION (fixed, index 0..10 per side):
atk roles: {_ATK_ROLES}
def roles: {_DEF_ROLES}

LIVE BOARD SNAPSHOT (user-set by dragging players). keyframes[0] at t=0.0 MUST equal this exactly:
{json.dumps(snapshot_kf0)}

Attacking team: {req.atk_team_name} ({req.atk_formation})
Defending team: {req.def_team_name} ({req.def_formation})

QUESTION TO ANIMATE: "{req.question}"

Produce ONE pattern object answering the question, animated forward from the snapshot:
- keyframes: 3 to 4 entries total (including the t=0.0 snapshot). Times strictly increasing.
  Movement per step realistic (<=0.30 normalized units between adjacent keyframes).
- CRITICAL: players must actually MOVE, not just the ball. In every keyframe after the first,
  at least the passer, the receiver, and one off-ball runner (attacker or defender reacting)
  must have different x/y than the previous keyframe. A pattern where "atk"/"def" points are
  identical across all keyframes (only the ball moves) is WRONG and unacceptable.
- phases: one short step per keyframe transition, "step" (e.g. "Step 1") + one-line "label".
- passes: "fi"/"ti" are indices into the ATK array only (0-10), t0<t1, rgba() "col".
- runs: "pi" is an index into the ATK array only (0-10), t0<t1, rgba() "col".
- total: >= last keyframe time (typically 6-9s). freeze: total-1.5 to total-2.0.
- name: short title. objective: one sentence directly answering the question.

Structure/pacing reference only (do not copy positions or story):
{_EXAMPLE_JSON}

Output raw JSON only.
"""


def build_technique_prompt(req: TechniqueAnalysisRequest) -> str:
    phases_json = json.dumps([p.model_dump() for p in req.phases])
    metrics_json = json.dumps(req.key_metrics)
    touches_json = json.dumps(req.touches)

    context = f"""Football technique coach. Output ONLY a JSON object (no prose) matching the schema.

A player's {req.technique} motion was recorded and broken down via pose estimation into
joint-angle time series (degrees) and phase segments (seconds), kicking/dominant side: {req.kicking_side}.
Clip duration: {req.duration:.2f}s.

PHASES (name, start_t, end_t, metrics = joint angles/values sampled at that phase's boundary):
{phases_json}

KEY METRICS (aggregated across the clip, e.g. torso lean at contact, knee flexion at backswing,
hip rotation range, follow-through duration in seconds):
{metrics_json}

DRIBBLING TOUCH TIMESTAMPS (seconds, empty if not a dribbling clip):
{touches_json}
"""

    if req.technique == "shooting":
        context += (
            "\nCoach a SHOT technique. Judge: backswing knee flexion (deeper = more power, "
            "typically <100deg at peak), torso lean at contact (slight forward lean ~10-20deg "
            "improves control/keeps shot down; excessive backward lean sends it over the bar), "
            "hip-shoulder separation before contact (more separation = more power), "
            "follow-through duration (a short/cut-off follow-through often means decelerating "
            "into the ball, a common power/accuracy fault), and plant-foot alongside the ball."
        )
    elif req.technique == "passing":
        context += (
            "\nCoach a PASSING technique. Judge: plant-foot position and hip alignment toward "
            "the target, torso lean (should stay near-neutral/upright for accuracy), knee "
            "flexion (moderate, passing needs control over power), and follow-through direction "
            "matching the intended target line rather than across the body."
        )
    else:
        context += (
            "\nCoach a DRIBBLING technique. Judge: touch frequency/rhythm from the touch "
            "timestamps (very uneven gaps suggest the ball is getting away from close control), "
            "torso lean and hip rotation (a low, slightly forward-leaning torso with quick hip "
            "rotation typically indicates good close control and change-of-direction ability), "
            "and whether both feet are used (check kicking_side vs metrics) or over-reliance on "
            "one foot."
        )

    context += """

Respond with a JSON object:
{
  "summary": "1-2 sentence overall read on the technique",
  "overall_score": 0-100 (holistic technique quality, not outcome),
  "strengths": ["short bullet", "short bullet"],
  "issues": [
    {"phase": "phase name this relates to (or 'overall')", "description": "specific flaw tied to the actual metrics above", "drill": "one concrete drill/cue to fix it"}
  ]
}

Be specific and reference the actual numbers given above rather than generic advice.
Output raw JSON only.
"""
    return context


def build_sequence_prompt(req: SequenceAnalysisRequest) -> str:
    """The 'LLM Tactical Analyst' step: the frontend has already turned pixels into
    football language — a chain of tactical-state nodes and the events between them
    (pass/carry/interception/cross/shot), plus already-detected sequence patterns,
    triggers and per-player summaries. The model reasons over this whole chain, not
    an isolated frame, and answers in prose referencing specific nodes/players."""
    nodes_json = json.dumps([n.model_dump() for n in req.nodes])

    return f"""Football tactical analyst. You are given a structured account of ONE tactical
episode (a single continuous possession) from a match highlight, already extracted from
video by a computer-vision + rules pipeline — not raw pixels. Reason over the WHOLE
sequence of states below, in order, not just the final one.

Possessing side: {req.possession_team_name} ({req.atk_formation}) vs defense in {req.def_formation}.
Phase of play: {req.phase}.

SEQUENCE OF TACTICAL STATES (chronological, each a real computed snapshot):
{nodes_json}

EVENTS BETWEEN STATES (chronological, e.g. "pass #5 -> #6", "interception by team 2"):
{json.dumps(req.events)}

TACTICAL PATTERNS DETECTED ACROSS THE SEQUENCE (e.g. counterpress, switch of play, wide overload):
{json.dumps(req.sequence_patterns)}

KEY TRIGGERS DETECTED (transitions that prompted a tactical reaction):
{json.dumps(req.triggers)}

PER-PLAYER SUMMARIES (role, actions, contribution):
{json.dumps(req.player_summaries)}

COACH'S QUESTION: "{req.question}"

Answer the question directly, referencing specific states/events/players from the data above
(e.g. "the DM (#5) dropped between the centre-backs at t=0.7s, which pulled the presser out and
opened the lane for..."). Do not invent details not supported by the data — if the data doesn't
support a confident answer, say what is and isn't visible in the sequence rather than guessing.
Keep the answer to 3-6 sentences unless the question asks for a full breakdown.

Respond with a JSON object: {{"answer": "your prose answer here"}}
Output raw JSON only.
"""


def build_match_tactics_prompt(req: MatchTacticsRequest) -> str:
    """Reasons over every sequence detected across the whole video (already
    classified into match inferences like 'Long Shot Taken' or 'Well-defended
    Attacking Attempt' by the frontend pipeline), not one sequence at a time.
    Asked for one of four brief coaching angles a coach picks off a button."""
    log_lines = "\n".join(f"- {s}" for s in req.sequence_summaries) or "(no sequences detected)"

    return f"""Football coach. Team A: {req.team_a_name}. Team B: {req.team_b_name}.

CHRONOLOGICAL SEQUENCE LOG FOR THE WHOLE VIDEO (each line: time range, which team had the
ball, and the match inference already classified from that sequence, e.g. "Long Shot Taken",
"Possession Conceded", "Well-defended Attacking Attempt"):
{log_lines}

COACHING REQUEST: "{req.question}"

Write a short, plain-spoken set of coaching instructions answering the request above, grounded
only in the patterns actually visible across the sequence log (which types of sequence recur,
which team they favor, roughly where in the log they cluster). Do not invent specific players,
formations, or moments the log doesn't support.

Keep it brief: 3-5 short bullet points, each one concrete instruction a player could act on in
the next training session or match, not a general observation.

Respond with a JSON object: {{"answer": "your bullet-point answer here"}}
Output raw JSON only.
"""
