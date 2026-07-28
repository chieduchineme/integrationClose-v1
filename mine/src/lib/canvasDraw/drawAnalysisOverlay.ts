import type { Team, TeamIndex } from '../../types/team';
import type { AnalysisState } from '../../state/AnalysisContext';
import type { Positions, Roles } from '../pitchAnalysisCore';
import { findPassingLanes, findPassingTriangles } from '../pitchAnalysisPassing';
import { detectOverloadArea } from '../pitchAnalysisOverload';
import { drawPassingLanes, drawPassingTriangles } from './drawPassingOverlay';
import { drawOverloadArea } from './drawOverloadArea';

export function drawAnalysisOverlay(
  ctx: CanvasRenderingContext2D,
  teams: [Team, Team],
  positions: Positions,
  analysis: AnalysisState,
) {
  if (!analysis.open && analysis.toast === 'off') return;
  const team = analysis.atkTeam as TeamIndex;
  const roles: Roles = [teams[0].pl.map(p => p.pos), teams[1].pl.map(p => p.pos)];

  if (analysis.lanes !== 'off') {
    drawPassingLanes(ctx, positions, team, findPassingLanes(positions, team, analysis.lanes === 'fwd'));
  }
  if (analysis.triangles !== 'off') {
    const maxN = analysis.triangles === 'top3' ? 3 : analysis.triangles === 'top5' ? 5 : 20;
    drawPassingTriangles(ctx, positions, team, findPassingTriangles(positions, roles, team, maxN));
  }
  if (analysis.overload === 'on') {
    const overload = detectOverloadArea(positions, roles, team);
    if (overload) drawOverloadArea(ctx, teams, positions, team, overload);
  }
}
