import type { Team } from '../../types/team';

function PlayerRow({ pos, num, n, bench }: { pos: string; num: number | string; n: string; bench?: boolean }) {
  return (
    <div className={`squad-player${bench ? ' bench' : ''}`}>
      <span className="p-pos">{pos}</span>
      <span className="p-num">{num}</span>
      <span className="p-name">{n}</span>
    </div>
  );
}

export function SquadPanel({ team, side }: { team: Team; side: 'home' | 'away' }) {
  return (
    <aside className={`squad-panel squad-${side}`}>
      <div className="squad-header" style={{ background: team.bg, color: team.fg }}>{team.name}</div>
      <div className="squad-section">
        {team.pl.map((pl, i) => <PlayerRow key={i} pos={pl.pos} num={pl.num} n={pl.n} />)}
      </div>
      <div className="squad-div">Substitutes</div>
      <div className="squad-section">
        {team.subs.map((pl, i) => <PlayerRow key={i} pos={pl.pos} num={pl.num} n={pl.n} bench />)}
      </div>
    </aside>
  );
}
