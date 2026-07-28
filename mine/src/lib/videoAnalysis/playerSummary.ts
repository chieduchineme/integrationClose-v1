// Per-player analysis: Position / Role / Actions / Decisions / Contribution
// — tallied over the episode graph's already-computed nodes and edges, no
// new geometry.
import type { PlayerRole } from '../../types/team';
import { inferPlayerRoles } from './roleInference';
import type { EpisodeGraph } from './tacticalGraph';

export interface PlayerSummary {
  idx: number;
  team: 0 | 1;
  nominalRole: PlayerRole;
  situationalRole: string | null;
  touches: number;
  passesPlayed: number;
  carries: number;
  turnoversWon: number;
  turnoversLost: number;
  contribution: string;
}

export function computePlayerSummaries(graph: EpisodeGraph, roles: [PlayerRole[], PlayerRole[]]): PlayerSummary[] {
  const team = graph.possessionTeam;
  const roleInferences = new Map(inferPlayerRoles(graph, roles).map(r => [r.idx, r]));
  const summaries: PlayerSummary[] = [];

  for (let idx = 0; idx < 11; idx++) {
    const touches = graph.edges.filter(e => (e.event.fromTeam === team && e.event.fromIdx === idx) || (e.event.toTeam === team && e.event.toIdx === idx)).length;
    if (touches === 0) continue;

    const passesPlayed = graph.edges.filter(e => e.event.kind === 'pass' && e.event.fromTeam === team && e.event.fromIdx === idx).length;
    const carries = graph.edges.filter(e => e.event.kind === 'carry' && e.event.fromTeam === team && e.event.fromIdx === idx).length;
    const turnoversWon = graph.edges.filter(e => e.event.kind === 'interception' && e.event.toTeam === team && e.event.toIdx === idx).length;
    const turnoversLost = graph.edges.filter(e => e.event.kind === 'interception' && e.event.fromTeam === team && e.event.fromIdx === idx).length;

    const inferred = roleInferences.get(idx);
    let contribution = 'Involved in the passing sequence.';
    if (passesPlayed >= 2) contribution = 'Kept circulation moving as a frequent passing outlet.';
    if (turnoversWon > 0) contribution = 'Won the ball back to start or continue this episode.';
    if (inferred) contribution = `${inferred.inferredRole} — ${inferred.detail}`;

    summaries.push({
      idx, team, nominalRole: roles[team][idx], situationalRole: inferred?.inferredRole ?? null,
      touches, passesPlayed, carries, turnoversWon, turnoversLost, contribution,
    });
  }

  return summaries.sort((a, b) => b.touches - a.touches);
}
