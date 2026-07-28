// The "Analyze Technique (AI)" click handler, split out of useTechniqueSession
// to stay under the line-count limit. Ported verbatim from technique-analysis.js's
// analyzeBtn click listener.
import { useCallback, useState } from 'react';
import { computeKeyMetrics } from '../lib/techniquePhaseSegmentation';
import { analyzeTechnique } from '../lib/techniqueFeedback';
import type { KickingSide, PoseFrame, TechniqueFeedback, TechniquePhase, TechniqueType } from '../types/technique';

interface Params {
  phases: TechniquePhase[];
  touches: number[];
  technique: TechniqueType;
  kickingSide: KickingSide;
  frames: PoseFrame[];
  setStatus: (msg: string, isErr?: boolean) => void;
}

export function useTechniqueAnalyze({ phases, touches, technique, kickingSide, frames, setStatus }: Params) {
  const [analyzing, setAnalyzing] = useState(false);
  const [feedback, setFeedback] = useState<TechniqueFeedback | null>(null);

  const onAnalyzeClick = useCallback(async () => {
    if (!phases.length) { setStatus('Run a clip through the breakdown first.', true); return; }
    setAnalyzing(true);
    setStatus('Thinking (qwen3:8b via Ollama)... local inference can take a while, please be patient.');
    setFeedback(null);
    try {
      const fb = await analyzeTechnique({
        technique,
        kicking_side: kickingSide,
        duration: frames[frames.length - 1].t - frames[0].t,
        phases,
        key_metrics: computeKeyMetrics(frames, phases, touches, kickingSide),
        touches,
      });
      setFeedback(fb);
      setStatus('');
    } catch (err: any) {
      console.error(err);
      setStatus('Failed: ' + err.message, true);
    } finally {
      setAnalyzing(false);
    }
  }, [phases, technique, kickingSide, frames, touches, setStatus]);

  return { analyzing, feedback, setFeedback, onAnalyzeClick };
}
