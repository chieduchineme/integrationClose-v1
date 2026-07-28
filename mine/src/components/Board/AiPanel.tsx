import { useState } from 'react';
import { DraggablePanel } from '../DraggablePanel';
import { useBoardState } from '../../state/BoardContext';
import { useViewState } from '../../state/ViewContext';
import { usePatternPlayer } from '../../state/PatternPlayerContext';
import { askAiTactics, getSnapshotForAI } from '../../lib/aiTacticsApi';
import type { TeamIndex } from '../../types/team';

const EXAMPLES = [
  { q: 'What passing combinations are available right now from the ball carrier?', label: 'Passing options from the ball carrier' },
  { q: 'What if the DM (pivot) stayed deep instead of joining the attack?', label: 'What if the pivot stayed deep?' },
  { q: 'What is the fastest way to exploit the space in behind the defensive line from this position?', label: 'Fastest way in behind the defense' },
];

export function AiPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { teams, positions, ball } = useBoardState();
  const { teamsReady } = useViewState();
  const player = usePatternPlayer();
  const [atkTeam, setAtkTeam] = useState<TeamIndex>(0);
  const [question, setQuestion] = useState('');
  const [status, setStatus] = useState<{ msg: string; error?: boolean }>({ msg: '' });
  const [busy, setBusy] = useState(false);

  async function ask() {
    if (!teamsReady) { setStatus({ msg: 'Pick a home and away team at the top of the page first.', error: true }); return; }
    if (!question.trim()) { setStatus({ msg: 'Type a question first.', error: true }); return; }
    setBusy(true);
    setStatus({ msg: 'Thinking (qwen3:8b via Ollama)... local inference can take several minutes, please be patient.' });
    try {
      const snap = getSnapshotForAI(teams, positions, ball, atkTeam);
      const pattern = await askAiTactics(question, snap);
      setStatus({ msg: '' });
      onClose();
      player.openWithPatterns([pattern], `AI Tactical Projection ("${question.slice(0, 60)}${question.length > 60 ? '…' : ''}") — Press Esc to close`);
    } catch (err) {
      setStatus({ msg: 'Failed: ' + (err as Error).message, error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <DraggablePanel
      id="ai-panel" headId="ai-panel-head" headClassName="ai-panel-head" panelClassName="ai-panel"
      open={open}
      head={<>
        <span className="ai-panel-title">🤖 AI Tactics Assistant</span>
        <button className="ai-close" onClick={onClose}>Close</button>
      </>}
    >
      <div className="ai-body">
        <div className="ai-row">
          <span className="ai-label">Attacking team</span>
          <select className="ana-select" style={{ flex: 1 }} value={atkTeam} onChange={e => setAtkTeam(Number(e.target.value) as TeamIndex)}>
            <option value={0}>{teams[0].name || 'Home'}</option>
            <option value={1}>{teams[1].name || 'Away'}</option>
          </select>
        </div>
        <div className="ai-hint">Drag players / ball on the pitch to set up a scenario, then ask a question. The answer will be animated in the pattern player.</div>
        <textarea id="ai-question" placeholder="e.g. What if the pivot (DM) stayed deep instead of advancing? Show the passing options from here." value={question} onChange={e => setQuestion(e.target.value)} />
        <div className="ai-examples">
          {EXAMPLES.map(ex => <div key={ex.label} className="ai-example" onClick={() => setQuestion(ex.q)}>{ex.label}</div>)}
        </div>
        <button className="ai-ask-btn" disabled={busy} onClick={ask}>Ask &amp; Animate</button>
        <div className={`ai-status${status.error ? ' error' : ''}`}>{status.msg}</div>
      </div>
    </DraggablePanel>
  );
}
