import type { NormPoint, Team } from '../../types/team';
import { fx, fy } from '../pitchGeometry';

export interface DragState {
  type: 'player' | 'ball';
  team?: 0 | 1;
  pi?: number;
}

// Outlined text reads clearly over the pitch's alternating green stripes and
// the coloured player disc, unlike a flat fill which used to disappear
// against lighter stripes/kits.
function outlinedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fill: string, strokeW: number) {
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.strokeStyle = 'rgba(0,0,0,.85)';
  ctx.lineWidth = strokeW;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function drawBoardPlayers(
  ctx: CanvasRenderingContext2D,
  teams: [Team, Team],
  positions: [NormPoint[], NormPoint[]],
  swapCandidate: { team: 0 | 1; pi: number } | null,
  drag: DragState | null,
) {
  const R = 11;
  for (let t = 0; t < 2; t++) {
    const team = teams[t as 0 | 1];
    for (let p = 0; p < 11; p++) {
      const pl = positions[t as 0 | 1][p]; if (!pl) continue;
      const pd = team.pl[p];
      const pcx = fx(pl.x), pcy = fy(pl.y);
      const isGK = pd.pos === 'GK';
      const bg = isGK ? '#f7e300' : team.bg;
      const fg = isGK ? '#000' : team.fg;
      const bord = isGK ? '#a09000' : (t === 0 ? '#800000' : '#012050');
      const isDragged = drag?.type === 'player' && drag.team === t && drag.pi === p;
      const isSwapTarget = swapCandidate?.team === t && swapCandidate.pi === p;

      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath(); ctx.ellipse(pcx + 2, pcy + 3, R + 1, R * .45, 0, 0, Math.PI * 2); ctx.fill();
      if (isDragged) { ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(pcx, pcy, R + 6, 0, Math.PI * 2); ctx.fill(); }
      if (isSwapTarget) {
        ctx.save(); ctx.strokeStyle = 'rgba(0,255,160,.95)'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(pcx, pcy, R + 8, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      ctx.fillStyle = bord; ctx.beginPath(); ctx.arc(pcx, pcy, R + 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(pcx, pcy, R, 0, Math.PI * 2); ctx.fill();

      ctx.font = `bold ${Number(pd.num) > 9 ? 9 : 11}px Arial`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = fg; ctx.fillText(String(pd.num), pcx, pcy);

      ctx.font = 'bold 10px Arial'; ctx.textBaseline = 'top';
      outlinedText(ctx, pd.n, pcx, pcy + R + 2, '#ffffff', 3);

      ctx.font = 'bold 8px Arial'; ctx.textBaseline = 'bottom';
      outlinedText(ctx, pd.pos, pcx, pcy - R - 1, isGK ? '#f7e300' : '#cfe8ff', 2.5);
    }
  }
}

export function drawBoardBall(ctx: CanvasRenderingContext2D, ball: NormPoint, dragging: boolean) {
  const bx = fx(ball.x), by = fy(ball.y);
  if (dragging) { ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(bx + 2, by + 4, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = '#aaa'; ctx.lineWidth = .7;
  ctx.beginPath(); ctx.moveTo(bx - 3, by - 4); ctx.lineTo(bx + 3, by + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx + 3, by - 4); ctx.lineTo(bx - 3, by + 4); ctx.stroke();
}
