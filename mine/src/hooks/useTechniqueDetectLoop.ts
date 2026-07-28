// The rAF / requestVideoFrameCallback detect loop, split out of useTechniqueSession
// to keep both files under the line-count limit. Ported verbatim from
// technique-analysis.js's detectLoop() + the video 'play' listener that kicks it off.
import { useEffect } from 'react';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { drawSkeleton } from '../lib/canvasDraw/drawSkeleton';
import { extractMicroEvents } from '../lib/techniqueGeometry';
import type { MicroEvents, PoseFrame } from '../types/technique';

interface Params {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  landmarkerRef: React.RefObject<PoseLandmarker | null>;
  analysisCompleteRef: React.RefObject<boolean>;
  framesRef: React.RefObject<PoseFrame[]>;
  setLiveMicro: (m: MicroEvents) => void;
}

export function useTechniqueDetectLoop({ videoRef, canvasRef, landmarkerRef, analysisCompleteRef, framesRef, setLiveMicro }: Params) {
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function detectLoop() {
      if (!video) return;
      if (analysisCompleteRef.current) return;
      if (video.paused || video.ended) return;
      const landmarker = landmarkerRef.current;
      if (!landmarker) {
        if ('requestVideoFrameCallback' in video) (video as any).requestVideoFrameCallback(detectLoop);
        else requestAnimationFrame(detectLoop);
        return;
      }
      const ts = performance.now();
      let result;
      try { result = landmarker.detectForVideo(video, ts); }
      catch (err) { console.error(err); return; }
      if (result && result.landmarks && result.landmarks.length) {
        const lm = result.landmarks[0];
        if (canvas && ctx) drawSkeleton(ctx, canvas, video, lm as any);
        const micro = extractMicroEvents(lm as any);
        framesRef.current!.push({ t: video.currentTime, lm: lm as any, micro });
        setLiveMicro(micro);
      }
      if ('requestVideoFrameCallback' in video) (video as any).requestVideoFrameCallback(detectLoop);
      else requestAnimationFrame(detectLoop);
    }

    function onPlay() {
      if (analysisCompleteRef.current) return;
      if (!video) return;
      if ('requestVideoFrameCallback' in video) (video as any).requestVideoFrameCallback(detectLoop);
      else requestAnimationFrame(detectLoop);
    }

    video.addEventListener('play', onPlay);
    return () => video.removeEventListener('play', onPlay);
  }, [videoRef, canvasRef, landmarkerRef, analysisCompleteRef, framesRef, setLiveMicro]);
}
