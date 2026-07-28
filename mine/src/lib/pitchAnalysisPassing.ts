import { isLaneClear, pitchDist, type Positions, type Roles } from './pitchAnalysisCore';

export interface PassingTriangle {
  pi: number; pj: number; pk: number;
  clearAB: boolean; clearBC: boolean; clearAC: boolean;
  score: number;
}

export function findPassingTriangles(positions: Positions, roles: Roles, team: 0 | 1, maxN?: number): PassingTriangle[] {
  const cands: number[] = [];
  for (let i = 1; i < 11; i++) {
    const pos = roles[team][i];
    if (pos === 'GK' || pos === 'CB') continue;
    cands.push(i);
  }
  const results: PassingTriangle[] = [];
  for (let ii = 0; ii < cands.length - 2; ii++)
    for (let jj = ii + 1; jj < cands.length - 1; jj++)
      for (let kk = jj + 1; kk < cands.length; kk++) {
        const pi = cands[ii], pj = cands[jj], pk = cands[kk];
        const a = positions[team][pi], b = positions[team][pj], c = positions[team][pk];
        const dAB = pitchDist(a, b), dBC = pitchDist(b, c), dAC = pitchDist(a, c);
        if (Math.max(dAB, dBC, dAC) > 0.38) continue;
        if (Math.min(dAB, dBC, dAC) < 0.055) continue;
        const clearAB = isLaneClear(positions, team, pi, pj);
        const clearBC = isLaneClear(positions, team, pj, pk);
        const clearAC = isLaneClear(positions, team, pi, pk);
        const clearN = (clearAB ? 1 : 0) + (clearBC ? 1 : 0) + (clearAC ? 1 : 0);
        if (clearN < 2) continue;
        const advX = team === 0 ? Math.max(a.x, b.x, c.x) : Math.min(a.x, b.x, c.x);
        const bypassed = positions[1 - team as 0 | 1].filter(d => (team === 0 ? d.x < advX : d.x > advX)).length;
        const score = clearN * 8 + bypassed * 5 + (team === 0 ? advX : 1 - advX) * 12;
        results.push({ pi, pj, pk, clearAB, clearBC, clearAC, score });
      }
  results.sort((a, b) => b.score - a.score);
  return maxN ? results.slice(0, maxN) : results;
}

export interface PassingLane { i: number; j: number; clear: boolean }

export function findPassingLanes(positions: Positions, team: 0 | 1, fwdOnly: boolean): PassingLane[] {
  const lanes: PassingLane[] = [];
  for (let i = 0; i < 11; i++)
    for (let j = i + 1; j < 11; j++) {
      const a = positions[team][i], b = positions[team][j];
      const isFwd = team === 0 ? b.x > a.x : b.x < a.x;
      if (fwdOnly && !isFwd) continue;
      const d = pitchDist(a, b);
      if (d < 0.07 || d > 0.48) continue;
      const clear = isLaneClear(positions, team, i, j);
      if (!clear && fwdOnly) continue;
      lanes.push({ i, j, clear });
    }
  return lanes;
}
