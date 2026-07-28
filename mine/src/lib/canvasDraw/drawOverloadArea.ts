import type { Team } from '../../types/team';
import { fx, fy } from '../pitchGeometry';
import type { Positions } from '../pitchAnalysisCore';
import type { OverloadArea } from '../pitchAnalysisOverload';

export function drawOverloadArea(
  ctx: CanvasRenderingContext2D,
  teams: [Team, Team],
  positions: Positions,
  atkTeam: 0 | 1,
  overload: OverloadArea,
) {
  const { hull, atkIn, defIn } = overload;
  ctx.save();

  if (hull.length >= 3) {
    ctx.beginPath();
    ctx.moveTo(fx(hull[0].x), fy(hull[0].y));
    for (let i = 1; i < hull.length; i++) ctx.lineTo(fx(hull[i].x), fy(hull[i].y));
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,210,120,0.13)'; ctx.fill();
    ctx.shadowColor = 'rgba(0,230,130,0.65)'; ctx.shadowBlur = 18;
    ctx.strokeStyle = 'rgba(0,230,130,0.82)'; ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else {
    const ax = fx(hull[0].x), ay = fy(hull[0].y);
    const bx = fx(hull[1].x), by = fy(hull[1].y);
    const r = 28;
    const angle = Math.atan2(by - ay, bx - ax);
    ctx.beginPath();
    ctx.arc(ax, ay, r, angle + Math.PI / 2, angle - Math.PI / 2);
    ctx.arc(bx, by, r, angle - Math.PI / 2, angle + Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,210,120,0.10)'; ctx.fill();
    ctx.shadowColor = 'rgba(0,230,130,0.55)'; ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(0,230,130,0.70)'; ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]); ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;
  }

  const cx = atkIn.reduce((s, p) => s + positions[atkTeam][p].x, 0) / atkIn.length;
  const cy = atkIn.reduce((s, p) => s + positions[atkTeam][p].y, 0) / atkIn.length;
  const bx0 = fx(cx), by0 = fy(cy);

  ctx.fillStyle = 'rgba(0,0,0,0.60)';
  ctx.beginPath(); ctx.roundRect(bx0 - 22, by0 - 10, 44, 20, 4); ctx.fill();
  ctx.fillStyle = 'rgba(0,240,140,0.95)';
  ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${atkIn.length}v${defIn.length}`, bx0, by0);

  const atkNames = atkIn.map(p => teams[atkTeam].pl[p].n).join('  -  ');
  ctx.fillStyle = 'rgba(0,240,140,0.82)';
  ctx.font = 'bold 7.5px Arial'; ctx.textBaseline = 'top';
  ctx.fillText(atkNames, bx0, by0 + 13);

  const defTeam = (1 - atkTeam) as 0 | 1;
  if (defIn.length > 0) {
    const defNames = defIn.map(p => teams[defTeam].pl[p].n).join('  -  ');
    ctx.fillStyle = 'rgba(255,90,90,0.75)';
    ctx.font = '7px Arial'; ctx.textBaseline = 'bottom';
    ctx.fillText('vs ' + defNames, bx0, by0 - 12);
  }

  const defNamesTag = defIn.map(p => teams[defTeam].pl[p].n).join(' & ');
  const topPxY = Math.min(...atkIn.map(p => fy(positions[atkTeam][p].y)));
  ctx.fillStyle = 'rgba(0,255,150,0.60)';
  ctx.font = 'bold 7.5px Arial'; ctx.textBaseline = 'bottom';
  ctx.fillText(`OVERLOAD AREA vs ${defNamesTag}`, bx0, topPxY - 4);

  ctx.restore();
}
