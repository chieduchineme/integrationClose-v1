// Spatial Awareness Engine: the "football IQ" layer. Rolls up pressure,
// zones, team shape, overloads, free-man status and line-of-sight into per-
// player danger and opportunity scores (0-100 each).
import type { Positions, Roles } from '../pitchAnalysisCore';
import type { NormPoint } from '../../types/team';
import { clamp, thirdOf } from './shared';
import { computePressureField } from './pressureMapping';
import { computeZoneAwareLookup } from './numericalSuperiorityLookup';
import { computeFreeMen } from './freeMan';
import { computeLineOfSight } from './lineOfSight';
import { computeTeamShape } from './teamShape';
import { computeTransition } from './transition';
import { computeDynamicZones } from './zoneSegmentation';

export interface SpatialAwarenessReading {
  idx: number;
  immediateDangerPct: number;
  potentialDangerPct: number;
  blindSideDangerPct: number;
  isolationDangerPct: number;
  chanceCreationPct: number;
  spaceCreationPct: number;
  thirdManPotentialPct: number;
  overloadPotentialPct: number;
  lineBreakingOpportunityPct: number;
}

export interface SpatialAwarenessResult {
  players: SpatialAwarenessReading[];
  teamCounterattackDangerPct: number; // exposure if possession is lost right now
  teamCompactnessDangerPct: number;
}

function angleDiff(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

export function computeSpatialAwareness(positions: Positions, roles: Roles, ball: NormPoint, atkTeam: 0 | 1): SpatialAwarenessResult {
  const defTeam = (1 - atkTeam) as 0 | 1;
  const superiorityLookup = computeZoneAwareLookup(positions, atkTeam);
  const freeMen = computeFreeMen(positions, atkTeam);
  const freeMenMap = new Map(freeMen.map(f => [f.idx, f]));
  const lanes = computeLineOfSight(positions, atkTeam, 0);
  const zones = computeDynamicZones(positions, roles, ball, atkTeam);
  const ownGoalDir = atkTeam === 0 ? 180 : 0;

  const players: SpatialAwarenessReading[] = [];
  for (let i = 1; i < 11; i++) {
    const p: NormPoint = positions[atkTeam][i];
    const pressure = computePressureField(positions, atkTeam, i);
    const third = thirdOf(atkTeam, p.x).name;
    const zoneDangerFactor = third === 'Defensive third' ? 1 : third === 'Middle third' ? 0.6 : 0.25;
    const immediateDangerPct = Math.round(pressure.intensity * zoneDangerFactor);

    const zone = superiorityLookup(p);
    const potentialDangerPct = zone.kind === 'Underload' ? 70 : zone.kind === 'Equal' ? 35 : 10;

    const blindSideDangerPct = Math.round(angleDiff(pressure.directionDeg, ownGoalDir) < 55 ? pressure.intensity : pressure.intensity * 0.3);

    const isolation = zones.isolationZones.find(z => z.team === atkTeam && z.idx === i);
    const isolationDangerPct = isolation ? Math.round(clamp((isolation.nearestSupportM - 10) / 30 * 100, 0, 100)) : 0;

    const freeMan = freeMenMap.get(i);
    const chanceCreationPct = freeMan ? (freeMan.status === 'Dangerous' ? 100 : freeMan.status === 'Useful' ? 65 : freeMan.status === 'Usable' ? 35 : 0) : 0;
    const spaceCreationPct = Math.round(clamp((pressure.nearestOpponentM - 6) * 8, 0, 100));
    const thirdManPotentialPct = freeMan?.hasOnwardOption ? (freeMan.reachableByPass ? 100 : 55) : 0;
    const overloadPotentialPct = zone.kind === 'Overload' ? (zone.functional ? 100 : 60) : zone.kind === 'Equal' ? 30 : 5;
    const targetedLanes = lanes.filter(l => l.to === i && l.clear && (l.kind === 'Progressive' || l.kind === 'Through-ball'));
    const lineBreakingOpportunityPct = targetedLanes.length ? Math.round(Math.max(...targetedLanes.map(l => l.confidence))) : 0;

    players.push({
      idx: i, immediateDangerPct, potentialDangerPct, blindSideDangerPct, isolationDangerPct,
      chanceCreationPct, spaceCreationPct, thirdManPotentialPct, overloadPotentialPct, lineBreakingOpportunityPct,
    });
  }

  const transition = computeTransition(positions, roles, ball, defTeam);
  const teamCounterattackDangerPct = Math.round(100 - transition.recoveryShapeScorePct);
  const shape = computeTeamShape(positions, roles, atkTeam);
  const teamCompactnessDangerPct = Math.round(clamp((shape.compactnessM - 22) / 18 * 100, 0, 100));

  return { players, teamCounterattackDangerPct, teamCompactnessDangerPct };
}

