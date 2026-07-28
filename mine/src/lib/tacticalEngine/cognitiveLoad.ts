// Cognitive Load Engine: estimates how demanding the current moment is for
// the ball carrier — how many options they have, how much time, how much
// pressure, and how visually cluttered the picture is.
import { pitchDist, type Positions } from '../pitchAnalysisCore';
import { PITCH_LENGTH_M, clamp } from './shared';
import { computeLineOfSight } from './lineOfSight';
import { computePressureField } from './pressureMapping';

export type LoadLabel = 'Low' | 'Moderate' | 'High' | 'Overwhelming';

export interface CognitiveLoadResult {
  carrierIdx: number;
  viableOptions: number;
  timeAvailableS: number;
  pressureIntensity: number;
  visualComplexity: number; // opponents within a 15m view radius
  loadScore: number;        // 0-100
  label: LoadLabel;
}

const VIEW_RADIUS_M = 15;

export function computeCognitiveLoad(positions: Positions, carrierTeam: 0 | 1, carrierIdx: number): CognitiveLoadResult {
  const opp = (1 - carrierTeam) as 0 | 1;
  const options = computeLineOfSight(positions, carrierTeam, 0).filter(o => o.from === carrierIdx);
  const viableOptions = options.filter(o => o.confidence >= 40).length;
  const pressure = computePressureField(positions, carrierTeam, carrierIdx);

  let visualComplexity = 0;
  for (let d = 0; d < 11; d++) {
    if (pitchDist(positions[carrierTeam][carrierIdx], positions[opp][d]) * PITCH_LENGTH_M <= VIEW_RADIUS_M) visualComplexity++;
  }

  const loadScore = Math.round(clamp(
    visualComplexity * 8 + Math.max(0, viableOptions - 6) * 5 + Math.max(0, 2 - pressure.timeToArrivalS) * 20 + pressure.intensity * 0.3,
    0, 100,
  ));
  const label: LoadLabel = loadScore < 30 ? 'Low' : loadScore < 60 ? 'Moderate' : loadScore < 85 ? 'High' : 'Overwhelming';

  return { carrierIdx, viableOptions, timeAvailableS: pressure.timeToArrivalS, pressureIntensity: pressure.intensity, visualComplexity, loadScore, label };
}
