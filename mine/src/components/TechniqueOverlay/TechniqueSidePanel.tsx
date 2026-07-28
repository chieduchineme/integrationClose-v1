// "Live Joint Readouts" + "AI Coaching Feedback" boxes. Replaces the source's
// updateReadouts()/renderFeedback() DOM-string building with JSX, same fields
// and rounding (toFixed(1)) as technique-analysis.js.
import type { MicroEvents, TechniqueFeedback } from '../../types/technique';

interface Props {
  liveMicro: MicroEvents | null;
  analyzing: boolean;
  analyzeDisabled: boolean;
  status: string;
  statusIsError: boolean;
  feedback: TechniqueFeedback | null;
  onAnalyzeClick: () => void;
}

export function TechniqueSidePanel({ liveMicro, analyzing, analyzeDisabled, status, statusIsError, feedback, onAnalyzeClick }: Props) {
  return (
    <div id="tech-side-panel">
      <div className="tech-box">
        <div className="tech-box-title">Live Joint Readouts</div>
        <div id="tech-readouts">
          {liveMicro ? (
            <>
              Torso lean: <b>{liveMicro.torsoLean.toFixed(1)}&deg;</b><br />
              Hip rotation: <b>{liveMicro.hipRotation.toFixed(1)}&deg;</b><br />
              Shoulder rotation: <b>{liveMicro.shoulderRotation.toFixed(1)}&deg;</b><br />
              Left knee flexion: <b>{liveMicro.lKnee.toFixed(1)}&deg;</b><br />
              Right knee flexion: <b>{liveMicro.rKnee.toFixed(1)}&deg;</b><br />
              Left elbow angle: <b>{liveMicro.lElbow.toFixed(1)}&deg;</b><br />
              Right elbow angle: <b>{liveMicro.rElbow.toFixed(1)}&deg;</b>
            </>
          ) : '—'}
        </div>
      </div>
      <div className="tech-box">
        <div className="tech-box-title">AI Coaching Feedback</div>
        <button
          className="tech-btn"
          id="tech-analyze-btn"
          disabled={analyzeDisabled || analyzing}
          style={{ width: '100%', marginBottom: 6 }}
          onClick={onAnalyzeClick}
        >
          Analyze Technique (AI)
        </button>
        <div id="tech-status" className={statusIsError ? 'error' : undefined}>{status}</div>
        <div id="tech-feedback">
          {feedback && (
            <>
              <div className="tf-score">{Math.round(feedback.overall_score)}/100</div>
              <div className="tf-summary">{feedback.summary}</div>
              {(feedback.strengths || []).map((s, i) => (
                <div className="tf-strength" key={i}>&#10003; {s}</div>
              ))}
              {(feedback.issues || []).map((issue, i) => (
                <div className="tf-issue" key={i}>
                  <b>{issue.phase}</b>: {issue.description}<br />
                  <span className="tf-drill">Drill: {issue.drill}</span>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
