// Transparency for the tracking -> sequence -> analysis pipeline: a live
// progress bar while a tracking is running (samples collected, how many
// were readable as live play), then — once "Stop tracking" is clicked —
// a plain readout of what's ready for "Begin Analysis" to segment (nothing
// is segmented into sequences until that single batch pass runs), a
// progress bar while that pass runs, and, once it's done, exactly which
// seconds got left out of every sequence and why.
import type { CoverageGap } from '../../lib/videoAnalysis/possessionDetection';

export interface AnalysisProgress {
  stepIdx: number;
  totalSteps: number;
  stepLabel: string;
  stepDetail: string;
}

interface Props {
  autoTracking: boolean;
  trackingName: string | null;
  trackElapsedS: number;
  trackDurationS: number;
  sampleCount: number;
  livePlayCount: number;
  nonPlayCount: number;
  stopped: boolean;
  analyzed: boolean;
  analyzing: boolean;
  analysisProgress: AnalysisProgress | null;
  coverageGaps: CoverageGap[];
}

function fmtT(tSec: number): string {
  const m = Math.floor(tSec / 60), s = Math.floor(tSec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function AnalysisProgressPanel({
  autoTracking, trackingName, trackElapsedS, trackDurationS, sampleCount, livePlayCount, nonPlayCount,
  stopped, analyzed, analyzing, analysisProgress, coverageGaps,
}: Props) {
  if (autoTracking) {
    const pct = trackDurationS > 0 ? Math.min(100, (trackElapsedS / trackDurationS) * 100) : 0;
    return (
      <div className="oppo-progress-panel">
        <div className="oppo-progress-head">{trackingName} — live tracking — {fmtT(trackElapsedS)} / {trackDurationS > 0 ? fmtT(trackDurationS) : '?:??'}</div>
        <div className="oppo-progress-bar-track"><div className="oppo-progress-bar-fill" style={{ width: `${pct}%` }} /></div>
        <div className="oppo-progress-detail">
          {sampleCount} sample(s) collected — {livePlayCount} classified live-play, {nonPlayCount} filtered out (replay/close-up/crowd/graphic).
        </div>
      </div>
    );
  }

  if (analyzing && analysisProgress) {
    const pct = ((analysisProgress.stepIdx + 1) / analysisProgress.totalSteps) * 100;
    return (
      <div className="oppo-progress-panel">
        <div className="oppo-progress-head">Segmenting the full recording into sequences</div>
        <div className="oppo-progress-bar-track"><div className="oppo-progress-bar-fill" style={{ width: `${pct}%` }} /></div>
        <div className="oppo-progress-detail">{analysisProgress.stepLabel}{analysisProgress.stepDetail ? ` — ${analysisProgress.stepDetail}` : ''}</div>
      </div>
    );
  }

  if (stopped) {
    return (
      <div className="oppo-progress-panel">
        <div className="oppo-progress-head">{trackingName} stopped — {sampleCount} sample(s) collected ({livePlayCount} live-play)</div>
        <div className="oppo-progress-detail">
          {analyzed
            ? 'Full recording segmented and analyzed — see the sequences below.'
            : 'Nothing segmented yet — click "Begin Analysis" to divide the whole recording into sequences.'}
        </div>
        {coverageGaps.length > 0 && (
          <div className="oppo-coverage-gaps">
            <div className="oppo-coverage-gaps-head">{`${coverageGaps.length} time range${coverageGaps.length === 1 ? '' : 's'} left out of every sequence:`}</div>
            {coverageGaps.map((g, i) => (
              <div className="oppo-coverage-gap" key={i}>
                <span className="oppo-coverage-gap-time">{`${fmtT(g.startT)}–${fmtT(g.endT)}`}</span>
                <span className="oppo-coverage-gap-reason">{g.reason}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}
