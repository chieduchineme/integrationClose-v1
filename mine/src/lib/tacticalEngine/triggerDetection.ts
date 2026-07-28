// Key Triggers Detector: compares the previous digitized moment against the
// current one and flags the specific cues that would prompt a coach's
// press or attacking decision — turnovers, backward passes, overloads,
// isolation, and final-third entries. Needs two consecutive snapshots;
// returns nothing on the first moment of a sequence.
import type { NormPoint } from '../../types/team';
import type { Positions, Roles } from '../pitchAnalysisCore';
import { nearestPlayerToBall, thirdOf } from './shared';
import { computeZoneAwareLookup } from './numericalSuperiorityLookup';
import { computeDynamicZones } from './zoneSegmentation';

export interface TriggerEvent { label: string; detail: string }

interface Moment { positions: Positions; ball: NormPoint }

const BACKWARD_PASS_THRESHOLD = 0.05;

export function computeTriggers(prev: Moment | null, current: Moment, roles: Roles, atkTeam: 0 | 1): TriggerEvent[] {
  if (!prev) return [];
  const triggers: TriggerEvent[] = [];

  const carrierPrev = nearestPlayerToBall(prev.positions, prev.ball);
  const carrierNow = nearestPlayerToBall(current.positions, current.ball);

  if (carrierPrev.team !== carrierNow.team) {
    triggers.push({
      label: 'Turnover',
      detail: 'Possession changed hands — an immediate cue for the new attacking side to counter and the side that lost it to counter-press.',
    });
  } else {
    const dx = current.ball.x - prev.ball.x;
    const movedBackward = atkTeam === 0 ? dx < -BACKWARD_PASS_THRESHOLD : dx > BACKWARD_PASS_THRESHOLD;
    if (movedBackward) {
      triggers.push({
        label: 'Backward pass',
        detail: 'The ball was recycled backward — a classic pressing trigger for the defense to jump forward and cut passing lanes.',
      });
    }
  }

  const zoneLookup = computeZoneAwareLookup(current.positions, atkTeam);
  const ballZone = zoneLookup(current.ball);
  if (ballZone.kind === 'Overload') {
    triggers.push({
      label: 'Attacking overload at the ball',
      detail: `${ballZone.third} / ${ballZone.lane} is a numerical overload for the attacking side — trigger to combine quickly before the defense recovers shape.`,
    });
  } else if (ballZone.kind === 'Underload') {
    triggers.push({
      label: 'Defensive overload at the ball',
      detail: `${ballZone.third} / ${ballZone.lane} favors the defense — trigger for them to press and win the ball back immediately.`,
    });
  }

  const zones = computeDynamicZones(current.positions, roles, current.ball, atkTeam);
  const carrierIsolated = zones.isolationZones.some(z => z.team === carrierNow.team && z.idx === carrierNow.idx);
  if (carrierIsolated) {
    triggers.push({
      label: 'Ball carrier isolated',
      detail: 'The player on the ball has no close support — a high-risk moment and a defensive trigger to press aggressively.',
    });
  }

  const prevThird = thirdOf(atkTeam, prev.ball.x).name;
  const nowThird = thirdOf(atkTeam, current.ball.x).name;
  if (prevThird !== 'Final third' && nowThird === 'Final third') {
    triggers.push({
      label: 'Final-third entry',
      detail: 'The ball has entered the final third — trigger for the defense to drop, screen central lanes and deny the shot.',
    });
  }

  return triggers;
}
