import { useEffect, useState } from 'react';
import type { League } from '../../types/football';
import { getLeagues } from '../../lib/leagueCache';

export function LeagueSelect({ side, value, onChange }: { side: string; value: string; onChange: (leagueId: string) => void }) {
  const [leagues, setLeagues] = useState<League[]>([]);

  useEffect(() => {
    let cancelled = false;
    getLeagues().then(list => { if (!cancelled) setLeagues(list); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const clubs = leagues.filter(l => l.type === 'league');
  const nats = leagues.filter(l => l.type === 'national');

  return (
    <select className="drawer-league-select" id={`drawer-league-${side}`} value={value} onChange={e => onChange(e.target.value)}>
      <option value="">Choose a league or national competition&hellip;</option>
      <optgroup label="Leagues">
        {clubs.map(l => <option key={l.id} value={l.id}>{l.name}{l.country ? ` (${l.country})` : ''}</option>)}
      </optgroup>
      <optgroup label="National Teams">
        {nats.map(l => <option key={l.id} value={l.id}>{l.name}{l.country ? ` (${l.country})` : ''}</option>)}
      </optgroup>
    </select>
  );
}
