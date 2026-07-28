import { useEffect, useRef, useState } from 'react';
import { useBoardState } from '../../state/BoardContext';
import { useAnalysisState } from '../../state/AnalysisContext';
import { usePitchDrag } from '../../hooks/usePitchDrag';
import { FH, FW } from '../../lib/pitchGeometry';
import { drawBoardPitch } from '../../lib/canvasDraw/drawBoardPitch';
import { drawBoardBall, drawBoardPlayers } from '../../lib/canvasDraw/drawBoardPlayers';
import { drawAnalysisOverlay } from '../../lib/canvasDraw/drawAnalysisOverlay';
import type { PlayerRole } from '../../types/team';

// #fc has `flex:1` in board.css so flexbox can hand it a layout box whose
// aspect ratio has nothing to do with the pitch (840x540). Left alone, the
// browser stretches the drawn raster to fill that box and distorts it —
// so pin an explicit raster+CSS size that fits the pitch aspect inside
// whatever box flex allocated.
function sizeCanvasToFit(canvas: HTMLCanvasElement) {
  canvas.style.width = ''; canvas.style.height = ''; canvas.style.flex = '';
  const availW = canvas.clientWidth || 840;
  const availH = canvas.clientHeight || Math.round(availW * FH / FW);
  let w = availW, h = Math.round(availW * FH / FW);
  if (h > availH) { h = availH; w = Math.round(h * FW / FH); }
  canvas.width = w; canvas.height = h;
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  canvas.style.flex = '0 0 auto';
}

export function PitchCanvas({ onLabelChange }: { onLabelChange: (label: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { teams, positions, ball, setPlayerPosition, swapPlayers, setBall } = useBoardState();
  const analysis = useAnalysisState();
  const roles: [PlayerRole[], PlayerRole[]] = [teams[0].pl.map(p => p.pos), teams[1].pl.map(p => p.pos)];

  const { drag, swapCandidate, pointerDown, pointerMove, pointerUp, hoverCursor } = usePitchDrag({
    canvasRef, positions, ball, roles, setPlayerPosition, swapPlayers, setBall, onLabelChange,
  });

  useEffect(() => {
    const move = (e: MouseEvent | TouchEvent) => { if (e.cancelable) e.preventDefault(); pointerMove(e); };
    const up = () => pointerUp();
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('touchend', up);
    return () => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', up);
    };
  }, [pointerMove, pointerUp]);

  const [, forceRedraw] = useState(0);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    sizeCanvasToFit(canvas);
    forceRedraw(n => n + 1);
    const onResize = () => { sizeCanvasToFit(canvas); forceRedraw(n => n + 1); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    ctx.save();
    ctx.scale(w / FW, h / FH);
    drawBoardPitch(ctx, teams[0].name, teams[1].name);
    drawAnalysisOverlay(ctx, teams, positions, analysis);
    drawBoardPlayers(ctx, teams, positions, swapCandidate, drag);
    drawBoardBall(ctx, ball, drag?.type === 'ball');
    ctx.restore();
  });

  return (
    <canvas
      id="fc"
      ref={canvasRef}
      className={drag ? 'dragging' : ''}
      onMouseDown={pointerDown}
      onTouchStart={pointerDown}
      onMouseMove={hoverCursor}
    />
  );
}
