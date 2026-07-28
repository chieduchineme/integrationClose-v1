// Team Shape Engine: reduces the whole team's positioning to width, depth,
// compactness, line spacing and staggering, then rolls it into one
// structure rating with a named weakness and a concrete recommendation.
import type { PlayerRole } from '../../types/team';
import { pitchDist, type Positions, type Roles } from '../pitchAnalysisCore';
import { laneOf, LANE_NAMES, isCentreBackRole, isForwardRole, clamp, type LaneName } from './shared';

const PITCH_LENGTH_M = 105, PITCH_WIDTH_M = 68;

function lineGroup(role: PlayerRole): 'defence' | 'midfield' | 'attack' {
  if (isCentreBackRole(role) || role === 'RB' || role === 'LB') return 'defence';
  if (isForwardRole(role) || role === 'RW' || role === 'LW') return 'attack';
  return 'midfield';
}

export interface TeamShapeResult {
  widthM: number;
  depthM: number;
  compactnessM: number;      // average pairwise distance among outfield players
  lineSpacingM: { defToMid: number; midToAtt: number };
  verticalStaggerM: number;  // avg within-line spread along the pitch length
  horizontalStaggerM: number; // avg within-line spread across the pitch width
  restDefenseBalancePct: number; // % of outfield players in the defensive half
  occupationScorePct: number;    // % of the 5 vertical lanes with at least one player
  stretchScore: number;      // 0-100, higher = more stretched
  compressionScore: number;  // 0-100, higher = more compact
  structureRating: number;   // 0-100 headline number
  weakness: string;
  recommendation: string;
  emptyLanes: LaneName[];
}

export function computeTeamShape(positions: Positions, roles: Roles, team: 0 | 1): TeamShapeResult {
  const outfield = Array.from({ length: 10 }, (_, k) => k + 1);
  const pts = outfield.map(i => positions[team][i]);
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);

  const widthM = (Math.max(...ys) - Math.min(...ys)) * PITCH_WIDTH_M;
  const depthM = (Math.max(...xs) - Math.min(...xs)) * PITCH_LENGTH_M;

  let pairSum = 0, pairCount = 0;
  for (let a = 0; a < outfield.length; a++)
    for (let b = a + 1; b < outfield.length; b++) {
      pairSum += pitchDist(pts[a], pts[b]) * PITCH_LENGTH_M;
      pairCount++;
    }
  const compactnessM = pairCount ? pairSum / pairCount : 0;

  const groups: Record<'defence' | 'midfield' | 'attack', number[]> = { defence: [], midfield: [], attack: [] };
  outfield.forEach(i => groups[lineGroup(roles[team][i])].push(i));

  const groupProgressX = (idxs: number[]) => {
    if (idxs.length === 0) return null;
    const avg = idxs.reduce((s, i) => s + positions[team][i].x, 0) / idxs.length;
    return team === 0 ? avg : 1 - avg;
  };
  const defX = groupProgressX(groups.defence);
  const midX = groupProgressX(groups.midfield);
  const attX = groupProgressX(groups.attack);
  const lineSpacingM = {
    defToMid: defX !== null && midX !== null ? Math.round(Math.abs(midX - defX) * PITCH_LENGTH_M) : 0,
    midToAtt: midX !== null && attX !== null ? Math.round(Math.abs(attX - midX) * PITCH_LENGTH_M) : 0,
  };

  const staggerX: number[] = [], staggerY: number[] = [];
  for (const key of ['defence', 'midfield', 'attack'] as const) {
    const idxs = groups[key];
    if (idxs.length < 2) continue;
    staggerX.push((Math.max(...idxs.map(i => positions[team][i].x)) - Math.min(...idxs.map(i => positions[team][i].x))) * PITCH_LENGTH_M);
    staggerY.push((Math.max(...idxs.map(i => positions[team][i].y)) - Math.min(...idxs.map(i => positions[team][i].y))) * PITCH_WIDTH_M);
  }
  const verticalStaggerM = staggerX.length ? staggerX.reduce((s, v) => s + v, 0) / staggerX.length : 0;
  const horizontalStaggerM = staggerY.length ? staggerY.reduce((s, v) => s + v, 0) / staggerY.length : 0;

  let behind = 0;
  for (const i of outfield) {
    const progress = team === 0 ? positions[team][i].x : 1 - positions[team][i].x;
    if (progress < 0.5) behind++;
  }
  const restDefenseBalancePct = Math.round((behind / outfield.length) * 100);

  const lanesUsed = new Set<number>();
  for (const i of outfield) lanesUsed.add(laneOf(positions[team][i].y).index);
  const occupationScorePct = Math.round((lanesUsed.size / 5) * 100);
  const emptyLanes = LANE_NAMES.filter((_, idx) => !lanesUsed.has(idx));

  const stretchScore = Math.round(clamp((widthM / PITCH_WIDTH_M + depthM / 60) / 2 * 100, 0, 100));
  const compressionScore = Math.round(clamp(100 - (compactnessM / 32) * 100, 0, 100));

  let structureRating = 100;
  if (lineSpacingM.defToMid > 18) structureRating -= 15;
  if (lineSpacingM.midToAtt > 18) structureRating -= 15;
  if (occupationScorePct < 80) structureRating -= (100 - occupationScorePct) * 0.3;
  if (compactnessM > 30) structureRating -= (compactnessM - 30);
  if (widthM < 35) structureRating -= (35 - widthM) * 0.6;
  structureRating = Math.round(clamp(structureRating, 0, 100));

  let weakness = 'Balanced shape — no single glaring gap.';
  let recommendation = 'Maintain current spacing and rotate possession.';
  if (emptyLanes.length > 0) {
    weakness = `${emptyLanes[0]} exposed — no outfield player occupying that channel.`;
    recommendation = `Shift a midfielder or full-back into the ${emptyLanes[0].toLowerCase()} to restore occupation.`;
  } else if (lineSpacingM.midToAtt > 18) {
    weakness = 'Midfield-to-attack line stretched too far apart.';
    recommendation = 'Drop the front line short or push midfield up to compress the gap.';
  } else if (lineSpacingM.defToMid > 18) {
    weakness = 'Defence-to-midfield line stretched too far apart.';
    recommendation = 'Step the back line up to compress against midfield.';
  } else if (compactnessM > 30) {
    weakness = 'Team is over-stretched — average separation too high.';
    recommendation = 'Narrow the width slightly to keep passing lanes short.';
  }

  return {
    widthM: Math.round(widthM), depthM: Math.round(depthM), compactnessM: Math.round(compactnessM),
    lineSpacingM, verticalStaggerM: Math.round(verticalStaggerM), horizontalStaggerM: Math.round(horizontalStaggerM),
    restDefenseBalancePct, occupationScorePct, stretchScore, compressionScore, structureRating, weakness, recommendation, emptyLanes,
  };
}
