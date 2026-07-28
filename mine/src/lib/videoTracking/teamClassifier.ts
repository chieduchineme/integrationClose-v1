// Clusters detected person boxes into two teams by shirt color. Samples the
// upper-third of each bounding box (torso, avoiding grass-colored legs and
// background). Goalkeepers/referees in a third kit color are a known
// limitation — since every placement is human-reviewed downstream in manual
// mode, a misclassified box there is simply corrected by the coach rather
// than handled by a dedicated third cluster here.
//
// Classification is anchored to a persistent reference color pair rather
// than re-clustering from scratch on every frame. A fresh per-frame k-means
// has no notion of which cluster is "team 0" versus "team 1" — on a frame
// where the detected boxes happen to skew differently (a tighter shot,
// fewer players visible, a substitute in a bib), the two clusters can come
// out swapped relative to the previous frame, silently flipping team
// identity mid-video. That corrupts everything built on top of it —
// possession detection, sequence segmentation, and which frames get grouped
// and sent to the vision model as one team's sequence versus the other's.
// Bootstrapping the reference once and then classifying every subsequent
// frame against those fixed anchors (with slow drift-adaptation only from
// confidently-close samples, so an offside referee/GK can't drag it) keeps
// team identity stable for the whole tracking session.
import type { BoxDetection } from './objectDetector';

export interface ColorSample { r: number; g: number; b: number }
export interface TeamAssignment { team: 0 | 1; color: ColorSample }
export type TeamColorReference = [ColorSample, ColorSample];

export function sampleShirtColor(ctx: CanvasRenderingContext2D, box: BoxDetection, canvasWidth: number, canvasHeight: number): ColorSample {
  const sx = Math.max(0, Math.round(box.x + box.width * 0.25));
  const sy = Math.max(0, Math.round(box.y + box.height * 0.15));
  const sw = Math.max(1, Math.min(canvasWidth - sx, Math.round(box.width * 0.5)));
  const sh = Math.max(1, Math.min(canvasHeight - sy, Math.round(box.height * 0.25)));

  const data = ctx.getImageData(sx, sy, sw, sh).data;
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
  return n > 0 ? { r: r / n, g: g / n, b: b / n } : { r: 0, g: 0, b: 0 };
}

// Broadcast footage swings brightness constantly — floodlight glare,
// shadow from a stand, a player crossing into or out of sun — while the
// actual jersey hue barely changes. Raw RGB Euclidean distance conflates
// brightness with color, so a shadowed red shirt can end up numerically
// closer to a bright team-B color than to its own team's shirt in full
// light. HSV fixes this: convert to (hue, saturation, value) and cluster in
// a hue/saturation-weighted space instead, de-emphasizing value/brightness.
//
// Concretely: map (H, S) to a 2D chromaticity vector (S·cosH, S·sinH). This
// handles hue's circularity for free (0°/360° are adjacent, not far apart)
// and naturally down-weights hue for low-saturation samples — an
// achromatic white/gray/black shirt has near-zero magnitude regardless of
// its (numerically noisy) hue, which is exactly the right behavior; two
// different achromatic shirts should be judged close to each other, not by
// whatever hue noise their near-gray pixels happened to average out to.
// Value is included with a small weight, just enough to still separate a
// black kit from a white one.
function rgbToHsv(c: ColorSample): { h: number; s: number; v: number } {
  const r = c.r / 255, g = c.g / 255, b = c.b / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

const VALUE_WEIGHT = 0.35;

function toChromaVector(c: ColorSample): { x: number; y: number; v: number } {
  const { h, s, v } = rgbToHsv(c);
  const rad = (h * Math.PI) / 180;
  return { x: s * Math.cos(rad), y: s * Math.sin(rad), v: v * VALUE_WEIGHT };
}

function colorDistSq(a: ColorSample, b: ColorSample): number {
  const va = toChromaVector(a), vb = toChromaVector(b);
  return (va.x - vb.x) ** 2 + (va.y - vb.y) ** 2 + (va.v - vb.v) ** 2;
}

// One-time fit used only to establish the initial reference — deterministic
// init (seed from the most distant pair) so it's stable across runs on the
// same frame batch and easy to test.
function bootstrapCentroids(colors: ColorSample[]): TeamColorReference {
  let seedA = 0, seedB = 1, maxDistSq = -1;
  for (let i = 0; i < colors.length; i++) {
    for (let j = i + 1; j < colors.length; j++) {
      const d = colorDistSq(colors[i], colors[j]);
      if (d > maxDistSq) { maxDistSq = d; seedA = i; seedB = j; }
    }
  }
  let centroids: ColorSample[] = [colors[seedA], colors[seedB]];

  for (let iter = 0; iter < 12; iter++) {
    const assignments = colors.map(c => (colorDistSq(c, centroids[0]) <= colorDistSq(c, centroids[1]) ? 0 : 1));
    const sums: ColorSample[] = [{ r: 0, g: 0, b: 0 }, { r: 0, g: 0, b: 0 }];
    const counts = [0, 0];
    colors.forEach((c, i) => {
      const k = assignments[i];
      sums[k].r += c.r; sums[k].g += c.g; sums[k].b += c.b;
      counts[k]++;
    });
    centroids = centroids.map((prev, k) => (counts[k] > 0 ? { r: sums[k].r / counts[k], g: sums[k].g / counts[k], b: sums[k].b / counts[k] } : prev));
  }

  return [centroids[0], centroids[1]];
}

// Samples within this squared-distance of their assigned reference are
// trusted enough to nudge that reference (slowly); anything farther is
// still assigned a team for tracking continuity, but treated as a possible
// referee/GK/lighting outlier and not allowed to drag the anchor color.
// Scaled for the chroma-vector space above (components roughly in
// [-1,1] for x/y, [0, VALUE_WEIGHT] for v) rather than raw 0-255 RGB —
// two genuinely different hues land well over 1.0 apart, while the same
// hue under different lighting stays well under this.
const CONFIDENT_DIST_SQ = 0.35;
const REFERENCE_LEARN_RATE = 0.05;

export interface ClassifyResult {
  assignments: TeamAssignment[];
  reference: TeamColorReference | null;
}

export function classifyTeams(colors: ColorSample[], reference: TeamColorReference | null): ClassifyResult {
  if (colors.length === 0) return { assignments: [], reference };

  if (!reference) {
    if (colors.length < 2) return { assignments: colors.map(c => ({ team: 0 as const, color: c })), reference: null };
    const boot = bootstrapCentroids(colors);
    const assignments = colors.map(c => ({
      team: (colorDistSq(c, boot[0]) <= colorDistSq(c, boot[1]) ? 0 : 1) as 0 | 1,
      color: c,
    }));
    return { assignments, reference: boot };
  }

  const nextRef: TeamColorReference = [{ ...reference[0] }, { ...reference[1] }];
  const assignments = colors.map(c => {
    const d0 = colorDistSq(c, reference[0]), d1 = colorDistSq(c, reference[1]);
    const team: 0 | 1 = d0 <= d1 ? 0 : 1;
    const d = team === 0 ? d0 : d1;
    if (d < CONFIDENT_DIST_SQ) {
      nextRef[team] = {
        r: nextRef[team].r + (c.r - nextRef[team].r) * REFERENCE_LEARN_RATE,
        g: nextRef[team].g + (c.g - nextRef[team].g) * REFERENCE_LEARN_RATE,
        b: nextRef[team].b + (c.b - nextRef[team].b) * REFERENCE_LEARN_RATE,
      };
    }
    return { team, color: c };
  });

  return { assignments, reference: nextRef };
}
