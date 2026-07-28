export interface PatternPhase {
  t: number;
  step: string;
  label: string;
}

export interface PatternKeyframe {
  t: number;
  ball: [number, number];
  atk: [number, number][];
  def: [number, number][];
}

export interface PatternPass {
  t0: number;
  t1: number;
  fi: number;
  ti: number;
  col: string;
}

export interface PatternRun {
  t0: number;
  t1: number;
  pi: number;
  col: string;
}

// "What-if" alternative passing options computed by the Tactical Geometry
// Engine's Line-of-Sight / Recommendation engines — rendered dashed and
// distinct from the solid "actual" pass arrows in `passes`.
export interface GhostPass {
  t0: number;
  t1: number;
  fi: number;
  ti: number;
  kind: 'positive' | 'negative';
  label: string;
}

export interface TacticPattern {
  name: string;
  objective: string;
  total: number;
  freeze: number;
  phases: PatternPhase[];
  keyframes: PatternKeyframe[];
  passes: PatternPass[];
  runs: PatternRun[];
  ghostPasses?: GhostPass[];
}
