export interface League {
  id: number;
  name: string;
  country: string;
  type: 'league' | 'national';
  logo: string;
  season: number | null;
}

export interface ApiTeam {
  id: number;
  name: string;
  logo?: string;
  country?: string;
  national?: boolean;
}

export interface ApiSquadPlayer {
  id: number;
  name: string;
  number: number | null;
  position: string; // 'GK' | 'DF' | 'MF' | 'FW' (or raw api-football label)
  photo?: string;
}

export interface UsageStatus {
  used: number;
  limit: number;
  remaining: number;
}
