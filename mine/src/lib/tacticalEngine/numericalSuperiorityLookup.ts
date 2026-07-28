// Small helper on top of the Numerical Superiority Engine: given any pitch
// point, find which third x lane cell it falls in and return that cell's
// superiority reading. Used by engines that need a per-player zone lookup
// rather than the full 15-cell grid.
import type { NormPoint } from '../../types/team';
import type { Positions } from '../pitchAnalysisCore';
import { thirdOf, laneOf } from './shared';
import { computeNumericalSuperiority, type ZoneSuperiority } from './numericalSuperiority';

export function computeZoneAwareLookup(positions: Positions, atkTeam: 0 | 1): (p: NormPoint) => ZoneSuperiority {
  const cells = computeNumericalSuperiority(positions, atkTeam);
  return (p: NormPoint) => {
    const third = thirdOf(atkTeam, p.x).name;
    const lane = laneOf(p.y).name;
    return cells.find(c => c.third === third && c.lane === lane)!;
  };
}
