// Classifies one detected episode from a single team's point of view into
// a label a coach reads as a match inference, not a coaching-jargon phase
// name — "Long Shot Conceded" tells you what happened; "Defensive Sequence"
// doesn't. Reuses whatever the last edge in the graph actually was (a shot
// or a turnover) rather than introducing new detection — the events are
// already computed in eventDetection.ts. Every type here is the end result
// of the segment for the team in reference, so it can never read the same
// for both teams on the same episode: if Team A conceded a shot, Team B's
// row for that same episode reads as having taken it. There's deliberately
// no "still in progress"-style label — a video segment always ends with a
// concrete outcome for the possessing side (a shot, or losing/winning the
// ball), even when a hard cut ends it before a shot is struck.
import type { EpisodeGraph } from './tacticalGraph';
import { computeZoneMilestones } from './zoneTracking';

export type SequenceType =
  | 'Long Shot Taken' | 'Long Shot Conceded'
  | '18-yard Shot Taken' | '18-yard Shot Conceded'
  | 'Penalty Box Shot Taken' | 'Penalty Box Shot Conceded'
  | 'Close-range Shot Taken' | 'Close-range Shot Conceded'
  | 'Well-defended Attacking Attempt'
  | 'Possession Conceded by Attacking Team in midfield' | 'Possession Won by Defending Team in midfield';

type ShotBand = 'Close-range' | 'Penalty Box' | '18-yard' | 'Long';

// Bands roughly follow real pitch markings: the six-yard box, the edge of
// the 18-yard (penalty) box, and outside it.
function shotBandFromDistanceM(distM: number): ShotBand {
  if (distM <= 11) return 'Close-range';
  if (distM <= 16.5) return 'Penalty Box';
  if (distM <= 20) return '18-yard';
  return 'Long';
}

function lastConclusiveEdge(graph: EpisodeGraph) {
  for (let i = graph.edges.length - 1; i >= 0; i--) {
    const kind = graph.edges[i].event.kind;
    if (kind === 'shot' || kind === 'interception') return graph.edges[i];
  }
  return null;
}

export function classifySequenceType(graph: EpisodeGraph, forTeam: 0 | 1): SequenceType {
  const isPossessing = forTeam === graph.possessionTeam;
  const edge = lastConclusiveEdge(graph);

  if (edge?.event.kind === 'shot') {
    const match = edge.event.detail.match(/from ([\d.]+)m/);
    const distM = match ? parseFloat(match[1]) : 20;
    const band = shotBandFromDistanceM(distM);
    return isPossessing ? `${band} Shot Taken` : `${band} Shot Conceded`;
  }

  // No shot: either an interception actually resolved it, or a hard cut
  // ended the segment first — either way, no shot came off this possession,
  // and that's the meaningful, symmetric-between-teams fact worth reporting
  // instead of a vague "still in progress" placeholder.
  if (edge?.event.kind === 'interception') {
    // The attack actually reached the attacking third at some point
    // (smoothed over a couple of frames, not one stray ball reading) but
    // still didn't get a shot off before losing it — that's the defense
    // doing its job, not just a stray giveaway in its own half.
    const { reachedAttackingThird } = computeZoneMilestones(graph.nodes, graph.possessionTeam);
    if (reachedAttackingThird) return 'Well-defended Attacking Attempt';
  }
  return isPossessing ? 'Possession Conceded by Attacking Team in midfield' : 'Possession Won by Defending Team in midfield';
}

// A rough color-coding: outcomes clearly good for the possessing team read
// green, outcomes clearly good for the defending team read blue/red.
export function sequenceTypeClass(type: SequenceType): string {
  if (type.endsWith('Taken') || type.startsWith('Possession Won')) return 'atk';
  if (type.endsWith('Conceded') || type.startsWith('Possession Conceded')) return 'def-trans';
  if (type === 'Well-defended Attacking Attempt') return 'def';
  return 'atk-buildup';
}
