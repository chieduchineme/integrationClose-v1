import { useEffect, useRef, useState } from 'react';
import type { ApiTeam } from '../../types/football';
import type { BoardSide } from '../../types/team';
import { LeagueSelect } from './LeagueSelect';
import { TeamResultsList } from './TeamResultsList';
import { getLeagueTeams, searchTeamsCached } from '../../lib/leagueCache';
import { useTeamPicker } from '../../state/TeamPickerContext';

export function TeamPickerSide({ side, dotColor }: { side: BoardSide; dotColor: string }) {
  const { picked, selectTeam, changeTeam } = useTeamPicker();
  const [leagueId, setLeagueId] = useState('');
  const [query, setQuery] = useState('');
  const [teams, setTeams] = useState<ApiTeam[] | null>(null);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pickedTeam = picked[side];

  useEffect(() => {
    if (!leagueId) return;
    setLoading(true);
    getLeagueTeams(Number(leagueId)).then(list => { setTeams(list); setLoading(false); }).catch(() => setLoading(false));
  }, [leagueId]);

  useEffect(() => {
    if (query.trim().length < 3) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setLoading(true);
      searchTeamsCached(query).then(list => { setTeams(list.slice(0, 20)); setLoading(false); }).catch(() => setLoading(false));
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  function pick(team: ApiTeam) {
    selectTeam(side, team);
  }

  function onChange() {
    changeTeam(side);
    setLeagueId(''); setQuery(''); setTeams(null);
  }

  return (
    <div className="drawer-side" data-side={side}>
      <div className="drawer-side-title"><span className="drawer-side-dot" style={{ background: dotColor }} />{side === 'home' ? 'Home' : 'Away'} Team</div>

      {pickedTeam ? (
        <div className="drawer-picked" id={`drawer-picked-${side}`}>
          {pickedTeam.logo && <img id={`drawer-logo-${side}`} src={pickedTeam.logo} alt="" />}
          <span id={`drawer-name-${side}`}>{pickedTeam.name}</span>
          <button className="team-change-btn" onClick={onChange} title="Pick a different team">&times;</button>
        </div>
      ) : (
        <div className="drawer-pick-ui" id={`drawer-pick-ui-${side}`}>
          <LeagueSelect side={side} value={leagueId} onChange={setLeagueId} />
          <input className="drawer-team-search" placeholder="&hellip;or search any team by name" value={query} onChange={e => setQuery(e.target.value)} />
          <TeamResultsList side={side} loading={loading} teams={teams} emptyHint="Pick a league above, or search by name." onPick={pick} />
        </div>
      )}
    </div>
  );
}
