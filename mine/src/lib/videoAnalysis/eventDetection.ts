// Step 8: classifies the transition between two consecutive trajectory
// samples into a typed event — the edges of the tactical snapshot graph.
import { pitchDist } from '../pitchAnalysisCore';
import { nearestPlayerToBall, isWideRole } from '../tacticalEngine/shared';
import { computePressureField } from '../tacticalEngine/pressureMapping';
import type { TrajectorySample } from './possessionDetection';
import type { NormPoint, PlayerRole } from '../../types/team';
import { SHOT_DISTANCE_M, SHOT_GOAL_Y_HALF_WIDTH } from './shotGeometry';

export type EventKind = 'pass' | 'carry' | 'interception' | 'cross' | 'shot' | 'none';

export interface GraphEdgeEvent {
  kind: EventKind;
  fromTeam: 0 | 1;
  fromIdx: number;
  toTeam: 0 | 1;
  toIdx: number;
  pressActive: boolean; // nearest opponent closed distance meaningfully during this transition
  detail: string;
}

const PITCH_LENGTH_M = 105;
const CARRY_MIN_M = 3;

function shotDistanceM(ball: NormPoint, goalX: number): number {
  return pitchDist(ball, { x: goalX, y: 0.5 }) * PITCH_LENGTH_M;
}

function isShotPosition(ball: NormPoint, goalX: number): boolean {
  return shotDistanceM(ball, goalX) < SHOT_DISTANCE_M && Math.abs(ball.y - 0.5) < SHOT_GOAL_Y_HALF_WIDTH;
}

export function classifyEvent(a: TrajectorySample, b: TrajectorySample, roles: [PlayerRole[], PlayerRole[]]): GraphEdgeEvent | null {
  if (!a.ball || !b.ball) return null;
  const carrierA = nearestPlayerToBall(a.positions, a.ball);
  const carrierB = nearestPlayerToBall(b.positions, b.ball);

  const pressureBefore = computePressureField(a.positions, carrierA.team, carrierA.idx);
  const pressureAfter = computePressureField(b.positions, carrierB.team, carrierB.idx);
  const pressActive = carrierA.team === carrierB.team && pressureAfter.intensity - pressureBefore.intensity > 15;

  // Checked before the turnover test below: a shot toward goal frequently
  // ends up nearest the opposing keeper, which would otherwise misclassify
  // as an interception. Judged by carrierA's attacking direction, since
  // they're the one who struck it. Checks both samples — at ~350ms between
  // samples the single frame closest to goal is easy to miss outright, and
  // ball detection commonly drops out right as it crosses into the box.
  const goalX = carrierA.team === 0 ? 1 : 0;
  if (isShotPosition(b.ball, goalX) || isShotPosition(a.ball, goalX)) {
    const distToGoalM = shotDistanceM(b.ball, goalX);
    return {
      kind: 'shot', fromTeam: carrierA.team, fromIdx: carrierA.idx, toTeam: carrierB.team, toIdx: carrierB.idx,
      pressActive, detail: `Effort on goal from ${distToGoalM.toFixed(1)}m.`,
    };
  }

  if (carrierA.team !== carrierB.team) {
    return {
      kind: 'interception', fromTeam: carrierA.team, fromIdx: carrierA.idx, toTeam: carrierB.team, toIdx: carrierB.idx,
      pressActive, detail: `Possession won by team ${carrierB.team + 1} — turnover.`,
    };
  }

  if (carrierA.idx === carrierB.idx) {
    const distM = pitchDist(a.ball, b.ball) * PITCH_LENGTH_M;
    if (distM < CARRY_MIN_M) return null; // stationary — no meaningful event
    return {
      kind: 'carry', fromTeam: carrierA.team, fromIdx: carrierA.idx, toTeam: carrierB.team, toIdx: carrierB.idx,
      pressActive, detail: `Ball carried ${distM.toFixed(1)}m.`,
    };
  }

  const fromWide = isWideRole(roles[carrierA.team][carrierA.idx]);
  const enteredBox = carrierB.team === 0 ? b.ball.x > 0.82 : b.ball.x < 0.18;
  const kind: EventKind = fromWide && enteredBox ? 'cross' : 'pass';
  return {
    kind, fromTeam: carrierA.team, fromIdx: carrierA.idx, toTeam: carrierB.team, toIdx: carrierB.idx,
    pressActive, detail: `${kind === 'cross' ? 'Cross' : 'Pass'} from #${carrierA.idx} to #${carrierB.idx}.`,
  };
}
