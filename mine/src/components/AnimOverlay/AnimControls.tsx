import type { TacticPattern } from '../../types/pattern';

const SPEEDS = [0.5, 1, 2] as const;
const SPEED_LABEL: Record<number, string> = { 0.5: 'Slow', 1: 'Normal', 2: 'Fast' };

export function AnimControls({ pattern, curPat, total, paused, speed, onPrev, onRestart, onPlayPause, onNext, onSpeed }: {
  pattern: TacticPattern; curPat: number; total: number; paused: boolean; speed: number;
  onPrev: () => void; onRestart: () => void; onPlayPause: () => void; onNext: () => void; onSpeed: (s: number) => void;
}) {
  const sub = pattern.name.replace(/^Pattern\s*\d+\s*[–—-]+\s*/i, '');
  return (
    <div id="att-controls">
      <div id="att-patname">Pattern {curPat + 1} of {total} — {sub}</div>
      <div id="att-ctrl-row">
        <button className="att-cbtn" onClick={onPrev}>Previous Pattern</button>
        <button className="att-cbtn" onClick={onRestart}>Restart</button>
        <button className="att-cbtn primary" onClick={onPlayPause}>{paused ? 'Resume Animation' : 'Pause Animation'}</button>
        <button className="att-cbtn" onClick={onNext}>Next Pattern</button>
        <span className="att-spd-label">Playback Speed:</span>
        {SPEEDS.map(s => (
          <button key={s} className={`att-spd-btn${speed === s ? ' att-spd-active' : ''}`} onClick={() => onSpeed(s)}>{SPEED_LABEL[s]}</button>
        ))}
      </div>
    </div>
  );
}
