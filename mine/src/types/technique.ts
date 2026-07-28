export interface Landmark { x: number; y: number; z?: number; visibility?: number }

export interface MicroEvents {
  torsoLean: number;
  hipRotation: number;
  shoulderRotation: number;
  lKnee: number;
  rKnee: number;
  lElbow: number;
  rElbow: number;
  lAnkle: Landmark;
  rAnkle: Landmark;
}

export interface PoseFrame {
  t: number;
  lm: Landmark[];
  micro: MicroEvents;
}

export interface TechniquePhase {
  name: string;
  start_t: number;
  end_t: number;
  metrics: Record<string, number>;
}

export type TechniqueType = 'shooting' | 'passing' | 'dribbling';
export type KickingSide = 'left' | 'right';

export interface TechniqueKeyMetrics {
  peakKneeFlexionDeg: number;
  peakTorsoLeanDeg: number;
  hipRotationRangeDeg: number;
  followThroughDurationS: number;
  touchCount: number;
}

export interface TechniqueIssue {
  phase: string;
  description: string;
  drill: string;
}

export interface TechniqueFeedback {
  summary: string;
  overall_score: number;
  strengths: string[];
  issues: TechniqueIssue[];
}
