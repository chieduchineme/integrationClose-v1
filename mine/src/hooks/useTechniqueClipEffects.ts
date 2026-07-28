// Imperative video event wiring split out of useTechniqueSession to stay under
// the line-count limit: the 'ended' listener (clip -> phase segmentation) and
// the 'seeked' listener (redraw skeleton + readouts at the nearest captured
// frame), ported verbatim from technique-analysis.js.
import { useEffect } from 'react';
import { drawSkeleton } from '../lib/canvasDraw/drawSkeleton';
import type { MicroEvents, PoseFrame } from '../types/technique';

interface Params {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onClipEnded: () => void;
  analysisComplete: boolean;
  frames: PoseFrame[];
  setLiveMicro: (m: MicroEvents) => void;
}

export function useTechniqueClipEffects({ videoRef, canvasRef, onClipEnded, analysisComplete, frames, setLiveMicro }: Params) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.addEventListener('ended', onClipEnded);
    return () => video.removeEventListener('ended', onClipEnded);
  }, [videoRef, onClipEnded]);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext('2d');

    function nearestFrame(t: number): PoseFrame {
      let best = frames[0], bd = Infinity;
      for (const f of frames) { const d = Math.abs(f.t - t); if (d < bd) { bd = d; best = f; } }
      return best;
    }
    function onSeeked() {
      if (analysisComplete && frames.length && video && canvas && ctx) {
        const f = nearestFrame(video.currentTime);
        drawSkeleton(ctx, canvas, video, f.lm);
        setLiveMicro(f.micro);
      }
    }
    video.addEventListener('seeked', onSeeked);
    return () => video.removeEventListener('seeked', onSeeked);
  }, [videoRef, canvasRef, analysisComplete, frames, setLiveMicro]);
}
