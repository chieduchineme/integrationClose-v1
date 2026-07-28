// Transport row: Play/Pause toggle, frame-step back/forward, time readout.
// Ported from technique-analysis.js's playBtn/stepBackBtn/stepFwdBtn/timeEl
// wiring and seekFrameStep().
import { useEffect, useState } from 'react';
import type { PoseFrame } from '../../types/technique';

interface Props {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  frames: PoseFrame[];
  disabled: boolean;
}

export function TechniqueTransport({ videoRef, frames, disabled }: Props) {
  const [playLabel, setPlayLabel] = useState('Play');
  const [timeText, setTimeText] = useState('0.00s / 0.00s');

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const lastT = frames.length ? frames[frames.length - 1].t : 0;
    function update() {
      if (!video) return;
      setTimeText(`${video.currentTime.toFixed(2)}s / ${lastT.toFixed(2)}s`);
    }
    function onPlay() { setPlayLabel('Pause'); }
    function onPause() { setPlayLabel('Play'); }
    update();
    video.addEventListener('timeupdate', update);
    video.addEventListener('seeked', update);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    return () => {
      video.removeEventListener('timeupdate', update);
      video.removeEventListener('seeked', update);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
    };
  }, [videoRef, frames]);

  function seekFrameStep(dir: 1 | -1) {
    const video = videoRef.current;
    if (!video || !frames.length) return;
    let idx = frames.findIndex(f => f.t >= video.currentTime);
    if (idx < 0) idx = frames.length - 1;
    idx = Math.max(0, Math.min(frames.length - 1, idx + dir));
    video.currentTime = frames[idx].t;
  }

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play(); else video.pause();
  }

  return (
    <div id="tech-transport">
      <button className="tech-btn" id="tech-play" disabled={disabled} onClick={togglePlay}>{playLabel}</button>
      <button className="tech-btn" id="tech-step-back" disabled={disabled} onClick={() => { videoRef.current?.pause(); seekFrameStep(-1); }}>◀ Frame</button>
      <button className="tech-btn" id="tech-step-fwd" disabled={disabled} onClick={() => { videoRef.current?.pause(); seekFrameStep(1); }}>Frame ▶</button>
      <span id="tech-time">{timeText}</span>
    </div>
  );
}
