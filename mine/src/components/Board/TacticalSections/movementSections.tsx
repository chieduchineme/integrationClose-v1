import type { Team } from '../../../types/team';
import type { computeTacticalGeometry } from '../../../lib/tacticalEngine';
import { SectionLabel, Empty, playerLabel } from './common';

type Bundle = ReturnType<typeof computeTacticalGeometry>;
interface Props { result: Bundle; teams: [Team, Team]; atkTeam: 0 | 1 }

export function SpaceNavigationSection({ result, teams, atkTeam }: Props) {
  return (
    <>
      <SectionLabel>Space Navigation Engine &mdash; in possession</SectionLabel>
      <div className="tge-lane-list">
        {result.spaceNavigation.length === 0 && <Empty>No outfield recommendations for this shape.</Empty>}
        {result.spaceNavigation.map(s => (
          <div className="tge-lane-row" key={s.idx}>
            <div className="tge-lane-top"><span className="tge-lane-players">{playerLabel(teams, atkTeam, s.idx)} <span className="tge-role">{s.role}</span></span></div>
            <div className="tge-recommendation">{s.recommendation}</div>
          </div>
        ))}
      </div>
    </>
  );
}

export function DefensiveNavigationSection({ result, teams, atkTeam }: Props) {
  const defTeam = (1 - atkTeam) as 0 | 1;
  return (
    <>
      <SectionLabel>Defensive Navigation Engine &mdash; out of possession</SectionLabel>
      <div className="tge-lane-list">
        {result.defensiveNavigation.map(s => (
          <div className="tge-lane-row" key={s.idx}>
            <div className="tge-lane-top"><span className="tge-lane-players">{playerLabel(teams, defTeam, s.idx)} <span className="tge-role">{s.role}</span></span></div>
            <div className="tge-recommendation">{s.recommendation}</div>
          </div>
        ))}
      </div>
    </>
  );
}

export function MovementPredictionSection({ result, teams, atkTeam }: Props) {
  const [atk, def] = atkTeam === 0 ? [result.movementPrediction[0], result.movementPrediction[1]] : [result.movementPrediction[1], result.movementPrediction[0]];
  const defTeam = (1 - atkTeam) as 0 | 1;
  return (
    <>
      <SectionLabel>Movement Prediction Engine</SectionLabel>
      <Empty>Role-based projection from Space/Defensive Navigation targets at a realistic running speed &mdash; not sensor-tracked movement.</Empty>
      <SectionLabel>{teams[atkTeam].name || 'Attacking side'} &mdash; projected runs</SectionLabel>
      <div className="tge-lane-list">
        {atk.filter(p => p.idx > 0).map(p => (
          <div className="tge-lane-row" key={p.idx}>
            <div className="tge-lane-top"><span className="tge-lane-players">{playerLabel(teams, atkTeam, p.idx)}</span></div>
            <div className="tge-recommendation">{p.recommendation}</div>
          </div>
        ))}
      </div>
      <SectionLabel>{teams[defTeam].name || 'Defending side'} &mdash; projected runs</SectionLabel>
      <div className="tge-lane-list">
        {def.filter(p => p.idx > 0).map(p => (
          <div className="tge-lane-row" key={p.idx}>
            <div className="tge-lane-top"><span className="tge-lane-players">{playerLabel(teams, defTeam, p.idx)}</span></div>
            <div className="tge-recommendation">{p.recommendation}</div>
          </div>
        ))}
      </div>
    </>
  );
}
