// Space Navigation Engine: "where should I move next?" — a role-aware rule
// table over the current ball location, teammate spacing and opponent
// pressure. Produces a concrete target point per attacker so the Movement
// Prediction Engine has something to project toward.
import type { NormPoint, PlayerRole } from '../../types/team';
import { pitchDist, type Positions, type Roles } from '../pitchAnalysisCore';
import { isWideRole, isPivotRole, isForwardRole, isCentreBackRole, laneOf, clamp } from './shared';
import { computePressureField } from './pressureMapping';

export interface SpaceNavReading {
  idx: number;
  role: PlayerRole;
  recommendation: string;
  targetPoint: NormPoint;
}

function nearestTeammateM(positions: Positions, team: 0 | 1, idx: number): number {
  let best = Infinity;
  for (let j = 1; j < 11; j++) {
    if (j === idx) continue;
    const d = pitchDist(positions[team][idx], positions[team][j]) * 105;
    if (d < best) best = d;
  }
  return best;
}

export function computeSpaceNavigation(positions: Positions, roles: Roles, atkTeam: 0 | 1): SpaceNavReading[] {
  const readings: SpaceNavReading[] = [];

  for (let i = 1; i < 11; i++) {
    const role = roles[atkTeam][i];
    if (isCentreBackRole(role)) continue;
    const p = positions[atkTeam][i];
    const pressure = computePressureField(positions, atkTeam, i);
    const wide = isWideRole(role) && role !== 'RB' && role !== 'LB';
    const fullback = role === 'RB' || role === 'LB';

    let recommendation: string;
    let targetPoint: NormPoint = p;

    if (wide) {
      const flankY = role === 'RW' || role === 'RM' ? 0.06 : 0.94;
      const fbIdx = Array.from({ length: 10 }, (_, k) => k + 1).find(j => roles[atkTeam][j] === (role === 'RW' || role === 'RM' ? 'RB' : 'LB'));
      const fbWide = fbIdx ? Math.abs(positions[atkTeam][fbIdx].y - flankY) < 0.12 : false;
      if (fbWide) {
        recommendation = 'Attack the half-space — full-back is overlapping for width';
        targetPoint = { x: clamp(p.x, 0, 1), y: (flankY + 0.5) / 2 };
      } else if (nearestTeammateM(positions, atkTeam, i) > 20) {
        recommendation = 'Drop short to receive — isolated from support';
        targetPoint = { x: atkTeam === 0 ? Math.max(0, p.x - 0.1) : Math.min(1, p.x + 0.1), y: p.y };
      } else {
        recommendation = 'Stay wide, stretch the last line';
        targetPoint = { x: p.x, y: flankY };
      }
    } else if (fullback) {
      recommendation = 'Pin the opposition winger and provide the width';
      targetPoint = { x: p.x, y: role === 'RB' ? 0.06 : 0.94 };
    } else if (isPivotRole(role)) {
      const cbs = Array.from({ length: 10 }, (_, k) => k + 1).filter(j => isCentreBackRole(roles[atkTeam][j]));
      const cbGapM = cbs.length === 2 ? Math.abs(positions[atkTeam][cbs[0]].y - positions[atkTeam][cbs[1]].y) * 68 : 0;
      if (cbGapM > 16) {
        recommendation = 'Drop between the centre-backs to help build-up';
        targetPoint = { x: (positions[atkTeam][cbs[0]].x + positions[atkTeam][cbs[1]].x) / 2, y: 0.5 };
      } else if (pressure.intensity > 60) {
        recommendation = 'Screen off the press, stay available short';
        targetPoint = p;
      } else {
        recommendation = 'Rotate to support the switch of play';
        targetPoint = { x: p.x, y: 0.5 };
      }
    } else if (isForwardRole(role)) {
      if (pressure.nearestOpponentM < 4) {
        recommendation = 'Drop to link play and drag the centre-back out';
        targetPoint = { x: atkTeam === 0 ? p.x - 0.12 : p.x + 0.12, y: p.y };
      } else {
        recommendation = 'Stay on the last defender\'s shoulder, occupy the centre';
        targetPoint = { x: atkTeam === 0 ? 0.85 : 0.15, y: 0.5 };
      }
    } else {
      const lane = laneOf(p.y).name;
      recommendation = `Hold the ${lane.toLowerCase()} and support the nearest triangle`;
      targetPoint = p;
    }

    targetPoint = { x: clamp(targetPoint.x, 0.02, 0.98), y: clamp(targetPoint.y, 0.02, 0.98) };
    readings.push({ idx: i, role, recommendation, targetPoint });
  }

  return readings;
}
