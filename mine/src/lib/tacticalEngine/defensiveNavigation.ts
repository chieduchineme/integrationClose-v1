// Defensive Navigation Engine: the mirror of Space Navigation for the side
// without the ball — press, cover, delay, screen or recover, assigned from
// the same cover-shadow geometry the Defensive Cover Engine already computed.
import type { NormPoint, PlayerRole } from '../../types/team';
import type { Positions, Roles } from '../pitchAnalysisCore';
import { clamp } from './shared';
import { computeDefensiveCover } from './defensiveCover';

export interface DefensiveNavReading {
  idx: number;
  role: PlayerRole;
  recommendation: string;
  targetPoint: NormPoint;
}

export function computeDefensiveNavigation(positions: Positions, roles: Roles, atkTeam: 0 | 1, ball: NormPoint): DefensiveNavReading[] {
  const defTeam = (1 - atkTeam) as 0 | 1;
  const cover = computeDefensiveCover(positions, roles, atkTeam, ball);
  const readings: DefensiveNavReading[] = [];

  for (let i = 1; i < 11; i++) {
    const role = roles[defTeam][i];
    const p = positions[defTeam][i];
    let recommendation: string;
    let targetPoint: NormPoint = p;

    if (i === cover.pressingDefenderIdx) {
      recommendation = 'Press the ball carrier — close down now';
      targetPoint = ball;
    } else if (i === cover.secondDefenderIdx) {
      recommendation = 'Cover the presser\'s inside channel';
      targetPoint = { x: (p.x + ball.x) / 2, y: (p.y + ball.y) / 2 };
    } else if (i === cover.thirdDefenderIdx) {
      recommendation = 'Screen the central lane';
      targetPoint = { x: p.x, y: 0.5 };
    } else if (i === cover.balancePlayerIdx) {
      recommendation = 'Hold depth as the balance player — delay, don\'t engage';
      targetPoint = p;
    } else if (cover.chainBroken) {
      recommendation = 'Recover into the gap in the back line';
      targetPoint = { x: p.x, y: (p.y + 0.5) / 2 };
    } else {
      const shadow = cover.shadows.find(s => s.defenderIdx === i);
      recommendation = shadow ? 'Hold cover shadow — force play away from your mark' : 'Hold shape and delay the ball';
      targetPoint = p;
    }

    targetPoint = { x: clamp(targetPoint.x, 0.02, 0.98), y: clamp(targetPoint.y, 0.02, 0.98) };
    readings.push({ idx: i, role, recommendation, targetPoint });
  }

  return readings;
}
