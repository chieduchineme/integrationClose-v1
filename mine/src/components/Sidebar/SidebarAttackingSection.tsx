import { usePatternPlayer } from '../../state/PatternPlayerContext';
import { PATTERNS_CENTRAL, PATTERNS_CROSSING, PATTERNS_POSSESSION } from '../../data/patterns';

const ITEMS = [
  { id: 'central', label: 'Central Attacks', badge: '4-3-3', patterns: PATTERNS_CENTRAL, caption: '4-3-3 Central Attacking Patterns — Click a pattern button to switch — Press Esc to close' },
  { id: 'crossing', label: 'Combination Crossing Attack', badge: '4-3-3', patterns: PATTERNS_CROSSING, caption: '4-3-3 Combination Crossing Attack (Right Side) — Press Esc to close' },
  { id: 'possession', label: 'Possession Build-up', badge: '4-3-3', patterns: PATTERNS_POSSESSION, caption: '4-3-3 Possession Build-up — 9 Tactical Phases — Press Esc to close' },
];

export function SidebarAttackingSection({ activeId, onSelect }: { activeId: string | null; onSelect: (id: string) => void }) {
  const player = usePatternPlayer();
  return (
    <div className="tsb-sub open">
      {ITEMS.map(item => (
        <div key={item.id} className={`tsb-subitem${activeId === item.id ? ' active' : ''}`}
          onClick={() => { onSelect(item.id); player.openWithPatterns(item.patterns, item.caption); }}>
          <span className="tsb-sub-dot" /> {item.label} <span className="tsb-badge green">{item.badge}</span>
        </div>
      ))}
      <div className="tsb-subitem dimmed">
        <span className="tsb-sub-dot" />Counter Attack <span className="tsb-badge muted">soon</span>
      </div>
    </div>
  );
}
