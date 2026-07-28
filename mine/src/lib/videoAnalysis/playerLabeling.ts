// Resolves a stable, human-readable label for each tracked slot within one
// episode. There's no jersey-number OCR in this pipeline — broadcast
// highlight reels are usually too compressed/low-angle for numbers to
// resolve on midfield players — so the tracked slot index doubles as the
// jersey number ("No. 8") whenever the tracker held that identity steadily
// across the whole episode. If the slot jumped further than a player can
// realistically cover between samples (a sign the tracker's nearest-slot
// assignment likely swapped identities), the label falls back to a
// per-episode "Player A" / "Player B" tag instead of asserting a number
// tracking couldn't actually back up.
import type { EpisodeGraph } from './tacticalGraph';

// Normalized-pitch distance a player can plausibly cover between two
// ~350ms tracking samples; a bigger jump signals a slot re-assignment.
const MAX_PLAUSIBLE_JUMP = 0.14;

export type PlayerLabeler = (team: 0 | 1, idx: number) => string;

export function buildPlayerLabeler(graph: EpisodeGraph): PlayerLabeler {
  const unstable = new Set<string>();

  for (const team of [0, 1] as const) {
    for (let idx = 0; idx < 11; idx++) {
      let prevX: number | null = null, prevY: number | null = null;
      for (const node of graph.nodes) {
        const pos = node.moment.positions[team][idx];
        if (!pos) continue;
        if (prevX !== null && prevY !== null) {
          const jump = Math.hypot(pos.x - prevX, pos.y - prevY);
          if (jump > MAX_PLAUSIBLE_JUMP) { unstable.add(`${team}-${idx}`); break; }
        }
        prevX = pos.x; prevY = pos.y;
      }
    }
  }

  const fallbackLetters = new Map<string, string>();
  let nextLetterCode: Record<0 | 1, number> = { 0: 0, 1: 0 };

  return (team, idx) => {
    const key = `${team}-${idx}`;
    if (!unstable.has(key)) return `No. ${idx + 1}`;
    let letter = fallbackLetters.get(key);
    if (!letter) {
      letter = `Player ${String.fromCharCode(65 + nextLetterCode[team])}`;
      nextLetterCode[team]++;
      fallbackLetters.set(key, letter);
    }
    return letter;
  };
}
