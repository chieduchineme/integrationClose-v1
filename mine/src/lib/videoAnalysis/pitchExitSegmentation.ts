// Standalone feature: divide a whole tracked video into segments purely by
// when the ball crosses one of the pitch's four boundary lines (both
// touchlines, both goal-lines) — no possession/team/shot reasoning at all,
// just "where did the ball leave the frame of play". Segment 1 runs from
// the start of tracking to the first confirmed exit; every following
// segment picks up exactly where the previous one ended and runs to the
// next exit, or to the end of the recording for the last one.
import type { NormPoint } from '../../types/team';
import type { SceneLabel } from './sceneSegmentation';
import { isNearBoundary } from './pitchBoundary';

export interface PitchExitSample {
  tSec: number;
  ball: NormPoint | null;
  scene: SceneLabel;
}

export interface PitchExitSegment {
  index: number;
  startT: number;
  endT: number;
}

// How many consecutive live-play samples the ball must sit right at a
// touchline/goal-line before counting as having actually left the pitch —
// filters a single noisy ball-detection reading right at the edge from
// cutting a segment that shouldn't exist.
const EXIT_HYSTERESIS = 2;

export function segmentByPitchExit(samples: PitchExitSample[]): PitchExitSegment[] {
  const segments: PitchExitSegment[] = [];
  if (samples.length === 0) return segments;

  let segStart = samples[0].tSec;
  let lastT = segStart;
  let boundaryStreak = 0;

  for (const s of samples) {
    if (s.scene !== 'live-play') continue; // replay/close-up frames don't give a reliable pitch position
    lastT = s.tSec;

    boundaryStreak = s.ball && isNearBoundary(s.ball) ? boundaryStreak + 1 : 0;
    if (boundaryStreak >= EXIT_HYSTERESIS) {
      segments.push({ index: segments.length, startT: segStart, endT: s.tSec });
      segStart = s.tSec; // the next segment picks up exactly where this one ended
      boundaryStreak = 0;
    }
  }

  // The trailing remainder after the last exit (or the whole video, if the
  // ball never left the pitch at all) — skipped only if a cut landed
  // exactly on the final sample, leaving nothing after it.
  if (segments.length === 0 || lastT > segStart) {
    segments.push({ index: segments.length, startT: segStart, endT: lastT });
  }

  return segments;
}
