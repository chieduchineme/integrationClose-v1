// Scene Segmentation: a real, working heuristic classifier — not broadcast-
// grade scene understanding. Filters sampled frames down to "live wide-angle
// play" using pitch-visibility (green ratio) and person-count/framing, plus
// shot-cut detection via frame-difference on a downsampled thumbnail.
// Known gap: slow-motion replays using the same camera angle are not
// distinguished from live play (would need optical flow, not built here).
export type SceneLabel = 'live-play' | 'non-play';

const GREEN_RATIO_THRESHOLD = 0.22;
const MIN_PERSONS_FOR_WIDE_SHOT = 4;
const THUMB_SIZE = 16;
const CUT_DIFF_THRESHOLD = 40; // avg per-channel diff (0-255) that counts as a hard cut

function isGrassPixel(r: number, g: number, b: number): boolean {
  // Broadcast pitch grass: green channel dominant, not too dark, not too saturated-blue.
  return g > 60 && g > r * 1.15 && g > b * 1.15;
}

export function computeGreenRatio(ctx: CanvasRenderingContext2D, width: number, height: number): number {
  // Sample every 4th pixel in each dimension — plenty for a ratio estimate, cheap enough for a live loop.
  const step = 4;
  const data = ctx.getImageData(0, 0, width, height).data;
  let green = 0, total = 0;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      if (isGrassPixel(data[i], data[i + 1], data[i + 2])) green++;
      total++;
    }
  }
  return total > 0 ? green / total : 0;
}

export function classifySceneFrame(greenRatio: number, personCount: number): SceneLabel {
  return greenRatio >= GREEN_RATIO_THRESHOLD && personCount >= MIN_PERSONS_FOR_WIDE_SHOT ? 'live-play' : 'non-play';
}

export function computeThumbnail(ctx: CanvasRenderingContext2D, width: number, height: number): Uint8ClampedArray {
  // Downsample to a fixed small thumbnail for cheap frame-to-frame comparison.
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = THUMB_SIZE; thumbCanvas.height = THUMB_SIZE;
  const thumbCtx = thumbCanvas.getContext('2d')!;
  thumbCtx.drawImage(ctx.canvas, 0, 0, width, height, 0, 0, THUMB_SIZE, THUMB_SIZE);
  return thumbCtx.getImageData(0, 0, THUMB_SIZE, THUMB_SIZE).data;
}

export function isShotCut(prevThumb: Uint8ClampedArray | null, currThumb: Uint8ClampedArray): boolean {
  if (!prevThumb) return false;
  let diffSum = 0, n = 0;
  for (let i = 0; i < currThumb.length; i += 4) {
    diffSum += Math.abs(currThumb[i] - prevThumb[i]) + Math.abs(currThumb[i + 1] - prevThumb[i + 1]) + Math.abs(currThumb[i + 2] - prevThumb[i + 2]);
    n += 3;
  }
  return n > 0 && diffSum / n > CUT_DIFF_THRESHOLD;
}
