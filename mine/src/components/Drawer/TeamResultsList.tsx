import type { ApiTeam } from '../../types/football';

export function TeamResultsList({ side, loading, teams, emptyHint, onPick }: {
  side: string; loading: boolean; teams: ApiTeam[] | null; emptyHint: string; onPick: (team: ApiTeam) => void;
}) {
  return (
    <div className="drawer-team-list" id={`drawer-team-list-${side}`}>
      {loading && <div className="drawer-list-empty">Loading&hellip;</div>}
      {!loading && teams && teams.length === 0 && <div className="drawer-list-empty">No teams found</div>}
      {!loading && !teams && <div className="drawer-list-empty">{emptyHint}</div>}
      {!loading && teams && teams.map(t => (
        <div key={t.id} className="drawer-team-item" onClick={() => onPick(t)}>
          {t.logo && <img src={t.logo} alt="" />}
          <span>{t.name}</span>
          {t.country && <span className="dti-country">{t.country}</span>}
        </div>
      ))}
    </div>
  );
}
