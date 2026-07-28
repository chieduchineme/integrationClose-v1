// Step 9 (tactical principles): patterns that only show up across several
// nodes, not one snapshot. Each detector here is a real, checkable
// heuristic over the graph's own data — not a claim of full football-
// analyst judgment. "Rotations" specifically is left undetected in this
// pass: our tracker's greedy nearest-slot assignment (tracker.ts) could
// itself manufacture false rotation signals from ordinary tracking
// continuity, so it's flagged as a known gap rather than papered over.
import { laneOf } from '../tacticalEngine/shared';
import type { EpisodeGraph } from './tacticalGraph';

export interface SequencePattern { label: string; confidencePct: number; detail: string }

const COUNTERPRESS_WINDOW_S = 3;

export function detectSequencePatterns(graph: EpisodeGraph): SequencePattern[] {
  const patterns: SequencePattern[] = [];
  const { nodes, edges, possessionTeam } = graph;
  if (nodes.length === 0) return patterns;

  // Counterpress: an interception followed by immediate heavy pressure, or
  // by winning it back again within a short window.
  edges.forEach((e, i) => {
    if (e.event.kind !== 'interception') return;
    const tAtInterception = nodes.find(n => n.id === e.toNodeId)?.tSec ?? 0;
    const followUps = edges.slice(i + 1).filter(f => {
      const t = nodes.find(n => n.id === f.toNodeId)?.tSec ?? 0;
      return t - tAtInterception <= COUNTERPRESS_WINDOW_S;
    });
    const wonBackQuickly = followUps.some(f => f.event.kind === 'interception' && f.event.toTeam === e.event.fromTeam);
    const pressedHard = followUps.some(f => f.event.pressActive);
    if (wonBackQuickly || pressedHard) {
      patterns.push({
        label: 'Counterpress', confidencePct: wonBackQuickly ? 75 : 55,
        detail: `Possession lost then ${wonBackQuickly ? 'regained' : 'pressured heavily'} within ${COUNTERPRESS_WINDOW_S}s.`,
      });
    }
  });

  // Switch of play: a pass with a large lateral shift.
  const switches = edges.filter(e => {
    if (e.event.kind !== 'pass') return false;
    const from = nodes.find(n => n.id === e.fromNodeId), to = nodes.find(n => n.id === e.toNodeId);
    if (!from || !to) return false;
    return Math.abs(from.moment.ball.y - to.moment.ball.y) > 0.35;
  });
  if (switches.length > 0) patterns.push({ label: 'Switch of play', confidencePct: 65, detail: `${switches.length} lateral switch(es) detected during this episode.` });

  // Wide overload / numerical superiority / isolation: aggregate the
  // per-node Numerical Superiority + isolation reads already computed.
  const wideOverloadNodes = nodes.filter(n => n.bundle.numericalSuperiority.some(z => z.kind === 'Overload' && (z.lane === 'Left wing' || z.lane === 'Right wing' || z.lane === 'Left half-space' || z.lane === 'Right half-space')));
  if (wideOverloadNodes.length / nodes.length >= 0.4) {
    patterns.push({ label: 'Wide overload', confidencePct: 60, detail: `Numerical overload out wide in ${wideOverloadNodes.length}/${nodes.length} snapshots.` });
  }
  const superiorityNodes = nodes.filter(n => n.bundle.numericalSuperiority.some(z => z.kind === 'Overload' && z.stability === 'Stable'));
  if (superiorityNodes.length / nodes.length >= 0.4) {
    patterns.push({ label: 'Numerical superiority', confidencePct: 65, detail: `Stable overload sustained across ${superiorityNodes.length}/${nodes.length} snapshots.` });
  }
  const isolationNodes = nodes.filter(n => n.bundle.dynamicZones.isolationZones.some(z => z.team === possessionTeam));
  if (isolationNodes.length / nodes.length >= 0.3) {
    patterns.push({ label: 'Isolation', confidencePct: 55, detail: `An attacker was isolated from support in ${isolationNodes.length}/${nodes.length} snapshots.` });
  }

  // Rest defence: fraction of nodes with a healthy number of players behind the ball.
  const restDefenceNodes = nodes.filter(n => n.bundle.dynamicZones.restDefenseZone.playersBehindBall >= 4);
  if (restDefenceNodes.length / nodes.length >= 0.5) {
    patterns.push({ label: 'Rest defence maintained', confidencePct: 60, detail: `≥4 players stayed goal-side of the ball in ${restDefenceNodes.length}/${nodes.length} snapshots.` });
  }

  // Half-space occupation: an attacker sitting in a half-space in the final third.
  const halfSpaceNodes = nodes.filter(n => {
    const p = n.moment.positions[possessionTeam];
    return p.some((pt, i) => i > 0 && (laneOf(pt.y).name === 'Left half-space' || laneOf(pt.y).name === 'Right half-space') && (possessionTeam === 0 ? pt.x > 0.62 : pt.x < 0.38));
  });
  if (halfSpaceNodes.length / nodes.length >= 0.4) {
    patterns.push({ label: 'Half-space occupation', confidencePct: 55, detail: `A player occupied a final-third half-space in ${halfSpaceNodes.length}/${nodes.length} snapshots.` });
  }

  // Third-man run (approximate): a pass receiver at edge i+1 who was not
  // involved in edge i and advanced meaningfully between the two moments.
  for (let i = 0; i < edges.length - 1; i++) {
    const e1 = edges[i], e2 = edges[i + 1];
    if (e1.event.kind !== 'pass' || e2.event.kind !== 'pass') continue;
    if (e2.event.toIdx === e1.event.fromIdx || e2.event.toIdx === e1.event.toIdx) continue;
    const nodeBefore = nodes.find(n => n.id === e1.fromNodeId), nodeAfter = nodes.find(n => n.id === e2.toNodeId);
    if (!nodeBefore || !nodeAfter) continue;
    const before = nodeBefore.moment.positions[e2.event.toTeam][e2.event.toIdx];
    const after = nodeAfter.moment.positions[e2.event.toTeam][e2.event.toIdx];
    const advance = possessionTeam === e2.event.toTeam ? after.x - before.x : before.x - after.x;
    if (advance > 0.1) {
      patterns.push({ label: 'Third-man run', confidencePct: 50, detail: `Player #${e2.event.toIdx} broke forward off the ball to receive the third pass.` });
      break;
    }
  }

  // Pressing trap (approximate): an interception occurring in a wing lane
  // shortly after the ball was funneled there.
  edges.forEach(e => {
    if (e.event.kind !== 'interception') return;
    const node = nodes.find(n => n.id === e.toNodeId);
    if (!node) return;
    const lane = laneOf(node.moment.ball.y).name;
    if ((lane === 'Left wing' || lane === 'Right wing') && e.event.pressActive) {
      patterns.push({ label: 'Pressing trap', confidencePct: 50, detail: `Ball was squeezed into the ${lane.toLowerCase()} and won back under pressure.` });
    }
  });

  return patterns;
}
