import type { NormPoint, TeamIndex } from '../types/team';
import { FM } from './formations';

export const FW = 840, FH = 540, PAD = 28;
export const PW = FW - 2 * PAD, PH = FH - 2 * PAD;
export const ASPECT = PW / PH;

export function fx(n: number) { return PAD + n * PW; }
export function fy(n: number) { return PAD + n * PH; }

// Formation coordinates are authored as a right-facing half (0..1 along the
// pitch length); this remaps them onto each team's actual attacking
// direction (team 0 attacks right, team 1 attacks left, mirrored).
function m0(h: number) {
  if (h < 0.12) return 0.02 + (h / 0.12) * 0.04;
  if (h < 0.42) return 0.09 + ((h - 0.12) / 0.30) * 0.10;
  if (h < 0.80) return 0.37 + ((h - 0.42) / 0.38) * 0.12;
  return 0.69 + ((h - 0.80) / 0.20) * 0.10;
}
function m1(h: number) {
  if (h < 0.12) return 0.98 - (h / 0.12) * 0.04;
  if (h < 0.42) return 0.91 - ((h - 0.12) / 0.30) * 0.10;
  if (h < 0.80) return 0.63 - ((h - 0.42) / 0.38) * 0.12;
  return 0.31 - ((h - 0.80) / 0.20) * 0.09;
}

export function halfToNorm(team: TeamIndex, [hx, hy]: [number, number]): NormPoint {
  return { x: team === 0 ? m0(hx) : m1(hx), y: hy };
}

export function applyFormation(team: TeamIndex, formation: string): NormPoint[] {
  const pts = FM[formation] || FM['4-3-3'];
  return pts.map(pt => halfToNorm(team, pt));
}

export function clientToLogical(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect();
  return { lx: (clientX - rect.left) * (FW / rect.width), ly: (clientY - rect.top) * (FH / rect.height) };
}

export function normFromLogical(lx: number, ly: number): NormPoint {
  return { x: Math.max(0, Math.min(1, (lx - PAD) / PW)), y: Math.max(0, Math.min(1, (ly - PAD) / PH)) };
}
