// Frame-to-frame tracking: a greedy IOU-based associator (assigns persistent
// track IDs across sampled frames — not a full Kalman-filter SORT, but a
// real, working heuristic that holds up for the slow-moving broadcast shots
// this feature targets) plus greedy nearest-neighbor assignment of tracked
// points onto the app's fixed 11-slot convention (index 0 = GK, 1-10
// outfield) used throughout pitchAnalysisCore.ts's `Positions` type.
import type { NormPoint } from '../../types/team';
import type { BoxDetection } from './objectDetector';

export interface TrackedBox extends BoxDetection { trackId: number }

interface Track { id: number; lastBox: BoxDetection; missedFrames: number }

function iou(a: BoxDetection, b: BoxDetection): number {
  const ax2 = a.x + a.width, ay2 = a.y + a.height;
  const bx2 = b.x + b.width, by2 = b.y + b.height;
  const ix1 = Math.max(a.x, b.x), iy1 = Math.max(a.y, b.y);
  const ix2 = Math.min(ax2, bx2), iy2 = Math.min(ay2, by2);
  const iw = Math.max(0, ix2 - ix1), ih = Math.max(0, iy2 - iy1);
  const inter = iw * ih;
  const union = a.width * a.height + b.width * b.height - inter;
  return union > 0 ? inter / union : 0;
}

export class SimpleTracker {
  private tracks: Track[] = [];
  private nextId = 1;

  constructor(private iouThreshold = 0.25, private maxMissedFrames = 5) {}

  update(detections: BoxDetection[]): TrackedBox[] {
    const unmatchedTracks = new Set(this.tracks.map((_, i) => i));
    const unmatchedDets = new Set(detections.map((_, i) => i));

    const candidates: { t: number; d: number; iou: number }[] = [];
    for (const ti of unmatchedTracks) {
      for (const di of unmatchedDets) {
        const score = iou(this.tracks[ti].lastBox, detections[di]);
        if (score > this.iouThreshold) candidates.push({ t: ti, d: di, iou: score });
      }
    }
    candidates.sort((a, b) => b.iou - a.iou);

    const result: TrackedBox[] = [];
    for (const c of candidates) {
      if (!unmatchedTracks.has(c.t) || !unmatchedDets.has(c.d)) continue;
      this.tracks[c.t].lastBox = detections[c.d];
      this.tracks[c.t].missedFrames = 0;
      result.push({ ...detections[c.d], trackId: this.tracks[c.t].id });
      unmatchedTracks.delete(c.t);
      unmatchedDets.delete(c.d);
    }

    for (const di of unmatchedDets) {
      const track: Track = { id: this.nextId++, lastBox: detections[di], missedFrames: 0 };
      this.tracks.push(track);
      result.push({ ...detections[di], trackId: track.id });
    }
    for (const ti of unmatchedTracks) this.tracks[ti].missedFrames++;
    this.tracks = this.tracks.filter(t => t.missedFrames <= this.maxMissedFrames);

    return result;
  }

  reset() {
    this.tracks = [];
    this.nextId = 1;
  }
}

function dist(a: NormPoint, b: NormPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Greedy nearest-neighbor assignment of this frame's tracked pitch points
// onto the fixed 11-slot array, biased toward each slot's previous position
// so a digitized sequence keeps roughly consistent player identity across
// snapshots. Extra detections beyond 11 are dropped; slots with no close
// match keep their previous (or default formation) position.
export function assignToSlots(points: NormPoint[], previousSlots: NormPoint[]): NormPoint[] {
  const slots = previousSlots.map(p => ({ ...p }));
  if (points.length === 0) return slots;

  const usedPoints = new Set<number>();
  const usedSlots = new Set<number>();
  const candidates: { slot: number; point: number; d: number }[] = [];
  for (let s = 0; s < slots.length; s++) {
    for (let p = 0; p < points.length; p++) candidates.push({ slot: s, point: p, d: dist(slots[s], points[p]) });
  }
  candidates.sort((a, b) => a.d - b.d);

  for (const c of candidates) {
    if (usedSlots.has(c.slot) || usedPoints.has(c.point)) continue;
    slots[c.slot] = { ...points[c.point] };
    usedSlots.add(c.slot);
    usedPoints.add(c.point);
  }

  return slots;
}
