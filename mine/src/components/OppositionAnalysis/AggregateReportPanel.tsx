import { useMemo, useState } from 'react';
import { useOppositionAnalysis } from '../../state/OppositionAnalysisContext';
import { computeAggregateReport } from '../../lib/videoAnalysis/aggregate';
import { buildTacticPatternFromAnalysis, type BuiltPattern } from '../../lib/videoAnalysis/buildPattern';
import { StatGrid, Chip, SectionLabel, Empty } from '../Board/TacticalSections/common';
import { OppositionAnimationOverlay } from './OppositionAnimationOverlay';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function AggregateReportPanel({ open, onClose }: Props) {
  const oppo = useOppositionAnalysis();
  const report = useMemo(() => computeAggregateReport(oppo.analyses), [oppo.analyses]);
  const [animating, setAnimating] = useState<BuiltPattern | null>(null);

  if (!open) return null;

  return (
    <div className="oppo-agg-backdrop" onClick={onClose}>
      <div className="oppo-agg-panel" onClick={e => e.stopPropagation()}>
        <div className="oppo-agg-head">
          <span className="oppo-agg-title">Aggregate Opposition Report</span>
          <button className="oppo-btn" onClick={onClose}>Close</button>
        </div>

        {report.totalSnapshots === 0 ? (
          <Empty>Save at least one analysis with captured snapshots to see the aggregate report.</Empty>
        ) : (
          <div className="oppo-agg-body">
            <StatGrid rows={[
              ['Matches analyzed', report.totalMatches],
              ['Snapshots analyzed', report.totalSnapshots],
              ['Average structure rating', `${report.avgStructureRating}%`],
              ['Most common weakness', report.mostCommonWeakness ? `${report.mostCommonWeakness.label} (${report.mostCommonWeakness.count}×)` : '—'],
            ]} />

            <SectionLabel>Formation frequency</SectionLabel>
            <div className="tge-upcoming">
              {report.formationFrequency.map(f => <Chip key={f.label}>{`${f.label}: ${f.count}×`}</Chip>)}
            </div>

            <SectionLabel>Recurring tactical patterns</SectionLabel>
            <div className="tge-upcoming">
              {report.patternFrequency.length === 0 && <Empty>No recurring patterns detected yet.</Empty>}
              {report.patternFrequency.map(f => <Chip key={f.label}>{`${f.label}: ${f.count}×`}</Chip>)}
            </div>

            <SectionLabel>Most frequent underload zones (coaching targets)</SectionLabel>
            <div className="tge-upcoming">
              {report.frequentUnderloadZones.length === 0 && <Empty>No recurring underload zone found.</Empty>}
              {report.frequentUnderloadZones.slice(0, 8).map(f => <Chip key={f.label}>{`${f.label}: ${f.count}×`}</Chip>)}
            </div>

            <SectionLabel>Successful vs. unsuccessful sequences</SectionLabel>
            <StatGrid rows={[
              ['Successful — count', report.outcomeComparison.successful.count],
              ['Successful — avg structure rating', `${report.outcomeComparison.successful.avgStructureRating}%`],
              ['Successful — avg free-man usefulness', `${report.outcomeComparison.successful.avgFreeManUsefulPct}%`],
              ['Successful — avg pressure faced', `${report.outcomeComparison.successful.avgPressureIntensity}%`],
              ['Unsuccessful — count', report.outcomeComparison.unsuccessful.count],
              ['Unsuccessful — avg structure rating', `${report.outcomeComparison.unsuccessful.avgStructureRating}%`],
              ['Unsuccessful — avg free-man usefulness', `${report.outcomeComparison.unsuccessful.avgFreeManUsefulPct}%`],
              ['Unsuccessful — avg pressure faced', `${report.outcomeComparison.unsuccessful.avgPressureIntensity}%`],
            ]} />
          </div>
        )}

        <SectionLabel>Saved analyses</SectionLabel>
        <div className="oppo-agg-list">
          {oppo.analyses.length === 0 && <Empty>No analyses saved yet.</Empty>}
          {oppo.analyses.map(a => (
            <div className="oppo-agg-row" key={a.id}>
              <span className="oppo-agg-row-label">{a.label}</span>
              <span className="oppo-agg-row-meta">{`${a.snapshots.length} snapshots`}</span>
              <button className="oppo-btn secondary" disabled={a.snapshots.length < 2} onClick={() => setAnimating(buildTacticPatternFromAnalysis(a))}>Animate</button>
              <button className="oppo-snap-remove" onClick={() => oppo.removeAnalysis(a.id)} title="Remove">&times;</button>
            </div>
          ))}
        </div>
      </div>
      <OppositionAnimationOverlay open={!!animating} built={animating} onClose={() => setAnimating(null)} />
    </div>
  );
}
