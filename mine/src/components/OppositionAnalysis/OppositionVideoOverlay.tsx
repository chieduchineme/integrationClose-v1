// Opposition Video Analysis: upload one or more match videos, digitize key
// moments by reconstructing the formation on a mini pitch (drag-corrected,
// optionally pre-filled by the CV-assisted auto-placement from Phase A),
// tag each moment, and save each video as its own MatchAnalysis before
// moving to the next — all client-side, no backend.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { NormPoint, PlayerRole, Team } from '../../types/team';
import type { Positions } from '../../lib/pitchAnalysisCore';
import { applyFormation } from '../../lib/pitchGeometry';
import { FORMATION_NAMES } from '../../lib/formations';
import { ROLE_SEQUENCE } from '../../lib/squadMapping';
import { drawBoardPitch } from '../../lib/canvasDraw/drawBoardPitch';
import { drawBoardBall, drawBoardPlayers } from '../../lib/canvasDraw/drawBoardPlayers';
import { usePitchDrag } from '../../hooks/usePitchDrag';
import { useVideoTrackingSession } from '../../hooks/useVideoTrackingSession';
import { CalibrationOverlay } from './CalibrationOverlay';
import { SnapshotCaptureList } from './SnapshotCaptureList';
import { AggregateReportPanel } from './AggregateReportPanel';
import { LiveInsightsPanel } from './LiveInsightsPanel';
import { EpisodeGraphPanel } from './EpisodeGraphPanel';
import { TacticalSequenceReport } from './TacticalSequenceReport';
import { TacticalInstructionsPanel } from './TacticalInstructionsPanel';
import { AnalysisProgressPanel, type AnalysisProgress } from './AnalysisProgressPanel';
import { SavedTrackingsPanel, type SavedTracking } from './SavedTrackingsPanel';
import type { KitColors } from './TeamKitIcon';
import { useOppositionAnalysis } from '../../state/OppositionAnalysisContext';
import { makeDigitizedSnapshot, type DigitizedSnapshot, type MatchAnalysis, type PatternOutcome, type PatternType } from '../../lib/videoAnalysis/types';
import { computeSituationalInsights, type Moment } from '../../lib/videoAnalysis/situationalInsights';
import { segmentTrajectory, episodeFromSegment, computeCoverageGaps, type TrajectorySample } from '../../lib/videoAnalysis/possessionDetection';
import { buildEpisodeGraph, type EpisodeGraph } from '../../lib/videoAnalysis/tacticalGraph';
import { detectSequencePatterns } from '../../lib/videoAnalysis/sequencePatterns';
import { identifyTeams } from '../../lib/aiTacticsApi';
import type { Mat3 } from '../../lib/videoTracking/homography';

function wait(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms));
}

function nextTrackingLetterName(letterIdx: number): string {
  return `Tracking ${String.fromCharCode(65 + (letterIdx % 26))}`;
}

// Auto-tracking's default assumption when no manual calibration has been
// done: the video frame *is* the pitch (full-frame broadcast wide shot).
// Manual digitization can still calibrate a precise homography as an
// override when the camera angle doesn't match this assumption.
function defaultHomography(videoWidth: number, videoHeight: number): Mat3 {
  return [1 / videoWidth, 0, 0, 0, 1 / videoHeight, 0, 0, 0, 1];
}

const DEFAULT_TEAMS: [Team, Team] = [
  { name: 'Team A', bg: '#c0392b', fg: '#fff', formation: '4-3-3', pl: ROLE_SEQUENCE.map((pos, i) => ({ n: '', num: i + 1, pos })), subs: [] },
  { name: 'Team B', bg: '#2a7fd4', fg: '#fff', formation: '4-3-3', pl: ROLE_SEQUENCE.map((pos, i) => ({ n: '', num: i + 1, pos })), subs: [] },
];
// Neutral gray, not a specific real color — this is only shown before
// identification has run (or if it fails). A specific red/blue here would
// read as a confident, real detection even when it's actually just a
// placeholder, which is exactly what caused a team with no blue kit at all
// to show a blue jersey icon.
const DEFAULT_KIT_COLORS: [KitColors, KitColors] = [
  { shirt: '#5a6472', shorts: '#3a4250' },
  { shirt: '#5a6472', shorts: '#3a4250' },
];
const ROLES: [PlayerRole[], PlayerRole[]] = [ROLE_SEQUENCE, ROLE_SEQUENCE];
// How many early samples to wait for before trying to read the broadcast's
// team-name/crest overlay off them — enough thumbnails to likely include
// whatever graphic the broadcast shows, without waiting so long the coach
// is already deep into the match before names update.
const TEAM_ID_SAMPLE_TARGET = 8;

interface Props {
  open: boolean;
  onClose: () => void;
}

export function OppositionVideoOverlay({ open, onClose }: Props) {
  const oppo = useOppositionAnalysis();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tracking = useVideoTrackingSession();

  const [queue, setQueue] = useState<File[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoFileName, setVideoFileName] = useState('');

  const [formation, setFormation] = useState('4-3-3');
  const [positions, setPositions] = useState<Positions>(() => [applyFormation(0, '4-3-3'), applyFormation(1, '4-3-3')]);
  const [ball, setBall] = useState<NormPoint>({ x: 0.5, y: 0.5 });
  const [, setLabelHint] = useState('');

  const [patternType, setPatternType] = useState<PatternType>('attacking');
  const [outcome, setOutcome] = useState<PatternOutcome>('neutral');
  const [snapTag, setSnapTag] = useState('');
  const [snapshots, setSnapshots] = useState<DigitizedSnapshot[]>([]);
  const [analysisLabel, setAnalysisLabel] = useState('');

  const [teams, setTeams] = useState<[Team, Team]>(DEFAULT_TEAMS);
  const [kitColors, setKitColors] = useState<[KitColors, KitColors]>(DEFAULT_KIT_COLORS);
  const teamsIdentifiedRef = useRef(false);

  const [calibrating, setCalibrating] = useState(false);
  const [homography, setHomography] = useState<Mat3 | null>(null);
  const [assistError, setAssistError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [previousMoment, setPreviousMoment] = useState<Moment | null>(null);

  // Auto-analyze mode: continuous tracking only collects the raw
  // trajectory while the video plays — no segmentation decisions get made
  // frame by frame. Segmenting live meant every boundary (shot, turnover,
  // dead-ball) only ever had a causal, trailing view of the trajectory; a
  // shot whose confirming next frame hadn't arrived yet, or a fragment a
  // scene cut split off, had no way to get reconsidered once more context
  // existed. "Begin Analysis" now runs once, after tracking stops, over the
  // complete recorded buffer — full look-ahead/look-behind context for
  // every boundary decision, not just a trailing hysteresis window.
  const [autoTracking, setAutoTracking] = useState(false);
  const [trajectoryBuffer, setTrajectoryBuffer] = useState<TrajectorySample[]>([]);
  const [trackDurationS, setTrackDurationS] = useState(0);
  const [graphs, setGraphs] = useState<EpisodeGraph[]>([]);
  const [stopped, setStopped] = useState(false);
  const [analyzed, setAnalyzed] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState<AnalysisProgress | null>(null);
  const [trackingName, setTrackingName] = useState<string | null>(null);
  const [trackingStartT, setTrackingStartT] = useState(0);
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [savedTrackings, setSavedTrackings] = useState<SavedTracking[]>([]);
  const [openGraph, setOpenGraph] = useState<EpisodeGraph | null>(null);
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const stopTrackingRef = useRef<(() => void) | null>(null);
  const trackingLetterRef = useRef(0);

  const trackElapsedS = trajectoryBuffer.length > 0 ? trajectoryBuffer[trajectoryBuffer.length - 1].tSec : 0;
  const livePlayCount = useMemo(() => trajectoryBuffer.filter(s => s.scene === 'live-play').length, [trajectoryBuffer]);
  const nonPlayCount = trajectoryBuffer.length - livePlayCount;
  // Segmented once, in full, only once tracking has stopped — this is also
  // what "Begin Analysis" itself segments with, so the coverage-gap list
  // and the actual episodes always agree on the same boundaries.
  const batchSegmentation = useMemo(
    () => (stopped && trajectoryBuffer.length > 0 ? segmentTrajectory(trajectoryBuffer) : null),
    [stopped, trajectoryBuffer],
  );
  const coverageGaps = useMemo(
    () => (batchSegmentation ? computeCoverageGaps(trajectoryBuffer, batchSegmentation.discarded) : []),
    [batchSegmentation, trajectoryBuffer],
  );

  const insights = useMemo(
    () => computeSituationalInsights({ positions, ball }, previousMoment, ROLES, patternType),
    [positions, ball, previousMoment, patternType],
  );

  const { drag, swapCandidate, pointerDown, pointerMove, pointerUp, hoverCursor } = usePitchDrag({
    canvasRef, positions, ball, roles: ROLES,
    setPlayerPosition: (team, pi, pos) => setPositions(prev => {
      const next = [...prev] as Positions; const slots = [...next[team]]; slots[pi] = pos; next[team] = slots; return next;
    }),
    swapPlayers: (team, pi, pj) => setPositions(prev => {
      const next = [...prev] as Positions; const slots = [...next[team]];
      const tmp = slots[pi]; slots[pi] = slots[pj]; slots[pj] = tmp; next[team] = slots; return next;
    }),
    setBall,
    onLabelChange: setLabelHint,
  });

  useEffect(() => {
    document.addEventListener('mousemove', pointerMove as any);
    document.addEventListener('mouseup', pointerUp);
    return () => {
      document.removeEventListener('mousemove', pointerMove as any);
      document.removeEventListener('mouseup', pointerUp);
    };
  }, [pointerMove, pointerUp]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    ctx.save();
    ctx.scale(w / 840, h / 540);
    drawBoardPitch(ctx, teams[0].name, teams[1].name);
    drawBoardPlayers(ctx, teams, positions, swapCandidate, drag);
    drawBoardBall(ctx, ball, drag?.type === 'ball');
    ctx.restore();
  });

  // Auto-calibrate as soon as the video's dimensions are known, so the main
  // workflow can go straight from upload to "Start auto-tracking episode"
  // with no separate calibration step. Manual digitization can still replace
  // this with a precise click-to-calibrate homography when needed.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;
    function applyDefault() {
      if (!video!.videoWidth || !video!.videoHeight) return;
      setHomography(prev => prev ?? defaultHomography(video!.videoWidth, video!.videoHeight));
    }
    if (video.readyState >= 1) applyDefault();
    video.addEventListener('loadedmetadata', applyDefault);
    return () => video.removeEventListener('loadedmetadata', applyDefault);
  }, [videoUrl]);

  function resetBoardForNewFormation(f: string) {
    setFormation(f);
    setPositions([applyFormation(0, f), applyFormation(1, f)]);
    setBall({ x: 0.5, y: 0.5 });
  }

  function startVideoAt(index: number, files: File[]) {
    const file = files[index];
    if (!file) return;
    setVideoUrl(URL.createObjectURL(file));
    setVideoFileName(file.name);
    setAnalysisLabel(file.name.replace(/\.[^.]+$/, ''));
    setSnapshots([]);
    setHomography(null);
    setPreviousMoment(null);
    setTeams(DEFAULT_TEAMS);
    setKitColors(DEFAULT_KIT_COLORS);
    teamsIdentifiedRef.current = false;
    setTrajectoryBuffer([]);
    setTrackDurationS(0);
    setGraphs([]);
    setStopped(false);
    setAnalyzed(false);
    setAnalyzing(false);
    setAnalysisProgress(null);
    setTrackingName(null);
    setTrackingStartT(0);
    setShowSavePrompt(false);
    setSavedTrackings([]);
    setOpenGraph(null);
    trackingLetterRef.current = 0;
    stopTrackingRef.current?.();
    stopTrackingRef.current = null;
    setAutoTracking(false);
    tracking.resetTracking();
    resetBoardForNewFormation('4-3-3');
  }

  function onFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setQueue(files);
    setQueueIndex(0);
    startVideoAt(0, files);
    e.target.value = '';
  }

  function onAutoPlaceFromFrame() {
    setAssistError(null);
    const video = videoRef.current;
    if (!video) return;
    if (!homography) { setAssistError('Calibrate this camera shot first.'); return; }
    if (!tracking.ready) { setAssistError('Detection model still loading — try again in a moment.'); return; }
    const result = tracking.detectCurrentFrame(video, homography, positions);
    if (!result) { setAssistError('Could not run detection on the current frame.'); return; }
    setPositions(result.positions);
    if (result.ballPoint) setBall(result.ballPoint);
  }

  // Step-and-confirm loop: auto-advance the video by 1s, auto-pre-fill from
  // the new frame via the CV assist, and let the coach review/correct
  // before capturing — never advances or saves unattended.
  function onStepForward() {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    const target = Math.min(video.duration || video.currentTime + 1, video.currentTime + 1);
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      if (homography) onAutoPlaceFromFrame();
    };
    video.addEventListener('seeked', onSeeked);
    video.currentTime = target;
  }

  // Auto-track: continuous tracking while the video plays, collecting the
  // raw trajectory only — no segmentation happens here. Segmenting live
  // would only ever see a trailing window of context for each boundary
  // decision; "Begin Analysis" (below) segments the complete buffer in one
  // pass once tracking stops, so every boundary gets full context.
  function onStartAutoTracking() {
    setAssistError(null);
    const video = videoRef.current;
    if (!video) return;
    if (!homography) { setAssistError('Video still loading — try again in a moment.'); return; }
    if (!tracking.ready) { setAssistError('Detection model still loading — try again in a moment.'); return; }

    setTrackDurationS(Number.isFinite(video.duration) ? video.duration : 0);
    setTrajectoryBuffer([]);
    setGraphs([]);
    setStopped(false);
    setAnalyzed(false);
    setShowSavePrompt(false);
    setTrackingName(nextTrackingLetterName(trackingLetterRef.current));
    trackingLetterRef.current += 1;
    setTrackingStartT(video.currentTime);

    let localBuffer: TrajectorySample[] = [];
    // A rolling window of full-quality snapshots (separate from the tiny,
    // heavily-compressed filmstrip thumbnail) purely for the one-shot team
    // identification call below — a small blurry JPEG is a real reason a
    // vision model misjudges jersey color on real broadcast footage.
    let idSnapshots: string[] = [];

    const stop = tracking.startContinuousTracking(video, homography, positions, sample => {
      setPositions(sample.positions);
      if (sample.ball) setBall(sample.ball);
      localBuffer = [...localBuffer, sample];
      setTrajectoryBuffer(localBuffer);

      // Fire once per video, as soon as there are enough early frames to
      // likely include the broadcast's scoreboard/crest graphic — updates
      // the generic "Team A"/"Team B" placeholders in the background
      // without blocking tracking or analysis.
      if (!teamsIdentifiedRef.current) {
        const snap = tracking.captureIdentifySnapshot(video);
        if (snap) {
          idSnapshots = [...idSnapshots, snap];
          if (idSnapshots.length > 6) idSnapshots = idSnapshots.slice(-6);
        }

        if (localBuffer.length >= TEAM_ID_SAMPLE_TARGET) {
          teamsIdentifiedRef.current = true;
          const idImages = idSnapshots.map(t => t.replace(/^data:image\/\w+;base64,/, ''));
          if (idImages.length > 0) {
            identifyTeams(idImages)
              .then(({ teamAName, teamBName, teamAShirtColor, teamAShortsColor, teamBShirtColor, teamBShortsColor }) => {
                setTeams(prev => [{ ...prev[0], name: teamAName || prev[0].name }, { ...prev[1], name: teamBName || prev[1].name }]);
                setKitColors([
                  { shirt: teamAShirtColor || DEFAULT_KIT_COLORS[0].shirt, shorts: teamAShortsColor || DEFAULT_KIT_COLORS[0].shorts },
                  { shirt: teamBShirtColor || DEFAULT_KIT_COLORS[1].shirt, shorts: teamBShortsColor || DEFAULT_KIT_COLORS[1].shorts },
                ]);
              })
              .catch(() => { /* keep the generic Team A / Team B placeholders and default kit colors on failure */ });
          }
        }
      }
    });

    stopTrackingRef.current = stop;
    setAutoTracking(true);
    video.play().catch(() => {});
  }

  // Stop tracking: gathers every frame collected since "Start" into this
  // tracking session (already named Tracking A/B/... at start) and offers
  // to save it. Nothing has been segmented into sequences yet — "Begin
  // Analysis" (below) does that, once, over the whole thing.
  function onStopAutoTracking() {
    stopTrackingRef.current?.();
    stopTrackingRef.current = null;
    setAutoTracking(false);
    setStopped(true);
    setShowSavePrompt(true);
  }

  // The video reaching its natural end is the same kind of "no more frames
  // are coming" event as clicking Stop — run the batch analysis
  // automatically since there's nothing left to wait for.
  function onVideoEnded() {
    if (!autoTracking) return;
    onStopAutoTracking();
    void onBeginAnalysis();
  }

  // Begin Analysis: the single segmentation pass over the complete tracked
  // buffer — every boundary decision (shot, turnover, dead-ball, scene cut)
  // gets the whole recording as context, not just whatever had already
  // streamed in. Reuses `batchSegmentation` (already computed above for the
  // coverage-gap panel) so the episodes built here and the gaps reported
  // there always agree on the same boundaries. A trailing segment (nothing
  // closed it before tracking stopped) still counts as a real sequence now
  // that there's no more video coming to close it properly.
  async function onBeginAnalysis() {
    if (analyzing || analyzed || !batchSegmentation) return;
    setAnalyzing(true);

    const { closed, trailing } = batchSegmentation;
    const episodes = trailing ? [...closed, trailing] : closed;

    const newGraphs: EpisodeGraph[] = [];
    for (let i = 0; i < episodes.length; i++) {
      const seg = episodes[i];
      const prevSeg = i > 0 ? episodes[i - 1] : null;
      const followsTurnover = !!prevSeg && prevSeg.possessionTeam !== seg.possessionTeam;
      const graph = buildEpisodeGraph(episodeFromSegment(seg, `ep-${i}`), ROLES, followsTurnover);
      const patternCount = detectSequencePatterns(graph).length;
      newGraphs.push(graph);

      setAnalysisProgress({
        stepIdx: i, totalSteps: episodes.length,
        stepLabel: `Segmenting sequence ${i + 1} of ${episodes.length}`,
        stepDetail: `${teams[seg.possessionTeam].name} in possession — ${graph.phase} phase, ${graph.edges.length} event(s), ${patternCount} pattern(s)`,
      });
      await wait(50);
    }

    setGraphs(newGraphs);
    setAnalyzed(true);
    setAnalysisProgress(null);
    setAnalyzing(false);
  }

  function onConfirmSaveTracking() {
    if (!trackingName) return;
    const endT = trajectoryBuffer.length > 0 ? trajectoryBuffer[trajectoryBuffer.length - 1].tSec : trackingStartT;
    setSavedTrackings(prev => [...prev, { id: `trk-${Date.now()}`, name: trackingName, startT: trackingStartT, endT, graphs }]);
    setShowSavePrompt(false);
  }

  function onDismissSaveTracking() {
    setShowSavePrompt(false);
  }

  function onCaptureSnapshot() {
    const video = videoRef.current;
    const label = snapTag || insights.oneLineSummary;
    const snap = makeDigitizedSnapshot({
      label, positions, ball, videoTimeS: video?.currentTime ?? 0,
      patternType, outcome, formation,
    });
    setSnapshots(prev => [...prev, snap]);
    setPreviousMoment({ positions, ball });
    setSnapTag('');
  }

  function onSaveAnalysis() {
    if (snapshots.length === 0) return;
    const analysis: MatchAnalysis = {
      id: `match-${Date.now()}`, label: analysisLabel || videoFileName, videoFileName,
      createdAt: Date.now(), snapshots,
    };
    oppo.addAnalysis(analysis);
    const nextIndex = queueIndex + 1;
    if (nextIndex < queue.length) {
      setQueueIndex(nextIndex);
      startVideoAt(nextIndex, queue);
    } else {
      setVideoUrl(null); setVideoFileName(''); setSnapshots([]); setQueue([]); setQueueIndex(0);
    }
  }

  function handleClose() {
    videoRef.current?.pause();
    onClose();
  }

  useEffect(() => {
    function onKeydown(e: KeyboardEvent) { if (e.key === 'Escape' && open && !calibrating) handleClose(); }
    document.addEventListener('keydown', onKeydown);
    return () => document.removeEventListener('keydown', onKeydown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, calibrating]);

  return (
    <div id="oppo-overlay" className={open ? 'open' : undefined}>
      <div id="oppo-topbar">
        <span id="oppo-title">🎬 Opposition Video Analysis</span>
        <label className="oppo-upload-btn">
          Upload video(s)
          <input type="file" accept="video/*" multiple onChange={onFilesSelected} style={{ display: 'none' }} />
        </label>
        {queue.length > 1 && <span className="oppo-queue-hint">{`Video ${queueIndex + 1} of ${queue.length}`}</span>}
        <div className="oppo-topbar-spacer" />
        <button className="oppo-btn secondary" onClick={() => setReportOpen(true)}>{oppo.analyses.length} saved analyses — View Report</button>
        <button className="oppo-btn" onClick={oppo.exportJSON}>Export JSON</button>
        <label className="oppo-btn secondary">
          Import JSON
          <input type="file" accept="application/json" onChange={e => { const f = e.target.files?.[0]; if (f) oppo.importJSON(f); e.target.value = ''; }} style={{ display: 'none' }} />
        </label>
        <button id="oppo-close-btn" onClick={handleClose}>Close</button>
      </div>

      {/* Manual-mode toggle — commented out of the main workflow so that
          after upload the coach goes straight into the automatic pipeline
          (Calibrate camera -> Start auto-tracking episode -> Begin
          Analysis), with no tab to click through first. Not deleted: the
          `mode` state still defaults to 'auto' and the manual JSX branch is
          preserved (commented) below, so this can be restored by
          uncommenting both blocks.
      <div className="oppo-mode-tabs">
        <button className={`oppo-mode-tab${mode === 'auto' ? ' active' : ''}`} onClick={() => setMode('auto')}>Automatic Pipeline Analysis</button>
        <button className={`oppo-mode-tab${mode === 'manual' ? ' active' : ''}`} onClick={() => setMode('manual')}>Manual digitization (override)</button>
      </div>
      */}

      <div id="oppo-main">
        <div id="oppo-video-wrap">
          {videoUrl ? (
            <video ref={videoRef} src={videoUrl} controls className="oppo-video" onEnded={onVideoEnded} />
          ) : (
            <div className="oppo-empty-hint">Upload one or more match videos to begin. Next: start auto-tracking — the automatic pipeline segments the video into sequences, detects tactical graphs and patterns end-to-end (camera calibration is assumed from the full frame automatically).</div>
          )}
          {calibrating && videoUrl && (
            <CalibrationOverlay videoRef={videoRef} onCancel={() => setCalibrating(false)} onCalibrated={H => { setHomography(H); setCalibrating(false); }} />
          )}
        </div>

        <div id="oppo-auto-panel">
          <div className="oppo-auto-controls">
            <div className="oppo-auto-controls-row">
              {!autoTracking ? (
                <button className="oppo-btn secondary" disabled={!videoUrl} onClick={onStartAutoTracking}>Start auto-tracking</button>
              ) : (
                <button className="oppo-btn" onClick={onStopAutoTracking}>Stop tracking ({trajectoryBuffer.length} samples)</button>
              )}
              <button className="oppo-btn oppo-begin-analysis-btn" disabled={!stopped || analyzing || analyzed} onClick={onBeginAnalysis}>{analyzing ? 'Analyzing…' : analyzed ? 'Analysis complete' : 'Begin Analysis'}</button>
            </div>
            {assistError && <div className="oppo-assist-error">{assistError}</div>}
            {videoUrl && !homography && <div className="oppo-insight-detail">Loading video — auto-tracking will be ready in a moment.</div>}
            {showSavePrompt && trackingName && (
              <div className="oppo-save-prompt">
                <span>{`Save this tracking (${trackingName}, ${Math.floor(trackingStartT / 60)}:${Math.floor(trackingStartT % 60).toString().padStart(2, '0')}–${Math.floor(trackElapsedS / 60)}:${Math.floor(trackElapsedS % 60).toString().padStart(2, '0')}) to Saved Trackings?`}</span>
                <div className="oppo-save-prompt-actions">
                  <button className="oppo-btn secondary" onClick={onDismissSaveTracking}>Don't save</button>
                  <button className="oppo-btn save" onClick={onConfirmSaveTracking}>Save tracking</button>
                </div>
              </div>
            )}
          </div>

          <AnalysisProgressPanel
            autoTracking={autoTracking} trackingName={trackingName} trackElapsedS={trackElapsedS} trackDurationS={trackDurationS}
            sampleCount={trajectoryBuffer.length} livePlayCount={livePlayCount} nonPlayCount={nonPlayCount}
            stopped={stopped} analyzed={analyzed} analyzing={analyzing} analysisProgress={analysisProgress}
            coverageGaps={coverageGaps}
          />

          <TacticalSequenceReport graphs={graphs} teams={teams} kitColors={kitColors} roles={ROLES} videoUrl={videoUrl} onExpand={setOpenGraph} />

          {analyzed && !analyzing && (
            <TacticalInstructionsPanel graphs={graphs} teams={teams} />
          )}

          <SavedTrackingsPanel trackings={savedTrackings} teams={teams} kitColors={kitColors} roles={ROLES} videoUrl={videoUrl} onExpandGraph={setOpenGraph} />
        </div>

        {/* Manual digitization branch — commented out of the main workflow
            (paired with the mode-tabs comment above) so the coach can't tab
            into it after upload; the automatic pipeline panel above is now
            the only thing rendered. Left intact, not deleted, so the
            override can come back by uncommenting this and the tabs, and
            re-wrapping both branches in `mode === 'auto' ? (...) : (...)`.
        <>
            <div id="oppo-board-wrap">
              <canvas id="oppo-canvas" ref={canvasRef} width={560} height={360}
                onMouseDown={pointerDown} onTouchStart={pointerDown} onMouseMove={hoverCursor} />
              <div className="oppo-board-controls">
                <div className="oppo-control-row">
                  <label>Formation</label>
                  <select className="oppo-select" value={formation} onChange={e => resetBoardForNewFormation(e.target.value)}>
                    {FORMATION_NAMES.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div className="oppo-control-row">
                  <button className="oppo-btn secondary" disabled={!videoUrl} onClick={() => setCalibrating(true)}>
                    {homography ? 'Recalibrate camera' : 'Calibrate camera'}
                  </button>
                  <button className="oppo-btn secondary" disabled={!videoUrl} onClick={onAutoPlaceFromFrame}>Auto-place from frame</button>
                </div>
                <div className="oppo-control-row">
                  <button className="oppo-btn secondary" disabled={!videoUrl} onClick={onStepForward}>Step +1s &amp; re-detect</button>
                </div>
                {assistError && <div className="oppo-assist-error">{assistError}</div>}
                <div className="oppo-control-row">
                  <select className="oppo-select" value={patternType} onChange={e => setPatternType(e.target.value as PatternType)}>
                    <option value="attacking">Attacking</option>
                    <option value="defensive">Defensive</option>
                  </select>
                  <select className="oppo-select" value={outcome} onChange={e => setOutcome(e.target.value as PatternOutcome)}>
                    <option value="successful">Successful</option>
                    <option value="unsuccessful">Unsuccessful</option>
                    <option value="neutral">Neutral</option>
                  </select>
                </div>
                <input className="oppo-text-input" placeholder="Short label (e.g. 'Overload right half-space')" value={snapTag} onChange={e => setSnapTag(e.target.value)} />
                <button className="oppo-btn secondary" onClick={() => setSnapTag(insights.oneLineSummary)}>Use suggested label</button>
                <button className="oppo-btn" disabled={!videoUrl} onClick={onCaptureSnapshot}>Confirm &amp; capture snapshot</button>
              </div>
            </div>

            <LiveInsightsPanel insights={insights} teams={teams} atkTeam={patternType === 'attacking' ? 0 : 1} />

            <div id="oppo-snap-panel">
              <input className="oppo-text-input" placeholder="Analysis label (defaults to file name)" value={analysisLabel} onChange={e => setAnalysisLabel(e.target.value)} />
              <SnapshotCaptureList snapshots={snapshots} onRemove={id => setSnapshots(prev => prev.filter(s => s.id !== id))} />
              <button className="oppo-btn save" disabled={snapshots.length === 0} onClick={onSaveAnalysis}>
                Save Analysis{queue.length > 1 && queueIndex + 1 < queue.length ? ' & Next Video' : ''}
              </button>
            </div>
        </>
        */}
      </div>
      <AggregateReportPanel open={reportOpen} onClose={() => setReportOpen(false)} />
      <EpisodeGraphPanel graph={openGraph} teams={teams} roles={ROLES} videoUrl={videoUrl} onClose={() => setOpenGraph(null)} />
    </div>
  );
}
