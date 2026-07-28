// Turns one episode's already-computed graph (nodes, typed edges, sequence
// patterns, per-node insights) into a chronological prose breakdown — the
// same underlying signals the per-node Live Insights panel and the
// sequence-pattern detector already produce, stitched into a single
// paragraph per team's perspective instead of shown as isolated stats.
// Deterministic and instant: no LLM call, so it's available the moment
// "Begin Analysis" runs, for every sequence, offline.
import type { PlayerRole } from '../../types/team';
import type { EpisodeGraph, GraphEdge } from './tacticalGraph';
import { detectSequencePatterns } from './sequencePatterns';
import { inferPlayerRoles } from './roleInference';
import { buildPlayerLabeler } from './playerLabeling';

export interface SequenceNarrative {
  narrative: string;
  involvedPlayers: string[]; // resolved labels, in order of first appearance
  durationS: number;
}

export function generateAttackingNarrative(graph: EpisodeGraph, roles: [PlayerRole[], PlayerRole[]]): SequenceNarrative {
  const team = graph.possessionTeam;
  const label = buildPlayerLabeler(graph);
  const seen: string[] = [];
  const mark = (l: string) => { if (!seen.includes(l)) seen.push(l); return l; };

  if (graph.nodes.length === 0) {
    return { narrative: 'No tracked data available for this sequence.', involvedPlayers: [], durationS: 0 };
  }

  const durationS = Math.max(0, graph.nodes[graph.nodes.length - 1].tSec - graph.nodes[0].tSec);
  const patterns = detectSequencePatterns(graph);
  const roleByIdx = new Map(inferPlayerRoles(graph, roles).map(r => [r.idx, r]));
  const teamEdges = graph.edges.filter(e => e.event.fromTeam === team && e.event.kind !== 'none');

  const sentences: string[] = [];

  const opener = teamEdges[0];
  if (opener) {
    const from = mark(label(team, opener.event.fromIdx));
    const roleNote = roleByIdx.get(opener.event.fromIdx);
    sentences.push(
      `In this ${durationS.toFixed(0)}-second sequence, ${from} initiates the move` +
      (roleNote ? `, ${roleNote.detail.charAt(0).toLowerCase()}${roleNote.detail.slice(1).replace(/\.$/, '')}` : '') +
      '.',
    );
  } else {
    sentences.push(`In this ${durationS.toFixed(0)}-second sequence, the team circulates the ball without a clean progressive pass.`);
  }

  for (let i = opener ? 1 : 0; i < teamEdges.length; i++) {
    const e = teamEdges[i];
    const from = mark(label(team, e.event.fromIdx));
    const to = mark(label(team, e.event.toIdx));
    const toRole = roleByIdx.get(e.event.toIdx);
    const roleClause = toRole ? `, ${toRole.inferredRole.toLowerCase()} movement dragging markers out of position` : '';

    if (e.event.kind === 'carry') {
      sentences.push(`${from} carries the ball forward${e.event.pressActive ? ', shrugging off an immediate press' : ' into open space'}.`);
    } else if (e.event.kind === 'cross') {
      sentences.push(`${from} whips a cross in for ${to}${roleClause}.`);
    } else if (e.event.kind === 'shot') {
      sentences.push(`${from} shoots — ${e.event.detail.toLowerCase()}`);
    } else {
      sentences.push(`${from} plays it into ${to}${roleClause}.`);
    }
  }

  // Weave in detected multi-frame patterns as connective tactical detail.
  const thirdMan = patterns.find(p => p.label === 'Third-man run');
  if (thirdMan) sentences.push(`The combination creates a third-man running pattern — ${thirdMan.detail.toLowerCase()}`);
  const overload = patterns.find(p => p.label === 'Wide overload' || p.label === 'Numerical superiority');
  if (overload) sentences.push(`${overload.label} sustained through the move — ${overload.detail.toLowerCase()}`);
  const halfSpace = patterns.find(p => p.label === 'Half-space occupation');
  if (halfSpace) sentences.push(halfSpace.detail);
  const switchOfPlay = patterns.find(p => p.label === 'Switch of play');
  if (switchOfPlay) sentences.push(`${switchOfPlay.detail} shifting the point of attack and stretching the defensive shape.`);

  const lastNode = graph.nodes[graph.nodes.length - 1];
  const creation = lastNode.insights.chanceNarrative.creation[0];
  if (creation) sentences.push(creation);

  return { narrative: sentences.join(' '), involvedPlayers: seen, durationS };
}

export function generateDefensiveNarrative(graph: EpisodeGraph, roles: [PlayerRole[], PlayerRole[]]): SequenceNarrative {
  const atkTeam = graph.possessionTeam;
  const defTeam = (1 - atkTeam) as 0 | 1;
  const label = buildPlayerLabeler(graph);
  const seen: string[] = [];
  const mark = (l: string) => { if (!seen.includes(l)) seen.push(l); return l; };

  if (graph.nodes.length === 0) {
    return { narrative: 'No tracked data available for this sequence.', involvedPlayers: [], durationS: 0 };
  }

  const durationS = Math.max(0, graph.nodes[graph.nodes.length - 1].tSec - graph.nodes[0].tSec);
  const lastNode = graph.nodes[graph.nodes.length - 1];
  const approach = lastNode.insights.defensiveApproach;

  const sentences: string[] = [];
  sentences.push(`Out of possession for this ${durationS.toFixed(0)}-second spell, the defending line holds a ${approach.approach.toLowerCase()}, sitting ${approach.backLineHeightPct}% up the pitch.`);

  const pressEvents = graph.edges.filter((e: GraphEdge) => e.event.pressActive && e.event.fromTeam === atkTeam);
  if (pressEvents.length > 0) {
    sentences.push(`The press forces ${pressEvents.length} pressured touch(es) from the ball carrier during the sequence.`);
  }

  const winsBack = graph.edges.filter(e => e.event.kind === 'interception' && e.event.toTeam === defTeam);
  winsBack.forEach(w => {
    const who = mark(label(defTeam, w.event.toIdx));
    sentences.push(`${who} steps in to win the ball back${w.event.pressActive ? ' under sustained pressure' : ''}.`);
  });

  for (const failure of lastNode.insights.chanceNarrative.defensiveFailure) {
    sentences.push(failure);
  }

  return { narrative: sentences.join(' '), involvedPlayers: seen, durationS };
}
