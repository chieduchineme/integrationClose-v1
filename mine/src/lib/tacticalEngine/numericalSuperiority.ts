// Numerical Superiority Engine: generalizes the existing overload detector
// across every third x lane cell on the pitch, and separates raw headcount
// ("positional") overloads from ones an attacker can actually be found in
// ("functional") via the Line-of-Sight Engine's clear lanes.
import type { Positions } from '../pitchAnalysisCore';
import { thirdOf, laneOf, LANE_NAMES, type ThirdName, type LaneName } from './shared';
import { computeLineOfSight } from './lineOfSight';

export type SuperiorityKind = 'Overload' | 'Underload' | 'Equal';
export type Stability = 'Stable' | 'Temporary' | 'None';

export interface ZoneSuperiority {
  third: ThirdName;
  lane: LaneName;
  atkCount: number;
  defCount: number;
  kind: SuperiorityKind;
  stability: Stability;
  functional: boolean; // true if a clear pass can actually reach an attacker in this zone
}

const THIRDS: ThirdName[] = ['Defensive third', 'Middle third', 'Final third'];

export function computeNumericalSuperiority(positions: Positions, atkTeam: 0 | 1): ZoneSuperiority[] {
  const defTeam = (1 - atkTeam) as 0 | 1;
  const lanes = computeLineOfSight(positions, atkTeam, 0);
  const reachableTargets = new Set(lanes.filter(l => l.clear).map(l => l.to));

  const cells: ZoneSuperiority[] = [];
  for (const third of THIRDS) {
    for (const lane of LANE_NAMES) {
      let atkCount = 0, defCount = 0;
      const atkIdxInZone: number[] = [];
      for (let i = 1; i < 11; i++) {
        const p = positions[atkTeam][i];
        if (thirdOf(atkTeam, p.x).name === third && laneOf(p.y).name === lane) { atkCount++; atkIdxInZone.push(i); }
      }
      for (let i = 1; i < 11; i++) {
        const p = positions[defTeam][i];
        // Zones are anchored to the attacking team's direction of travel so both
        // teams' headcounts land in the same physical patch of pitch.
        if (thirdOf(atkTeam, p.x).name === third && laneOf(p.y).name === lane) defCount++;
      }
      const kind: SuperiorityKind = atkCount > defCount ? 'Overload' : atkCount < defCount ? 'Underload' : 'Equal';
      const surplus = atkCount - defCount;
      const stability: Stability = surplus >= 2 ? 'Stable' : surplus === 1 ? 'Temporary' : 'None';
      const functional = kind === 'Overload' && atkIdxInZone.some(i => reachableTargets.has(i));
      cells.push({ third, lane, atkCount, defCount, kind, stability, functional });
    }
  }
  return cells;
}
