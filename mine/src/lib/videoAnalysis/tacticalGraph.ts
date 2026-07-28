// Step 9: the Tactical Snapshot Graph — nodes are full tactical states
// (reusing the entire existing Tactical Geometry Engine bundle plus the
// newer situational-insights layer), edges are the typed events between
// consecutive states. This is the structure an LLM reasons over instead of
// isolated frames.
import type { PlayerRole } from '../../types/team';
import { computeTacticalGeometry } from '../tacticalEngine';
import { computeSituationalInsights, type SituationalInsights, type Moment } from './situationalInsights';
import { classifyEvent, type GraphEdgeEvent } from './eventDetection';
import { classifyPhase, type Phase } from './phaseClassification';
import type { Episode } from './possessionDetection';

export interface GraphNode {
  id: string;
  tSec: number;
  moment: Moment;
  bundle: ReturnType<typeof computeTacticalGeometry>;
  insights: SituationalInsights;
}

export interface GraphEdge {
  fromNodeId: string;
  toNodeId: string;
  event: GraphEdgeEvent;
}

// Every raw frame in the sequence, in order — not filtered down to the
// ball-anchored tactical nodes below. This is what a coach means by "show
// me the frames", so it's kept as its own list rather than derived from
// `nodes` (which drops any frame with no ball detected).
export interface SequenceFrame {
  tSec: number;
  thumbnail: string | null;
}

export interface EpisodeGraph {
  episodeId: string;
  possessionTeam: 0 | 1;
  phase: Phase;
  formations: Episode['formations'];
  nodes: GraphNode[];
  edges: GraphEdge[];
  frames: SequenceFrame[];
}

export function buildEpisodeGraph(episode: Episode, roles: [PlayerRole[], PlayerRole[]], followsTurnover: boolean): EpisodeGraph {
  const phase = classifyPhase(episode, followsTurnover);
  const atkTeam = episode.possessionTeam;
  const patternType = atkTeam === 0 ? 'attacking' : 'defensive';

  const nodes: GraphNode[] = [];
  let previousMoment: Moment | null = null;

  for (let i = 0; i < episode.samples.length; i++) {
    const s = episode.samples[i];
    if (!s.ball) continue;
    const moment: Moment = { positions: s.positions, ball: s.ball };
    const bundle = computeTacticalGeometry(s.positions, roles, s.ball, atkTeam);
    const insights = computeSituationalInsights(moment, previousMoment, roles, patternType);
    nodes.push({ id: `${episode.id}-n${i}`, tSec: s.tSec, moment, bundle, insights });
    previousMoment = moment;
  }

  const edges: GraphEdge[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const event = classifyEvent(
      { positions: nodes[i].moment.positions, ball: nodes[i].moment.ball, tSec: nodes[i].tSec, scene: 'live-play' },
      { positions: nodes[i + 1].moment.positions, ball: nodes[i + 1].moment.ball, tSec: nodes[i + 1].tSec, scene: 'live-play' },
      roles,
    );
    if (event) edges.push({ fromNodeId: nodes[i].id, toNodeId: nodes[i + 1].id, event });
  }

  const frames: SequenceFrame[] = episode.samples.map(s => ({ tSec: s.tSec, thumbnail: s.thumbnail ?? null }));

  return { episodeId: episode.id, possessionTeam: atkTeam, phase, formations: episode.formations, nodes, edges, frames };
}
