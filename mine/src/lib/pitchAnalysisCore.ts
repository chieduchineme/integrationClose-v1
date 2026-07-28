import type { NormPoint, PlayerRole } from '../types/team';
import { ASPECT } from './pitchGeometry';

export type Positions = [NormPoint[], NormPoint[]]; // [team0 slots, team1 slots]
export type Roles = [PlayerRole[], PlayerRole[]];

export function pitchDist(a: NormPoint, b: NormPoint) {
  return Math.hypot(b.x - a.x, (b.y - a.y) / ASPECT);
}

export function ptSegDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function isLaneClear(positions: Positions, team: 0 | 1, i: number, j: number, thr = 0.042) {
  const opp = (1 - team) as 0 | 1;
  const a = positions[team][i], b = positions[team][j];
  for (let d = 0; d < 11; d++) {
    const od = positions[opp][d];
    if (ptSegDist(od.x, od.y / ASPECT, a.x, a.y / ASPECT, b.x, b.y / ASPECT) < thr) return false;
  }
  return true;
}

export function convexHull<T extends NormPoint>(pts: T[]): T[] {
  const n = pts.length;
  if (n < 3) return pts.slice();
  const ap = pts.map(p => ({ ax: p.x, ay: p.y / ASPECT }));
  let l = 0;
  for (let i = 1; i < n; i++) if (ap[i].ax < ap[l].ax || (ap[i].ax === ap[l].ax && ap[i].ay < ap[l].ay)) l = i;
  const hull: T[] = [];
  let p = l, iters = 0;
  do {
    hull.push(pts[p]);
    let q = (p + 1) % n;
    for (let i = 0; i < n; i++) {
      const cross = (ap[q].ax - ap[p].ax) * (ap[i].ay - ap[p].ay) - (ap[q].ay - ap[p].ay) * (ap[i].ax - ap[p].ax);
      if (cross < 0) q = i;
    }
    p = q; iters++;
  } while (p !== l && iters <= n + 2);
  return hull;
}

export function inAttackingBox(atkTeam: 0 | 1, pt: NormPoint) {
  return atkTeam === 0
    ? pt.x > 0.843 && pt.y > 0.204 && pt.y < 0.796
    : pt.x < 0.157 && pt.y > 0.204 && pt.y < 0.796;
}
