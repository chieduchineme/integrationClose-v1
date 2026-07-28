// Pure geometry helpers ported verbatim from technique-analysis.js.
// No DOM access — safe to unit test and reuse from hooks/components.
import type { Landmark, MicroEvents } from '../types/technique';

// ── MediaPipe BlazePose 33-point landmark indices ──
export const LM = {
  lShoulder: 11, rShoulder: 12, lElbow: 13, rElbow: 14, lWrist: 15, rWrist: 16,
  lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28,
  lHeel: 29, rHeel: 30, lFoot: 31, rFoot: 32,
} as const;

export const CONNECTIONS: Array<[number, number]> = [
  [LM.lShoulder, LM.rShoulder], [LM.lShoulder, LM.lElbow], [LM.lElbow, LM.lWrist],
  [LM.rShoulder, LM.rElbow], [LM.rElbow, LM.rWrist],
  [LM.lShoulder, LM.lHip], [LM.rShoulder, LM.rHip], [LM.lHip, LM.rHip],
  [LM.lHip, LM.lKnee], [LM.lKnee, LM.lAnkle], [LM.lAnkle, LM.lHeel], [LM.lAnkle, LM.lFoot], [LM.lHeel, LM.lFoot],
  [LM.rHip, LM.rKnee], [LM.rKnee, LM.rAnkle], [LM.rAnkle, LM.rHeel], [LM.rAnkle, LM.rFoot], [LM.rHeel, LM.rFoot],
];

export function angleDeg(a: Landmark, b: Landmark, c: Landmark): number {
  const v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y;
  const m1 = Math.hypot(v1x, v1y), m2 = Math.hypot(v2x, v2y);
  if (m1 < 1e-6 || m2 < 1e-6) return 0;
  const dot = v1x * v2x + v1y * v2y;
  return Math.acos(Math.max(-1, Math.min(1, dot / (m1 * m2)))) * 180 / Math.PI;
}

export function vecAngleDeg(dx: number, dy: number): number {
  return Math.atan2(dy, dx) * 180 / Math.PI;
}

export function dist(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function extractMicroEvents(lm: Landmark[]): MicroEvents {
  const sMid = { x: (lm[LM.lShoulder].x + lm[LM.rShoulder].x) / 2, y: (lm[LM.lShoulder].y + lm[LM.rShoulder].y) / 2 };
  const hMid = { x: (lm[LM.lHip].x + lm[LM.rHip].x) / 2, y: (lm[LM.lHip].y + lm[LM.rHip].y) / 2 };
  const torsoLean = Math.abs(90 - Math.abs(vecAngleDeg(sMid.x - hMid.x, sMid.y - hMid.y)));
  const hipRotation = vecAngleDeg(lm[LM.rHip].x - lm[LM.lHip].x, lm[LM.rHip].y - lm[LM.lHip].y);
  const shoulderRotation = vecAngleDeg(lm[LM.rShoulder].x - lm[LM.lShoulder].x, lm[LM.rShoulder].y - lm[LM.lShoulder].y);
  return {
    torsoLean, hipRotation, shoulderRotation,
    lKnee: angleDeg(lm[LM.lHip], lm[LM.lKnee], lm[LM.lAnkle]),
    rKnee: angleDeg(lm[LM.rHip], lm[LM.rKnee], lm[LM.rAnkle]),
    lElbow: angleDeg(lm[LM.lShoulder], lm[LM.lElbow], lm[LM.lWrist]),
    rElbow: angleDeg(lm[LM.rShoulder], lm[LM.rElbow], lm[LM.rWrist]),
    lAnkle: lm[LM.lAnkle], rAnkle: lm[LM.rAnkle],
  };
}
