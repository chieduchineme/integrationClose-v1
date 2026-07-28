// Stage-2 "intermediate football understanding": whether a possession
// actually progressed into a genuinely dangerous zone (the attacking third,
// the box) at any point during the episode — smoothed over a couple of
// consecutive nodes (same hysteresis principle possessionDetection.ts uses
// for possession changes) so one stray high ball-position reading can't
// credit a zone entry that didn't really happen. Used to decide whether a
// possession that ended without a shot still counts as the defense doing
// its job ("Well-defended Attacking Attempt") versus fizzling out in
// midfield before ever threatening goal.
import type { GraphNode } from './tacticalGraph';

const ATTACKING_THIRD_PROGRESS = 0.66;
// Matches the box-entry threshold eventDetection.ts already uses to decide
// a wide pass counts as a cross.
const BOX_PROGRESS = 0.82;
const ZONE_HYSTERESIS = 2;

function attackProgress(x: number, attackingTeam: 0 | 1): number {
  return attackingTeam === 0 ? x : 1 - x;
}

export interface ZoneMilestones {
  reachedAttackingThird: boolean;
  reachedBox: boolean;
}

export function computeZoneMilestones(nodes: GraphNode[], attackingTeam: 0 | 1): ZoneMilestones {
  let thirdStreak = 0, boxStreak = 0;
  let reachedAttackingThird = false, reachedBox = false;

  for (const n of nodes) {
    const progress = attackProgress(n.moment.ball.x, attackingTeam);
    thirdStreak = progress >= ATTACKING_THIRD_PROGRESS ? thirdStreak + 1 : 0;
    boxStreak = progress >= BOX_PROGRESS ? boxStreak + 1 : 0;
    if (thirdStreak >= ZONE_HYSTERESIS) reachedAttackingThird = true;
    if (boxStreak >= ZONE_HYSTERESIS) reachedBox = true;
  }

  return { reachedAttackingThird, reachedBox };
}
