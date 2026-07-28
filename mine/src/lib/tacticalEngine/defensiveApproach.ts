// Defensive Approach Classifier: reads the defending team's back-line height
// (distance from their own goal) plus how much pressure they're already
// applying around the ball, and labels the approach High Press / Mid Block /
// Low Block — a real geometric read, not a guess from possession stats.
import type { NormPoint } from '../../types/team';
import type { Positions, Roles } from '../pitchAnalysisCore';
import { isCentreBackRole, clamp } from './shared';
import { computePressureField } from './pressureMapping';
import { nearestPlayerToBall } from './shared';

export type DefensiveApproach = 'High Press' | 'Mid Block' | 'Low Block';

export interface DefensiveApproachResult {
  approach: DefensiveApproach;
  backLineHeightPct: number; // 0-100, distance of the back line from their own goal
  pressureOnBallPct: number; // 0-100, how hard the nearest defender is pressing the ball
  detail: string;
}

export function computeDefensiveApproach(positions: Positions, roles: Roles, ball: NormPoint, defTeam: 0 | 1): DefensiveApproachResult {
  const backLine = Array.from({ length: 10 }, (_, k) => k + 1)
    .filter(i => isCentreBackRole(roles[defTeam][i]) || roles[defTeam][i] === 'RB' || roles[defTeam][i] === 'LB');
  const sample = backLine.length ? backLine : Array.from({ length: 10 }, (_, k) => k + 1);

  const avgProgress = sample.reduce((sum, i) => {
    const p = positions[defTeam][i];
    return sum + (defTeam === 0 ? p.x : 1 - p.x);
  }, 0) / sample.length;
  const backLineHeightPct = Math.round(clamp(avgProgress * 100, 0, 100));

  const carrier = nearestPlayerToBall(positions, ball);
  const nearestDefenderPressure = carrier.team === defTeam
    ? { intensity: 0 } // defending team already has the ball — no press to measure
    : computePressureField(positions, carrier.team, carrier.idx);
  const pressureOnBallPct = Math.round(nearestDefenderPressure.intensity);

  let approach: DefensiveApproach;
  let detail: string;
  if (backLineHeightPct >= 55) {
    approach = 'High Press';
    detail = `Back line sitting ${backLineHeightPct}% up the pitch — engaging early, high up the field.`;
  } else if (backLineHeightPct <= 30) {
    approach = 'Low Block';
    detail = `Back line holding at ${backLineHeightPct}% up the pitch — compact and deep, inviting pressure onto a packed box.`;
  } else {
    approach = 'Mid Block';
    detail = `Back line at ${backLineHeightPct}% up the pitch — holding shape around the middle third rather than committing fully.`;
  }

  return { approach, backLineHeightPct, pressureOnBallPct, detail };
}
