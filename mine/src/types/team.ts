// Player role sequence used throughout the app for the fixed 11-slot
// convention: index 0 is always the goalkeeper, 1-10 are outfield slots.
export type PlayerRole =
  | 'GK' | 'RB' | 'CB' | 'LB' | 'DM' | 'CM' | 'RW' | 'ST' | 'LW'
  | 'LCB' | 'RCB' | 'LCM' | 'RCM' | 'LS' | 'RS' | 'LM' | 'RM';

export interface SlotPlayer {
  n: string;   // last name shown on the board
  num: number | string;
  pos: PlayerRole;
}

export interface Team {
  name: string;
  bg: string;
  fg: string;
  formation: string;
  pl: SlotPlayer[];   // 11 starters, index-aligned with pitch position slots
  subs: SlotPlayer[]; // bench
}

export interface NormPoint { x: number; y: number }

export interface PickedTeam {
  id: number;
  name: string;
  logo?: string;
}

export type BoardSide = 'home' | 'away';
export type TeamIndex = 0 | 1;
