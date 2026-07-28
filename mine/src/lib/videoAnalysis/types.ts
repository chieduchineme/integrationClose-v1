import type { NormPoint } from '../../types/team';
import type { Positions } from '../pitchAnalysisCore';
import type { TacticalSnapshot } from '../tacticalEngine/tacticalMemory';

export type PatternOutcome = 'successful' | 'unsuccessful' | 'neutral';
export type PatternType = 'attacking' | 'defensive';

// Reuses the exact TacticalSnapshot shape the Tactical Geometry Engine's
// Tactical Memory Engine already defines, plus the extra tags a digitized
// video moment needs.
export interface DigitizedSnapshot extends TacticalSnapshot {
  videoTimeS: number;
  patternType: PatternType;
  outcome: PatternOutcome;
  formation: string; // one of FORMATION_NAMES, kept for animation/UI display only —
                      // roles are formation-agnostic (see squadMapping.ts's ROLE_SEQUENCE)
}

export interface MatchAnalysis {
  id: string;
  label: string;
  videoFileName: string;
  createdAt: number;
  snapshots: DigitizedSnapshot[];
}

export interface OppositionStore {
  analyses: MatchAnalysis[];
}

export function emptyStore(): OppositionStore {
  return { analyses: [] };
}

export function makeDigitizedSnapshot(params: {
  label: string; positions: Positions; ball: NormPoint; videoTimeS: number;
  patternType: PatternType; outcome: PatternOutcome; formation: string;
}): DigitizedSnapshot {
  return {
    id: `dsnap-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
    label: params.label,
    note: '',
    timestamp: Date.now(),
    positions: [[...params.positions[0]], [...params.positions[1]]],
    ball: { ...params.ball },
    videoTimeS: params.videoTimeS,
    patternType: params.patternType,
    outcome: params.outcome,
    formation: params.formation,
  };
}
