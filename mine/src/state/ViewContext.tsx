import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type ViewName = 'landing' | 'board';
export type DrawerEntry = 'positional' | 'ai' | 'tactical';

export interface ViewState {
  view: ViewName;
  drawerOpen: boolean;
  pendingEntry: DrawerEntry | null;
  teamsReady: boolean;
  activeBoardPanel: DrawerEntry | null; // which panel to auto-open once the board renders
  openDrawer: (entry: DrawerEntry) => void;
  closeDrawer: () => void;
  enterBoard: (entry: DrawerEntry | null) => void;
  backToLanding: () => void;
  setTeamsReady: (ready: boolean) => void;
  consumeActivePanel: () => void;
}

const ViewCtx = createContext<ViewState | null>(null);

export function useViewState(): ViewState {
  const ctx = useContext(ViewCtx);
  if (!ctx) throw new Error('useViewState must be used within ViewProvider');
  return ctx;
}

export function ViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<ViewName>('landing');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingEntry, setPendingEntry] = useState<DrawerEntry | null>(null);
  const [teamsReady, setTeamsReady] = useState(false);
  const [activeBoardPanel, setActiveBoardPanel] = useState<DrawerEntry | null>(null);

  const value = useMemo<ViewState>(() => ({
    view, drawerOpen, pendingEntry, teamsReady, activeBoardPanel,
    openDrawer: entry => { setPendingEntry(entry); setDrawerOpen(true); },
    closeDrawer: () => setDrawerOpen(false),
    enterBoard: entry => {
      setDrawerOpen(false);
      setView('board');
      setActiveBoardPanel(entry);
    },
    backToLanding: () => setView('landing'),
    setTeamsReady,
    consumeActivePanel: () => setActiveBoardPanel(null),
  }), [view, drawerOpen, pendingEntry, teamsReady, activeBoardPanel]);

  return <ViewCtx.Provider value={value}>{children}</ViewCtx.Provider>;
}
