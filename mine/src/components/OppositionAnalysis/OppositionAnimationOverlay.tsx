// Plays back a digitized snapshot sequence using the existing pattern
// animation engine (drawPatternFrame / getState, unmodified — same engine
// that renders the 4 scripted patterns elsewhere in the app), plus a
// commentary panel synced to the current phase, surfacing real values from
// the Tactical Geometry Engine (Team Shape, Free Man, Pressure, Pattern
// Recognition, Decision Quality) rather than templated filler.
import { useEffect, useRef, useState } from 'react';
import { FW, FH } from '../../lib/pitchGeometry';
import { drawPatternFrame } from '../../lib/canvasDraw/drawPatternFrame';
import type { BuiltPattern } from '../../lib/videoAnalysis/buildPattern';

const SPEEDS = [0.5, 1, 2] as const;

interface Props {
  open: boolean;
  built: BuiltPattern | null;
  onClose: () => void;
}

export function OppositionAnimationOverlay({ open, built, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [animTime, setAnimTime] = useState(0);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const rafId = useRef<number | null>(null);
  const lastTs = useRef<number | null>(null);
  const pausedRef = useRef(paused); pausedRef.current = paused;
  const speedRef = useRef(speed); speedRef.current = speed;

  useEffect(() => {
    if (!open || !built) return;
    setAnimTime(0); setPaused(false); lastTs.current = null;
    const pat = built.pattern;

    function sizeCanvas() {
      const cv = canvasRef.current; if (!cv) return;
      const mw = window.innerWidth * 0.7, mh = (window.innerHeight - 140) * 0.86;
      const a = FW / FH; let w = mw, h = w / a;
      if (h > mh) { h = mh; w = h * a; }
      cv.width = Math.round(w); cv.height = Math.round(h);
      cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px';
    }
    sizeCanvas();

    function loop(ts: number) {
      if (lastTs.current == null) lastTs.current = ts;
      const delta = (ts - lastTs.current) / 1000 * speedRef.current;
      lastTs.current = ts;
      setAnimTime(prev => {
        if (pausedRef.current) return prev;
        const next = prev + delta;
        return next >= pat.total ? 0 : next;
      });
      rafId.current = requestAnimationFrame(loop);
    }
    rafId.current = requestAnimationFrame(loop);
    const onResize = () => sizeCanvas();
    window.addEventListener('resize', onResize);
    return () => { if (rafId.current) cancelAnimationFrame(rafId.current); window.removeEventListener('resize', onResize); };
  }, [open, built]);

  useEffect(() => {
    const cv = canvasRef.current, ctx = cv?.getContext('2d');
    if (!cv || !ctx || !built) return;
    drawPatternFrame(ctx, cv, built.pattern, Math.min(animTime, built.pattern.freeze + 0.1), 0, 1);
  }, [animTime, built]);

  if (!built) return null;

  let phaseIdx = 0;
  for (let i = built.pattern.phases.length - 1; i >= 0; i--) {
    if (animTime >= built.pattern.phases[i].t) { phaseIdx = i; break; }
  }
  const digest = built.digests[phaseIdx];

  return (
    <div id="oppo-anim-overlay" className={open ? 'open' : undefined}>
      <div id="oppo-anim-topbar">
        <span id="oppo-anim-title">{built.pattern.name}</span>
        <button id="oppo-anim-close" onClick={onClose}>Close</button>
      </div>
      <div id="oppo-anim-body">
        <div id="oppo-anim-canvas-wrap">
          <canvas ref={canvasRef} />
          <div className="oppo-anim-controls">
            <button className="oppo-btn secondary" onClick={() => setAnimTime(0)}>Restart</button>
            <button className="oppo-btn" onClick={() => setPaused(p => !p)}>{paused ? 'Resume' : 'Pause'}</button>
            {SPEEDS.map(s => (
              <button key={s} className={`oppo-btn secondary${speed === s ? ' active' : ''}`} onClick={() => setSpeed(s)}>{s}×</button>
            ))}
          </div>
        </div>
        <div id="oppo-anim-commentary">
          <div className="oppo-commentary-title">Engine commentary — {built.pattern.phases[phaseIdx]?.label}</div>
          {digest && (
            <div className="oppo-commentary-body">
              <div className="oppo-commentary-row"><span>Team Shape</span><b>{digest.structureRating}% structure rating</b></div>
              <div className="oppo-commentary-row-detail">{digest.weakness}</div>
              <div className="oppo-commentary-row"><span>Free Man</span><b>{digest.freeManSummary}</b></div>
              <div className="oppo-commentary-row"><span>Pressure</span><b>{digest.pressureSummary}</b></div>
              <div className="oppo-commentary-row"><span>Pattern Recognition</span><b>{digest.patternLabel}</b></div>
              <div className="oppo-commentary-row"><span>Decision Quality</span><b>{digest.decisionSummary}</b></div>
              <div className="oppo-commentary-legend">
                <span className="oppo-legend-dot positive" /> Best unused option &nbsp;
                <span className="oppo-legend-dot negative" /> Riskiest available option
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
