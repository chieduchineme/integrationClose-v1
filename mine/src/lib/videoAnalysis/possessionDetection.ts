// Steps 2-5 of the pipeline: a match video is a stream of tracked frames,
// broken into sequences that each represent one complete attacking
// possession by one team — beginning when that team gains the ball in a
// connectable run of live-play frames, and ending when: the attack
// concludes with a shot at goal, the ball goes out of play (sustained
// touchline/goal-line proximity — a likely stoppage), possession is lost
// (a turnover, confirmed over a few frames so single-frame ball-detection
// noise can't fracture the sequence), or play stops on tracking's own terms
// (a scene cut, or a jump bigger than real play produces — replay, camera
// cut, tracker misfire). The first three are genuine football events; the
// last is a fallback for when tracking itself breaks down, not a
// football-meaningful boundary — kept last on purpose so a real event
// close (shot/dead-ball/turnover) always takes priority over closing on
// noise — a real shot's ball speed is well within the jump tolerance below,
// so genuine shots virtually always get their own close rather than being
// swallowed by a noise-close first. Two consecutive frames stay in the same
// sequence as long as they're directly connectable — the ball and every
// player only moved by a plausible amount (a pass, a shot, a sprint are all
// "minor adjustments").
import type { NormPoint } from '../../types/team';
import { pitchDist, type Positions } from '../pitchAnalysisCore';
import { nearestPlayerToBall } from '../tacticalEngine/shared';
import { detectFormations, type FormationMatch } from '../tacticalEngine/formationDetection';
import type { SceneLabel } from './sceneSegmentation';
import { SHOT_DISTANCE_M, SHOT_GOAL_Y_HALF_WIDTH } from './shotGeometry';
import { isNearBoundary } from './pitchBoundary';

export interface TrajectorySample {
  tSec: number;
  positions: Positions;
  ball: NormPoint | null;
  scene: SceneLabel;
  isCut?: boolean; // shot-cut detected against the previous frame (thumbnail-hash diff)
  thumbnail?: string | null; // small JPEG data URL of this frame, for the per-sequence filmstrip
}

export interface Episode {
  id: string;
  possessionTeam: 0 | 1;
  samples: TrajectorySample[]; // the episode's own contiguous slice of the trajectory
  formations: [FormationMatch, FormationMatch];
  startT: number;
  endT: number;
}

// A sequence still being accumulated, or one that's just closed off by a
// discontinuity — same shape either way, "closed" vs "trailing" is just
// which bucket the caller puts it in.
export interface SequenceSegment {
  samples: TrajectorySample[];
  possessionTeam: 0 | 1;
}

export interface SegmentationResult {
  closed: SequenceSegment[]; // sequences a discontinuity has already terminated
  trailing: SequenceSegment | null; // still accumulating — not yet proven complete
  discarded: SequenceSegment[]; // closed-off slices too short (<MIN_EPISODE_SAMPLES) to count as a sequence at all
}

export interface CoverageGap {
  startT: number;
  endT: number;
  reason: string;
}

const MIN_EPISODE_SAMPLES = 2;

// Between two ~350ms samples, a genuine pass or shot can send the ball
// several meters — that's exactly the "minor adjustment" that should stay
// connected. Only a jump well beyond what real play produces (a cut, a
// misdetection snapping to the wrong blob) breaks the sequence.
const MAX_BALL_JUMP_M = 30;
// A player can't sprint much past ~4m in 350ms; allow generous margin for
// detection noise before calling it a broken identity/scene, same spirit as
// the tolerance used for jersey-number stability in playerLabeling.ts.
const MAX_PLAYER_JUMP_M = 12;
// Real ball detection is jittery frame to frame (a small, fast-moving
// object) — "nearest player to the ball" can flicker between teams for a
// single frame with no real turnover happening. Only commit to "possession
// actually changed hands" once the new team holds it for this many
// consecutive connectable frames; a hard discontinuity (cut / big jump)
// still breaks a sequence immediately, with no hysteresis, since that's a
// different frame no longer connectable at all rather than a noisy read of
// who has the ball on frames that are still connected.
const POSSESSION_HYSTERESIS = 3;
// A ball sample sitting right at the touchline/goal-line for a couple of
// frames running (not just one noisy reading) reads as the ball having
// actually gone out — a stoppage (throw-in, goal kick, corner) rather than
// a discontinuity, so the sequence should end here even without a shot or
// turnover to explain it.
const DEAD_BALL_HYSTERESIS = 2;

function carrierTeamOf(s: TrajectorySample): 0 | 1 | null {
  if (!s.ball) return null;
  return nearestPlayerToBall(s.positions, s.ball).team;
}

function isShotPosition(s: TrajectorySample, attackingTeam: 0 | 1): boolean {
  if (!s.ball) return false;
  const goalX = attackingTeam === 0 ? 1 : 0;
  const distToGoalM = pitchDist(s.ball, { x: goalX, y: 0.5 }) * 105;
  const nearGoalMouth = Math.abs(s.ball.y - 0.5) < SHOT_GOAL_Y_HALF_WIDTH;
  return distToGoalM < SHOT_DISTANCE_M && nearGoalMouth;
}

// "The attack concludes with a shot or goal" — a sequence is one complete
// attacking possession, so it ends the moment the ball is struck at goal,
// not whenever the next discontinuity happens to occur. Checks the previous
// sample too: at ~350ms between samples the single frame closest to goal is
// easy to miss outright (ball detection dropout is common right in the box).
function isShotFrame(prev: TrajectorySample, s: TrajectorySample, attackingTeam: 0 | 1): boolean {
  return isShotPosition(s, attackingTeam) || isShotPosition(prev, attackingTeam);
}

function isDirectlyConnected(prev: TrajectorySample, next: TrajectorySample): boolean {
  if (next.isCut) return false;

  if (prev.ball && next.ball) {
    const ballJumpM = pitchDist(prev.ball, next.ball) * 105;
    if (ballJumpM > MAX_BALL_JUMP_M) return false;
  }

  for (const team of [0, 1] as const) {
    for (let i = 0; i < 11; i++) {
      const a = prev.positions[team][i], b = next.positions[team][i];
      if (!a || !b) continue;
      const jumpM = pitchDist(a, b) * 105;
      if (jumpM > MAX_PLAYER_JUMP_M) return false;
    }
  }

  return true;
}

function majorityCarrier(samples: TrajectorySample[]): 0 | 1 {
  const counts: [number, number] = [0, 0];
  for (const s of samples) {
    if (!s.ball) continue;
    counts[nearestPlayerToBall(s.positions, s.ball).team]++;
  }
  return counts[1] > counts[0] ? 1 : 0;
}

// Walks the trajectory once, front to back. A hard discontinuity (hop to a
// non-live-play frame, a shot-cut, or a jump bigger than real play produces)
// closes the current sequence immediately. Within a run of connectable
// frames, possession is tracked with a small hysteresis window — once a new
// team holds the ball for POSSESSION_HYSTERESIS frames running, the
// sequence is split retroactively right at the start of that streak, so a
// one-frame flicker in "who's nearest the ball" can't fracture an otherwise
// continuous sequence into unusable slivers. Whatever's still accumulating
// at the end of the array is returned separately as "trailing": it may yet
// be extended by more samples (still tracking) or be exactly what's left
// once tracking stops (an incomplete final sequence).
export function segmentTrajectory(samples: TrajectorySample[]): SegmentationResult {
  const closed: SequenceSegment[] = [];
  const discarded: SequenceSegment[] = [];
  let current: TrajectorySample[] = [];
  let committedCarrier: 0 | 1 | null = null;
  let candidateCarrier: 0 | 1 | null = null;
  let candidateStreak = 0;
  let boundaryStreak = 0;

  function startNew(s: TrajectorySample) {
    current = [s];
    committedCarrier = carrierTeamOf(s);
    candidateCarrier = committedCarrier;
    candidateStreak = committedCarrier !== null ? 1 : 0;
    boundaryStreak = 0;
  }

  function closeOff(slice: TrajectorySample[], possessionTeam: 0 | 1 | null) {
    if (slice.length >= MIN_EPISODE_SAMPLES) {
      closed.push({ samples: slice, possessionTeam: possessionTeam ?? majorityCarrier(slice) });
    } else if (slice.length > 0) {
      discarded.push({ samples: slice, possessionTeam: possessionTeam ?? majorityCarrier(slice) });
    }
  }

  for (const s of samples) {
    if (s.scene !== 'live-play') {
      if (current.length) closeOff(current, committedCarrier);
      current = []; committedCarrier = null; candidateCarrier = null; candidateStreak = 0; boundaryStreak = 0;
      continue;
    }

    if (current.length === 0) { startNew(s); continue; }

    const prev = current[current.length - 1];
    if (!isDirectlyConnected(prev, s)) {
      closeOff(current, committedCarrier);
      startNew(s);
      continue;
    }

    current.push(s);

    if (committedCarrier !== null && isShotFrame(prev, s, committedCarrier)) {
      closeOff(current, committedCarrier);
      current = []; committedCarrier = null; candidateCarrier = null; candidateStreak = 0; boundaryStreak = 0;
      continue;
    }

    boundaryStreak = s.ball && isNearBoundary(s.ball) ? boundaryStreak + 1 : 0;
    if (boundaryStreak >= DEAD_BALL_HYSTERESIS) {
      closeOff(current, committedCarrier);
      current = []; committedCarrier = null; candidateCarrier = null; candidateStreak = 0; boundaryStreak = 0;
      continue;
    }

    const carrier = carrierTeamOf(s);
    if (carrier === null) continue;

    if (carrier === candidateCarrier) candidateStreak++;
    else { candidateCarrier = carrier; candidateStreak = 1; }

    if (candidateStreak >= POSSESSION_HYSTERESIS && candidateCarrier !== committedCarrier) {
      const splitIdx = current.length - candidateStreak;
      const priorPart = current.slice(0, splitIdx);
      if (priorPart.length) closeOff(priorPart, committedCarrier);
      current = current.slice(splitIdx);
      committedCarrier = candidateCarrier;
    }
  }

  const trailing = current.length > 0 ? { samples: current, possessionTeam: committedCarrier ?? majorityCarrier(current) } : null;
  return { closed, trailing, discarded };
}

// Every second the pipeline drops before it ever reaches an episode, with
// why: a run of frames the scene classifier didn't read as live wide-angle
// play (replay/close-up/crowd/graphic — tracking there is unreliable), or a
// connectable slice a discontinuity closed off too short to trust as its
// own sequence. Both are silent by default (buildEpisodes just never emits
// them) — this is what lets the UI say why, not just that something's gone.
export function computeCoverageGaps(samples: TrajectorySample[], discarded: SequenceSegment[]): CoverageGap[] {
  const gaps: CoverageGap[] = [];

  let runStart = -1;
  for (let i = 0; i <= samples.length; i++) {
    const isNonPlay = i < samples.length && samples[i].scene !== 'live-play';
    if (isNonPlay && runStart === -1) runStart = i;
    if (!isNonPlay && runStart !== -1) {
      gaps.push({
        startT: samples[runStart].tSec,
        endT: samples[i - 1].tSec,
        reason: 'Not read as live wide-angle play (replay, close-up, crowd shot, or a broadcast graphic) — tracking here is unreliable, so this stretch is excluded from every sequence.',
      });
      runStart = -1;
    }
  }

  for (const seg of discarded) {
    if (seg.samples.length === 0) continue;
    gaps.push({
      startT: seg.samples[0].tSec,
      endT: seg.samples[seg.samples.length - 1].tSec,
      reason: `Only ${seg.samples.length} connectable frame(s) before the next scene cut or a jump too large for real play — too short to count as its own sequence (minimum ${MIN_EPISODE_SAMPLES}).`,
    });
  }

  return gaps.sort((a, b) => a.startT - b.startT);
}

export function episodeFromSegment(seg: SequenceSegment, id: string): Episode {
  const anchor = seg.samples.find(s => s.ball) ?? seg.samples[0];
  return {
    id,
    possessionTeam: seg.possessionTeam,
    samples: seg.samples,
    formations: detectFormations(anchor.positions),
    startT: seg.samples[0].tSec,
    endT: seg.samples[seg.samples.length - 1].tSec,
  };
}

// Batch convenience for one-shot use: every sequence found (closed and
// trailing alike), or — if literally nothing segmentable was found but
// samples were still collected — one best-effort episode spanning the
// whole buffer, so any amount of tracked data is always analyzable.
export function buildEpisodes(samples: TrajectorySample[]): Episode[] {
  const { closed, trailing } = segmentTrajectory(samples);
  const all = trailing ? [...closed, trailing] : closed;

  if (all.length === 0 && samples.length > 0) {
    return [episodeFromSegment({ samples, possessionTeam: majorityCarrier(samples) }, 'ep-fallback-0')];
  }

  return all.map((seg, i) => episodeFromSegment(seg, `ep-${i}`));
}
