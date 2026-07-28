// Scrubbable timeline: colored phase bands, touch tick marks, playhead, and
// click-to-seek. Ported from technique-analysis.js's renderTimeline() +
// updatePlayhead() + the timeline click listener.
import { useEffect, useRef, useState } from 'react';
import type { PoseFrame, TechniquePhase } from '../../types/technique';

const COLORS: Record<string, string> = {
  backswing: '#3b6ea5', contact: '#c0392b', 'follow-through': '#2a9d5c', 'dribble sequence': '#5a3d8f',
};

interface Props {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  frames: PoseFrame[];
  phases: TechniquePhase[];
  touches: number[];
}

export function TechniqueTimeline({ videoRef, frames, phases, touches }: Props) {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [playheadPct, setPlayheadPct] = useState(0);

  const t0 = frames.length ? frames[0].t : 0;
  const total = frames.length ? (frames[frames.length - 1].t - t0) || 1 : 1;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !frames.length) return;
    function update() {
      if (!video) return;
      const pct = Math.max(0, Math.min(1, (video.currentTime - t0) / total));
      setPlayheadPct(pct);
    }
    update();
    video.addEventListener('timeupdate', update);
    video.addEventListener('seeked', update);
    return () => {
      video.removeEventListener('timeupdate', update);
      video.removeEventListener('seeked', update);
    };
  }, [videoRef, frames, t0, total]);

  function onClick(e: React.MouseEvent) {
    if (!frames.length || !timelineRef.current || !videoRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    videoRef.current.currentTime = t0 + pct * total;
  }

  return (
    <div id="tech-timeline" ref={timelineRef} onClick={onClick}>
      {phases.map((p, i) => (
        <div
          key={i}
          className="tech-phase-band"
          style={{
            left: `${((p.start_t - t0) / total) * 100}%`,
            width: `${Math.max(2, ((p.end_t - p.start_t) / total) * 100)}%`,
            background: COLORS[p.name] || '#444',
          }}
          title={JSON.stringify(p.metrics)}
        >
          {p.name}
        </div>
      ))}
      {touches.map((t, i) => (
        <div key={i} className="tech-touch-mark" style={{ left: `${((t - t0) / total) * 100}%` }} />
      ))}
      <div className="tech-playhead" id="tech-playhead" style={{ left: `${playheadPct * 100}%` }} />
    </div>
  );
}
