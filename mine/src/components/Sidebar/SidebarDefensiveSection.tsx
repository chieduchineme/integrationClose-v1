import { usePatternPlayer } from '../../state/PatternPlayerContext';
import { PATTERNS_HIGHPRESS } from '../../data/patterns';

const CAPTION = '4-3-3 High Press — Press, Bypass, Win — Press Esc to close';

export function SidebarDefensiveSection({ activeId, onSelect }: { activeId: string | null; onSelect: (id: string) => void }) {
  const player = usePatternPlayer();
  return (
    <div className="tsb-sub open">
      <div className="tsb-subitem dimmed"><span className="tsb-sub-dot" />Mid Block <span className="tsb-badge muted">soon</span></div>
      <div className={`tsb-subitem${activeId === 'highpress' ? ' active' : ''}`}
        onClick={() => { onSelect('highpress'); player.openWithPatterns(PATTERNS_HIGHPRESS, CAPTION); }}>
        <span className="tsb-sub-dot" /> High Press <span className="tsb-badge blue">4-3-3</span>
      </div>
      <div className="tsb-subitem dimmed"><span className="tsb-sub-dot" />Low Block <span className="tsb-badge muted">soon</span></div>
    </div>
  );
}
