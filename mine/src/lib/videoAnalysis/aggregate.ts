// Rolls up every digitized snapshot across every saved MatchAnalysis through
// the already-built Tactical Geometry Engine, then aggregates real computed
// values (not canned text) into cross-match coaching insights.
import { ROLE_SEQUENCE } from '../squadMapping';
import { computeTacticalGeometry } from '../tacticalEngine';
import type { MatchAnalysis, DigitizedSnapshot } from './types';

const ROLES: [typeof ROLE_SEQUENCE, typeof ROLE_SEQUENCE] = [ROLE_SEQUENCE, ROLE_SEQUENCE];

// "Team A" (index 0) is always the opposition being studied in the
// digitization UI. When they're tagged as defending, we flip which side the
// engine treats as attacking so the defensive-side metrics (cover, pressure,
// recovery shape) describe Team A's own defensive shape.
function oppositionTeamOf(snapshot: DigitizedSnapshot): 0 | 1 {
  return snapshot.patternType === 'attacking' ? 0 : 1;
}

export interface FrequencyEntry { label: string; count: number }

export interface OutcomeStats {
  count: number;
  avgStructureRating: number;
  avgFreeManUsefulPct: number; // % of Team A outfield players rated Useful/Dangerous
  avgPressureIntensity: number; // avg pressure intensity Team A players are under
}

export interface AggregateReport {
  totalMatches: number;
  totalSnapshots: number;
  formationFrequency: FrequencyEntry[];
  patternFrequency: FrequencyEntry[];
  avgStructureRating: number;
  mostCommonWeakness: FrequencyEntry | null;
  frequentUnderloadZones: FrequencyEntry[];
  outcomeComparison: { successful: OutcomeStats; unsuccessful: OutcomeStats };
}

function tally(items: string[]): FrequencyEntry[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item, (counts.get(item) || 0) + 1);
  return [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}

function outcomeStats(snapshots: DigitizedSnapshot[]): OutcomeStats {
  if (snapshots.length === 0) return { count: 0, avgStructureRating: 0, avgFreeManUsefulPct: 0, avgPressureIntensity: 0 };

  let sumRating = 0, sumUsefulPct = 0, usefulSamples = 0, sumPressure = 0;
  for (const s of snapshots) {
    const oppoTeam = oppositionTeamOf(s);
    const bundle = computeTacticalGeometry(s.positions, ROLES, s.ball, oppoTeam);
    sumRating += bundle.teamShape.structureRating;

    // computeTacticalGeometry's freeMen is computed for the attacking side only;
    // usefulness is only meaningfully sampled from attacking-tagged snapshots
    // (where Team A is the attacking side), so defensive-tagged snapshots are
    // excluded from this particular average rather than counted as 0.
    if (oppoTeam === 0) {
      const usefulCount = bundle.freeMen.filter(f => f.status === 'Useful' || f.status === 'Dangerous').length;
      sumUsefulPct += bundle.freeMen.length ? (usefulCount / bundle.freeMen.length) * 100 : 0;
      usefulSamples++;
    }

    const pressureReadings = bundle.pressureMap[0]; // Team A's own pressure exposure
    sumPressure += pressureReadings.reduce((sum, p) => sum + p.intensity, 0) / pressureReadings.length;
  }

  return {
    count: snapshots.length,
    avgStructureRating: Math.round(sumRating / snapshots.length),
    avgFreeManUsefulPct: usefulSamples ? Math.round(sumUsefulPct / usefulSamples) : 0,
    avgPressureIntensity: Math.round(sumPressure / snapshots.length),
  };
}

export function computeAggregateReport(analyses: MatchAnalysis[]): AggregateReport {
  const allSnapshots = analyses.flatMap(a => a.snapshots);

  const formationFrequency = tally(allSnapshots.map(s => s.formation));

  const patternLabels: string[] = [];
  const underloadZones: string[] = [];
  const weaknesses: string[] = [];
  let sumRating = 0;

  for (const s of allSnapshots) {
    const oppoTeam = oppositionTeamOf(s);
    const bundle = computeTacticalGeometry(s.positions, ROLES, s.ball, oppoTeam);
    sumRating += bundle.teamShape.structureRating;
    weaknesses.push(bundle.teamShape.weakness);
    for (const p of bundle.patterns) patternLabels.push(p.label);
    for (const z of bundle.numericalSuperiority) {
      if (z.kind === 'Underload') underloadZones.push(`${z.third} / ${z.lane}`);
    }
  }

  const successful = outcomeStats(allSnapshots.filter(s => s.outcome === 'successful'));
  const unsuccessful = outcomeStats(allSnapshots.filter(s => s.outcome === 'unsuccessful'));

  const weaknessFreq = tally(weaknesses);

  return {
    totalMatches: analyses.length,
    totalSnapshots: allSnapshots.length,
    formationFrequency,
    patternFrequency: tally(patternLabels),
    avgStructureRating: allSnapshots.length ? Math.round(sumRating / allSnapshots.length) : 0,
    mostCommonWeakness: weaknessFreq[0] ?? null,
    frequentUnderloadZones: tally(underloadZones),
    outcomeComparison: { successful, unsuccessful },
  };
}
