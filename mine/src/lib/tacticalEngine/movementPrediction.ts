// Movement Prediction Engine: this board has no real velocity data, so
// "prediction" here is an honest role-based projection — it takes the
// Space/Defensive Navigation Engine's recommended target for each player and
// projects it forward at a realistic running speed, not sensor-derived
// tracking data.
import type { NormPoint } from '../../types/team';
import type { Positions, Roles } from '../pitchAnalysisCore';
import { pitchDist } from '../pitchAnalysisCore';
import { PITCH_LENGTH_M } from './shared';
import { computeSpaceNavigation } from './spaceNavigation';
import { computeDefensiveNavigation } from './defensiveNavigation';

const BURST_SPEED_MPS = 6.0;   // ~2s reaction-and-accelerate speed
const SUSTAINED_SPEED_MPS = 5.0; // fatigue-adjusted speed sustained to 5s

function projectPoint(p: NormPoint, target: NormPoint, distanceM: number): NormPoint {
  const totalM = pitchDist(p, target) * PITCH_LENGTH_M;
  if (totalM < 0.5) return p;
  const t = Math.min(1, distanceM / totalM);
  return { x: p.x + (target.x - p.x) * t, y: p.y + (target.y - p.y) * t };
}

export interface PredictedPlayer {
  idx: number;
  recommendation: string;
  pos2s: NormPoint;
  pos5s: NormPoint;
}

export function computeMovementPrediction(positions: Positions, roles: Roles, ball: NormPoint, atkTeam: 0 | 1): [PredictedPlayer[], PredictedPlayer[]] {
  const defTeam = (1 - atkTeam) as 0 | 1;
  const spaceNav = computeSpaceNavigation(positions, roles, atkTeam);
  const defNav = computeDefensiveNavigation(positions, roles, atkTeam, ball);
  const spaceMap = new Map(spaceNav.map(s => [s.idx, s]));
  const defMap = new Map(defNav.map(d => [d.idx, d]));

  const atkPredicted: PredictedPlayer[] = [];
  for (let i = 0; i < 11; i++) {
    const p = positions[atkTeam][i];
    const entry = spaceMap.get(i);
    const target = entry?.targetPoint ?? p;
    atkPredicted.push({
      idx: i, recommendation: entry?.recommendation ?? 'Hold position',
      pos2s: projectPoint(p, target, BURST_SPEED_MPS * 2),
      pos5s: projectPoint(p, target, SUSTAINED_SPEED_MPS * 5),
    });
  }

  const defPredicted: PredictedPlayer[] = [];
  for (let i = 0; i < 11; i++) {
    const p = positions[defTeam][i];
    const entry = defMap.get(i);
    const target = entry?.targetPoint ?? p;
    defPredicted.push({
      idx: i, recommendation: entry?.recommendation ?? 'Hold position',
      pos2s: projectPoint(p, target, BURST_SPEED_MPS * 2),
      pos5s: projectPoint(p, target, SUSTAINED_SPEED_MPS * 5),
    });
  }

  return atkTeam === 0 ? [atkPredicted, defPredicted] : [defPredicted, atkPredicted];
}

export function projectFuturePositions(positions: Positions, roles: Roles, ball: NormPoint, atkTeam: 0 | 1, horizon: '2s' | '5s'): Positions {
  const [team0, team1] = computeMovementPrediction(positions, roles, ball, atkTeam);
  const pick = (list: PredictedPlayer[]) => list.map(p => (horizon === '2s' ? p.pos2s : p.pos5s));
  return [pick(team0), pick(team1)];
}

