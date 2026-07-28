// Ported verbatim from technique-analysis.js's sizeCanvasToVideo() + drawSkeleton().
import { CONNECTIONS, LM } from '../techniqueGeometry';
import type { Landmark } from '../../types/technique';

export function sizeCanvasToVideo(canvas: HTMLCanvasElement, video: HTMLVideoElement): void {
  const w = video.videoWidth || video.clientWidth;
  const h = video.videoHeight || video.clientHeight;
  if (!w || !h) return;
  canvas.width = w; canvas.height = h;
  canvas.style.width = video.clientWidth + 'px';
  canvas.style.height = video.clientHeight + 'px';
}

export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  lm: Landmark[]
): void {
  if (canvas.width !== (video.videoWidth || canvas.width)) sizeCanvasToVideo(canvas, video);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(0,255,160,.9)'; ctx.lineWidth = 3;
  CONNECTIONS.forEach(([a, b]) => {
    ctx.beginPath();
    ctx.moveTo(lm[a].x * canvas.width, lm[a].y * canvas.height);
    ctx.lineTo(lm[b].x * canvas.width, lm[b].y * canvas.height);
    ctx.stroke();
  });
  ctx.fillStyle = 'rgba(255,220,80,.95)';
  Object.values(LM).forEach(i => {
    ctx.beginPath();
    ctx.arc(lm[i].x * canvas.width, lm[i].y * canvas.height, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}
