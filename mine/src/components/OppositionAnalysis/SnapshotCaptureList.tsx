import type { DigitizedSnapshot } from '../../lib/videoAnalysis/types';

interface Props {
  snapshots: DigitizedSnapshot[];
  onRemove: (id: string) => void;
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function SnapshotCaptureList({ snapshots, onRemove }: Props) {
  return (
    <div className="oppo-snap-list">
      {snapshots.length === 0 && <div className="oppo-empty">No snapshots captured yet for this video.</div>}
      {snapshots.map((s, i) => (
        <div className="oppo-snap-row" key={s.id}>
          <span className="oppo-snap-idx">{i + 1}</span>
          <span className="oppo-snap-time">{formatTime(s.videoTimeS)}</span>
          <span className={`oppo-snap-type oppo-snap-type-${s.patternType}`}>{s.patternType}</span>
          <span className={`oppo-snap-outcome oppo-snap-outcome-${s.outcome}`}>{s.outcome}</span>
          <span className="oppo-snap-label">{s.label}</span>
          <button className="oppo-snap-remove" onClick={() => onRemove(s.id)} title="Remove">&times;</button>
        </div>
      ))}
    </div>
  );
}
