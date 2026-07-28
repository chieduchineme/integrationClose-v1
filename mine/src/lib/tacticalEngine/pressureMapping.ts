// Pressure Mapping Engine: pressure is never binary. Every outfield player
// gets a live pressure reading — intensity, direction, source, time before
// the nearest opponent arrives, and which compass directions are still open.
import { ptSegDist, pitchDist, type Positions } from '../pitchAnalysisCore';
import { ASPECT } from '../pitchGeometry';
import { PITCH_LENGTH_M, DEFENDER_CLOSING_SPEED_MPS, clamp } from './shared';

const COMPASS = [
  { name: 'N', dx: 0, dy: -1 }, { name: 'NE', dx: 0.71, dy: -0.71 }, { name: 'E', dx: 1, dy: 0 },
  { name: 'SE', dx: 0.71, dy: 0.71 }, { name: 'S', dx: 0, dy: 1 }, { name: 'SW', dx: -0.71, dy: 0.71 },
  { name: 'W', dx: -1, dy: 0 }, { name: 'NW', dx: -0.71, dy: -0.71 },
] as const;

const PROBE_DIST_M = 10;
const ESCAPE_CLEARANCE_M = 3;

export interface PressureReading {
  team: 0 | 1;
  idx: number;
  nearestOpponentM: number;
  sourceIdx: number;
  directionDeg: number;     // bearing pressure is coming FROM, 0=opponent's own goal-ward axis
  intensity: number;        // 0-100, decays with distance
  pressingAngleDeg: number; // half-cone width of the pressing approach
  timeToArrivalS: number;
  openDirections: string[];
}

function bearingDeg(fromX: number, fromY: number, toX: number, toY: number): number {
  const deg = Math.atan2(toY - fromY, toX - fromX) * (180 / Math.PI);
  return Math.round(((deg % 360) + 360) % 360);
}

export function computePressureField(positions: Positions, team: 0 | 1, idx: number): PressureReading {
  const opp = (1 - team) as 0 | 1;
  const p = positions[team][idx];

  let sourceIdx = 0, nearestOpponentM = Infinity;
  for (let d = 0; d < 11; d++) {
    const dist = pitchDist(p, positions[opp][d]) * PITCH_LENGTH_M;
    if (dist < nearestOpponentM) { nearestOpponentM = dist; sourceIdx = d; }
  }
  const source = positions[opp][sourceIdx];
  const directionDeg = bearingDeg(p.x, p.y, source.x, source.y);

  const intensity = Math.round(clamp(100 - nearestOpponentM * 9, 0, 100));
  const pressingAngleDeg = Math.round(clamp(60 - nearestOpponentM * 2, 15, 60));
  const timeToArrivalS = Math.round(clamp(nearestOpponentM / DEFENDER_CLOSING_SPEED_MPS, 0.2, 4) * 10) / 10;

  const openDirections: string[] = [];
  for (const dir of COMPASS) {
    const probeXNorm = dir.dx * (PROBE_DIST_M / PITCH_LENGTH_M);
    const probeYNorm = dir.dy * (PROBE_DIST_M / 68);
    const tx = clamp(p.x + probeXNorm, 0, 1), ty = clamp(p.y + probeYNorm, 0, 1);
    let minDist = Infinity;
    for (let d = 0; d < 11; d++) {
      const od = positions[opp][d];
      const dist = ptSegDist(od.x, od.y / ASPECT, p.x, p.y / ASPECT, tx, ty / ASPECT) * PITCH_LENGTH_M;
      if (dist < minDist) minDist = dist;
    }
    if (minDist > ESCAPE_CLEARANCE_M) openDirections.push(dir.name);
  }

  return { team, idx, nearestOpponentM: Math.round(nearestOpponentM * 10) / 10, sourceIdx, directionDeg, intensity, pressingAngleDeg, timeToArrivalS, openDirections };
}

export function computePressureMap(positions: Positions): [PressureReading[], PressureReading[]] {
  const forTeam = (team: 0 | 1) => Array.from({ length: 10 }, (_, k) => computePressureField(positions, team, k + 1));
  return [forTeam(0), forTeam(1)];
}
