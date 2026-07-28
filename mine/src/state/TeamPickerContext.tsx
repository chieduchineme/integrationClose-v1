import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { BoardSide, PickedTeam, TeamIndex } from '../types/team';
import type { ApiTeam } from '../types/football';
import { getSquad } from '../lib/leagueCache';
import { colorFor, mapSquadToTeam } from '../lib/squadMapping';
import { useBoardState } from './BoardContext';
import { useViewState, type DrawerEntry } from './ViewContext';

export interface TeamPickerState {
  picked: { home: PickedTeam | null; away: PickedTeam | null };
  loadingSide: BoardSide | null;
  error: string | null;
  selectTeam: (side: BoardSide, team: ApiTeam) => Promise<void>;
  changeTeam: (side: BoardSide) => void;
  requestEntry: (entry: DrawerEntry) => void;
  continueToBoard: () => void;
}

const TeamPickerCtx = createContext<TeamPickerState | null>(null);

export function useTeamPicker(): TeamPickerState {
  const ctx = useContext(TeamPickerCtx);
  if (!ctx) throw new Error('useTeamPicker must be used within TeamPickerProvider');
  return ctx;
}

const sideToIndex = (side: BoardSide): TeamIndex => (side === 'home' ? 0 : 1);

export function TeamPickerProvider({ children }: { children: ReactNode }) {
  const board = useBoardState();
  const view = useViewState();
  const [picked, setPicked] = useState<{ home: PickedTeam | null; away: PickedTeam | null }>({ home: null, away: null });
  const [loadingSide, setLoadingSide] = useState<BoardSide | null>(null);
  const [error, setError] = useState<string | null>(null);

  const value = useMemo<TeamPickerState>(() => ({
    picked, loadingSide, error,
    selectTeam: async (side, team) => {
      setPicked(prev => ({ ...prev, [side]: { id: team.id, name: team.name, logo: team.logo } }));
      setLoadingSide(side); setError(null);
      try {
        const players = await getSquad(team.id);
        const idx = sideToIndex(side);
        const otherBg = board.teams[1 - idx as TeamIndex]?.name ? board.teams[1 - idx as TeamIndex].bg : null;
        const colors = colorFor(team.id, otherBg);
        board.setTeamData(idx, mapSquadToTeam(team, players, colors));
      } catch (err) {
        setError(`Failed to load ${team.name} squad: ${(err as Error).message}`);
      } finally {
        setLoadingSide(null);
      }
    },
    changeTeam: side => {
      setPicked(prev => ({ ...prev, [side]: null }));
      view.setTeamsReady(false);
    },
    requestEntry: entry => {
      if (picked.home && picked.away) view.enterBoard(entry);
      else view.openDrawer(entry);
    },
    continueToBoard: () => {
      view.enterBoard(view.pendingEntry);
      view.setTeamsReady(true);
    },
  }), [picked, loadingSide, error, board, view]);

  return <TeamPickerCtx.Provider value={value}>{children}</TeamPickerCtx.Provider>;
}
