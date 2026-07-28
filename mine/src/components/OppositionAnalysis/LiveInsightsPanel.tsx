import type { Team } from '../../types/team';
import type { SituationalInsights } from '../../lib/videoAnalysis/situationalInsights';
import { SectionLabel, Empty, Chip, playerLabel } from '../Board/TacticalSections/common';

interface Props {
  insights: SituationalInsights | null;
  teams: [Team, Team];
  atkTeam: 0 | 1;
}

export function LiveInsightsPanel({ insights, teams, atkTeam }: Props) {
  if (!insights) return <div className="oppo-insights"><Empty>Place both teams to see live insights.</Empty></div>;

  const defTeam = (1 - atkTeam) as 0 | 1;

  return (
    <div className="oppo-insights">
      <SectionLabel>Formations detected</SectionLabel>
      <div className="oppo-insight-row">
        <span>{teams[0].name}</span><b>{`${insights.formations[0].formation} (${insights.formations[0].confidencePct}%)`}</b>
      </div>
      <div className="oppo-insight-row">
        <span>{teams[1].name}</span><b>{`${insights.formations[1].formation} (${insights.formations[1].confidencePct}%)`}</b>
      </div>

      <SectionLabel>Defensive approach — {teams[defTeam].name}</SectionLabel>
      <div className="oppo-approach-badge">{insights.defensiveApproach.approach}</div>
      <div className="oppo-insight-detail">{insights.defensiveApproach.detail}</div>

      <SectionLabel>Ball progression</SectionLabel>
      <div className="oppo-insight-detail">{insights.progressionSummary}</div>

      <SectionLabel>Key triggers</SectionLabel>
      {insights.triggers.length === 0 && <Empty>No trigger detected since the previous moment (or this is the first moment).</Empty>}
      <div className="oppo-trigger-list">
        {insights.triggers.map((t, k) => (
          <div className="oppo-trigger-row" key={k}>
            <span className="oppo-trigger-label">{t.label}</span>
            <span className="oppo-insight-detail">{t.detail}</span>
          </div>
        ))}
      </div>

      <SectionLabel>How the chance is being created</SectionLabel>
      <ul className="oppo-bullet-list">{insights.chanceNarrative.creation.map((c, k) => <li key={k}>{c}</li>)}</ul>

      <SectionLabel>Why the defense is/isn't stopping it</SectionLabel>
      <ul className="oppo-bullet-list">{insights.chanceNarrative.defensiveFailure.map((c, k) => <li key={k}>{c}</li>)}</ul>

      <SectionLabel>Involved players</SectionLabel>
      <div className="tge-upcoming">
        {insights.involvedPlayers.map((p, k) => (
          <Chip key={k}>{`${playerLabel(teams, p.team, p.idx)} (${p.note}): ${p.situationalRole}`}</Chip>
        ))}
      </div>
    </div>
  );
}
