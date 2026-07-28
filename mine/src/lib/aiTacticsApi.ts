import { API_BASE } from './apiBase';
import type { NormPoint, Team, TeamIndex } from '../types/team';
import type { TacticPattern } from '../types/pattern';

// Board player-index order (per Team.pl) is GK,RB,CB,CB,LB,DM,CM,CM,RW,ST,LW.
// The animation engine (attacking/defensive pattern data) uses ATK_LBL/DEF_LBL
// order GK,LB,LCB,RCB,RB,DM,LCM,RCM,LW,ST,RW instead. This remaps between them;
// it is its own inverse (two disjoint swaps: 1<->4, 8<->10) so the same array
// works both ways.
export const BOARD_TO_PATTERN_ORDER = [0, 4, 2, 3, 1, 5, 6, 7, 10, 9, 8];

export interface AiSnapshot {
  atk: [number, number][];
  def: [number, number][];
  ball: [number, number];
  atk_formation: string;
  def_formation: string;
  atk_team_name: string;
  def_team_name: string;
}

export function getSnapshotForAI(teams: [Team, Team], positions: [NormPoint[], NormPoint[]], ball: NormPoint, atkTeam: TeamIndex): AiSnapshot {
  const defTeam = (1 - atkTeam) as TeamIndex;
  return {
    atk: BOARD_TO_PATTERN_ORDER.map(i => [positions[atkTeam][i].x, positions[atkTeam][i].y]),
    def: BOARD_TO_PATTERN_ORDER.map(i => [positions[defTeam][i].x, positions[defTeam][i].y]),
    ball: [ball.x, ball.y],
    atk_formation: teams[atkTeam].formation,
    def_formation: teams[defTeam].formation,
    atk_team_name: teams[atkTeam].name,
    def_team_name: teams[defTeam].name,
  };
}

export async function askAiTactics(question: string, snapshot: AiSnapshot): Promise<TacticPattern> {
  const res = await fetch(API_BASE + '/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, ...snapshot }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

export interface SequenceAnalysisPayload {
  question: string;
  possession_team_name: string;
  atk_formation: string;
  def_formation: string;
  phase: string;
  nodes: { t: number; phase: string; summary: string }[];
  events: string[];
  sequence_patterns: string[];
  triggers: string[];
  player_summaries: string[];
}

export async function analyzeSequence(payload: SequenceAnalysisPayload): Promise<string> {
  const res = await fetch(API_BASE + '/api/analyze-sequence', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.answer;
}

// Sends the actual captured frame images straight to a vision-capable
// Ollama model with a plain question and returns its answer completely
// unprocessed — no client-side rewriting, the report is exactly what the
// model said.
export async function analyzeSequenceImages(images: string[], question: string): Promise<string> {
  const res = await fetch(API_BASE + '/api/analyze-sequence-images', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, images }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.answer;
}

export interface MatchTacticsPayload {
  question: string;
  team_a_name: string;
  team_b_name: string;
  sequence_summaries: string[];
}

// Reasons over every sequence detected across the whole video (already
// classified into match inferences like "Long Shot Taken" by the frontend
// pipeline) to answer one of four brief coaching angles, rather than one
// sequence at a time.
export async function analyzeMatchTactics(payload: MatchTacticsPayload): Promise<string> {
  const res = await fetch(API_BASE + '/api/analyze-match-tactics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.answer;
}

export interface IdentifiedTeams {
  teamAName: string;
  teamBName: string;
  teamAShirtColor: string;
  teamAShortsColor: string;
  teamBShirtColor: string;
  teamBShortsColor: string;
}

// Reads the broadcast's team-name/abbreviation/crest overlay (usually a
// scoreboard graphic in a top corner, sometimes only shown briefly) off a
// handful of early frames, or estimates the name from the crest/kit colors
// if no legible name is present, plus each team's actual shirt/shorts
// colors as worn on the pitch. Falls back to sane defaults itself if
// nothing at all could be determined, so callers can always use the result.
export async function identifyTeams(images: string[]): Promise<IdentifiedTeams> {
  const res = await fetch(API_BASE + '/api/identify-teams', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ images }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  return {
    teamAName: data.team_a_name,
    teamBName: data.team_b_name,
    teamAShirtColor: data.team_a_shirt_color,
    teamAShortsColor: data.team_a_shorts_color,
    teamBShirtColor: data.team_b_shirt_color,
    teamBShortsColor: data.team_b_shorts_color,
  };
}
