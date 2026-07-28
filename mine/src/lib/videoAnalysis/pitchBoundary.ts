// Shared "is this normalized ball position sitting right at a pitch
// boundary" check — used by possessionDetection.ts (a ball near a
// touchline/goal-line for a couple of frames running reads as a likely
// stoppage, closing a possession sequence) and pitchExitSegmentation.ts (the
// standalone feature that divides a whole video purely by when the ball
// crosses one of the pitch's four sides).
import type { NormPoint } from '../../types/team';

export const OUT_OF_BOUNDS_MARGIN = 0.02;

export function isNearBoundary(p: NormPoint): boolean {
  return p.x < OUT_OF_BOUNDS_MARGIN || p.x > 1 - OUT_OF_BOUNDS_MARGIN || p.y < OUT_OF_BOUNDS_MARGIN || p.y > 1 - OUT_OF_BOUNDS_MARGIN;
}
