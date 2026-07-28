import type { TacticPattern, PatternPhase } from '../../types/pattern';

export function eio(t: number) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }
export function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }

export interface PatternState {
  atk: [number, number][];
  def: [number, number][];
  ball: [number, number];
}

export function getState(pat: TacticPattern, time: number): PatternState {
  const kf = pat.keyframes;
  const ct = Math.min(time, kf[kf.length - 1].t);
  let k0 = kf[0], k1 = kf[kf.length - 1];
  for (let i = 0; i < kf.length - 1; i++) {
    if (ct >= kf[i].t && ct <= kf[i + 1].t) { k0 = kf[i]; k1 = kf[i + 1]; break; }
  }
  const dt = k1.t - k0.t;
  const tt = eio(dt > 0 ? Math.max(0, Math.min(1, (ct - k0.t) / dt)) : 1);
  return {
    atk: k0.atk.map((p, i) => [lerp(p[0], k1.atk[i][0], tt), lerp(p[1], k1.atk[i][1], tt)]),
    def: k0.def.map((p, i) => [lerp(p[0], k1.def[i][0], tt), lerp(p[1], k1.def[i][1], tt)]),
    ball: [lerp(k0.ball[0], k1.ball[0], tt), lerp(k0.ball[1], k1.ball[1], tt)],
  };
}

export function phaseFor(pat: TacticPattern, t: number): PatternPhase {
  const ph = pat.phases;
  for (let i = ph.length - 1; i >= 0; i--) if (t >= ph[i].t) return ph[i];
  return ph[0];
}

export const ATK_LBL = ['GK', 'LB', 'LCB', 'RCB', 'RB', 'DM', 'LCM', 'RCM', 'LW', 'ST', 'RW'];
export const DEF_LBL = ['GK', 'LB', 'LCB', 'RCB', 'RB', 'LM', 'LCM', 'RCM', 'RM', 'LS', 'RS'];
