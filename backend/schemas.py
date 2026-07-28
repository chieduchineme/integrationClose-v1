"""Pydantic schemas mirroring the PATTERNS_* shape consumed by the
animation engine in mine/index_att.html (see drawFrame2 / getState).

Key convention (must match ATK_LBL / DEF_LBL in mine/attacking-patterns.js):
  ATK_LBL = ['GK','LB','LCB','RCB','RB','DM','LCM','RCM','LW','ST','RW']
  DEF_LBL = ['GK','LB','LCB','RCB','RB','LM','LCM','RCM','RM','LS','RS']
  x: 0 = own goal -> 1 = opponent goal
  y: 0 = top -> 1 = bottom
"""
from pydantic import BaseModel, Field, ConfigDict, field_validator

Vec2 = list[float]


class Keyframe(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    t: float
    ball: Vec2
    atk: list[Vec2] = Field(min_length=11, max_length=11)
    def_: list[Vec2] = Field(min_length=11, max_length=11, alias="def")

    @field_validator("ball")
    @classmethod
    def _ball_len(cls, v: Vec2) -> Vec2:
        if len(v) != 2:
            raise ValueError("ball must be [x, y]")
        return v

    @field_validator("atk", "def_")
    @classmethod
    def _points_len(cls, v: list[Vec2]) -> list[Vec2]:
        for p in v:
            if len(p) != 2:
                raise ValueError("each point must be [x, y]")
        return v


class Phase(BaseModel):
    t: float
    step: str
    label: str


class Pass(BaseModel):
    t0: float
    t1: float
    fi: int = Field(ge=0, le=10)
    ti: int = Field(ge=0, le=10)
    col: str


class Run(BaseModel):
    t0: float
    t1: float
    pi: int = Field(ge=0, le=10)
    col: str


class TacticPattern(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    name: str
    objective: str
    total: float
    freeze: float
    phases: list[Phase] = Field(min_length=1)
    keyframes: list[Keyframe] = Field(min_length=2)
    passes: list[Pass] = Field(default_factory=list)
    runs: list[Run] = Field(default_factory=list)


class AskRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    question: str = Field(min_length=1, max_length=500)
    atk: list[Vec2] = Field(min_length=11, max_length=11)
    def_: list[Vec2] = Field(min_length=11, max_length=11, alias="def")
    ball: Vec2
    atk_formation: str
    def_formation: str
    atk_team_name: str = "Attacking Team"
    def_team_name: str = "Defending Team"


class AskResponse(BaseModel):
    pattern: TacticPattern
    raw_model: str


# ── Technique Analysis (pose micro-events -> coaching feedback) ──────────────
# Mirrors the frame-level metrics produced client-side in mine/technique-analysis.js
# from MediaPipe Pose landmarks (see extractMicroEvents / segmentKickingMotion there).

class TechniquePhase(BaseModel):
    name: str
    start_t: float
    end_t: float
    metrics: dict[str, float] = Field(default_factory=dict)


class TechniqueAnalysisRequest(BaseModel):
    technique: str = Field(pattern="^(shooting|passing|dribbling)$")
    kicking_side: str = "right"
    duration: float = 0.0
    phases: list[TechniquePhase] = Field(default_factory=list)
    key_metrics: dict[str, float] = Field(default_factory=dict)
    touches: list[float] = Field(default_factory=list)  # dribbling touch timestamps (s)


class TechniqueIssue(BaseModel):
    phase: str
    description: str
    drill: str


class TechniqueFeedback(BaseModel):
    summary: str
    overall_score: float = Field(ge=0, le=100)
    strengths: list[str] = Field(default_factory=list)
    issues: list[TechniqueIssue] = Field(default_factory=list)


# ── Tactical Snapshot Graph -> LLM Tactical Analyst (opposition video analysis) ──
# The frontend builds the graph client-side (mine/src/lib/videoAnalysis/tacticalGraph.ts)
# and serializes it down to plain strings here — this endpoint reasons over a whole
# episode's sequence of states, not one snapshot, and returns a narrative answer
# rather than another animatable TacticPattern.

class SequenceNodeInput(BaseModel):
    t: float
    phase: str
    summary: str  # the node's one-line situational summary


class SequenceAnalysisRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    possession_team_name: str = "Attacking side"
    atk_formation: str = "unknown"
    def_formation: str = "unknown"
    phase: str = "unknown"
    nodes: list[SequenceNodeInput] = Field(default_factory=list)
    events: list[str] = Field(default_factory=list)
    sequence_patterns: list[str] = Field(default_factory=list)
    triggers: list[str] = Field(default_factory=list)
    player_summaries: list[str] = Field(default_factory=list)


class SequenceAnalysisResponse(BaseModel):
    answer: str


# ── Vision-based sequence report (opposition video analysis) ──────────────
# Sends the actual captured frame images for one detected sequence straight
# to a vision-capable Ollama model with a plain question and returns its
# answer completely unprocessed — no schema, no repair/retry loop, no
# post-processing. The coach reads exactly what the model said.

class ImageSequenceAnalysisRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    images: list[str] = Field(min_length=1, max_length=40)  # base64 JPEG, no data: prefix


class ImageSequenceAnalysisResponse(BaseModel):
    answer: str


# ── Whole-match tactical instructions (opposition video analysis) ─────────
# Once every detected sequence across the video has been classified into a
# match inference (e.g. "Long Shot Taken", "Well-defended Attacking
# Attempt"), the coach can ask for one of four brief, actionable coaching
# angles distilled from that whole chronological log rather than one
# sequence at a time.

class MatchTacticsRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    team_a_name: str = "Team A"
    team_b_name: str = "Team B"
    sequence_summaries: list[str] = Field(default_factory=list, max_length=500)


class MatchTacticsResponse(BaseModel):
    answer: str


# ── Team name identification from broadcast overlay/crest ─────────────────
# Broadcast graphics usually place each team's name, abbreviation, or crest
# somewhere on screen (often a scoreboard bug in a top corner, sometimes
# only shown briefly). This asks the vision model to read that if present,
# or estimate the team name from the abbreviation/crest/kit colors if not.

class IdentifyTeamsRequest(BaseModel):
    images: list[str] = Field(min_length=1, max_length=20)  # base64 JPEG, no data: prefix


class IdentifyTeamsResponse(BaseModel):
    team_a_name: str
    team_b_name: str
    # Neutral gray, not a specific real color — this is only what's returned
    # when the model's color answer genuinely couldn't be parsed at all, and
    # should read as "unknown" rather than assert a color the match may not
    # actually feature.
    team_a_shirt_color: str = "#5a6472"
    team_a_shorts_color: str = "#5a6472"
    team_b_shirt_color: str = "#5a6472"
    team_b_shorts_color: str = "#5a6472"


# ── Pitch-exit video segmentation (ball-only, no team/possession tracking) ─
# A YOLOv8 model detects just the ball per sampled frame server-side
# (pitch_exit_tracking.py); the instant a boundary crossing is confirmed the
# clip up to that point is cut with ffmpeg and appended here — the frontend
# polls this while the background job keeps working through the rest of the
# video, so segments show up well before the whole file is done processing.

class PitchExitSegmentInfo(BaseModel):
    index: int
    start_s: float
    end_s: float
    clip_url: str


class PitchExitJobStatus(BaseModel):
    job_id: str
    status: str  # "running" | "done" | "error"
    progress: float
    segments: list[PitchExitSegmentInfo] = Field(default_factory=list)
    error: str | None = None
