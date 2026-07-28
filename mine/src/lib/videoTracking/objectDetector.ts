// Thin wrapper around MediaPipe's ObjectDetector output: runs detection on a
// video frame and reduces the raw result down to the two COCO categories we
// care about (person, sports ball) in a clean, app-owned shape.
import type { ObjectDetector } from '@mediapipe/tasks-vision';

export interface BoxDetection {
  x: number;      // top-left, video pixel space
  y: number;
  width: number;
  height: number;
  score: number;
  category: 'person' | 'sports ball';
}

export interface FrameDetections {
  persons: BoxDetection[];
  balls: BoxDetection[];
}

export function detectFrame(detector: ObjectDetector, video: HTMLVideoElement, timestampMs: number): FrameDetections {
  const result = detector.detectForVideo(video, timestampMs);
  const persons: BoxDetection[] = [];
  const balls: BoxDetection[] = [];

  for (const d of result.detections) {
    const top = d.categories[0];
    const box = d.boundingBox;
    if (!top || !box) continue;
    if (top.categoryName !== 'person' && top.categoryName !== 'sports ball') continue;

    const entry: BoxDetection = {
      x: box.originX, y: box.originY, width: box.width, height: box.height,
      score: top.score, category: top.categoryName as 'person' | 'sports ball',
    };
    (top.categoryName === 'person' ? persons : balls).push(entry);
  }

  return { persons, balls };
}

// Bottom-center of a box — the standard "feet position" convention used to
// project a detected person onto the pitch plane via homography.
export function footPoint(box: BoxDetection): { x: number; y: number } {
  return { x: box.x + box.width / 2, y: box.y + box.height };
}
