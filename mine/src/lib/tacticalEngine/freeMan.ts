// Free Man Engine: "no defender nearby" isn't enough. A player is only
// truly useful if they're also reachable, dangerous once found, or able to
// keep the move going with a third-man pass.
import type { Positions } from '../pitchAnalysisCore';
import { thirdOf, laneOf } from './shared';
import { computeLineOfSight } from './lineOfSight';
import { computePressureField } from './pressureMapping';

export type FreeManStatus = 'Marked' | 'Free' | 'Usable' | 'Dangerous' | 'Useful';

export interface FreeManReading {
  idx: number;
  nearestOpponentM: number;
  pressureArrivalS: number;
  reachableByPass: boolean;
  inDangerousZone: boolean;
  hasOnwardOption: boolean;
  status: FreeManStatus;
}

const FREE_THRESHOLD_M = 5;

export function computeFreeMen(positions: Positions, team: 0 | 1): FreeManReading[] {
  const lanes = computeLineOfSight(positions, team, 0);
  const reachable = new Set(lanes.filter(l => l.clear).map(l => l.to));
  const onwardSenders = new Set(lanes.filter(l => l.clear).map(l => l.from));

  const readings: FreeManReading[] = [];
  for (let i = 1; i < 11; i++) {
    const pressure = computePressureField(positions, team, i);
    const p = positions[team][i];
    const third = thirdOf(team, p.x).name;
    const lane = laneOf(p.y).name;
    const inDangerousZone = third === 'Final third' && (lane === 'Left half-space' || lane === 'Centre' || lane === 'Right half-space');
    const reachableByPass = reachable.has(i);
    const hasOnwardOption = onwardSenders.has(i);
    const free = pressure.nearestOpponentM > FREE_THRESHOLD_M;

    let status: FreeManStatus = 'Marked';
    if (free) status = 'Free';
    if (free && reachableByPass) status = 'Usable';
    if (free && reachableByPass && inDangerousZone) status = 'Dangerous';
    else if (free && reachableByPass && hasOnwardOption) status = 'Useful';

    readings.push({ idx: i, nearestOpponentM: pressure.nearestOpponentM, pressureArrivalS: pressure.timeToArrivalS, reachableByPass, inDangerousZone, hasOnwardOption, status });
  }
  return readings;
}
