// Thin in-memory memoization over the (already server-cached) football API
// calls, so re-opening the drawer or picking the same league twice in one
// session never re-fetches. Mirrors the vanilla team-picker.js caches.
import { fetchLeagues, fetchLeagueTeams, searchTeams, fetchSquad } from './footballApi';
import type { League, ApiTeam, ApiSquadPlayer } from '../types/football';

let leaguesPromise: Promise<League[]> | null = null;
const leagueTeamsCache = new Map<number, Promise<ApiTeam[]>>();
const squadCache = new Map<number, Promise<ApiSquadPlayer[]>>();

export function getLeagues(): Promise<League[]> {
  if (!leaguesPromise) leaguesPromise = fetchLeagues().then(d => d.leagues);
  return leaguesPromise;
}

export function getLeagueTeams(leagueId: number): Promise<ApiTeam[]> {
  let p = leagueTeamsCache.get(leagueId);
  if (!p) { p = fetchLeagueTeams(leagueId).then(d => d.teams); leagueTeamsCache.set(leagueId, p); }
  return p;
}

export function searchTeamsCached(query: string): Promise<ApiTeam[]> {
  // Search results aren't memoized (query space is unbounded); the backend
  // already caches identical queries for 24h, so this stays cheap.
  return searchTeams(query).then(d => d.teams);
}

export function getSquad(teamId: number): Promise<ApiSquadPlayer[]> {
  let p = squadCache.get(teamId);
  if (!p) { p = fetchSquad(teamId).then(d => d.players); squadCache.set(teamId, p); }
  return p;
}
