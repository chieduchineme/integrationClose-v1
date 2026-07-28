// Converts a digitized snapshot sequence into the existing TacticPattern
// shape so the already-built PatternPlayerContext/AttackAnimOverlay
// animation engine can play it back unmodified — plus computes, for every
// keyframe, the Tactical Geometry Engine's best unused option (positive
// ghost pass) and riskiest available option (negative ghost pass).
import { ROLE_SEQUENCE } from '../squadMapping';
import { computeTacticalGeometry } from '../tacticalEngine';
import { nearestPlayerToBall } from '../tacticalEngine/shared';
import type { TacticPattern, PatternKeyframe, PatternPass, GhostPass, PatternPhase } from '../../types/pattern';
import type { DigitizedSnapshot, MatchAnalysis } from './types';

const ROLES: [typeof ROLE_SEQUENCE, typeof ROLE_SEQUENCE] = [ROLE_SEQUENCE, ROLE_SEQUENCE];
const MIN_STEP_S = 1.4, MAX_STEP_S = 4.5;
const PASS_COLOR = 'rgba(140,220,255,0.95)';

export interface EngineDigest {
  atTime: number;
  structureRating: number;
  weakness: string;
  freeManSummary: string;
  pressureSummary: string;
  patternLabel: string;
  decisionSummary: string;
}

export interface BuiltPattern {
  pattern: TacticPattern;
  digests: EngineDigest[]; // one per keyframe, synced by index to pat.phases
}

function toPatternPoint(p: { x: number; y: number }): [number, number] {
  return [p.x, p.y];
}

export function buildTacticPatternFromAnalysis(analysis: MatchAnalysis, snapshotIds?: string[]): BuiltPattern | null {
  const snapshots: DigitizedSnapshot[] = snapshotIds
    ? snapshotIds.map(id => analysis.snapshots.find(s => s.id === id)).filter((s): s is DigitizedSnapshot => !!s)
    : analysis.snapshots;
  if (snapshots.length === 0) return null;

  const seqType = snapshots[0].patternType;
  const atkTeamOf = (s: DigitizedSnapshot): 0 | 1 => (s.patternType === 'attacking' ? 0 : 1);

  // Real video-time deltas, scaled into a watchable animation pace.
  const rawDeltas = snapshots.slice(1).map((s, i) => Math.max(0.1, s.videoTimeS - snapshots[i].videoTimeS));
  const maxDelta = Math.max(0.1, ...rawDeltas, 1);
  const scaledDeltas = rawDeltas.map(d => MIN_STEP_S + (d / maxDelta) * (MAX_STEP_S - MIN_STEP_S));

  const times: number[] = [0];
  for (const d of scaledDeltas) times.push(times[times.length - 1] + d);

  const keyframes: PatternKeyframe[] = snapshots.map((s, i) => {
    const atkTeam = atkTeamOf(s);
    const defTeam = (1 - atkTeam) as 0 | 1;
    return {
      t: times[i],
      ball: toPatternPoint(s.ball),
      atk: s.positions[atkTeam].map(toPatternPoint),
      def: s.positions[defTeam].map(toPatternPoint),
    };
  });

  const phases: PatternPhase[] = snapshots.map((s, i) => ({
    t: times[i],
    step: `Moment ${i + 1}`,
    label: `${s.label} — ${s.outcome}`,
  }));

  const passes: PatternPass[] = [];
  const ghostPasses: GhostPass[] = [];
  const digests: EngineDigest[] = [];

  for (let i = 0; i < snapshots.length; i++) {
    const s = snapshots[i];
    const atkTeam = atkTeamOf(s);
    const bundle = computeTacticalGeometry(s.positions, ROLES, s.ball, atkTeam);

    // Actual pass arrow between this keyframe and the next, inferred from
    // which side has the ball at each end (skipped if possession isn't with
    // the sequence's declared attacking side at both ends).
    if (i < snapshots.length - 1) {
      const next = snapshots[i + 1];
      const carrierNow = nearestPlayerToBall(s.positions, s.ball);
      const carrierNext = nearestPlayerToBall(next.positions, next.ball);
      if (carrierNow.team === atkTeam && carrierNext.team === atkTeam && carrierNow.idx !== carrierNext.idx) {
        passes.push({ t0: times[i] + 0.1, t1: times[i + 1] - 0.1, fi: carrierNow.idx, ti: carrierNext.idx, col: PASS_COLOR });
      }
    }

    const t0 = times[i], t1 = i < times.length - 1 ? times[i + 1] : times[i] + 2;
    const best = bundle.recommendation.mostValuableLane;
    if (best && best.from !== best.to) {
      ghostPasses.push({ t0, t1, fi: best.from, ti: best.to, kind: 'positive', label: `Best option: ${best.confidence}% confidence` });
    }
    const riskiest = [...bundle.lineOfSight].sort((a, b) => b.interceptionPct - a.interceptionPct)[0];
    if (riskiest && riskiest.from !== riskiest.to && (!best || riskiest.from !== best.from || riskiest.to !== best.to)) {
      ghostPasses.push({ t0, t1, fi: riskiest.from, ti: riskiest.to, kind: 'negative', label: `Risk if attempted: ${riskiest.interceptionPct}% interception` });
    }

    const usefulFreeMen = bundle.freeMen.filter(f => f.status === 'Useful' || f.status === 'Dangerous').length;
    const pressureAvg = Math.round(bundle.pressureMap[atkTeam].reduce((sum, p) => sum + p.intensity, 0) / bundle.pressureMap[atkTeam].length);
    digests.push({
      atTime: times[i],
      structureRating: bundle.teamShape.structureRating,
      weakness: bundle.teamShape.weakness,
      freeManSummary: `${usefulFreeMen} usable/dangerous free man option(s)`,
      pressureSummary: `Average pressure on the ball side: ${pressureAvg}%`,
      patternLabel: bundle.patterns[0]?.label ?? 'No named pattern detected',
      decisionSummary: bundle.decisionQuality.bestOption
        ? `Best available: ${bundle.decisionQuality.bestOption.confidence}% (clarity ${bundle.decisionQuality.decisionClarityPct}%)`
        : 'No viable option for the current carrier',
    });
  }

  const total = times[times.length - 1] + 2;
  const pattern: TacticPattern = {
    name: analysis.label,
    objective: `${seqType === 'attacking' ? 'Attacking' : 'Defensive'} sequence — ${analysis.videoFileName}`,
    total, freeze: Math.max(0, total - 2),
    phases, keyframes, passes, runs: [], ghostPasses,
  };

  return { pattern, digests };
}
