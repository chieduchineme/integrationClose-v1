// Chance Creation / Defensive Failure narrative: a rule-based synthesis over
// results the other engines already computed (Free Man, Numerical
// Superiority, Defensive Cover, Line-of-Sight, Pattern Recognition) — no new
// geometry, just turning existing numbers into a readable explanation of
// how a chance is being created and why the defense is or isn't stopping it.
import type { ShootingLane } from './lineOfSight';
import type { FreeManReading } from './freeMan';
import type { ZoneSuperiority } from './numericalSuperiority';
import type { DetectedPattern } from './patternRecognition';
import type { DefensiveCoverResult } from './defensiveCover';

// Narrower than the full computeTacticalGeometry bundle — only the slices
// this synthesis actually reads — so this module doesn't depend on the
// aggregator in index.ts.
interface Bundle {
  shootingLanes: ShootingLane[];
  freeMen: FreeManReading[];
  numericalSuperiority: ZoneSuperiority[];
  patterns: DetectedPattern[];
  defensiveCover: DefensiveCoverResult;
}

export interface ChanceNarrative {
  creation: string[];
  defensiveFailure: string[];
}

export function computeChanceNarrative(bundle: Bundle): ChanceNarrative {
  const creation: string[] = [];
  const defensiveFailure: string[] = [];

  const bestShot = [...bundle.shootingLanes].sort((a, b) => b.confidence - a.confidence)[0];
  if (bestShot && bestShot.confidence >= 45) {
    creation.push(`Clear sight of goal at ${bestShot.distanceM.toFixed(1)}m with a ${bestShot.angleDeg}° angle — ${bestShot.confidence}% confidence, only ${bestShot.blockers} blocker(s) in the corridor.`);
  }

  const dangerousMen = bundle.freeMen.filter(f => f.status === 'Dangerous');
  for (const f of dangerousMen.slice(0, 2)) {
    creation.push(`Player #${f.idx} is free and in a dangerous zone (${f.nearestOpponentM.toFixed(1)}m from the nearest marker) — the chance is coming from space, not numbers.`);
  }

  const functionalOverload = bundle.numericalSuperiority.find(z => z.kind === 'Overload' && z.functional && z.third === 'Final third');
  if (functionalOverload) {
    creation.push(`Functional overload in the final third (${functionalOverload.third} / ${functionalOverload.lane}, ${functionalOverload.atkCount}v${functionalOverload.defCount}) gives the attack a spare, reachable man.`);
  }

  const comboPattern = bundle.patterns.find(p => /Overlap|Underlap|Wall-pass|third-man/i.test(p.label));
  if (comboPattern) creation.push(`${comboPattern.label} — ${comboPattern.detail}.`);

  if (creation.length === 0) creation.push('No clear chance-creation mechanism detected in this moment — the attack has not yet unlocked the defense.');

  if (bundle.defensiveCover.chainBroken) {
    defensiveFailure.push(`Back-line chain is broken — a ${bundle.defensiveCover.chainIntegrityM}m gap leaves no cover behind the first line of defense.`);
  }
  const cutOffDefenders = bundle.defensiveCover.recoveryPaths.filter(r => !r.open).length;
  if (cutOffDefenders > 0) {
    defensiveFailure.push(`${cutOffDefenders} defender(s) have their recovery run blocked by an attacker — they can't get goal-side in time.`);
  }
  const defensiveUnderload = bundle.numericalSuperiority.find(z => z.kind === 'Underload' && z.third !== 'Defensive third');
  if (defensiveUnderload) {
    defensiveFailure.push(`Defense is outnumbered in ${defensiveUnderload.third} / ${defensiveUnderload.lane} (${defensiveUnderload.atkCount}v${defensiveUnderload.defCount}) — not enough bodies to cover the space.`);
  }
  if (dangerousMen.length > 0) {
    defensiveFailure.push(`${dangerousMen.length} attacker(s) are unmarked and dangerous — a tracking/marking breakdown, not just a numbers problem.`);
  }
  if (defensiveFailure.length === 0) defensiveFailure.push('No specific defensive breakdown detected — the defense is currently holding its structure.');

  return { creation, defensiveFailure };
}
