// Line-of-Sight Engine: for an attacking team it scores every plausible
// passer/receiver pair, plus shooting and crossing corridors, not just
// "clear or blocked" but with the confidence, risk and time budget a coach
// actually cares about.
import { ptSegDist, pitchDist, type Positions, type Roles } from '../pitchAnalysisCore';
import { ASPECT } from '../pitchGeometry';
import { PITCH_LENGTH_M, DEFENDER_CLOSING_SPEED_MPS, isWideRole } from './shared';

export type LaneKind = 'Progressive' | 'Through-ball' | 'Diagonal switch' | 'Backward recycle' | 'Lateral';
export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface PassingOption {
  from: number;
  to: number;
  kind: LaneKind;
  distanceM: number;
  nearestDefenderM: number;
  clear: boolean;
  confidence: number;      // 0-100, "can this player actually execute the pass"
  interceptionPct: number; // 0-100
  risk: RiskLevel;
  timeToClosureS: number;  // seconds before the nearest defender can cut the lane
  score: number;
}

function nearestOpponentToSegment(positions: Positions, team: 0 | 1, ax: number, ay: number, bx: number, by: number): number {
  const opp = (1 - team) as 0 | 1;
  let best = Infinity;
  for (let d = 0; d < 11; d++) {
    const od = positions[opp][d];
    const dist = ptSegDist(od.x, od.y / ASPECT, ax, ay / ASPECT, bx, by / ASPECT);
    if (dist < best) best = dist;
  }
  return best * PITCH_LENGTH_M;
}

function classify(team: 0 | 1, dx: number, dy: number): LaneKind {
  const forward = team === 0 ? dx > 0.02 : dx < -0.02;
  const wide = Math.abs(dy) > 0.32;
  if (!forward) return 'Backward recycle';
  if (wide) return 'Diagonal switch';
  if (Math.abs(dx) < 0.06) return 'Lateral';
  return Math.abs(dx) > 0.28 ? 'Through-ball' : 'Progressive';
}

export function computeLineOfSight(positions: Positions, team: 0 | 1, maxN = 8): PassingOption[] {
  const results: PassingOption[] = [];

  for (let i = 0; i < 11; i++) {
    for (let j = 0; j < 11; j++) {
      if (i === j) continue;
      const a = positions[team][i], b = positions[team][j];
      const distanceM = pitchDist(a, b) * PITCH_LENGTH_M;
      if (distanceM < 4 || distanceM > 55) continue;

      const nearestDefenderM = nearestOpponentToSegment(positions, team, a.x, a.y, b.x, b.y);
      const clear = nearestDefenderM > 3.2;

      const confidence = Math.round(Math.max(0, Math.min(100,
        100 - distanceM * 0.9 - Math.max(0, 6 - nearestDefenderM) * 13,
      )));
      const interceptionPct = Math.round(Math.max(0, Math.min(100, 100 - confidence - 5)));
      const risk: RiskLevel = confidence >= 70 ? 'Low' : confidence >= 40 ? 'Medium' : 'High';
      const timeToClosureS = Math.round(Math.min(3.5, Math.max(0.2, nearestDefenderM / DEFENDER_CLOSING_SPEED_MPS)) * 10) / 10;

      const kind = classify(team, b.x - a.x, b.y - a.y);
      const progressiveBonus = kind === 'Progressive' || kind === 'Through-ball' ? 12 : 0;
      const score = confidence - interceptionPct * 0.4 + progressiveBonus;

      results.push({ from: i, to: j, kind, distanceM, nearestDefenderM, clear, confidence, interceptionPct, risk, timeToClosureS, score });
    }
  }

  results.sort((x, y) => y.score - x.score);
  return maxN ? results.slice(0, maxN) : results;
}

export interface ShootingLane {
  from: number;
  distanceM: number;
  angleDeg: number;        // visible goal-mouth angle, wider = better chance
  blockers: number;        // defenders sitting in the shooting corridor
  confidence: number;
  interceptionPct: number;
  risk: RiskLevel;
  timeToClosureS: number;
}

const GOAL_HALF_WIDTH_Y = 0.054; // ~7.32m goal width against a 68m-wide pitch, normalized

export function computeShootingLanes(positions: Positions, team: 0 | 1, maxN = 5): ShootingLane[] {
  const goalX = team === 0 ? 1 : 0;
  const results: ShootingLane[] = [];

  for (let i = 1; i < 11; i++) {
    const p = positions[team][i];
    const distanceM = pitchDist(p, { x: goalX, y: 0.5 }) * PITCH_LENGTH_M;
    if (distanceM > 38) continue;

    const nearestDefenderM = nearestOpponentToSegment(positions, team, p.x, p.y, goalX, 0.5);
    const opp = (1 - team) as 0 | 1;
    let blockers = 0;
    for (let d = 0; d < 11; d++) {
      const od = positions[opp][d];
      const dist = ptSegDist(od.x, od.y / ASPECT, p.x, p.y / ASPECT, goalX, 0.5 / ASPECT) * PITCH_LENGTH_M;
      const between = team === 0 ? od.x > p.x : od.x < p.x;
      if (dist < 2 && between) blockers++;
    }

    const dy = Math.abs(0.5 - p.y);
    const angleRad = Math.atan2(GOAL_HALF_WIDTH_Y, Math.max(0.02, Math.hypot(goalX - p.x, dy)));
    const angleDeg = Math.round(angleRad * 2 * (180 / Math.PI) * 10) / 10;

    const confidence = Math.max(0, Math.min(100, Math.round(
      angleDeg * 3.2 - distanceM * 1.1 - blockers * 18 - Math.max(0, 5 - nearestDefenderM) * 8,
    )));
    const interceptionPct = Math.max(0, Math.min(100, 100 - confidence - 5));
    const risk: RiskLevel = confidence >= 55 ? 'Low' : confidence >= 30 ? 'Medium' : 'High';
    const timeToClosureS = Math.round(Math.min(3.5, Math.max(0.2, nearestDefenderM / DEFENDER_CLOSING_SPEED_MPS)) * 10) / 10;

    results.push({ from: i, distanceM, angleDeg, blockers, confidence, interceptionPct, risk, timeToClosureS });
  }

  results.sort((a, b) => b.confidence - a.confidence);
  return maxN ? results.slice(0, maxN) : results;
}

export interface CrossingLane {
  from: number;
  distanceM: number;
  targetsInBox: number;    // teammates already arriving in the box
  defendersInBox: number;
  confidence: number;
  interceptionPct: number;
  risk: RiskLevel;
  timeToClosureS: number;
}

export function computeCrossingLanes(positions: Positions, roles: Roles, team: 0 | 1, maxN = 4): CrossingLane[] {
  const boxX = team === 0 ? 0.86 : 0.14;
  const opp = (1 - team) as 0 | 1;
  const results: CrossingLane[] = [];

  for (let i = 1; i < 11; i++) {
    if (!isWideRole(roles[team][i])) continue;
    const p = positions[team][i];
    const inFinalThird = team === 0 ? p.x > 0.62 : p.x < 0.38;
    if (!inFinalThird) continue;

    const target = { x: boxX, y: 0.5 };
    const distanceM = pitchDist(p, target) * PITCH_LENGTH_M;
    const nearestDefenderM = nearestOpponentToSegment(positions, team, p.x, p.y, target.x, target.y);

    let targetsInBox = 0, defendersInBox = 0;
    for (let k = 1; k < 11; k++) {
      const boxTest = (pt: { x: number }) => (team === 0 ? pt.x > 0.82 : pt.x < 0.18);
      if (k !== i && boxTest(positions[team][k])) targetsInBox++;
    }
    for (let d = 0; d < 11; d++) {
      const boxTest = (pt: { x: number }) => (team === 0 ? pt.x > 0.82 : pt.x < 0.18);
      if (boxTest(positions[opp][d])) defendersInBox++;
    }

    const confidence = Math.max(0, Math.min(100, Math.round(
      70 - distanceM * 1.3 - defendersInBox * 9 + targetsInBox * 8 + Math.min(0, nearestDefenderM - 3) * 4,
    )));
    const interceptionPct = Math.max(0, Math.min(100, 100 - confidence - 5));
    const risk: RiskLevel = confidence >= 55 ? 'Low' : confidence >= 30 ? 'Medium' : 'High';
    const timeToClosureS = Math.round(Math.min(3.5, Math.max(0.2, nearestDefenderM / DEFENDER_CLOSING_SPEED_MPS)) * 10) / 10;

    results.push({ from: i, distanceM, targetsInBox, defendersInBox, confidence, interceptionPct, risk, timeToClosureS });
  }

  results.sort((a, b) => b.confidence - a.confidence);
  return maxN ? results.slice(0, maxN) : results;
}
