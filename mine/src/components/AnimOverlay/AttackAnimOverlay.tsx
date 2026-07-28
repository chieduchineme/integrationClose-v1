import { useEffect, useRef } from 'react';
import { usePatternPlayer } from '../../state/PatternPlayerContext';
import { useAnimationEngine } from '../../hooks/useAnimationEngine';
import { AnimControls } from './AnimControls';

export function AttackAnimOverlay() {
  const { open, patterns, caption, close } = usePatternPlayer();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engine = useAnimationEngine(canvasRef, patterns, open);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape' && open) close(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!patterns.length) return null;

  return (
    <div id="att-overlay" className={open ? 'open' : ''}>
      <div id="att-anim-wrap">
        <canvas id="att-anim-canvas" ref={canvasRef} />
        <button id="att-close-btn" onClick={close}>Close</button>
      </div>
      <AnimControls
        pattern={patterns[engine.curPat]} curPat={engine.curPat} total={patterns.length}
        paused={engine.paused} speed={engine.speed}
        onPrev={engine.prev} onRestart={engine.restart} onPlayPause={engine.togglePause}
        onNext={engine.next} onSpeed={engine.setSpeed}
      />
      <div id="att-anim-caption">{caption}</div>
    </div>
  );
}
