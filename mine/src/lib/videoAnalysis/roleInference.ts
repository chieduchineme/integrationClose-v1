// Detects situational role from how a player actually moved across the
// episode, not their nominal formation slot — an inverted fullback still
// shows up as "RB" in the position array, but their trajectory (wide ->
// central) is what actually identifies the role being played.
import type { PlayerRole } from '../../types/team';
import { laneOf } from '../tacticalEngine/shared';
import type { EpisodeGraph } from './tacticalGraph';

export interface RoleInference { idx: number; nominalRole: PlayerRole; inferredRole: string; detail: string }

const WIDE_LANES = new Set(['Left wing', 'Right wing']);
const HALF_SPACE_LANES = new Set(['Left half-space', 'Right half-space']);

export function inferPlayerRoles(graph: EpisodeGraph, roles: [PlayerRole[], PlayerRole[]]): RoleInference[] {
  const team = graph.possessionTeam;
  const results: RoleInference[] = [];
  if (graph.nodes.length < 2) return results;

  const first = graph.nodes[0], last = graph.nodes[graph.nodes.length - 1];

  for (let idx = 1; idx < 11; idx++) {
    const role = roles[team][idx];
    const startLane = laneOf(first.moment.positions[team][idx].y).name;
    const endLane = laneOf(last.moment.positions[team][idx].y).name;
    const progressStart = team === 0 ? first.moment.positions[team][idx].x : 1 - first.moment.positions[team][idx].x;
    const progressEnd = team === 0 ? last.moment.positions[team][idx].x : 1 - last.moment.positions[team][idx].x;
    const receivedPasses = graph.edges.filter(e => e.event.toTeam === team && e.event.toIdx === idx && (e.event.kind === 'pass' || e.event.kind === 'cross')).length;

    if ((role === 'RB' || role === 'LB') && WIDE_LANES.has(startLane) && (HALF_SPACE_LANES.has(endLane) || endLane === 'Centre') && progressEnd > progressStart) {
      results.push({ idx, nominalRole: role, inferredRole: 'Inverted full-back', detail: `Started wide (${startLane}), moved into ${endLane} to receive centrally.` });
      continue;
    }
    if ((role === 'RB' || role === 'LB') && !WIDE_LANES.has(startLane) && WIDE_LANES.has(endLane) && receivedPasses > 0) {
      results.push({ idx, nominalRole: role, inferredRole: 'Overlapping full-back', detail: `Started inside, ran outside the winger and received ${receivedPasses} time(s) wide.` });
      continue;
    }
    if (role === 'ST') {
      const minProgress = Math.min(...graph.nodes.map(n => (team === 0 ? n.moment.positions[team][idx].x : 1 - n.moment.positions[team][idx].x)));
      if (progressStart - minProgress > 0.15) {
        results.push({ idx, nominalRole: role, inferredRole: 'False nine', detail: `Dropped off the front line into midfield to create an overload.` });
        continue;
      }
    }
    if ((role === 'DM' || role === 'CM') && receivedPasses >= 2) {
      const centralNodes = graph.nodes.filter(n => laneOf(n.moment.positions[team][idx].y).name === 'Centre').length;
      if (centralNodes / graph.nodes.length >= 0.5) {
        results.push({ idx, nominalRole: role, inferredRole: 'Pivot', detail: `Stayed central and received ${receivedPasses} times as the constant outlet.` });
        continue;
      }
    }
  }

  return results;
}
