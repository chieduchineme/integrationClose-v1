import { useBoardState } from '../../state/BoardContext';
import { useTeamPicker } from '../../state/TeamPickerContext';
import { useViewState } from '../../state/ViewContext';
import { FORMATION_NAMES } from '../../lib/formations';
import type { TeamIndex } from '../../types/team';

function TeamHeader({ idx }: { idx: TeamIndex }) {
  const { teams, setFormation } = useBoardState();
  const { picked } = useTeamPicker();
  const side = idx === 0 ? 'home' : 'away';
  const logo = picked[side]?.logo;
  return (
    <div className={`sb-team sb-${side}`}>
      <div className="team-name-row" id={`team-name-row-${side}`} style={{ borderColor: teams[idx].bg }}>
        {logo && <img className="team-logo" id={`team-logo-${side}`} src={logo} alt="" />}
        <div className="team-name" id={`team-name-${side}`} style={{ color: teams[idx].bg }}>
          {teams[idx].name || '—'}
        </div>
      </div>
      <select
        id={`form-${side}`}
        className="form-select"
        value={teams[idx].formation}
        onChange={e => setFormation(idx, e.target.value)}
      >
        {FORMATION_NAMES.map(f => <option key={f} value={f}>{f}</option>)}
      </select>
    </div>
  );
}

export function Scoreboard() {
  const { backToLanding } = useViewState();
  return (
    <header className="scoreboard">
      <div className="sb-topbar">
        <button className="board-back-btn" id="board-back-btn" onClick={backToLanding} title="Back to Soccer OS">
          &larr; <span>Menu</span>
        </button>
        <div className="sb-brand">
          <span className="sb-brand-icon">&#x2B21;</span>
          <span className="sb-brand-text"><b>Soccer</b> OS</span>
        </div>
        <span className="sb-topbar-tag">Formation Editor</span>
      </div>
      <div className="sb-row">
        <TeamHeader idx={0} />
        <div className="sb-sep">vs</div>
        <TeamHeader idx={1} />
      </div>
      <div className="hint-line" id="hint-line">
        Select formations &nbsp;-&nbsp; Drag players to reposition or drop one onto another to swap &nbsp;-&nbsp; Drag the analysis panel to move it
      </div>
    </header>
  );
}
