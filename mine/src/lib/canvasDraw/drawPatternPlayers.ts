import { fx, fy } from '../pitchGeometry';

export function drawArrow(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, col: string, dashed: boolean, sz = 9) {
  const dx = x2 - x1, dy = y2 - y1;
  if (Math.hypot(dx, dy) < 5) return;
  c.save();
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.4;
  if (dashed) c.setLineDash([8, 6]);
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.setLineDash([]);
  const a = Math.atan2(dy, dx);
  c.beginPath();
  c.moveTo(x2, y2);
  c.lineTo(x2 - sz * Math.cos(a - .42), y2 - sz * Math.sin(a - .42));
  c.lineTo(x2 - sz * .4 * Math.cos(a), y2 - sz * .4 * Math.sin(a));
  c.lineTo(x2 - sz * Math.cos(a + .42), y2 - sz * Math.sin(a + .42));
  c.closePath(); c.fill();
  c.restore();
}

export function drawPatternPlayer(c: CanvasRenderingContext2D, nx: number, ny: number, label: string, isAtk: boolean, hasBall: boolean, isHighlighted: boolean) {
  const R = 12, cx = fx(nx), cy = fy(ny);
  c.fillStyle = 'rgba(0,0,0,.45)';
  c.beginPath(); c.ellipse(cx + 2, cy + 3, R + 1, R * .42, 0, 0, Math.PI * 2); c.fill();
  if (hasBall) {
    c.fillStyle = 'rgba(255,255,180,.22)';
    c.beginPath(); c.arc(cx, cy, R + 11, 0, Math.PI * 2); c.fill();
    c.save(); c.strokeStyle = 'rgba(255,255,100,.5)'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(cx, cy, R + 11, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  if (isHighlighted && !hasBall) {
    c.save(); c.strokeStyle = 'rgba(0,255,160,.8)'; c.lineWidth = 2;
    c.beginPath(); c.arc(cx, cy, R + 7, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  const isGK = label === 'GK';
  if (isAtk) {
    c.fillStyle = isGK ? '#a09000' : '#1a5a90';
    c.beginPath(); c.arc(cx, cy, R + 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = isGK ? '#f7e300' : '#3b9ae1';
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
  } else {
    c.fillStyle = isGK ? '#555' : '#6a1010';
    c.beginPath(); c.arc(cx, cy, R + 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = isGK ? '#888' : '#c03030';
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#fff'; c.font = 'bold 7.5px Arial';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(label, cx, cy);
}

export function drawPatternBall(c: CanvasRenderingContext2D, nx: number, ny: number) {
  const bx = fx(nx), by = fy(ny);
  c.fillStyle = 'rgba(0,0,0,.4)';
  c.beginPath(); c.ellipse(bx + 2, by + 4, 7, 3.5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, 6, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#333'; c.lineWidth = 1; c.stroke();
  c.strokeStyle = '#aaa'; c.lineWidth = .7;
  c.beginPath(); c.moveTo(bx - 3, by - 4); c.lineTo(bx + 3, by + 4); c.stroke();
  c.beginPath(); c.moveTo(bx + 3, by - 4); c.lineTo(bx - 3, by + 4); c.stroke();
}
