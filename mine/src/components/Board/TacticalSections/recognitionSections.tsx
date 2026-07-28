import type { Team } from '../../../types/team';
import type { computeTacticalGeometry } from '../../../lib/tacticalEngine';
import { SectionLabel, Empty, StatGrid, ConfidenceBar, playerLabel } from './common';

type Bundle = ReturnType<typeof computeTacticalGeometry>;
interface Props { result: Bundle; teams: [Team, Team]; atkTeam: 0 | 1 }

export function PatternRecognitionSection({ result, teams, atkTeam }: Props) {
  return (
    <>
      <SectionLabel>Tactical Pattern Recognition Engine &mdash; {teams[atkTeam].name || 'this side'}</SectionLabel>
      <div className="tge-lane-list">
        {result.patterns.length === 0 && <Empty>No named pattern detected in the current shape.</Empty>}
        {result.patterns.map((p, k) => (
          <div className="tge-lane-row" key={k}>
            <div className="tge-lane-top"><span className="tge-lane-players">{p.label}</span></div>
            <ConfidenceBar pct={p.confidence} />
            <div className="tge-recommendation">{p.detail}</div>
          </div>
        ))}
      </div>
    </>
  );
}

export function SpatialAwarenessSection({ result, teams, atkTeam }: Props) {
  const a = result.spatialAwareness;
  return (
    <>
      <SectionLabel>Spatial Awareness Engine &mdash; team danger</SectionLabel>
      <StatGrid rows={[
        ['Counterattack danger', `${a.teamCounterattackDangerPct}%`], ['Compactness danger', `${a.teamCompactnessDangerPct}%`],
      ]} />
      <SectionLabel>Per-player readings</SectionLabel>
      <div className="tge-lane-list">
        {a.players.map(p => (
          <div className="tge-lane-row" key={p.idx}>
            <div className="tge-lane-top"><span className="tge-lane-players">{playerLabel(teams, atkTeam, p.idx)}</span></div>
            <div className="tge-lane-meta">
              <span>{`Immediate danger ${p.immediateDangerPct}%`}</span><span>{`Isolation ${p.isolationDangerPct}%`}</span>
              <span>{`Blind-side ${p.blindSideDangerPct}%`}</span><span>{`Chance creation ${p.chanceCreationPct}%`}</span>
              <span>{`Space creation ${p.spaceCreationPct}%`}</span><span>{`Third-man ${p.thirdManPotentialPct}%`}</span>
              <span>{`Overload potential ${p.overloadPotentialPct}%`}</span><span>{`Line-breaking ${p.lineBreakingOpportunityPct}%`}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
