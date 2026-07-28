import type { TacticPattern } from '../../types/pattern';
import { FW, FH, PAD, fx, fy } from '../pitchGeometry';
import { ATK_LBL, DEF_LBL, getState, phaseFor } from '../animEngine/animMath';
import { drawPatternPitch } from './drawPatternPitch';
import { drawArrow, drawPatternBall, drawPatternPlayer } from './drawPatternPlayers';

export function drawPatternFrame(c: CanvasRenderingContext2D, cv: HTMLCanvasElement, pat: TacticPattern, at: number, patIdx: number, patCount: number) {
  const s = getState(pat, at);
  const w = cv.width, h = cv.height;
  c.save(); c.scale(w / FW, h / FH);

  drawPatternPitch(c);

  pat.passes.forEach(p => {
    if (at < p.t0 || at > p.t1) return;
    if (p.fi === p.ti) return;
    const prog = (at - p.t0) / (p.t1 - p.t0);
    c.globalAlpha = 0.90 * (1 - prog * 0.50);
    const src = s.atk[p.fi];
    const dstS = getState(pat, p.t1);
    drawArrow(c, fx(src[0]), fy(src[1]), fx(dstS.atk[p.ti][0]), fy(dstS.atk[p.ti][1]), p.col, true, 10);
    c.globalAlpha = 1;
  });

  (pat.ghostPasses ?? []).forEach(g => {
    if (at < g.t0 || at > g.t1) return;
    if (g.fi === g.ti) return;
    const src = s.atk[g.fi], dst = s.atk[g.ti];
    if (!src || !dst) return;
    const col = g.kind === 'positive' ? 'rgba(60,230,140,.85)' : 'rgba(235,70,70,.85)';
    c.globalAlpha = 0.85;
    drawArrow(c, fx(src[0]), fy(src[1]), fx(dst[0]), fy(dst[1]), col, true, 9);
    const mx = fx((src[0] + dst[0]) / 2), my = fy((src[1] + dst[1]) / 2);
    const wid = Math.max(60, g.label.length * 5.6 + 12);
    c.fillStyle = 'rgba(0,8,24,.8)';
    c.beginPath(); c.roundRect(mx - wid / 2, my - 9, wid, 16, 4); c.fill();
    c.fillStyle = col; c.font = 'bold 9px "Segoe UI",Arial';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(g.label, mx, my - 1);
    c.globalAlpha = 1;
  });

  pat.runs.forEach(r => {
    if (at < r.t0 || at > r.t1) return;
    const prog = (at - r.t0) / (r.t1 - r.t0);
    c.globalAlpha = 0.82 * Math.sin(prog * Math.PI);
    const cur = s.atk[r.pi];
    const dstS = getState(pat, r.t1);
    const dst = dstS.atk[r.pi];
    if (Math.hypot(dst[0] - cur[0], dst[1] - cur[1]) >= 0.018)
      drawArrow(c, fx(cur[0]), fy(cur[1]), fx(dst[0]), fy(dst[1]), r.col, false, 11);
    c.globalAlpha = 1;
  });

  let ballIdx = -1, bestD = 999;
  s.atk.forEach((pos, i) => {
    const d = Math.hypot(pos[0] - s.ball[0], pos[1] - s.ball[1]);
    if (d < bestD) { bestD = d; ballIdx = i; }
  });
  let hlIdx = -1;
  pat.passes.forEach(p => { if (at >= p.t0 && at <= p.t1) hlIdx = p.ti; });

  s.def.forEach((pos, i) => drawPatternPlayer(c, pos[0], pos[1], DEF_LBL[i], false, false, false));
  s.atk.forEach((pos, i) => drawPatternPlayer(c, pos[0], pos[1], ATK_LBL[i], true, i === ballIdx, i === hlIdx && i !== ballIdx));
  drawPatternBall(c, s.ball[0], s.ball[1]);

  drawFrameChrome(c, pat, at, patIdx, patCount);
  c.restore();
}

function drawFrameChrome(c: CanvasRenderingContext2D, pat: TacticPattern, at: number, patIdx: number, patCount: number) {
  const ph = phaseFor(pat, at);
  const swid = Math.max(70, ph.step.length * 8.5 + 18);
  c.fillStyle = 'rgba(0,8,24,.85)';
  c.beginPath(); c.roundRect(PAD, 6, swid, 22, 5); c.fill();
  c.fillStyle = '#7ab8f0'; c.font = 'bold 11px "Segoe UI",Arial';
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(ph.step, PAD + 8, 17);

  const lwid = Math.max(120, ph.label.length * 7 + 18);
  c.fillStyle = 'rgba(0,8,24,.78)';
  c.beginPath(); c.roundRect(PAD, 30, lwid, 20, 5); c.fill();
  c.fillStyle = 'rgba(255,255,255,.78)'; c.font = '10px "Segoe UI",Arial';
  c.textBaseline = 'middle';
  c.fillText(ph.label, PAD + 8, 40);

  const owid = Math.max(160, pat.objective.length * 6.8 + 24);
  c.fillStyle = 'rgba(0,8,24,.75)';
  c.beginPath(); c.roundRect((FW - owid) / 2, FH - PAD - 22, owid, 20, 5); c.fill();
  c.fillStyle = 'rgba(0,230,140,.90)'; c.font = 'bold 10px "Segoe UI",Arial';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(pat.objective, FW / 2, FH - PAD - 12);

  const frozen = at >= pat.freeze;
  c.fillStyle = 'rgba(0,8,24,.65)';
  c.beginPath(); c.roundRect(FW - PAD - 62, 6, 56, 22, 5); c.fill();
  c.fillStyle = frozen ? 'rgba(255,215,0,.7)' : 'rgba(255,255,255,.6)';
  c.font = '10px Arial'; c.textAlign = 'right'; c.textBaseline = 'middle';
  c.fillText(frozen ? 'Restarting...' : at.toFixed(1) + 's', FW - PAD - 8, 17);

  c.fillStyle = 'rgba(0,8,24,.55)';
  c.beginPath(); c.roundRect(FW - PAD - 62, 30, 56, 20, 5); c.fill();
  c.fillStyle = 'rgba(255,215,0,.80)'; c.font = 'bold 9px Arial';
  c.textBaseline = 'middle';
  c.fillText(`${patIdx + 1} / ${patCount}`, FW - PAD - 8, 40);
}
