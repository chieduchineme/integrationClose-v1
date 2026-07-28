// Occupancy Engine: every square meter belongs to somebody. Splits the pitch
// into a grid and classifies each cell as occupied/unused/contested/
// controlled/reachable, with a probability-of-occupation score. Accepts an
// optional projected-future position set (from the Movement Prediction
// Engine) to also report future occupation probability per cell.
import type { NormPoint } from '../../types/team';
import type { Positions } from '../pitchAnalysisCore';

const COLS = 6, ROWS = 4;
const REACH_RADIUS_M = 9;
const PITCH_LENGTH_M = 105, PITCH_WIDTH_M = 68;

function metersDist(a: NormPoint, b: NormPoint): number {
  return Math.hypot((a.x - b.x) * PITCH_LENGTH_M, (a.y - b.y) * PITCH_WIDTH_M);
}

export interface OccupancyCell {
  row: number; col: number;
  center: NormPoint;
  team0Count: number; team1Count: number;
  occupied: boolean;
  unused: boolean;
  contested: boolean;
  controlledBy: 0 | 1 | null;
  reachable: boolean;
  probabilityPct: number;
  futureProbabilityPct: number | null;
}

export interface OccupancyResult {
  cells: OccupancyCell[];
  occupiedCount: number;
  unusedCount: number;
  contestedCount: number;
  controlledCount: [number, number];
}

function nearestDistByTeam(positions: Positions, center: NormPoint): [number, number] {
  let best0 = Infinity, best1 = Infinity;
  for (let i = 0; i < 11; i++) {
    const d0 = metersDist(positions[0][i], center); if (d0 < best0) best0 = d0;
    const d1 = metersDist(positions[1][i], center); if (d1 < best1) best1 = d1;
  }
  return [best0, best1];
}

export function computeOccupancy(positions: Positions, futurePositions?: Positions): OccupancyResult {
  const cells: OccupancyCell[] = [];
  let occupiedCount = 0, unusedCount = 0, contestedCount = 0;
  const controlledCount: [number, number] = [0, 0];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x0 = col / COLS, x1 = (col + 1) / COLS, y0 = row / ROWS, y1 = (row + 1) / ROWS;
      const center: NormPoint = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };

      let team0Count = 0, team1Count = 0;
      for (let i = 0; i < 11; i++) {
        const p0 = positions[0][i]; if (p0.x >= x0 && p0.x < x1 && p0.y >= y0 && p0.y < y1) team0Count++;
        const p1 = positions[1][i]; if (p1.x >= x0 && p1.x < x1 && p1.y >= y0 && p1.y < y1) team1Count++;
      }
      const occupied = team0Count + team1Count > 0;
      const contested = team0Count > 0 && team1Count > 0;
      const controlledBy: 0 | 1 | null = !occupied ? null : team0Count > team1Count ? 0 : team1Count > team0Count ? 1 : null;

      const [nearest0, nearest1] = nearestDistByTeam(positions, center);
      const nearestAny = Math.min(nearest0, nearest1);
      const reachable = nearestAny <= REACH_RADIUS_M;
      const unused = !occupied && !reachable;
      const probabilityPct = Math.round(Math.max(0, Math.min(100, 100 - (nearestAny / REACH_RADIUS_M) * 100)));

      let futureProbabilityPct: number | null = null;
      if (futurePositions) {
        const [f0, f1] = nearestDistByTeam(futurePositions, center);
        const nearestFuture = Math.min(f0, f1);
        futureProbabilityPct = Math.round(Math.max(0, Math.min(100, 100 - (nearestFuture / REACH_RADIUS_M) * 100)));
      }

      if (occupied) occupiedCount++; else if (unused) unusedCount++;
      if (contested) contestedCount++;
      if (controlledBy !== null) controlledCount[controlledBy]++;

      cells.push({ row, col, center, team0Count, team1Count, occupied, unused, contested, controlledBy, reachable, probabilityPct, futureProbabilityPct });
    }
  }

  return { cells, occupiedCount, unusedCount, contestedCount, controlledCount };
}
