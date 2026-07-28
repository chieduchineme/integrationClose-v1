# Opposition Analysis via Video — Real CV Pipeline + Video Analysis Feature

## Context

The user wants a 7th landing-page feature: analyze an opposition team from uploaded match video(s), aggregate multiple match analyses, and animate the resulting patterns (successful/unsuccessful, "positive"/"negative" alternatives) with running commentary drawn from every sub-engine of the already-built Tactical Geometry Engine.

This app has no existing multi-player video tracking — the only video/ML capability today is MediaPipe **PoseLandmarker** (single-person skeleton, used by Technique Analysis). A "zero-manual-effort" broadcast tracking system (real player detection + persistent tracking + team classification + pitch calibration, robust to broadcast camera cuts/zooms) is a serious computer-vision project on its own. The user has explicitly asked for that real pipeline to be built first, as its own capability, and then reused by the video-analysis feature. This plan is split into two phases accordingly.

**What "real" means here, concretely** (so expectations are set correctly): this will use MediaPipe's **Object Detector** task (same library/CDN pattern already used for PoseLandmarker — no new dependency), which is a genuine pretrained COCO detector (includes `person` and `sports ball` classes) — not a custom-trained model. On top of that we build real, working classical-CV logic: homography-based pitch calibration, IOU-based frame-to-frame tracking, and jersey-color team clustering. This is a legitimate, functioning pipeline with real, documented limitations (manual per-shot calibration, occlusion causes track loss, misdetections need human correction) — not a fabricated "magic" auto-tracker. The output feeds a human-reviewed digitization step, not a fully hands-off result.

## Phase A — Broadcast Player-Tracking Pipeline (standalone capability)

New folder `mine/src/lib/videoTracking/`:

1. **`objectDetector.ts`** — loads MediaPipe `ObjectDetector` (`FilesetResolver.forVisionTasks` + `ObjectDetector.createFromOptions`, mirroring the exact pattern in `src/hooks/usePoseLandmarker.ts`), exposes `detectFrame(video, timestampMs) → Detection[]` filtered to `person` / `sports ball` categories with bounding boxes.
2. **`homography.ts`** — `computeHomography(pointPairs: {video:{x,y}, pitch:{x,y}}[]) → Mat3` via Direct Linear Transform (solve the 3x3 homography from ≥4 point correspondences using Gaussian elimination on the 8-unknown linear system — pure TS, no external linear-algebra dependency) and `projectPoint(H, x, y) → NormPoint` in the app's existing normalized pitch space.
3. **`teamClassifier.ts`** — samples average shirt-region RGB per detected person box, runs a small k-means (k=2, with outlier handling for goalkeeper/referee kits) to cluster boxes into two teams.
4. **`tracker.ts`** — greedy IOU-based frame-to-frame association (assigns persistent track IDs across consecutive sampled frames) plus nearest-available-slot assignment onto the app's fixed 11-slot convention (index 0 = GK, 1–10 outfield) used everywhere else in the codebase (`pitchAnalysisCore.ts`'s `Positions` type).
5. **`useVideoTrackingSession.ts`** — orchestrating hook (mirrors `useTechniqueSession.ts` / `useTechniqueDetectLoop.ts`): given a paused/current video frame + the active homography, returns a suggested `{ positions, ball }` pre-fill for the digitization board.
6. **`CalibrationOverlay.tsx`** — lets the coach click ≥4 known pitch landmarks on the paused frame (dropdown to label each click, e.g. "penalty box near corner"), computing and storing the homography for the current camera shot; must be redone after a significant camera cut/zoom (detected by a simple frame-difference heuristic, or manually triggered by the coach).

**Explicit limitations surfaced in the UI** (not hidden): requires a reasonably wide/stable broadcast angle; homography must be recalibrated per camera shot; detections and team assignment are frequently imperfect and are corrected by the human in Phase B's digitization step, not trusted blindly.

**Phase A verification**: 
- Deterministic unit-style checks (no video needed) for `homography.ts` against hand-built synthetic point correspondences, and for `tracker.ts`'s IOU matching / slot assignment against constructed bounding-box sequences.
- Load `ObjectDetector` in the browser preview and confirm it initializes and returns detections against a real camera feed (webcam, same capture path already used by Technique Analysis) or a short user-supplied clip — confirms the model loads and runs end-to-end before Phase B depends on it.

## Phase B — Opposition Video Analysis feature (7th landing tile)

Builds on Phase A's pipeline for placement assistance; the actual tactical data model, storage, aggregation, and animation are independent of whether positions were placed by the CV assist or dragged manually (coach can always correct/override).

### Data model — `src/lib/videoAnalysis/types.ts`
```ts
interface DigitizedSnapshot extends TacticalSnapshot {   // reuses existing shape from tacticalMemory.ts
  videoTimeS: number;
  patternType: 'attacking' | 'defensive';
  outcome: 'successful' | 'unsuccessful' | 'neutral';
  formation: string;   // one of FORMATION_NAMES, drives role lookup below
}
interface MatchAnalysis {
  id: string; label: string; videoFileName: string; createdAt: number;
  snapshots: DigitizedSnapshot[];
}
interface AggregateReport { /* see below */ }
```
`src/lib/videoAnalysis/roleTemplates.ts` — small static `DEFAULT_ROLES_BY_FORMATION` lookup (one entry per `FORMATION_NAMES` value, following the same GK/RB/CB.../ST/LW slot-order convention already implicit in `applyFormation`), since digitized opposition players aren't tied to real squad data and the Tactical Geometry Engine needs `roles` to run its role-aware sub-engines.

### Persistence — `src/lib/videoAnalysis/store.ts`
- `loadStore()` / `saveStore(store)` via `localStorage` (key e.g. `soccer-os:oppo-analysis`) — confirmed via research that **no** localStorage/export pattern exists yet in this codebase, so this is new, self-contained.
- `exportStoreAsJSON()` (Blob + download link) and `importStoreFromJSON(file)` for portability, per the "save as JSON" requirement.
- Each `MatchAnalysis` is persisted to `localStorage` as soon as the coach clicks "Save Analysis" for that video — satisfying "saving the first (set) before adding others" — before they move on to the next upload.

### State — `src/state/OppositionAnalysisContext.tsx`
Single provider (mirrors `TacticalEngineContext`'s combined open+data shape): overlay open/close, `analyses`, `addAnalysis`, `removeAnalysis`, `computeAggregate` (cached), `exportJSON`, `importJSON`. Persists on every mutation.

### Digitization UI — `src/components/OppositionAnalysis/OppositionVideoOverlay.tsx`
- Multi-file `<input type="file" multiple>` — queues uploaded videos, processes one at a time ("one video → one analysis"); "up to 3" is a UI suggestion (labeled "last 3 highlight matches"), not a hard cap.
- Native `<video>` playback identical to `TechniqueOverlay`'s pattern, plus a mini pitch canvas with **local component state** (not the global `BoardContext`, so it never clobbers the user's live board session) reusing existing pure primitives: `applyFormation` (initial layout for the chosen formation), `usePitchDrag`, and `drawBoardPitch` / `drawBoardPlayers` / `drawBoardBall` from `lib/canvasDraw`.
- "Auto-place from frame" button invokes Phase A's `useVideoTrackingSession` to pre-fill positions from the current paused frame (requires calibration done once per shot); coach drag-corrects as needed — this is the semi-automatic assist.
- "Capture snapshot" tags the current board state with `videoTimeS`, `patternType`, `outcome`, short label → appended to the in-progress `MatchAnalysis`.
- "Save Analysis" finalizes + persists; "Add Another Video" resumes the upload queue or accepts a new one.

### Aggregation — `src/lib/videoAnalysis/aggregate.ts`
For every snapshot across every saved `MatchAnalysis` (optionally filtered by `patternType`/`outcome`), runs `computeTacticalGeometry(positions, roles, ball, atkTeam)` (existing aggregator from the already-built Tactical Geometry Engine, `src/lib/tacticalEngine/index.ts`) using roles from `roleTemplates.ts`, then rolls up:
- Formation frequency across snapshots/matches
- Recurring `patternRecognition` labels (frequency count, e.g. "Overlap — RB/RW: 5×")
- Average `teamShape.structureRating` + most common `weakness` text
- Most frequent `numericalSuperiority` underload zones (coaching target areas)
- Successful vs. unsuccessful sequence comparison (group by `outcome`, compare average Team Shape rating / Free Man usefulness / Pressure intensity between the two groups) — a genuinely computed comparative insight, not a canned statement.

Rendered in `src/components/OppositionAnalysis/AggregateReportPanel.tsx`, reusing the `StatGrid`/`Chip` presentational helpers already built in `TacticalSections/common.tsx`.

### Animation with commentary + positive/negative possibilities
- `src/lib/videoAnalysis/buildPattern.ts` — `buildTacticPatternFromAnalysis(analysis, snapshotIds?) → TacticPattern`, converting an ordered snapshot subset into the existing `TacticPattern` shape (`src/data/patterns.ts`) consumed by the already-built `PatternPlayerContext` / `AttackAnimOverlay` / `getState` interpolation engine (`src/lib/animEngine/animMath.ts`) — reused as-is, confirmed generic enough to accept any `TacticPattern[]`.
  - `keyframes` from snapshot positions/ball spaced by real `videoTimeS` deltas (scaled to a sane animation duration).
  - `phases` captions from each snapshot's label/outcome.
  - `passes` (actual, solid) inferred between consecutive keyframes via `nearestPlayerToBall` (existing helper, `tacticalEngine/shared.ts`).
- **Extend `TacticPattern`** with an optional `ghostPasses` array (kind: `'positive' | 'negative'`, plus a short label) and extend `drawPatternFrame.ts` to render them dashed and color-coded, distinct from the solid "actual" pass arrows.
  - Positive ghost = `recommendation.mostValuableLane` from `computeTacticalGeometry` at that phase (best unused option).
  - Negative ghost = the live `lineOfSight` option with highest `interceptionPct`/lowest confidence that was actually available (the riskiest alternative that was on).
  - Scoped explicitly to passing-lane choices for v1 (clearly the most demonstrable); noted as extensible to other engines' "what-if" branches later, not a false claim of full coverage.
- **Commentary panel**: extends the animation overlay with a synced "engine digest" per phase (computed once per snapshot, not per animation frame) pulling from `teamShape`, `freeMen`, `pressureMap`, `numericalSuperiority`, `patterns` (recognition), and `decisionQuality` — directly satisfying "explain in detail using every possible subengine," grounded in real computed values rather than templated filler.

### Landing tile — `src/components/Landing/LandingScreen.tsx`
7th `FeatureTile` ("Opposition Video Analysis", 🎬), opening `OppositionVideoOverlay` directly (no team-picker needed — this is independent of the two boarded teams).

### Wiring — `src/App.tsx`
New `OppositionAnalysisProvider` alongside existing providers; render `<OppositionVideoOverlay/>` next to `<TechniqueOverlay/>`.

## Execution plan
Implement in the same staged-batch style as the Tactical Geometry Engine build (verify `tsc`/`vite build` after each batch):
1. Phase A batch 1: `objectDetector.ts`, `homography.ts` + synthetic verification
2. Phase A batch 2: `teamClassifier.ts`, `tracker.ts` + synthetic verification
3. Phase A batch 3: `useVideoTrackingSession.ts`, `CalibrationOverlay.tsx` + live browser check (model loads, detections render)
4. Phase B batch 1: data model, store, role templates
5. Phase B batch 2: `OppositionVideoOverlay.tsx` + digitization UI (manual placement working end-to-end first, CV assist wired in after)
6. Phase B batch 3: aggregation + `AggregateReportPanel`
7. Phase B batch 4: `buildPattern.ts`, `ghostPasses` rendering, commentary panel
8. Phase B batch 5: landing tile + provider wiring
9. Final verification: full walkthrough in preview — upload/simulate a video, digitize 3+ snapshots manually, save analysis, add a second analysis, view aggregate report, animate with ghost passes and commentary, confirm localStorage persistence survives reload, confirm JSON export/import round-trips.

## Verification plan
- `npx tsc --noEmit` and `npx vite build` after every batch.
- Preview walkthrough per the final step above, using the existing `tactics-frontend` launch config; screenshot the digitization board, aggregate report, and an animated ghost-pass frame as evidence.