// Zone Segmentation Engine: turns the pitch from one rectangle into layered
// tactical zones — static thirds/lanes plus dynamic zones derived from the
// current ball position, team shape and overload state.
import type { NormPoint } from '../../types/team';
import { pitchDist, type Positions, type Roles } from '../pitchAnalysisCore';
import { detectOverloadArea } from '../pitchAnalysisOverload';
import { thirdOf, laneOf, LANE_NAMES, type ThirdName, type LaneName } from './shared';

export interface StaticZoneGrid {
  thirdOf: (team: 0 | 1, x: number) => ThirdName;
  laneOf: (y: number) => LaneName;
  laneNames: LaneName[];
}

export const staticZoneGrid: StaticZoneGrid = {
  thirdOf: (team, x) => thirdOf(team, x).name,
  laneOf: y => laneOf(y).name,
  laneNames: LANE_NAMES,
};

export interface DynamicZones {
  ballOrientedZone: { third: ThirdName; lane: LaneName };
  restDefenseZone: { third: ThirdName; lane: LaneName; playersBehindBall: number };
  isolationZones: { team: 0 | 1; idx: number; nearestSupportM: number }[];
  overloadZone: { third: ThirdName; lane: LaneName; atkCount: number; defCount: number } | null;
  dangerZone: { third: ThirdName; lane: LaneName } | null; // final-third zone the attacking team currently threatens most
  transitionRiskZone: { third: ThirdName; lane: LaneName }; // zone most exposed if possession is lost right now
}

const ISOLATION_SUPPORT_RADIUS_M = 18;

export function computeDynamicZones(positions: Positions, roles: Roles, ball: NormPoint, atkTeam: 0 | 1): DynamicZones {
  const defTeam = (1 - atkTeam) as 0 | 1;

  const ballThird = thirdOf(atkTeam, ball.x);
  const ballLane = laneOf(ball.y);
  const ballOrientedZone = { third: ballThird.name, lane: ballLane.name };

  let playersBehindBall = 0;
  for (let i = 0; i < 11; i++) {
    const behind = atkTeam === 0 ? positions[atkTeam][i].x < ball.x : positions[atkTeam][i].x > ball.x;
    if (behind) playersBehindBall++;
  }
  const restThird = thirdOf(atkTeam, atkTeam === 0 ? Math.max(0, ball.x - 0.15) : Math.min(1, ball.x + 0.15));
  const restDefenseZone = { third: restThird.name, lane: ballLane.name, playersBehindBall };

  const isolationZones: DynamicZones['isolationZones'] = [];
  for (const team of [0, 1] as const) {
    for (let i = 1; i < 11; i++) {
      let nearest = Infinity;
      for (let j = 0; j < 11; j++) {
        if (j === i) continue;
        const d = pitchDist(positions[team][i], positions[team][j]) * 105;
        if (d < nearest) nearest = d;
      }
      if (nearest > ISOLATION_SUPPORT_RADIUS_M) isolationZones.push({ team, idx: i, nearestSupportM: Math.round(nearest) });
    }
  }

  const overload = detectOverloadArea(positions, roles, atkTeam);
  let overloadZone: DynamicZones['overloadZone'] = null;
  if (overload) {
    const cx = overload.hull.reduce((s, p) => s + p.x, 0) / overload.hull.length;
    const cy = overload.hull.reduce((s, p) => s + p.y, 0) / overload.hull.length;
    overloadZone = { third: thirdOf(atkTeam, cx).name, lane: laneOf(cy).name, atkCount: overload.atkIn.length, defCount: overload.defIn.length };
  }

  let dangerZone: DynamicZones['dangerZone'] = null;
  let bestProgress = -Infinity;
  for (let i = 1; i < 11; i++) {
    const p = positions[atkTeam][i];
    const progress = atkTeam === 0 ? p.x : 1 - p.x;
    if (progress > 0.62 && progress > bestProgress) { bestProgress = progress; dangerZone = { third: thirdOf(atkTeam, p.x).name, lane: laneOf(p.y).name }; }
  }

  // Transition risk: the zone furthest from our own defenders (highest x-progress for
  // the attacking team, mirrored for the defending team) is most exposed on turnover.
  let worstExposure = -Infinity;
  let transitionRiskZone = { third: 'Middle third' as ThirdName, lane: 'Centre' as LaneName };
  for (let i = 1; i < 11; i++) {
    const p = positions[atkTeam][i];
    const progress = atkTeam === 0 ? p.x : 1 - p.x;
    let nearestDefBehindM = Infinity;
    for (let d = 0; d < 11; d++) {
      const behind = atkTeam === 0 ? positions[defTeam][d].x < p.x : positions[defTeam][d].x > p.x;
      if (!behind) continue;
      const dist = pitchDist(p, positions[defTeam][d]) * 105;
      if (dist < nearestDefBehindM) nearestDefBehindM = dist;
    }
    const exposure = progress * 60 + (Number.isFinite(nearestDefBehindM) ? nearestDefBehindM : 40);
    if (exposure > worstExposure) { worstExposure = exposure; transitionRiskZone = { third: thirdOf(atkTeam, p.x).name, lane: laneOf(p.y).name }; }
  }

  return { ballOrientedZone, restDefenseZone, isolationZones, overloadZone, dangerZone, transitionRiskZone };
}
