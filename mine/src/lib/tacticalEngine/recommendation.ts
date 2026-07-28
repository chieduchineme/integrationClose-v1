// Tactical Recommendation Engine: the reasoning-layer capstone. Answers the
// spec's coaching questions by ranking/arg-maxing over everything the other
// 19 engines already computed — no new geometry here.
import type { NormPoint } from '../../types/team';
import type { Positions, Roles } from '../pitchAnalysisCore';
import { computeLineOfSight, type PassingOption } from './lineOfSight';
import { computeFreeMen, type FreeManReading } from './freeMan';
import { computeDefensiveCover } from './defensiveCover';
import { computeNumericalSuperiority, type ZoneSuperiority } from './numericalSuperiority';
import { computePassingNetwork } from './passingNetwork';
import { computeTeamShape } from './teamShape';
import { computeSpatialAwareness } from './spatialAwareness';

export interface TacticalRecommendation {
  mostValuableLane: PassingOption | null;
  bestProgressiveAction: PassingOption | null;
  defenderWhoShouldPress: number | null;
  freeMan: FreeManReading | null;
  zoneToOverload: ZoneSuperiority | null;
  sideToSwitch: PassingOption | null;
  bestOffBallValueIdx: number | null;
  structuralImprovement: string;
}

export function computeTacticalRecommendation(positions: Positions, roles: Roles, ball: NormPoint, atkTeam: 0 | 1): TacticalRecommendation {
  const lanes = computeLineOfSight(positions, atkTeam, 0);
  const mostValuableLane = [...lanes].sort((a, b) => b.score - a.score)[0] ?? null;
  const bestProgressiveAction = lanes
    .filter(l => (l.kind === 'Progressive' || l.kind === 'Through-ball') && l.clear)
    .sort((a, b) => b.confidence - a.confidence)[0] ?? null;

  const cover = computeDefensiveCover(positions, roles, atkTeam, ball);
  const defenderWhoShouldPress = cover.pressingDefenderIdx;

  const freeMenList = computeFreeMen(positions, atkTeam);
  const rank: Record<string, number> = { Dangerous: 4, Useful: 3, Usable: 2, Free: 1, Marked: 0 };
  const freeMan = [...freeMenList].sort((a, b) => rank[b.status] - rank[a.status])[0] ?? null;

  const zones = computeNumericalSuperiority(positions, atkTeam);
  const zoneToOverload = [...zones].filter(z => z.kind === 'Underload').sort((a, b) => (a.atkCount - a.defCount) - (b.atkCount - b.defCount))[0] ?? null;

  const network = computePassingNetwork(positions, atkTeam);
  const sideToSwitch = [...network.switchOpportunities].sort((a, b) => b.confidence - a.confidence)[0] ?? null;

  const awareness = computeSpatialAwareness(positions, roles, ball, atkTeam);
  const bestOffBallValueIdx = [...awareness.players].sort((a, b) =>
    (b.chanceCreationPct + b.spaceCreationPct) - (a.chanceCreationPct + a.spaceCreationPct))[0]?.idx ?? null;

  const shape = computeTeamShape(positions, roles, atkTeam);

  return {
    mostValuableLane, bestProgressiveAction, defenderWhoShouldPress, freeMan,
    zoneToOverload, sideToSwitch, bestOffBallValueIdx,
    structuralImprovement: shape.recommendation,
  };
}
