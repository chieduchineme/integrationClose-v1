// Orchestrates the CV pipeline against a video element: a one-shot
// "auto-place from frame" call for the manual digitization workflow, and a
// continuous sampling loop (~350ms cadence) that builds a trajectory buffer
// while the video plays, for the automatic episode/graph pipeline. Both
// share the same detect -> classify -> track -> project chain from Phase A.
import { useEffect, useRef } from 'react';
import type { NormPoint } from '../types/team';
import type { Positions } from '../lib/pitchAnalysisCore';
import { useObjectDetector } from './useObjectDetector';
import { detectFrame, footPoint } from '../lib/videoTracking/objectDetector';
import { sampleShirtColor, classifyTeams, type TeamColorReference } from '../lib/videoTracking/teamClassifier';
import { SimpleTracker, assignToSlots } from '../lib/videoTracking/tracker';
import { projectPoint, type Mat3 } from '../lib/videoTracking/homography';
import { computeGreenRatio, computeThumbnail, isShotCut, classifySceneFrame, type SceneLabel } from '../lib/videoAnalysis/sceneSegmentation';

export interface DetectFromFrameResult {
  positions: Positions;
  ballPoint: NormPoint | null;
}

export interface TrackingSample {
  tSec: number;
  positions: Positions;
  ball: NormPoint | null;
  scene: SceneLabel;
  isCut: boolean;
  thumbnail: string | null; // small JPEG data URL of this frame, for the per-sequence filmstrip
}

export interface UseVideoTrackingSessionResult {
  ready: boolean;
  error: string | null;
  detectCurrentFrame: (video: HTMLVideoElement, homography: Mat3, previousPositions: Positions) => DetectFromFrameResult | null;
  startContinuousTracking: (
    video: HTMLVideoElement, homography: Mat3, initialPositions: Positions,
    onSample: (sample: TrackingSample) => void, intervalMs?: number,
  ) => () => void; // returns a stop() function
  resetTracking: () => void;
  captureIdentifySnapshot: (video: HTMLVideoElement) => string | null;
}

const DEFAULT_INTERVAL_MS = 350;

// Small enough that a few hundred of these (a multi-minute tracking
// session) stay well under a megabyte in memory, but large enough to
// actually recognize the shape of play in the sequence filmstrip.
const DISPLAY_THUMB_WIDTH = 160;

// Team-name/kit-color identification is a one-shot call (once per video),
// so there's no memory-budget reason to reuse the tiny, heavily-compressed
// filmstrip thumbnail for it — a small, blurry JPEG is a real reason a
// vision model would misjudge jersey color on real broadcast footage, even
// though the model itself handles color fine given a clear image. Capture a
// separate, much larger/higher-quality snapshot just for this.
const IDENTIFY_SNAPSHOT_WIDTH = 512;

export function useVideoTrackingSession(): UseVideoTrackingSessionResult {
  const { detectorRef, ready, error } = useObjectDetector();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const displayThumbCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const identifySnapshotCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackers = useRef<[SimpleTracker, SimpleTracker]>([new SimpleTracker(), new SimpleTracker()]);
  const lastThumb = useRef<Uint8ClampedArray | null>(null);
  // Persists across every detect call for the session (both the continuous
  // loop and one-shot "auto-place from frame") so "team 0" always means the
  // same real team throughout — see teamClassifier.ts for why re-clustering
  // fresh every frame instead would silently flip team identity mid-video.
  const teamColorRef = useRef<TeamColorReference | null>(null);

  useEffect(() => {
    if (!canvasRef.current) canvasRef.current = document.createElement('canvas');
    if (!displayThumbCanvasRef.current) displayThumbCanvasRef.current = document.createElement('canvas');
    if (!identifySnapshotCanvasRef.current) identifySnapshotCanvasRef.current = document.createElement('canvas');
  }, []);

  // A large, high-quality JPEG straight off the live video element (not the
  // already-downscaled display canvas) — for the one-shot team/kit-color
  // identification call only.
  function captureIdentifySnapshot(video: HTMLVideoElement): string | null {
    const canvas = identifySnapshotCanvasRef.current;
    if (!canvas || !video.videoWidth || !video.videoHeight) return null;
    const height = Math.round(IDENTIFY_SNAPSHOT_WIDTH * (video.videoHeight / video.videoWidth));
    canvas.width = IDENTIFY_SNAPSHOT_WIDTH;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, IDENTIFY_SNAPSHOT_WIDTH, height);
    return canvas.toDataURL('image/jpeg', 0.9);
  }

  // A small, aspect-preserving JPEG snapshot of the already-drawn full-res
  // frame — separate from sceneSegmentation's computeThumbnail, which is a
  // tiny distorted square built only for cut-detection math, not for a
  // human to look at.
  function captureDisplayThumbnail(ctx: CanvasRenderingContext2D, width: number, height: number): string | null {
    const thumbCanvas = displayThumbCanvasRef.current;
    if (!thumbCanvas) return null;
    const thumbHeight = Math.round(DISPLAY_THUMB_WIDTH * (height / width));
    thumbCanvas.width = DISPLAY_THUMB_WIDTH;
    thumbCanvas.height = thumbHeight;
    const thumbCtx = thumbCanvas.getContext('2d');
    if (!thumbCtx) return null;
    thumbCtx.drawImage(ctx.canvas, 0, 0, width, height, 0, 0, DISPLAY_THUMB_WIDTH, thumbHeight);
    return thumbCanvas.toDataURL('image/jpeg', 0.55);
  }

  function resetTracking() {
    trackers.current[0].reset();
    trackers.current[1].reset();
    lastThumb.current = null;
    teamColorRef.current = null;
  }

  function detectOnCanvas(video: HTMLVideoElement, homography: Mat3, previousPositions: Positions) {
    const detector = detectorRef.current;
    const canvas = canvasRef.current;
    if (!detector || !canvas || !video.videoWidth || !video.videoHeight) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const { persons, balls } = detectFrame(detector, video, performance.now());
    const colors = persons.map(p => sampleShirtColor(ctx, p, canvas.width, canvas.height));
    const { assignments, reference } = classifyTeams(colors, teamColorRef.current);
    teamColorRef.current = reference;

    const boxesByTeam: [typeof persons, typeof persons] = [[], []];
    assignments.forEach((a, i) => boxesByTeam[a.team].push(persons[i]));

    const pitchPointsByTeam: [NormPoint[], NormPoint[]] = [[], []];
    for (const team of [0, 1] as const) {
      const tracked = trackers.current[team].update(boxesByTeam[team]);
      pitchPointsByTeam[team] = tracked
        .sort((a, b) => b.score - a.score)
        .map(box => projectPoint(homography, footPoint(box).x, footPoint(box).y));
    }

    const positions: Positions = [
      assignToSlots(pitchPointsByTeam[0], previousPositions[0]),
      assignToSlots(pitchPointsByTeam[1], previousPositions[1]),
    ];

    const bestBall = [...balls].sort((a, b) => b.score - a.score)[0];
    const ballPoint = bestBall ? projectPoint(homography, footPoint(bestBall).x, footPoint(bestBall).y) : null;

    return { ctx, canvas, positions, ballPoint, personCount: persons.length };
  }

  function detectCurrentFrame(video: HTMLVideoElement, homography: Mat3, previousPositions: Positions): DetectFromFrameResult | null {
    const result = detectOnCanvas(video, homography, previousPositions);
    if (!result) return null;
    return { positions: result.positions, ballPoint: result.ballPoint };
  }

  function startContinuousTracking(
    video: HTMLVideoElement, homography: Mat3, initialPositions: Positions,
    onSample: (sample: TrackingSample) => void, intervalMs = DEFAULT_INTERVAL_MS,
  ): () => void {
    let positions = initialPositions;
    let stopped = false;

    const tick = () => {
      if (stopped || video.paused || video.ended) return;
      const result = detectOnCanvas(video, homography, positions);
      if (result) {
        positions = result.positions;
        const greenRatio = computeGreenRatio(result.ctx, result.canvas.width, result.canvas.height);
        const thumb = computeThumbnail(result.ctx, result.canvas.width, result.canvas.height);
        const isCut = isShotCut(lastThumb.current, thumb);
        lastThumb.current = thumb;
        const scene = classifySceneFrame(greenRatio, result.personCount);
        const thumbnail = captureDisplayThumbnail(result.ctx, result.canvas.width, result.canvas.height);
        onSample({ tSec: video.currentTime, positions, ball: result.ballPoint, scene, isCut, thumbnail });
      }
    };

    const id = window.setInterval(tick, intervalMs);
    return () => { stopped = true; window.clearInterval(id); };
  }

  return { ready, error, detectCurrentFrame, startContinuousTracking, resetTracking, captureIdentifySnapshot };
}
