import { fx, fy } from '../pitchGeometry';
import type { Positions } from '../pitchAnalysisCore';
import type { PassingLane } from '../pitchAnalysisPassing';
import type { PassingTriangle } from '../pitchAnalysisPassing';

export function drawPassingLanes(ctx: CanvasRenderingContext2D, positions: Positions, team: 0 | 1, lanes: PassingLane[]) {
  lanes.forEach(({ i, j, clear }) => {
    const a = positions[team][i], b = positions[team][j];
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = clear ? 2 : 1.2;
    ctx.strokeStyle = clear ? 'rgba(80,220,130,0.75)' : 'rgba(220,80,80,0.45)';
    ctx.beginPath(); ctx.moveTo(fx(a.x), fy(a.y)); ctx.lineTo(fx(b.x), fy(b.y)); ctx.stroke();
    ctx.restore();
  });
}

export function drawPassingTriangles(ctx: CanvasRenderingContext2D, positions: Positions, team: 0 | 1, triangles: PassingTriangle[]) {
  triangles.forEach(({ pi, pj, pk, clearAB, clearBC, clearAC }, idx) => {
    const a = positions[team][pi], b = positions[team][pj], c = positions[team][pk];
    const alpha = Math.max(0.25, 0.72 - idx * 0.08);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fx(a.x), fy(a.y)); ctx.lineTo(fx(b.x), fy(b.y)); ctx.lineTo(fx(c.x), fy(c.y));
    ctx.closePath();
    ctx.fillStyle = `rgba(255,215,0,${alpha * 0.18})`; ctx.fill();
    ([[pi, pj, clearAB], [pj, pk, clearBC], [pi, pk, clearAC]] as const).forEach(([ii, jj, cl]) => {
      const p1 = positions[team][ii], p2 = positions[team][jj];
      ctx.setLineDash(cl ? [] : [5, 4]);
      ctx.lineWidth = cl ? 2.2 : 1.4;
      ctx.strokeStyle = cl ? `rgba(255,215,0,${alpha * 0.9})` : `rgba(255,160,0,${alpha * 0.55})`;
      ctx.beginPath(); ctx.moveTo(fx(p1.x), fy(p1.y)); ctx.lineTo(fx(p2.x), fy(p2.y)); ctx.stroke();
    });
    ctx.restore();
  });
}
