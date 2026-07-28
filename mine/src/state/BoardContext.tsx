import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { NormPoint, Team, TeamIndex } from '../types/team';
import { applyFormation } from '../lib/pitchGeometry';

const EMPTY_TEAM: Team = { name: '', bg: '#444', fg: '#fff', formation: '4-3-3', pl: [], subs: [] };

export interface BoardState {
  teams: [Team, Team];
  positions: [NormPoint[], NormPoint[]];
  ball: NormPoint;
  setTeamData: (idx: TeamIndex, team: Team) => void;
  setFormation: (idx: TeamIndex, formation: string) => void;
  setPlayerPosition: (team: TeamIndex, pi: number, pos: NormPoint) => void;
  swapPlayers: (team: TeamIndex, pi: number, pj: number) => void;
  setBall: (pos: NormPoint) => void;
  resetFormation: (idx: TeamIndex) => void;
  resetBoth: () => void;
}

const BoardCtx = createContext<BoardState | null>(null);

export function useBoardState(): BoardState {
  const ctx = useContext(BoardCtx);
  if (!ctx) throw new Error('useBoardState must be used within BoardProvider');
  return ctx;
}

export function BoardProvider({ children }: { children: ReactNode }) {
  const [teams, setTeams] = useState<[Team, Team]>([{ ...EMPTY_TEAM }, { ...EMPTY_TEAM }]);
  const [positions, setPositions] = useState<[NormPoint[], NormPoint[]]>([[], []]);
  const [ball, setBallState] = useState<NormPoint>({ x: 0.5, y: 0.5 });

  const value = useMemo<BoardState>(() => ({
    teams,
    positions,
    ball,
    setTeamData: (idx, team) => {
      setTeams(prev => { const next = [...prev] as [Team, Team]; next[idx] = team; return next; });
      setPositions(prev => { const next = [...prev] as [NormPoint[], NormPoint[]]; next[idx] = applyFormation(idx, team.formation); return next; });
    },
    setFormation: (idx, formation) => {
      setTeams(prev => { const next = [...prev] as [Team, Team]; next[idx] = { ...next[idx], formation }; return next; });
      setPositions(prev => { const next = [...prev] as [NormPoint[], NormPoint[]]; next[idx] = applyFormation(idx, formation); return next; });
    },
    setPlayerPosition: (team, pi, pos) => {
      setPositions(prev => {
        const next = [...prev] as [NormPoint[], NormPoint[]];
        const slots = [...next[team]]; slots[pi] = pos; next[team] = slots;
        return next;
      });
    },
    swapPlayers: (team, pi, pj) => {
      setPositions(prev => {
        const next = [...prev] as [NormPoint[], NormPoint[]];
        const slots = [...next[team]];
        const tmp = slots[pi]; slots[pi] = slots[pj]; slots[pj] = tmp;
        next[team] = slots;
        return next;
      });
    },
    setBall: pos => setBallState(pos),
    resetFormation: idx => {
      setPositions(prev => {
        const next = [...prev] as [NormPoint[], NormPoint[]];
        next[idx] = applyFormation(idx, teams[idx].formation);
        return next;
      });
    },
    resetBoth: () => {
      setPositions([applyFormation(0, teams[0].formation), applyFormation(1, teams[1].formation)]);
      setBallState({ x: 0.5, y: 0.5 });
    },
  }), [teams, positions, ball]);

  return <BoardCtx.Provider value={value}>{children}</BoardCtx.Provider>;
}
