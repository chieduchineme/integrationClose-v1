// Step 6: classifies a tactical episode's phase of play from the
// possessing team's ball-zone occupation and net progress — a real,
// deterministic read of the same zone data the Tactical Geometry Engine
// already computes, not a trained classifier.
import { thirdOf } from '../tacticalEngine/shared';
import type { Episode } from './possessionDetection';

export type Phase = 'transition' | 'build-up' | 'progression' | 'final-third' | 'defensive-block';

export function classifyPhase(episode: Episode, followsTurnover: boolean): Phase {
  if (followsTurnover) return 'transition';

  const team = episode.possessionTeam;
  const thirdCounts = { 'Defensive third': 0, 'Middle third': 0, 'Final third': 0 };
  for (const s of episode.samples) {
    if (!s.ball) continue;
    thirdCounts[thirdOf(team, s.ball.x).name]++;
  }
  const dominant = (Object.keys(thirdCounts) as (keyof typeof thirdCounts)[]).sort((a, b) => thirdCounts[b] - thirdCounts[a])[0];

  if (dominant === 'Final third') return 'final-third';
  if (dominant === 'Middle third') return 'progression';

  // Defensive third: distinguish genuine build-up (progressing forward) from
  // being stuck in a defensive block unable to advance.
  const first = episode.samples[0], last = episode.samples[episode.samples.length - 1];
  const progressFirst = team === 0 ? first.ball?.x ?? 0 : 1 - (first.ball?.x ?? 1);
  const progressLast = team === 0 ? last.ball?.x ?? 0 : 1 - (last.ball?.x ?? 1);
  return progressLast - progressFirst > 0.05 ? 'build-up' : 'defensive-block';
}
