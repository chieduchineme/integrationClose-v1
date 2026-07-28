// Decision Quality Engine: this board has no recorded pass event, so there
// is no "what actually happened" to grade against. Scoped honestly to what
// the geometry can answer — how clear-cut the ball carrier's best option is
// against their next-best alternative, right now.
import type { Positions } from '../pitchAnalysisCore';
import { computeLineOfSight, type PassingOption } from './lineOfSight';

export interface DecisionQualityResult {
  carrierIdx: number;
  bestOption: PassingOption | null;
  secondOption: PassingOption | null;
  decisionClarityPct: number; // 0-100: how obviously better the best option is
  note: string;
}

export function computeDecisionQuality(positions: Positions, carrierTeam: 0 | 1, carrierIdx: number): DecisionQualityResult {
  const options = computeLineOfSight(positions, carrierTeam, 0).filter(o => o.from === carrierIdx);
  const bestOption = options[0] ?? null;
  const secondOption = options[1] ?? null;

  const gap = bestOption && secondOption ? bestOption.score - secondOption.score : bestOption ? 40 : 0;
  const decisionClarityPct = Math.round(Math.max(0, Math.min(100, 50 + gap * 1.1)));

  return {
    carrierIdx, bestOption, secondOption, decisionClarityPct,
    note: 'Scored as clarity of the current choice set (best vs. next-best option) — this board has no recorded pass to grade an actual decision against.',
  };
}
