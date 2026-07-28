// Defensive Cover Engine: for the defending side — who's shadowing which
// attacker, who covers second and third if the first defender is beaten,
// who the balance/rest-defense player is, and whether the back line's
// recovery runs and spacing hold together.
import type { NormPoint } from '../../types/team';
import { ptSegDist, pitchDist, type Positions, type Roles } from '../pitchAnalysisCore';
import { ASPECT } from '../pitchGeometry';
import { PITCH_LENGTH_M, isCentreBackRole } from './shared';

export interface CoverShadow { defenderIdx: number; shadowedAttackers: number[] }
export interface RecoveryPath { defenderIdx: number; open: boolean; nearestBlockerM: number }

export interface DefensiveCoverResult {
  shadows: CoverShadow[];
  pressingDefenderIdx: number | null;
  secondDefenderIdx: number | null;
  thirdDefenderIdx: number | null;
  balancePlayerIdx: number | null;
  recoveryPaths: RecoveryPath[];
  chainIntegrityM: number; // largest gap between consecutive back-line defenders
  chainBroken: boolean;
}

const SHADOW_THRESHOLD = 0.045;
const CHAIN_GAP_BROKEN_M = 15;

export function computeDefensiveCover(positions: Positions, roles: Roles, atkTeam: 0 | 1, ball: NormPoint): DefensiveCoverResult {
  const defTeam = (1 - atkTeam) as 0 | 1;

  const shadows: CoverShadow[] = [];
  for (let d = 1; d < 11; d++) {
    const dp = positions[defTeam][d];
    const shadowedAttackers: number[] = [];
    for (let a = 1; a < 11; a++) {
      const ap = positions[atkTeam][a];
      const dist = ptSegDist(dp.x, dp.y / ASPECT, ball.x, ball.y / ASPECT, ap.x, ap.y / ASPECT);
      if (dist < SHADOW_THRESHOLD) shadowedAttackers.push(a);
    }
    if (shadowedAttackers.length) shadows.push({ defenderIdx: d, shadowedAttackers });
  }

  const byBallDist = Array.from({ length: 10 }, (_, k) => k + 1)
    .map(d => ({ d, dist: pitchDist(positions[defTeam][d], ball) }))
    .sort((a, b) => a.dist - b.dist);
  const pressingDefenderIdx = byBallDist[0]?.d ?? null;
  const secondDefenderIdx = byBallDist[1]?.d ?? null;
  const thirdDefenderIdx = byBallDist[2]?.d ?? null;

  let balancePlayerIdx: number | null = null;
  let deepestProgress = Infinity;
  for (let d = 1; d < 11; d++) {
    const p = positions[defTeam][d];
    const progress = defTeam === 0 ? p.x : 1 - p.x;
    if (progress < deepestProgress) { deepestProgress = progress; balancePlayerIdx = d; }
  }

  const recoveryPaths: RecoveryPath[] = [];
  const ownGoal: NormPoint = { x: defTeam === 0 ? 0 : 1, y: 0.5 };
  for (let d = 1; d < 11; d++) {
    const dp = positions[defTeam][d];
    let nearestBlockerM = Infinity;
    for (let a = 1; a < 11; a++) {
      const ap = positions[atkTeam][a];
      const dist = ptSegDist(ap.x, ap.y / ASPECT, dp.x, dp.y / ASPECT, ownGoal.x, ownGoal.y / ASPECT) * PITCH_LENGTH_M;
      if (dist < nearestBlockerM) nearestBlockerM = dist;
    }
    recoveryPaths.push({ defenderIdx: d, open: nearestBlockerM > 3, nearestBlockerM: Math.round(nearestBlockerM * 10) / 10 });
  }

  const backLine = Array.from({ length: 10 }, (_, k) => k + 1)
    .filter(i => isCentreBackRole(roles[defTeam][i]) || roles[defTeam][i] === 'RB' || roles[defTeam][i] === 'LB')
    .map(i => positions[defTeam][i].y)
    .sort((a, b) => a - b);
  let chainIntegrityM = 0;
  for (let i = 1; i < backLine.length; i++) chainIntegrityM = Math.max(chainIntegrityM, (backLine[i] - backLine[i - 1]) * 68);
  chainIntegrityM = Math.round(chainIntegrityM * 10) / 10;

  return {
    shadows, pressingDefenderIdx, secondDefenderIdx, thirdDefenderIdx, balancePlayerIdx,
    recoveryPaths, chainIntegrityM, chainBroken: chainIntegrityM > CHAIN_GAP_BROKEN_M,
  };
}
