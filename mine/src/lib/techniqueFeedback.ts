// POSTs the computed phase breakdown to the backend and returns coaching feedback.
// Same request/response shape and error-handling pattern as technique-analysis.js's
// analyzeBtn click handler.
import { API_BASE } from './apiBase';
import type { KickingSide, TechniqueFeedback, TechniqueKeyMetrics, TechniquePhase, TechniqueType } from '../types/technique';

export interface AnalyzeTechniquePayload {
  technique: TechniqueType;
  kicking_side: KickingSide;
  duration: number;
  phases: TechniquePhase[];
  key_metrics: TechniqueKeyMetrics;
  touches: number[];
}

export async function analyzeTechnique(payload: AnalyzeTechniquePayload): Promise<TechniqueFeedback> {
  const res = await fetch(`${API_BASE}/api/analyze-technique`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`${res.status}: ${errBody.slice(0, 200)}`);
  }
  return res.json();
}
