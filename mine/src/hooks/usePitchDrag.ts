import { useCallback, useRef, useState } from 'react';
import type { NormPoint, PlayerRole, TeamIndex } from '../types/team';
import { clientToLogical, fx, fy, normFromLogical } from '../lib/pitchGeometry';

export interface DragTarget { type: 'player' | 'ball'; team?: TeamIndex; pi?: number }
export type SwapCandidate = { team: TeamIndex; pi: number } | null;

interface Args {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  positions: [NormPoint[], NormPoint[]];
  ball: NormPoint;
  roles: [PlayerRole[], PlayerRole[]];
  setPlayerPosition: (team: TeamIndex, pi: number, pos: NormPoint) => void;
  swapPlayers: (team: TeamIndex, pi: number, pj: number) => void;
  setBall: (pos: NormPoint) => void;
  onLabelChange: (label: string) => void;
}

function hitTest(positions: [NormPoint[], NormPoint[]], ball: NormPoint, lx: number, ly: number, exclude?: { team: TeamIndex; pi: number }): DragTarget | null {
  for (let t = 0 as TeamIndex; t < 2; t = (t + 1) as TeamIndex) {
    for (let p = 0; p < 11; p++) {
      if (exclude && exclude.team === t && exclude.pi === p) continue;
      const pl = positions[t][p]; if (!pl) continue;
      if (Math.hypot(lx - fx(pl.x), ly - fy(pl.y)) <= 16) return { type: 'player', team: t, pi: p };
    }
  }
  if (Math.hypot(lx - fx(ball.x), ly - fy(ball.y)) <= 10) return { type: 'ball' };
  return null;
}

// Swapping is only meaningful within the same team, and a goalkeeper may
// only trade places with another goalkeeper (never with an outfield player).
function canSwap(roles: [PlayerRole[], PlayerRole[]], a: { team: TeamIndex; pi: number }, b: { team: TeamIndex; pi: number }) {
  if (a.team !== b.team) return false;
  const aGK = roles[a.team][a.pi] === 'GK';
  const bGK = roles[b.team][b.pi] === 'GK';
  return aGK === bGK;
}

export function usePitchDrag({ canvasRef, positions, ball, roles, setPlayerPosition, swapPlayers, setBall, onLabelChange }: Args) {
  const [drag, setDrag] = useState<DragTarget | null>(null);
  const [swapCandidate, setSwapCandidate] = useState<SwapCandidate>(null);
  const lastLogical = useRef<{ lx: number; ly: number } | null>(null);

  const pointerDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current; if (!canvas) return;
    const point = 'touches' in e ? e.touches[0] : (e as React.MouseEvent);
    const { lx, ly } = clientToLogical(canvas, point.clientX, point.clientY);
    const hit = hitTest(positions, ball, lx, ly);
    if (!hit) return;
    e.preventDefault();
    setDrag(hit);
    lastLogical.current = { lx, ly };
  }, [canvasRef, positions, ball]);

  const pointerMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!drag) return;
    const canvas = canvasRef.current; if (!canvas) return;
    const point = 'touches' in e ? e.touches[0] : e;
    if (!point) return;
    const { lx, ly } = clientToLogical(canvas, point.clientX, point.clientY);
    lastLogical.current = { lx, ly };
    const pos = normFromLogical(lx, ly);

    if (drag.type === 'player' && drag.team !== undefined && drag.pi !== undefined) {
      setPlayerPosition(drag.team, drag.pi, pos);
      const target = hitTest(positions, ball, lx, ly, { team: drag.team, pi: drag.pi });
      const candidate = target?.type === 'player' && target.team !== undefined && target.pi !== undefined
        && canSwap(roles, { team: drag.team, pi: drag.pi }, { team: target.team, pi: target.pi })
        ? { team: target.team, pi: target.pi } : null;
      setSwapCandidate(candidate);
      const pd = roles[drag.team][drag.pi];
      onLabelChange(`${pd}  -  (${(pos.x * 100).toFixed(0)}%, ${(pos.y * 100).toFixed(0)}%)`);
    } else {
      setBall(pos);
      onLabelChange(`Ball (${(pos.x * 100).toFixed(0)}%, ${(pos.y * 100).toFixed(0)}%)`);
    }
  }, [drag, canvasRef, positions, ball, roles, setPlayerPosition, setBall, onLabelChange]);

  const pointerUp = useCallback(() => {
    if (drag?.type === 'player' && drag.team !== undefined && drag.pi !== undefined && swapCandidate) {
      swapPlayers(drag.team, drag.pi, swapCandidate.pi);
    }
    setDrag(null);
    setSwapCandidate(null);
    lastLogical.current = null;
    onLabelChange('');
  }, [drag, swapCandidate, swapPlayers, onLabelChange]);

  const hoverCursor = useCallback((e: React.MouseEvent) => {
    if (drag) return;
    const canvas = canvasRef.current; if (!canvas) return;
    const { lx, ly } = clientToLogical(canvas, e.clientX, e.clientY);
    canvas.style.cursor = hitTest(positions, ball, lx, ly) ? 'grab' : 'default';
  }, [drag, canvasRef, positions, ball]);

  return { drag, swapCandidate, pointerDown, pointerMove, pointerUp, hoverCursor };
}
