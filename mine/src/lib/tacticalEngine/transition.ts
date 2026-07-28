// Transition Engine: this board has no possession-change event, so this
// runs on demand as "if the ball changed hands right now" — counterattack
// routes for the team that would gain it, counterpress candidates and a
// safe-recycling option for the team that would lose it.
import type { NormPoint } from '../../types/team';
import { pitchDist, type Positions, type Roles } from '../pitchAnalysisCore';
import { PITCH_LENGTH_M, DEFENDER_CLOSING_SPEED_MPS } from './shared';
import { computeLineOfSight, type PassingOption } from './lineOfSight';
import { computeDefensiveCover } from './defensiveCover';

export interface CounterpressCandidate { idx: number; distanceM: number; arrivalS: number }

export interface TransitionResult {
  newAtkTeam: 0 | 1;
  counterattackRoutes: PassingOption[];
  counterpressCandidates: CounterpressCandidate[];
  recoveryShapeScorePct: number;
  safePass: PassingOption | null;
  emergencyClearanceRecommended: boolean;
}

const COUNTERPRESS_WINDOW_S = 2.2;

export function computeTransition(positions: Positions, roles: Roles, ball: NormPoint, newAtkTeam: 0 | 1): TransitionResult {
  const losingTeam = (1 - newAtkTeam) as 0 | 1;

  const allLanes = computeLineOfSight(positions, newAtkTeam, 0);
  const counterattackRoutes = allLanes
    .filter(l => (l.kind === 'Progressive' || l.kind === 'Through-ball') && l.clear)
    .slice(0, 5);

  const counterpressCandidates: CounterpressCandidate[] = [];
  for (let i = 1; i < 11; i++) {
    const distanceM = pitchDist(positions[losingTeam][i], ball) * PITCH_LENGTH_M;
    const arrivalS = Math.round((distanceM / DEFENDER_CLOSING_SPEED_MPS) * 10) / 10;
    if (arrivalS <= COUNTERPRESS_WINDOW_S) counterpressCandidates.push({ idx: i, distanceM: Math.round(distanceM * 10) / 10, arrivalS });
  }
  counterpressCandidates.sort((a, b) => a.arrivalS - b.arrivalS);

  const cover = computeDefensiveCover(positions, roles, newAtkTeam, ball);
  let behindBall = 0;
  for (let i = 1; i < 11; i++) {
    const p = positions[losingTeam][i];
    const behind = losingTeam === 0 ? p.x < ball.x : p.x > ball.x;
    if (behind) behindBall++;
  }
  const recoveryShapeScorePct = Math.round((behindBall / 10) * 60 + (cover.chainBroken ? 0 : 40));

  const safePass = allLanes.filter(l => l.kind === 'Backward recycle' || l.kind === 'Lateral').sort((a, b) => b.confidence - a.confidence)[0] ?? null;

  let nearestPressureM = Infinity;
  for (let i = 1; i < 11; i++) nearestPressureM = Math.min(nearestPressureM, pitchDist(positions[losingTeam][i], ball) * PITCH_LENGTH_M);
  const emergencyClearanceRecommended = nearestPressureM < 4 && (!safePass || safePass.confidence < 45);

  return { newAtkTeam, counterattackRoutes, counterpressCandidates, recoveryShapeScorePct, safePass, emergencyClearanceRecommended };
}
