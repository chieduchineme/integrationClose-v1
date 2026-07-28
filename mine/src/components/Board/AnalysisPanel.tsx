import { DraggablePanel } from '../DraggablePanel';
import { useAnalysisState } from '../../state/AnalysisContext';
import { useBoardState } from '../../state/BoardContext';
import type { TeamIndex } from '../../types/team';

export function AnalysisPanel() {
  const a = useAnalysisState();
  const { teams } = useBoardState();

  return (
    <DraggablePanel
      id="ana-panel" headId="ana-panel-head" headClassName="ana-panel-head" panelClassName="ana-panel"
      open={a.open}
      head={<>
        <span className="ana-panel-title">📊 Positional Analysis</span>
        <button className="ana-save" onClick={() => a.setOpen(false)}>Save</button>
      </>}
    >
      <div className="ana-team-row">
        <span className="ana-team-label">Attacking team</span>
        <select className="ana-select" style={{ flex: 1 }} value={a.atkTeam} onChange={e => a.setAtkTeam(Number(e.target.value) as TeamIndex)}>
          <option value={0}>{teams[0].name || 'Home'}</option>
          <option value={1}>{teams[1].name || 'Away'}</option>
        </select>
      </div>
      <div className="ana-feature-row">
        <div><span className="ana-feat-label">Passing Triangles</span><span className="ana-feat-sub">3-man combos beating the defensive shape</span></div>
        <select className="ana-select" value={a.triangles} onChange={e => a.setTriangles(e.target.value as any)}>
          <option value="off">Off</option><option value="top3">Top 3</option><option value="top5">Top 5</option><option value="all">All valid</option>
        </select>
      </div>
      <div className="ana-feature-row">
        <div><span className="ana-feat-label">Passing Lanes</span><span className="ana-feat-sub">Open channels through the opposition</span></div>
        <select className="ana-select" value={a.lanes} onChange={e => a.setLanes(e.target.value as any)}>
          <option value="off">Off</option><option value="fwd">Forward only</option><option value="all">All angles</option>
        </select>
      </div>
      <div className="ana-feature-row">
        <div><span className="ana-feat-label">Attacking Overload</span><span className="ana-feat-sub">Attackers outnumbering defenders locally</span></div>
        <select className="ana-select" value={a.overload} onChange={e => a.setOverload(e.target.value as any)}>
          <option value="off">Off</option><option value="on">Show area</option>
        </select>
      </div>
      <div className="ana-feature-row">
        <div><span className="ana-feat-label">Auto Overload Alert</span><span className="ana-feat-sub">Toast whenever an overload exists</span></div>
        <select className="ana-select" value={a.toast} onChange={e => a.setToast(e.target.value as any)}>
          <option value="off">Off</option><option value="on">Enabled</option>
        </select>
      </div>
    </DraggablePanel>
  );
}
