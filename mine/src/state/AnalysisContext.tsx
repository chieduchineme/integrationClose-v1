import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { TeamIndex } from '../types/team';

export type OverlayLevel = 'off' | 'top3' | 'top5' | 'all';
export type LaneMode = 'off' | 'fwd' | 'all';
export type OnOff = 'off' | 'on';

export interface AnalysisState {
  open: boolean;
  atkTeam: TeamIndex;
  triangles: OverlayLevel;
  lanes: LaneMode;
  overload: OnOff;
  toast: OnOff;
  setOpen: (open: boolean) => void;
  setAtkTeam: (t: TeamIndex) => void;
  setTriangles: (v: OverlayLevel) => void;
  setLanes: (v: LaneMode) => void;
  setOverload: (v: OnOff) => void;
  setToast: (v: OnOff) => void;
}

const AnalysisCtx = createContext<AnalysisState | null>(null);

export function useAnalysisState(): AnalysisState {
  const ctx = useContext(AnalysisCtx);
  if (!ctx) throw new Error('useAnalysisState must be used within AnalysisProvider');
  return ctx;
}

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [atkTeam, setAtkTeam] = useState<TeamIndex>(0);
  const [triangles, setTriangles] = useState<OverlayLevel>('off');
  const [lanes, setLanes] = useState<LaneMode>('off');
  const [overload, setOverload] = useState<OnOff>('off');
  const [toast, setToast] = useState<OnOff>('off');

  const value = useMemo<AnalysisState>(() => ({
    open, atkTeam, triangles, lanes, overload, toast,
    setOpen, setAtkTeam, setTriangles, setLanes, setOverload, setToast,
  }), [open, atkTeam, triangles, lanes, overload, toast]);

  return <AnalysisCtx.Provider value={value}>{children}</AnalysisCtx.Provider>;
}
