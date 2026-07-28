import { useBoardState } from '../../state/BoardContext';

export function SidebarMatchWidget() {
  const { teams } = useBoardState();
  const ready = !!(teams[0].name && teams[1].name);
  return (
    <div className="tsb-widget">
      <div className="tsb-widget-title">Current Match</div>
      <div style={{ color: 'var(--text)', fontWeight: 700, marginBottom: 2 }}>
        {ready ? `${teams[0].name} vs ${teams[1].name}` : 'No teams picked yet'}
      </div>
      <div>
        <span style={{ fontSize: 9, fontWeight: 700, color: teams[0].bg }}>{(teams[0].name || '').slice(0, 3).toUpperCase()}</span>
        <span style={{ color: 'var(--muted)', fontSize: 9 }}>{teams[0].name ? `  -  ${teams[0].formation}` : ''}</span>
      </div>
      <div>
        <span style={{ fontSize: 9, fontWeight: 700, color: teams[1].bg }}>{(teams[1].name || '').slice(0, 3).toUpperCase()}</span>
        <span style={{ color: 'var(--muted)', fontSize: 9 }}>{teams[1].name ? `  -  ${teams[1].formation}` : ''}</span>
      </div>
    </div>
  );
}
