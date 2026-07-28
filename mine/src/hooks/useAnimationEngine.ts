import { useEffect, useRef, useState } from 'react';
import type { TacticPattern } from '../types/pattern';
import { FW, FH } from '../lib/pitchGeometry';
import { drawPatternFrame } from '../lib/canvasDraw/drawPatternFrame';

export function useAnimationEngine(canvasRef: React.RefObject<HTMLCanvasElement>, patterns: TacticPattern[], open: boolean) {
  const [curPat, setCurPat] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const animTime = useRef(0);
  const lastTs = useRef<number | null>(null);
  const rafId = useRef<number | null>(null);

  // Refs mirroring fast-changing state so the rAF closure (set up once per
  // `open`/`patterns` change) always reads the current values without
  // needing to restart the loop on every button click.
  const speedRef = useRef(speed); speedRef.current = speed;
  const pausedRef = useRef(paused); pausedRef.current = paused;
  const curPatRef = useRef(curPat); curPatRef.current = curPat;
  const patternsRef = useRef(patterns); patternsRef.current = patterns;

  function sizeCanvas() {
    const cv = canvasRef.current; if (!cv) return;
    const mw = window.innerWidth * 0.96, mh = (window.innerHeight - 120) * 0.84;
    const a = FW / FH; let w = mw, h = w / a;
    if (h > mh) { h = mh; w = h * a; }
    cv.width = Math.round(w); cv.height = Math.round(h);
    cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px';
  }

  useEffect(() => {
    if (!open || !patterns.length) return;
    setCurPat(0); animTime.current = 0; setPaused(false);
    sizeCanvas();
    lastTs.current = null;

    function loop(ts: number) {
      if (lastTs.current == null) lastTs.current = ts;
      const delta = (ts - lastTs.current) / 1000 * speedRef.current;
      lastTs.current = ts;
      const pat = patternsRef.current[curPatRef.current];
      if (!pausedRef.current) {
        animTime.current += delta;
        if (animTime.current >= pat.total) animTime.current = 0;
      }
      const cv = canvasRef.current;
      const ctx = cv?.getContext('2d');
      if (cv && ctx) drawPatternFrame(ctx, cv, pat, Math.min(animTime.current, pat.freeze + 0.1), curPatRef.current, patternsRef.current.length);
      rafId.current = requestAnimationFrame(loop);
    }
    rafId.current = requestAnimationFrame(loop);

    const onResize = () => sizeCanvas();
    window.addEventListener('resize', onResize);
    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, patterns]);

  return {
    curPat,
    speed,
    paused,
    setSpeed,
    togglePause: () => { setPaused(p => !p); lastTs.current = null; },
    restart: () => { animTime.current = 0; lastTs.current = null; setPaused(false); },
    prev: () => { setCurPat(p => (p - 1 + patterns.length) % patterns.length); animTime.current = 0; lastTs.current = null; setPaused(false); },
    next: () => { setCurPat(p => (p + 1) % patterns.length); animTime.current = 0; lastTs.current = null; setPaused(false); },
  };
}
