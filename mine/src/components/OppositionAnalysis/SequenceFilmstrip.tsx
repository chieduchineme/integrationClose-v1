// Literally the frames: every tracked frame in a sequence, shown as its
// actual captured picture rather than just a start-end time range — the
// small JPEG snapshot taken at tracking time, one per sample.
import type { SequenceFrame } from '../../lib/videoAnalysis/tacticalGraph';

interface Props {
  frames: SequenceFrame[];
}

function fmtT(tSec: number): string {
  const m = Math.floor(tSec / 60), s = Math.floor(tSec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function SequenceFilmstrip({ frames }: Props) {
  const withThumb = frames.filter(f => f.thumbnail);

  if (withThumb.length === 0) {
    return <div className="oppo-filmstrip-empty">No frame captures available for this sequence (older tracking data, or captured before frame-thumbnails were recorded).</div>;
  }

  return (
    <div className="oppo-filmstrip">
      {withThumb.map((f, i) => (
        <div className="oppo-filmstrip-frame" key={`${f.tSec}-${i}`}>
          <img src={f.thumbnail!} alt={`Frame at ${fmtT(f.tSec)}`} loading="lazy" />
          <span className="oppo-filmstrip-time">{fmtT(f.tSec)}</span>
        </div>
      ))}
    </div>
  );
}
