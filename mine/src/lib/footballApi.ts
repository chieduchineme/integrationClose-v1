import { API_BASE } from './apiBase';
import type { League, ApiTeam, ApiSquadPlayer, UsageStatus } from '../types/football';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(API_BASE + path);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body.slice(0, 150)}`);
  }
  return res.json();
}

export function fetchLeagues(): Promise<{ leagues: League[] }> {
  return getJson('/api/football/leagues');
}

export function fetchLeagueTeams(leagueId: number): Promise<{ season: number; teams: ApiTeam[] }> {
  return getJson(`/api/football/leagues/${leagueId}/teams`);
}

export function searchTeams(query: string): Promise<{ teams: ApiTeam[] }> {
  return getJson(`/api/football/teams/search?q=${encodeURIComponent(query)}`);
}

export function fetchSquad(teamId: number): Promise<{ team: ApiTeam | null; players: ApiSquadPlayer[] }> {
  return getJson(`/api/football/teams/${teamId}/squad`);
}

export function fetchUsage(): Promise<UsageStatus> {
  return getJson('/api/football/usage');
}
