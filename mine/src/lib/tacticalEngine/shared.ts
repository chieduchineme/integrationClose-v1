// Shared constants, zone geometry and small helpers reused across every
// Tactical Geometry sub-engine. Kept in one place so the zone grid and the
// "typical player speed" assumptions stay consistent everywhere they're used.
import type { NormPoint, PlayerRole } from '../../types/team';
import { pitchDist, type Positions, type Roles } from '../pitchAnalysisCore';

export const PITCH_LENGTH_M = 105;
export const PITCH_WIDTH_M = 68;
export const DEFENDER_CLOSING_SPEED_MPS = 5.8;
export const SPRINT_SPEED_MPS = 6.5;

export type ThirdName = 'Defensive third' | 'Middle third' | 'Final third';
export type LaneName = 'Left wing' | 'Left half-space' | 'Centre' | 'Right half-space' | 'Right wing';

const LANE_BOUNDS = [0.18, 0.38, 0.62, 0.82];
export const LANE_NAMES: LaneName[] = ['Left wing', 'Left half-space', 'Centre', 'Right half-space', 'Right wing'];

export function laneOf(y: number): { index: number; name: LaneName } {
  let index = LANE_BOUNDS.filter(b => y >= b).length;
  if (index > 4) index = 4;
  return { index, name: LANE_NAMES[index] };
}

// x is always 0 (own goal) .. 1 (opponent goal) in raw pitch coordinates,
// but which physical end is "own goal" flips per team (see pitchGeometry.ts).
// Team 0 attacks toward x=1, team 1 attacks toward x=0.
export function thirdOf(team: 0 | 1, x: number): { index: number; name: ThirdName } {
  const progress = team === 0 ? x : 1 - x; // 0 = own goal line, 1 = opponent goal line
  const index = progress < 1 / 3 ? 0 : progress < 2 / 3 ? 1 : 2;
  const names: ThirdName[] = ['Defensive third', 'Middle third', 'Final third'];
  return { index, name: names[index] };
}

export interface BallCarrier { team: 0 | 1; idx: number; distanceM: number }

export function nearestPlayerToBall(positions: Positions, ball: NormPoint): BallCarrier {
  let best: BallCarrier = { team: 0, idx: 0, distanceM: Infinity };
  for (const team of [0, 1] as const) {
    for (let i = 0; i < 11; i++) {
      const d = pitchDist(positions[team][i], ball) * PITCH_LENGTH_M;
      if (d < best.distanceM) best = { team, idx: i, distanceM: d };
    }
  }
  return best;
}

export function outfieldIndices(roles: Roles, team: 0 | 1): number[] {
  const result: number[] = [];
  for (let i = 1; i < 11; i++) if (roles[team][i] !== 'GK') result.push(i);
  return result;
}

export function isWideRole(role: PlayerRole): boolean {
  return role === 'RW' || role === 'LW' || role === 'RB' || role === 'LB' || role === 'RM' || role === 'LM';
}

export function isCentreBackRole(role: PlayerRole): boolean {
  return role === 'CB' || role === 'LCB' || role === 'RCB';
}

export function isPivotRole(role: PlayerRole): boolean {
  return role === 'DM' || role === 'CM' || role === 'LCM' || role === 'RCM';
}

export function isForwardRole(role: PlayerRole): boolean {
  return role === 'ST' || role === 'LS' || role === 'RS';
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export interface EngineContext {
  positions: Positions;
  roles: Roles;
  ball: NormPoint;
}
