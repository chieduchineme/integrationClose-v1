// Formation Detector: matches observed player positions against every known
// formation template (the same FM coordinate sets used to lay out a fresh
// board) and picks the closest fit by total positional distance. Works for
// any snapshot, including digitized video moments with no known formation
// label attached.
import { pitchDist, type Positions } from '../pitchAnalysisCore';
import { FORMATION_NAMES } from '../formations';
import { applyFormation } from '../pitchGeometry';

export interface FormationMatch {
  formation: string;
  confidencePct: number; // 0-100, higher = tighter fit
  candidates: { formation: string; avgDistanceM: number }[];
}

const PITCH_LENGTH_M = 105;

function bestFormationFor(team: 0 | 1, observed: Positions[0]): FormationMatch {
  const candidates = FORMATION_NAMES.map(name => {
    const template = applyFormation(team, name);
    let totalDist = 0;
    for (let i = 0; i < 11; i++) totalDist += pitchDist(observed[i], template[i]) * PITCH_LENGTH_M;
    return { formation: name, avgDistanceM: Math.round((totalDist / 11) * 10) / 10 };
  }).sort((a, b) => a.avgDistanceM - b.avgDistanceM);

  const best = candidates[0];
  // A perfect-ish fit (~0m) should read as ~100% confidence; distances above
  // ~15m average per player read as a poor fit (~0%).
  const confidencePct = Math.round(Math.max(0, Math.min(100, 100 - (best.avgDistanceM / 15) * 100)));

  return { formation: best.formation, confidencePct, candidates: candidates.slice(0, 3) };
}

export function detectFormations(positions: Positions): [FormationMatch, FormationMatch] {
  return [bestFormationFor(0, positions[0]), bestFormationFor(1, positions[1])];
}
