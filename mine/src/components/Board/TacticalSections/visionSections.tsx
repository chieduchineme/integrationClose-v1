import { useState } from 'react';
import type { Team } from '../../../types/team';
import type { computeTacticalGeometry } from '../../../lib/tacticalEngine';
import { SectionLabel, Empty, MetaRow, ConfidenceBar, RiskPill, StatGrid, playerLabel } from './common';

type Bundle = ReturnType<typeof computeTacticalGeometry>;
interface Props { result: Bundle; teams: [Team, Team]; atkTeam: 0 | 1 }

export function LineOfSightSection({ result, teams, atkTeam }: Props) {
  const [view, setView] = useState<'pass' | 'shot' | 'cross'>('pass');
  const label = (idx: number) => playerLabel(teams, atkTeam, idx);

  return (
    <>
      <SectionLabel>Line-of-Sight Engine</SectionLabel>
      <div className="tge-subtabs">
        <button className={`tge-subtab${view === 'pass' ? ' active' : ''}`} onClick={() => setView('pass')}>Passing lanes</button>
        <button className={`tge-subtab${view === 'shot' ? ' active' : ''}`} onClick={() => setView('shot')}>Shooting corridors</button>
        <button className={`tge-subtab${view === 'cross' ? ' active' : ''}`} onClick={() => setView('cross')}>Crossing corridors</button>
      </div>

      {view === 'pass' && (
        <div className="tge-lane-list">
          {result.lineOfSight.length === 0 && <Empty>No viable lanes for the current shape.</Empty>}
          {result.lineOfSight.map((o, k) => (
            <div className="tge-lane-row" key={k}>
              <div className="tge-lane-top">
                <span className="tge-lane-players">{label(o.from)} &rarr; {label(o.to)}</span>
                <RiskPill risk={o.risk} />
              </div>
              <ConfidenceBar pct={o.confidence} />
              <MetaRow items={[o.kind, `Confidence ${o.confidence}%`, `Interception ${o.interceptionPct}%`, `Closes in ${o.timeToClosureS.toFixed(1)}s`]} />
            </div>
          ))}
        </div>
      )}

      {view === 'shot' && (
        <div className="tge-lane-list">
          {result.shootingLanes.length === 0 && <Empty>No one is within shooting range.</Empty>}
          {result.shootingLanes.map((o, k) => (
            <div className="tge-lane-row" key={k}>
              <div className="tge-lane-top">
                <span className="tge-lane-players">{label(o.from)}</span>
                <RiskPill risk={o.risk} />
              </div>
              <ConfidenceBar pct={o.confidence} />
              <MetaRow items={[`${o.distanceM.toFixed(1)}m out`, `Angle ${o.angleDeg}°`, `${o.blockers} blockers`, `Closes in ${o.timeToClosureS.toFixed(1)}s`]} />
            </div>
          ))}
        </div>
      )}

      {view === 'cross' && (
        <div className="tge-lane-list">
          {result.crossingLanes.length === 0 && <Empty>No wide player positioned to cross from the final third.</Empty>}
          {result.crossingLanes.map((o, k) => (
            <div className="tge-lane-row" key={k}>
              <div className="tge-lane-top">
                <span className="tge-lane-players">{label(o.from)}</span>
                <RiskPill risk={o.risk} />
              </div>
              <ConfidenceBar pct={o.confidence} />
              <MetaRow items={[`${o.distanceM.toFixed(1)}m`, `${o.targetsInBox} targets in box`, `${o.defendersInBox} defenders in box`]} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function FreeManSection({ result, teams, atkTeam }: Props) {
  return (
    <>
      <SectionLabel>Free Man Engine</SectionLabel>
      <div className="tge-lane-list">
        {result.freeMen.map(f => (
          <div className="tge-lane-row" key={f.idx}>
            <div className="tge-lane-top">
              <span className="tge-lane-players">{playerLabel(teams, atkTeam, f.idx)}</span>
              <span className={`tge-status tge-status-${f.status.toLowerCase()}`}>{f.status}</span>
            </div>
            <MetaRow items={[`${f.nearestOpponentM.toFixed(1)}m from marker`, `Press in ${f.pressureArrivalS.toFixed(1)}s`, f.reachableByPass ? 'Reachable' : 'Not reachable', f.hasOnwardOption ? 'Has onward option' : 'No onward option']} />
          </div>
        ))}
      </div>
    </>
  );
}

export function PassingNetworkSection({ result, teams, atkTeam }: Props) {
  const n = result.passingNetwork;
  return (
    <>
      <SectionLabel>Passing Network Engine</SectionLabel>
      <StatGrid rows={[
        ['Strong links', n.strongLinks.length], ['Weak links', n.weakLinks.length], ['Broken links', n.brokenLinks.length],
        ['Density', `${n.networkDensityPct}%`], ['Circulation efficiency', `${n.circulationEfficiencyPct}%`], ['Connectivity', `${n.connectivityScorePct}%`],
      ]} />
      <SectionLabel>Switch-of-play opportunities</SectionLabel>
      <div className="tge-lane-list">
        {n.switchOpportunities.length === 0 && <Empty>No high-confidence diagonal switch available.</Empty>}
        {n.switchOpportunities.map((l, k) => (
          <div className="tge-lane-row" key={k}>
            <div className="tge-lane-top">
              <span className="tge-lane-players">{playerLabel(teams, atkTeam, l.from)} &rarr; {playerLabel(teams, atkTeam, l.to)}</span>
              <RiskPill risk={l.risk} />
            </div>
            <ConfidenceBar pct={l.confidence} />
          </div>
        ))}
      </div>
    </>
  );
}
