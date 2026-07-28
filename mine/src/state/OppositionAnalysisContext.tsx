import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { MatchAnalysis } from '../lib/videoAnalysis/types';
import { loadStore, saveStore, exportStoreAsJSON, importStoreFromJSON } from '../lib/videoAnalysis/store';

export interface OppositionAnalysisState {
  open: boolean;
  analyses: MatchAnalysis[];
  setOpen: (open: boolean) => void;
  addAnalysis: (analysis: MatchAnalysis) => void;
  removeAnalysis: (id: string) => void;
  renameAnalysis: (id: string, label: string) => void;
  exportJSON: () => void;
  importJSON: (file: File) => Promise<void>;
}

const OppositionAnalysisCtx = createContext<OppositionAnalysisState | null>(null);

export function useOppositionAnalysis(): OppositionAnalysisState {
  const ctx = useContext(OppositionAnalysisCtx);
  if (!ctx) throw new Error('useOppositionAnalysis must be used within OppositionAnalysisProvider');
  return ctx;
}

export function OppositionAnalysisProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [analyses, setAnalyses] = useState<MatchAnalysis[]>(() => loadStore().analyses);

  useEffect(() => {
    saveStore({ analyses });
  }, [analyses]);

  const value = useMemo<OppositionAnalysisState>(() => ({
    open, analyses, setOpen,
    addAnalysis: analysis => setAnalyses(prev => [...prev, analysis]),
    removeAnalysis: id => setAnalyses(prev => prev.filter(a => a.id !== id)),
    renameAnalysis: (id, label) => setAnalyses(prev => prev.map(a => (a.id === id ? { ...a, label } : a))),
    exportJSON: () => exportStoreAsJSON({ analyses }),
    importJSON: async file => {
      const imported = await importStoreFromJSON(file);
      setAnalyses(prev => [...prev, ...imported]);
    },
  }), [open, analyses]);

  return <OppositionAnalysisCtx.Provider value={value}>{children}</OppositionAnalysisCtx.Provider>;
}
