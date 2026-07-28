// Support Structure Engine: detects the shapes football is actually built
// on — triangles, diamonds/boxes and connected support chains — plus the
// raw support-distance stats coaches use to talk about depth and width.
import { convexHull, pitchDist, type Positions, type Roles } from '../pitchAnalysisCore';
import { findPassingTriangles, type PassingTriangle } from '../pitchAnalysisPassing';

const PITCH_LENGTH_M = 105, PITCH_WIDTH_M = 68;
const SUPPORT_MIN = 0.06, SUPPORT_MAX = 0.30;

export interface QuadShape { players: number[]; kind: 'Diamond' | 'Box' }
export interface SupportChain { players: number[] }

export interface SupportStructureResult {
  triangles: PassingTriangle[];
  quads: QuadShape[];
  chains: SupportChain[];
  avgSupportDistanceM: number;
  supportDepthM: number;
  supportWidthM: number;
}

function combinations4(idxs: number[]): number[][] {
  const out: number[][] = [];
  for (let a = 0; a < idxs.length - 3; a++)
    for (let b = a + 1; b < idxs.length - 2; b++)
      for (let c = b + 1; c < idxs.length - 1; c++)
        for (let d = c + 1; d < idxs.length; d++)
          out.push([idxs[a], idxs[b], idxs[c], idxs[d]]);
  return out;
}

export function computeSupportStructure(positions: Positions, roles: Roles, team: 0 | 1): SupportStructureResult {
  const outfield = Array.from({ length: 10 }, (_, k) => k + 1);
  const triangles = findPassingTriangles(positions, roles, team, 6);

  const quads: QuadShape[] = [];
  for (const combo of combinations4(outfield)) {
    const pts = combo.map(i => positions[team][i]);
    let maxD = 0;
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) maxD = Math.max(maxD, pitchDist(pts[a], pts[b]));
    if (maxD > 0.34) continue;
    const hull = convexHull(pts.map((p, k) => ({ ...p, pi: combo[k] })));
    if (hull.length !== 4) continue;
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const spanX = Math.max(...xs) - Math.min(...xs), spanY = Math.max(...ys) - Math.min(...ys);
    const kind: QuadShape['kind'] = Math.abs(spanX - spanY) < 0.06 ? 'Diamond' : 'Box';
    quads.push({ players: combo, kind });
  }

  const adjacency = new Map<number, number[]>();
  outfield.forEach(i => adjacency.set(i, []));
  for (let a = 0; a < outfield.length; a++)
    for (let b = a + 1; b < outfield.length; b++) {
      const i = outfield[a], j = outfield[b];
      const d = pitchDist(positions[team][i], positions[team][j]);
      if (d >= SUPPORT_MIN && d <= SUPPORT_MAX) { adjacency.get(i)!.push(j); adjacency.get(j)!.push(i); }
    }
  const visited = new Set<number>();
  const chains: SupportChain[] = [];
  for (const start of outfield) {
    if (visited.has(start)) continue;
    const queue = [start], comp: number[] = [];
    visited.add(start);
    while (queue.length) {
      const cur = queue.shift()!;
      comp.push(cur);
      for (const nb of adjacency.get(cur)!) if (!visited.has(nb)) { visited.add(nb); queue.push(nb); }
    }
    if (comp.length >= 3) chains.push({ players: comp.sort((a, b) => a - b) });
  }

  let sumNearest = 0, sumDx = 0, sumDy = 0;
  for (const i of outfield) {
    let nearest = Infinity, nearestP = positions[team][i];
    for (const j of outfield) {
      if (j === i) continue;
      const d = pitchDist(positions[team][i], positions[team][j]);
      if (d < nearest) { nearest = d; nearestP = positions[team][j]; }
    }
    sumNearest += nearest * PITCH_LENGTH_M;
    sumDx += Math.abs(nearestP.x - positions[team][i].x) * PITCH_LENGTH_M;
    sumDy += Math.abs(nearestP.y - positions[team][i].y) * PITCH_WIDTH_M;
  }

  return {
    triangles, quads, chains,
    avgSupportDistanceM: Math.round((sumNearest / outfield.length) * 10) / 10,
    supportDepthM: Math.round((sumDx / outfield.length) * 10) / 10,
    supportWidthM: Math.round((sumDy / outfield.length) * 10) / 10,
  };
}
