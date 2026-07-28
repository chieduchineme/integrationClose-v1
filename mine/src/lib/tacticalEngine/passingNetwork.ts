// Passing Network Engine: every pass becomes an edge in a graph. Classifies
// links by strength, flags switch-of-play opportunities, and scores overall
// circulation efficiency, density and connectivity.
import type { Positions } from '../pitchAnalysisCore';
import { computeLineOfSight, type PassingOption } from './lineOfSight';

export type LinkStrength = 'Strong' | 'Weak' | 'Broken';

export interface NetworkLink extends PassingOption { strength: LinkStrength }

export interface PassingNetworkResult {
  links: NetworkLink[];
  strongLinks: NetworkLink[];
  weakLinks: NetworkLink[];
  brokenLinks: NetworkLink[];
  highValueLinks: NetworkLink[];
  switchOpportunities: NetworkLink[];
  circulationEfficiencyPct: number;
  networkDensityPct: number;
  connectivityScorePct: number;
}

export function computePassingNetwork(positions: Positions, team: 0 | 1): PassingNetworkResult {
  const raw = computeLineOfSight(positions, team, 0);
  const links: NetworkLink[] = raw.map(l => ({
    ...l,
    strength: l.confidence >= 70 ? 'Strong' : l.confidence >= 40 ? 'Weak' : 'Broken',
  }));

  const strongLinks = links.filter(l => l.strength === 'Strong');
  const weakLinks = links.filter(l => l.strength === 'Weak');
  const brokenLinks = links.filter(l => l.strength === 'Broken');
  const highValueLinks = links.filter(l => (l.kind === 'Progressive' || l.kind === 'Through-ball') && l.confidence >= 60);
  const switchOpportunities = links.filter(l => l.kind === 'Diagonal switch' && l.confidence >= 50);

  const usableLinks = links.filter(l => l.strength !== 'Broken');
  const totalPairs = 11 * 10;
  const networkDensityPct = Math.round((usableLinks.length / totalPairs) * 100);

  const topN = [...links].sort((a, b) => b.confidence - a.confidence).slice(0, 15);
  const circulationEfficiencyPct = topN.length ? Math.round(topN.reduce((s, l) => s + l.confidence, 0) / topN.length) : 0;

  const parent = Array.from({ length: 11 }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (a: number, b: number) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
  for (const l of usableLinks) union(l.from, l.to);
  const counts = new Map<number, number>();
  for (let i = 0; i < 11; i++) counts.set(find(i), (counts.get(find(i)) || 0) + 1);
  const largestComponent = Math.max(...counts.values());
  const connectivityScorePct = Math.round((largestComponent / 11) * 100);

  return { links, strongLinks, weakLinks, brokenLinks, highValueLinks, switchOpportunities, circulationEfficiencyPct, networkDensityPct, connectivityScorePct };
}
