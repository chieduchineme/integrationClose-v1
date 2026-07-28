// The "Saved Trackings" compartment: every tracking session (Start ->
// Stop) the coach chose to keep, as a table row with its time range and
// the full tactical sequence report it produced — expand a row to review
// it without it being cleared out by the next tracking session.
import { useState } from 'react';
import type { PlayerRole, Team } from '../../types/team';
import type { EpisodeGraph } from '../../lib/videoAnalysis/tacticalGraph';
import { TacticalSequenceReport } from './TacticalSequenceReport';
import type { KitColors } from './TeamKitIcon';
import { Empty } from '../Board/TacticalSections/common';

export interface SavedTracking {
  id: string;
  name: string;
  startT: number;
  endT: number;
  graphs: EpisodeGraph[];
}

interface Props {
  trackings: SavedTracking[];
  teams: [Team, Team];
  kitColors: [KitColors, KitColors];
  roles: [PlayerRole[], PlayerRole[]];
  videoUrl: string | null;
  onExpandGraph: (graph: EpisodeGraph) => void;
}

function fmtT(tSec: number): string {
  const m = Math.floor(tSec / 60), s = Math.floor(tSec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function SavedTrackingsPanel({ trackings, teams, kitColors, roles, videoUrl, onExpandGraph }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="oppo-saved-trackings">
      <div className="oppo-seq-team-heading">Saved Trackings</div>
      {trackings.length === 0 ? (
        <Empty>No trackings saved yet. After you stop a tracking, you'll be asked whether to save it here.</Empty>
      ) : (
        <div className="oppo-saved-table">
          {trackings.map(t => {
            const isOpen = openId === t.id;
            return (
              <div className={`oppo-saved-row${isOpen ? ' open' : ''}`} key={t.id}>
                <div className="oppo-saved-row-head" onClick={() => setOpenId(isOpen ? null : t.id)}>
                  <span className="oppo-segment-chevron">{isOpen ? '▾' : '▸'}</span>
                  <span className="oppo-saved-name">{t.name}</span>
                  <span className="oppo-saved-time">{`${fmtT(t.startT)}–${fmtT(t.endT)}`}</span>
                  <span className="oppo-saved-count">{`${t.graphs.length} sequence${t.graphs.length === 1 ? '' : 's'}`}</span>
                </div>
                {isOpen && (
                  <div className="oppo-saved-row-body">
                    <TacticalSequenceReport graphs={t.graphs} teams={teams} kitColors={kitColors} roles={roles} videoUrl={videoUrl} onExpand={onExpandGraph} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
