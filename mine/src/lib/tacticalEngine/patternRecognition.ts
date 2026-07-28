// Tactical Pattern Recognition Engine: a rule-based classifier that compares
// the current role/position geometry against named tactical templates — no
// user input required, same idea as the spec but implemented as concrete
// geometric thresholds rather than a trained model.
import type { Positions, Roles } from '../pitchAnalysisCore';
import { pitchDist } from '../pitchAnalysisCore';
import { isCentreBackRole, isPivotRole, isForwardRole, isWideRole, thirdOf, laneOf } from './shared';
import { computeSupportStructure } from './supportStructure';
import { findPassingTriangles } from '../pitchAnalysisPassing';

export interface DetectedPattern { label: string; detail: string; confidence: number }

export function computeTacticalPatterns(positions: Positions, roles: Roles, team: 0 | 1): DetectedPattern[] {
  const patterns: DetectedPattern[] = [];
  const outfield = Array.from({ length: 10 }, (_, k) => k + 1);
  const progress = (i: number) => (team === 0 ? positions[team][i].x : 1 - positions[team][i].x);

  const deepDefenders = outfield.filter(i => (isCentreBackRole(roles[team][i]) || roles[team][i] === 'RB' || roles[team][i] === 'LB') && progress(i) < 0.3);
  if (deepDefenders.length >= 3) patterns.push({ label: '3-at-the-back build-up', detail: `${deepDefenders.length} defenders forming the base`, confidence: 75 });
  else if (deepDefenders.length === 2) patterns.push({ label: '2-at-the-back build-up', detail: 'Two centre-backs splitting for the goalkeeper', confidence: 70 });

  const defensiveThirdCount = outfield.filter(i => progress(i) < 1 / 3).length;
  if (defensiveThirdCount === 3) patterns.push({ label: '3-1 rest defense', detail: '3 players anchoring behind the ball', confidence: 65 });
  else if (defensiveThirdCount === 2) patterns.push({ label: '2-3 rest defense', detail: '2 players anchoring behind the ball', confidence: 65 });

  const finalThirdCount = outfield.filter(i => progress(i) > 2 / 3).length;
  if (finalThirdCount >= 5) patterns.push({ label: '2-3-5 attacking shape', detail: `${finalThirdCount} players committed to the final third`, confidence: 60 });

  const forwards = outfield.filter(i => isForwardRole(roles[team][i]));
  const wingers = outfield.filter(i => isWideRole(roles[team][i]) && roles[team][i] !== 'RB' && roles[team][i] !== 'LB');
  if (forwards.length === 1 && wingers.length >= 2) {
    const stProgress = progress(forwards[0]);
    const wingProgress = wingers.reduce((s, i) => s + progress(i), 0) / wingers.length;
    if (wingProgress - stProgress > 0.18) patterns.push({ label: 'False-nine movement', detail: 'Central striker dropping deeper than the wide attackers', confidence: 68 });
  }

  const pivots = outfield.filter(i => isPivotRole(roles[team][i]));
  if (pivots.length >= 4) {
    const support = computeSupportStructure(positions, roles, team);
    const midQuad = support.quads.find(q => q.players.every(p => pivots.includes(p)));
    if (midQuad) patterns.push({ label: `${midQuad.kind} midfield`, detail: `${midQuad.kind} shape among ${midQuad.players.length} central midfielders`, confidence: 62 });
  }

  const fbRoles: ('RB' | 'LB')[] = ['RB', 'LB'];
  for (const fbRole of fbRoles) {
    const fbIdx = outfield.find(i => roles[team][i] === fbRole);
    if (!fbIdx) continue;
    const fbProgress = progress(fbIdx);
    const lane = laneOf(positions[team][fbIdx].y).name;
    if (fbProgress > 0.4 && (lane === 'Centre' || lane === (fbRole === 'RB' ? 'Right half-space' : 'Left half-space'))) {
      patterns.push({ label: `Inverted ${fbRole === 'RB' ? 'right' : 'left'}-back`, detail: 'Full-back tucking centrally into midfield', confidence: 58 });
    }
    const wingRole = fbRole === 'RB' ? 'RW' : 'LW';
    const wingIdx = outfield.find(i => roles[team][i] === wingRole);
    if (wingIdx) {
      const flankY = fbRole === 'RB' ? 0.06 : 0.94;
      const fbWideness = Math.abs(positions[team][fbIdx].y - flankY);
      const wingWideness = Math.abs(positions[team][wingIdx].y - flankY);
      if (fbWideness < wingWideness - 0.06) patterns.push({ label: `Overlap — ${fbRole}/${wingRole}`, detail: 'Full-back running outside the winger', confidence: 55 });
      else if (wingWideness < fbWideness - 0.06) patterns.push({ label: `Underlap — ${fbRole}/${wingRole}`, detail: 'Full-back running inside the winger', confidence: 55 });
    }
  }

  const laneCounts = new Map<string, number>();
  for (const i of outfield) laneCounts.set(laneOf(positions[team][i].y).name, (laneCounts.get(laneOf(positions[team][i].y).name) || 0) + 1);
  const weakestLane = ['Left wing', 'Right wing'].filter(l => (laneCounts.get(l) || 0) <= 1);
  if (weakestLane.length === 1) patterns.push({ label: 'Weak-side switch opportunity', detail: `${weakestLane[0]} under-occupied relative to the ball side`, confidence: 52 });

  const triangles = findPassingTriangles(positions, roles, team, 3);
  const tightTriangle = triangles.find(t => {
    const a = positions[team][t.pi], b = positions[team][t.pj], c = positions[team][t.pk];
    return Math.max(pitchDist(a, b), pitchDist(b, c), pitchDist(a, c)) < 0.16 && t.clearAB && t.clearBC && t.clearAC;
  });
  if (tightTriangle) patterns.push({ label: 'Wall-pass / third-man combination available', detail: `Tight triangle among players ${tightTriangle.pi}, ${tightTriangle.pj}, ${tightTriangle.pk}`, confidence: 66 });

  return patterns.sort((a, b) => b.confidence - a.confidence);
}
