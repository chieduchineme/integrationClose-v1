// Combines every relevant sub-engine into one "what's happening right now"
// bundle for the video-digitization workflow: formation of both teams, how
// the attacker is progressing the ball, how the defense is trying to win it
// back (press/block), each involved player's situational role, the key
// triggers versus the previous moment, and why the chance is or isn't
// working. This is the insight bundle shown live as the coach steps through
// a video one second at a time.
import type { NormPoint } from '../../types/team';
import type { Positions, Roles } from '../pitchAnalysisCore';
import { computeTacticalGeometry } from '../tacticalEngine';
import { detectFormations, type FormationMatch } from '../tacticalEngine/formationDetection';
import { computeDefensiveApproach, type DefensiveApproachResult } from '../tacticalEngine/defensiveApproach';
import { computeTriggers, type TriggerEvent } from '../tacticalEngine/triggerDetection';
import { computeChanceNarrative, type ChanceNarrative } from '../tacticalEngine/chanceNarrative';
import type { PatternType } from './types';

export interface InvolvedPlayer {
  team: 0 | 1;
  idx: number;
  situationalRole: string; // the Space/Defensive Navigation recommendation, i.e. "what they're doing right now"
  note: string; // free-man / pressure context
}

export interface SituationalInsights {
  formations: [FormationMatch, FormationMatch];
  defensiveApproach: DefensiveApproachResult;
  triggers: TriggerEvent[];
  chanceNarrative: ChanceNarrative;
  progressionSummary: string;
  involvedPlayers: InvolvedPlayer[];
  oneLineSummary: string; // used to auto-generate a snapshot label
}

export interface Moment { positions: Positions; ball: NormPoint }

export function computeSituationalInsights(
  current: Moment, previous: Moment | null, roles: Roles, patternType: PatternType,
): SituationalInsights {
  const atkTeam: 0 | 1 = patternType === 'attacking' ? 0 : 1;
  const defTeam: 0 | 1 = (1 - atkTeam) as 0 | 1;

  const bundle = computeTacticalGeometry(current.positions, roles, current.ball, atkTeam);
  const formations = detectFormations(current.positions);
  const defensiveApproach = computeDefensiveApproach(current.positions, roles, current.ball, defTeam);
  const triggers = computeTriggers(previous, current, roles, atkTeam);
  const chanceNarrative = computeChanceNarrative(bundle);

  const bestProgressive = bundle.recommendation.bestProgressiveAction;
  const progressionSummary = bestProgressive
    ? `Best progressive route: player #${bestProgressive.from} → #${bestProgressive.to} (${bestProgressive.kind}, ${bestProgressive.confidence}% confidence). Defense is set up in a ${defensiveApproach.approach} (${defensiveApproach.backLineHeightPct}% up the pitch).`
    : `No clear progressive option right now — defense is in a ${defensiveApproach.approach}.`;

  const involvedPlayers: InvolvedPlayer[] = [];
  const spaceMap = new Map(bundle.spaceNavigation.map(s => [s.idx, s.recommendation]));
  const defMap = new Map(bundle.defensiveNavigation.map(d => [d.idx, d.recommendation]));

  involvedPlayers.push({
    team: bundle.carrier.team, idx: bundle.carrier.idx,
    situationalRole: bundle.carrier.team === atkTeam ? (spaceMap.get(bundle.carrier.idx) ?? 'On the ball') : (defMap.get(bundle.carrier.idx) ?? 'On the ball'),
    note: 'Ball carrier',
  });
  for (const f of bundle.freeMen.filter(f => f.status === 'Dangerous' || f.status === 'Useful')) {
    if (involvedPlayers.some(p => p.team === atkTeam && p.idx === f.idx)) continue;
    involvedPlayers.push({ team: atkTeam, idx: f.idx, situationalRole: spaceMap.get(f.idx) ?? 'Supporting', note: `Free man — ${f.status}` });
  }
  if (bundle.defensiveCover.pressingDefenderIdx !== null) {
    const idx = bundle.defensiveCover.pressingDefenderIdx;
    if (!involvedPlayers.some(p => p.team === defTeam && p.idx === idx)) {
      involvedPlayers.push({ team: defTeam, idx, situationalRole: defMap.get(idx) ?? 'Pressing', note: 'Pressing defender' });
    }
  }

  const oneLineSummary = `${defensiveApproach.approach} vs ${formations[atkTeam].formation} — ${triggers[0]?.label ?? chanceNarrative.creation[0]?.slice(0, 40) ?? 'developing phase'}`;

  return { formations, defensiveApproach, triggers, chanceNarrative, progressionSummary, involvedPlayers, oneLineSummary };
}
