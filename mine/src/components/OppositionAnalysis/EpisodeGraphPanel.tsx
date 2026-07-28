// Full-screen modal view of one episode — used when a coach wants to
// expand a single segment out of the inline TacticalSequenceReport accordion for a
// bigger, focused view. Content itself lives in EpisodeGraphDetail so both
// views always agree.
import type { PlayerRole, Team } from '../../types/team';
import type { EpisodeGraph } from '../../lib/videoAnalysis/tacticalGraph';
import { EpisodeGraphDetail } from './EpisodeGraphDetail';

interface Props {
  graph: EpisodeGraph | null;
  teams: [Team, Team];
  roles: [PlayerRole[], PlayerRole[]];
  videoUrl: string | null;
  onClose: () => void;
}

export function EpisodeGraphPanel({ graph, teams, roles, videoUrl, onClose }: Props) {
  if (!graph) return null;

  return (
    <div className="oppo-agg-backdrop" onClick={onClose}>
      <div className="oppo-agg-panel" onClick={e => e.stopPropagation()}>
        <div className="oppo-agg-head">
          <span className="oppo-agg-title">Episode: {graph.phase} — {teams[graph.possessionTeam].name}</span>
          <button className="oppo-btn" onClick={onClose}>Close</button>
        </div>
        <EpisodeGraphDetail graph={graph} teams={teams} roles={roles} videoUrl={videoUrl} />
      </div>
    </div>
  );
}
