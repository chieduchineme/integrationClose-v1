import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { TacticPattern } from '../types/pattern';

export interface PatternPlayerState {
  open: boolean;
  patterns: TacticPattern[];
  caption: string;
  openWithPatterns: (patterns: TacticPattern[], caption: string) => void;
  close: () => void;
}

const PatternPlayerCtx = createContext<PatternPlayerState | null>(null);

export function usePatternPlayer(): PatternPlayerState {
  const ctx = useContext(PatternPlayerCtx);
  if (!ctx) throw new Error('usePatternPlayer must be used within PatternPlayerProvider');
  return ctx;
}

export function PatternPlayerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [patterns, setPatterns] = useState<TacticPattern[]>([]);
  const [caption, setCaption] = useState('');

  const value = useMemo<PatternPlayerState>(() => ({
    open, patterns, caption,
    openWithPatterns: (p, c) => { setPatterns(p); setCaption(c); setOpen(true); },
    close: () => setOpen(false),
  }), [open, patterns, caption]);

  return <PatternPlayerCtx.Provider value={value}>{children}</PatternPlayerCtx.Provider>;
}
