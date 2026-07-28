import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export interface PitchExitSegmentsState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const PitchExitSegmentsCtx = createContext<PitchExitSegmentsState | null>(null);

export function usePitchExitSegments(): PitchExitSegmentsState {
  const ctx = useContext(PitchExitSegmentsCtx);
  if (!ctx) throw new Error('usePitchExitSegments must be used within PitchExitSegmentsProvider');
  return ctx;
}

export function PitchExitSegmentsProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo<PitchExitSegmentsState>(() => ({ open, setOpen }), [open]);
  return <PitchExitSegmentsCtx.Provider value={value}>{children}</PitchExitSegmentsCtx.Provider>;
}
