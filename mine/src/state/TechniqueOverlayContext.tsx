import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export interface TechniqueOverlayState {
  open: boolean;
  show: () => void;
  hide: () => void;
}

const TechniqueOverlayCtx = createContext<TechniqueOverlayState | null>(null);

export function useTechniqueOverlay(): TechniqueOverlayState {
  const ctx = useContext(TechniqueOverlayCtx);
  if (!ctx) throw new Error('useTechniqueOverlay must be used within TechniqueOverlayProvider');
  return ctx;
}

export function TechniqueOverlayProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo<TechniqueOverlayState>(() => ({
    open,
    show: () => setOpen(true),
    hide: () => setOpen(false),
  }), [open]);
  return <TechniqueOverlayCtx.Provider value={value}>{children}</TechniqueOverlayCtx.Provider>;
}
