// Tactical Memory Engine: the pure half lives here (the snapshot type and a
// comparison function); the actual save/restore/annotate stack is real
// React state in TacticalEngineContext since it's board history, not a
// function of a single snapshot.
import type { NormPoint } from '../../types/team';
import type { Positions, Roles } from '../pitchAnalysisCore';
import { computeTeamShape } from './teamShape';

export interface TacticalSnapshot {
  id: string;
  label: string;
  note: string;
  timestamp: number;
  positions: Positions;
  ball: NormPoint;
}

export interface SnapshotComparison {
  structureRatingDelta: number;
  widthDeltaM: number;
  depthDeltaM: number;
  compactnessDeltaM: number;
}

export function compareSnapshots(a: TacticalSnapshot, b: TacticalSnapshot, roles: Roles, atkTeam: 0 | 1): SnapshotComparison {
  const shapeA = computeTeamShape(a.positions, roles, atkTeam);
  const shapeB = computeTeamShape(b.positions, roles, atkTeam);
  return {
    structureRatingDelta: shapeB.structureRating - shapeA.structureRating,
    widthDeltaM: shapeB.widthM - shapeA.widthM,
    depthDeltaM: shapeB.depthM - shapeA.depthM,
    compactnessDeltaM: shapeB.compactnessM - shapeA.compactnessM,
  };
}
