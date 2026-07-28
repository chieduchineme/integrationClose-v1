import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { NormPoint, TeamIndex } from '../types/team';
import type { Positions } from '../lib/pitchAnalysisCore';
import type { TacticalSnapshot } from '../lib/tacticalEngine/tacticalMemory';

export type EngineId =
  | 'lineOfSight' | 'freeMan' | 'passingNetwork'
  | 'spaceNavigation' | 'defensiveNavigation' | 'movementPrediction'
  | 'zoneSegmentation' | 'teamShape' | 'supportStructure' | 'occupancy'
  | 'pressureMapping' | 'numericalSuperiority' | 'defensiveCover' | 'transition'
  | 'patternRecognition' | 'spatialAwareness'
  | 'decisionQuality' | 'cognitiveLoad' | 'tacticalMemory' | 'recommendation';

export interface CarrierRef { team: TeamIndex; idx: number }

export interface TacticalEngineState {
  open: boolean;
  atkTeam: TeamIndex;
  selectedEngine: EngineId;
  manualCarrier: CarrierRef | null;
  history: TacticalSnapshot[];
  setOpen: (open: boolean) => void;
  setAtkTeam: (t: TeamIndex) => void;
  setSelectedEngine: (id: EngineId) => void;
  setManualCarrier: (c: CarrierRef | null) => void;
  saveSnapshot: (label: string, positions: Positions, ball: NormPoint) => void;
  removeSnapshot: (id: string) => void;
  annotateSnapshot: (id: string, note: string) => void;
}

const TacticalEngineCtx = createContext<TacticalEngineState | null>(null);

export function useTacticalEngine(): TacticalEngineState {
  const ctx = useContext(TacticalEngineCtx);
  if (!ctx) throw new Error('useTacticalEngine must be used within TacticalEngineProvider');
  return ctx;
}

export function TacticalEngineProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [atkTeam, setAtkTeam] = useState<TeamIndex>(0);
  const [selectedEngine, setSelectedEngine] = useState<EngineId>('lineOfSight');
  const [manualCarrier, setManualCarrier] = useState<CarrierRef | null>(null);
  const [history, setHistory] = useState<TacticalSnapshot[]>([]);

  const value = useMemo<TacticalEngineState>(() => ({
    open, atkTeam, selectedEngine, manualCarrier, history,
    setOpen, setAtkTeam, setSelectedEngine, setManualCarrier,
    saveSnapshot: (label, positions, ball) => {
      setHistory(prev => [...prev, {
        id: `snap-${Date.now()}-${prev.length}`, label, note: '', timestamp: Date.now(),
        positions: [[...positions[0]], [...positions[1]]], ball: { ...ball },
      }]);
    },
    removeSnapshot: id => setHistory(prev => prev.filter(s => s.id !== id)),
    annotateSnapshot: (id, note) => setHistory(prev => prev.map(s => (s.id === id ? { ...s, note } : s))),
  }), [open, atkTeam, selectedEngine, manualCarrier, history]);

  return <TacticalEngineCtx.Provider value={value}>{children}</TacticalEngineCtx.Provider>;
}
