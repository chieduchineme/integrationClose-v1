import type { NormPoint } from '../types/team';
import { convexHull, inAttackingBox, pitchDist, type Positions, type Roles } from './pitchAnalysisCore';

const CLUSTER_RADIUS = 0.24;

export interface OverloadArea {
  hull: (NormPoint & { pi: number })[];
  atkIn: number[];
  defIn: number[];
  surplus: number;
  score: number;
}

function eligibleAttackers(positions: Positions, roles: Roles, atkTeam: 0 | 1): number[] {
  const result: number[] = [];
  let cbCount = 0;
  for (let p = 1; p < 11; p++) {
    const pos = roles[atkTeam][p];
    if (pos === 'GK') continue;
    if (pos === 'CB') {
      cbCount++;
      if (cbCount > 1) continue;
    }
    if (inAttackingBox(atkTeam, positions[atkTeam][p])) continue;
    result.push(p);
  }
  return result;
}

export function detectOverloadArea(positions: Positions, roles: Roles, atkTeam: 0 | 1): OverloadArea | null {
  const defTeam = (1 - atkTeam) as 0 | 1;
  const cands = eligibleAttackers(positions, roles, atkTeam);
  if (cands.length < 2) return null;

  let best: OverloadArea | null = null;

  for (const seed of cands) {
    const center = positions[atkTeam][seed];
    const cluster = cands.filter(p => pitchDist(center, positions[atkTeam][p]) <= CLUSTER_RADIUS);
    if (cluster.length < 2) continue;

    const cx = cluster.reduce((s, p) => s + positions[atkTeam][p].x, 0) / cluster.length;
    const cy = cluster.reduce((s, p) => s + positions[atkTeam][p].y, 0) / cluster.length;
    const centroid = { x: cx, y: cy };
    const atkRadius = Math.max(...cluster.map(p => pitchDist(centroid, positions[atkTeam][p])));

    const defIn: number[] = [];
    for (let d = 1; d < 11; d++) {
      if (pitchDist(centroid, positions[defTeam][d]) <= atkRadius) defIn.push(d);
    }
    if (defIn.length < 1) continue;
    const surplus = cluster.length - defIn.length;
    if (surplus <= 0) continue;

    const hullPts = cluster.map(p => ({ x: positions[atkTeam][p].x, y: positions[atkTeam][p].y, pi: p }));
    const hull = hullPts.length >= 3 ? convexHull(hullPts) : hullPts;
    const fwdScore = atkTeam === 0 ? cx : 1 - cx;
    const score = surplus * 100 + cluster.length * 10 + fwdScore * 5;

    if (!best || score > best.score) best = { hull, atkIn: cluster, defIn, surplus, score };
  }

  return best;
}
