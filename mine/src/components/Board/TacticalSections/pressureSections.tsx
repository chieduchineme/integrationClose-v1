import type { Team } from '../../../types/team';
import type { computeTacticalGeometry } from '../../../lib/tacticalEngine';
import { SectionLabel, Empty, StatGrid, Chip, ConfidenceBar, RiskPill, playerLabel } from './common';

type Bundle = ReturnType<typeof computeTacticalGeometry>;
interface Props { result: Bundle; teams: [Team, Team]; atkTeam: 0 | 1 }

export function PressureMappingSection({ result, teams, atkTeam }: Props) {
  const readings = result.pressureMap[atkTeam];
  return (
    <>
      <SectionLabel>Pressure Mapping Engine &mdash; {teams[atkTeam].name || 'attacking side'}</SectionLabel>
      <div className="tge-lane-list">
        {readings.map(r => (
          <div className="tge-lane-row" key={r.idx}>
            <div className="tge-lane-top"><span className="tge-lane-players">{playerLabel(teams, atkTeam, r.idx)}</span><span className="tge-role">{r.intensity}% intensity</span></div>
            <ConfidenceBar pct={r.intensity} />
            <div className="tge-lane-meta">
              <span>{`From ${r.directionDeg}°`}</span><span>{`Cone ${r.pressingAngleDeg}°`}</span>
              <span>{`Arrives in ${r.timeToArrivalS.toFixed(1)}s`}</span><span>{`Open: ${r.openDirections.join(', ') || 'none'}`}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function NumericalSuperioritySection({ result }: Props) {
  return (
    <>
      <SectionLabel>Numerical Superiority Engine</SectionLabel>
      <div className="tge-upcoming">
        {result.numericalSuperiority.map((z, k) => (
          <Chip key={k}>{`${z.third} / ${z.lane}: ${z.atkCount}v${z.defCount} ${z.kind}${z.functional ? ' · functional' : ''}${z.stability !== 'None' ? ` · ${z.stability}` : ''}`}</Chip>
        ))}
      </div>
    </>
  );
}

export function DefensiveCoverSection({ result, teams, atkTeam }: Props) {
  const defTeam = (1 - atkTeam) as 0 | 1;
  const c = result.defensiveCover;
  const label = (idx: number | null) => (idx === null ? '—' : playerLabel(teams, defTeam, idx));
  return (
    <>
      <SectionLabel>Defensive Cover Engine &mdash; {teams[defTeam].name || 'defending side'}</SectionLabel>
      <StatGrid rows={[
        ['Pressing defender', label(c.pressingDefenderIdx)], ['Second defender', label(c.secondDefenderIdx)],
        ['Third defender', label(c.thirdDefenderIdx)], ['Balance player', label(c.balancePlayerIdx)],
        ['Back-line chain gap', `${c.chainIntegrityM}m`], ['Chain broken', c.chainBroken ? 'Yes' : 'No'],
      ]} />
      <SectionLabel>Recovery paths</SectionLabel>
      <div className="tge-upcoming">
        {c.recoveryPaths.map(r => <Chip key={r.defenderIdx}>{`${label(r.defenderIdx)}: ${r.open ? 'Open' : 'Blocked'} (${r.nearestBlockerM}m)`}</Chip>)}
      </div>
    </>
  );
}

export function TransitionSection({ result, teams, atkTeam }: Props) {
  const defTeam = (1 - atkTeam) as 0 | 1;
  const t = result.transition;
  return (
    <>
      <SectionLabel>Transition Engine &mdash; if {teams[atkTeam].name || 'this side'} loses the ball right now</SectionLabel>
      <StatGrid rows={[
        ['Recovery shape', `${t.recoveryShapeScorePct}%`], ['Counterpress candidates', t.counterpressCandidates.length],
        ['Emergency clearance advised', t.emergencyClearanceRecommended ? 'Yes' : 'No'],
      ]} />
      <SectionLabel>{teams[defTeam].name || 'Opponent'}'s counterattack routes</SectionLabel>
      <div className="tge-lane-list">
        {t.counterattackRoutes.length === 0 && <Empty>No clear progressive route yet.</Empty>}
        {t.counterattackRoutes.map((r, k) => (
          <div className="tge-lane-row" key={k}>
            <div className="tge-lane-top"><span className="tge-lane-players">{playerLabel(teams, defTeam, r.from)} &rarr; {playerLabel(teams, defTeam, r.to)}</span><RiskPill risk={r.risk} /></div>
            <ConfidenceBar pct={r.confidence} />
          </div>
        ))}
      </div>
      <SectionLabel>Counterpress candidates ({teams[atkTeam].name || 'this side'})</SectionLabel>
      <div className="tge-upcoming">
        {t.counterpressCandidates.map(c => <Chip key={c.idx}>{`${playerLabel(teams, atkTeam, c.idx)}: ${c.arrivalS.toFixed(1)}s`}</Chip>)}
      </div>
      {t.safePass && (
        <>
          <SectionLabel>Safest retention pass</SectionLabel>
          <Empty>{`${playerLabel(teams, atkTeam, t.safePass.from)} → ${playerLabel(teams, atkTeam, t.safePass.to)} (${t.safePass.confidence}% confidence)`}</Empty>
        </>
      )}
    </>
  );
}
