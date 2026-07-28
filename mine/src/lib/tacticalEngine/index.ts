// Tactical Geometry Engine — aggregator. Runs every sub-engine for the
// current snapshot in dependency order and returns one typed bundle for the
// UI to render. Individual engines are also exported for callers that only
// need one slice (e.g. a single canvas overlay).
import type { NormPoint } from '../../types/team';
import { pitchDist, type Positions, type Roles } from '../pitchAnalysisCore';
import { nearestPlayerToBall, PITCH_LENGTH_M, type BallCarrier } from './shared';

export * from './lineOfSight';
export * from './zoneSegmentation';
export * from './teamShape';
export * from './pressureMapping';
export * from './numericalSuperiority';
export * from './supportStructure';
export * from './freeMan';
export * from './passingNetwork';
export * from './defensiveCover';
export * from './occupancy';
export * from './spaceNavigation';
export * from './defensiveNavigation';
export * from './movementPrediction';
export * from './transition';
export * from './patternRecognition';
export * from './spatialAwareness';
export * from './decisionQuality';
export * from './cognitiveLoad';
export * from './tacticalMemory';
export * from './recommendation';
export { nearestPlayerToBall };
export type { BallCarrier };

import { computeLineOfSight, computeShootingLanes, computeCrossingLanes } from './lineOfSight';
import { staticZoneGrid, computeDynamicZones } from './zoneSegmentation';
import { computeTeamShape } from './teamShape';
import { computePressureMap } from './pressureMapping';
import { computeNumericalSuperiority } from './numericalSuperiority';
import { computeSupportStructure } from './supportStructure';
import { computeFreeMen } from './freeMan';
import { computePassingNetwork } from './passingNetwork';
import { computeDefensiveCover } from './defensiveCover';
import { computeOccupancy } from './occupancy';
import { computeSpaceNavigation } from './spaceNavigation';
import { computeDefensiveNavigation } from './defensiveNavigation';
import { computeMovementPrediction, projectFuturePositions } from './movementPrediction';
import { computeTransition } from './transition';
import { computeTacticalPatterns } from './patternRecognition';
import { computeSpatialAwareness } from './spatialAwareness';
import { computeDecisionQuality } from './decisionQuality';
import { computeCognitiveLoad } from './cognitiveLoad';
import { computeTacticalRecommendation } from './recommendation';

export function computeTacticalGeometry(positions: Positions, roles: Roles, ball: NormPoint, atkTeam: 0 | 1, manualCarrier?: { team: 0 | 1; idx: number } | null) {
  const defTeam = (1 - atkTeam) as 0 | 1;
  const carrier: BallCarrier = manualCarrier
    ? { team: manualCarrier.team, idx: manualCarrier.idx, distanceM: pitchDist(positions[manualCarrier.team][manualCarrier.idx], ball) * PITCH_LENGTH_M }
    : nearestPlayerToBall(positions, ball);
  const futurePositions5s = projectFuturePositions(positions, roles, ball, atkTeam, '5s');

  return {
    carrier,
    lineOfSight: computeLineOfSight(positions, atkTeam),
    shootingLanes: computeShootingLanes(positions, atkTeam),
    crossingLanes: computeCrossingLanes(positions, roles, atkTeam),
    staticZoneGrid,
    dynamicZones: computeDynamicZones(positions, roles, ball, atkTeam),
    teamShape: computeTeamShape(positions, roles, atkTeam),
    pressureMap: computePressureMap(positions),
    numericalSuperiority: computeNumericalSuperiority(positions, atkTeam),
    supportStructure: computeSupportStructure(positions, roles, atkTeam),
    freeMen: computeFreeMen(positions, atkTeam),
    passingNetwork: computePassingNetwork(positions, atkTeam),
    defensiveCover: computeDefensiveCover(positions, roles, atkTeam, ball),
    occupancy: computeOccupancy(positions, futurePositions5s),
    spaceNavigation: computeSpaceNavigation(positions, roles, atkTeam),
    defensiveNavigation: computeDefensiveNavigation(positions, roles, atkTeam, ball),
    movementPrediction: computeMovementPrediction(positions, roles, ball, atkTeam),
    transition: computeTransition(positions, roles, ball, defTeam),
    patterns: computeTacticalPatterns(positions, roles, atkTeam),
    spatialAwareness: computeSpatialAwareness(positions, roles, ball, atkTeam),
    decisionQuality: computeDecisionQuality(positions, carrier.team, carrier.idx),
    cognitiveLoad: computeCognitiveLoad(positions, carrier.team, carrier.idx),
    recommendation: computeTacticalRecommendation(positions, roles, ball, atkTeam),
  };
}
