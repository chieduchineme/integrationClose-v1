import { useState } from 'react';
import { SidebarAttackingSection } from './SidebarAttackingSection';
import { SidebarDefensiveSection } from './SidebarDefensiveSection';
import { SidebarMatchWidget } from './SidebarMatchWidget';
import { useAnalysisState } from '../../state/AnalysisContext';

type NavId = 'analysis' | 'atk' | 'def' | 'ai' | 'technique' | 'tactical';

interface Props {
  onOpenAi: () => void;
  onOpenTechnique: () => void;
  onOpenTacticalEngine: () => void;
}

export function TacticalSidebar({ onOpenAi, onOpenTechnique, onOpenTacticalEngine }: Props) {
  const [activeNav, setActiveNav] = useState<NavId>('analysis');
  const [subId, setSubId] = useState<string | null>(null);
  const [atkOpen, setAtkOpen] = useState(true);
  const [defOpen, setDefOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const analysis = useAnalysisState();

  function selectPattern(section: NavId, id: string) {
    setActiveNav(section);
    setSubId(id);
  }

  return (
    <div className={`tac-sidebar-wrap${collapsed ? ' collapsed' : ''}`}>
    <nav className="tac-sidebar">
      <div className="tsb-brand">
        <span className="tsb-brand-icon">&#x2B21;</span>
        <span className="tsb-brand-text">Tactical<br />Board</span>
      </div>

      <div className="tsb-section">
        <div className={`tsb-item${activeNav === 'analysis' ? ' active' : ''}`} onClick={() => setActiveNav('analysis')}>
          <span className="tsb-item-icon">&#x1F4CA;</span>
          <span className="tsb-item-label">Positional Analysis</span>
        </div>
        <div className="tsb-sub open">
          <div className={`tsb-subitem${analysis.open ? ' active' : ''}`} onClick={() => { setActiveNav('analysis'); analysis.setOpen(!analysis.open); }}>
            <span className="tsb-sub-dot" />Analysis Panel
          </div>
        </div>
      </div>
      <hr className="tsb-divider" />

      <div className="tsb-section">
        <div className="tsb-item" onClick={() => setAtkOpen(o => !o)}>
          <span className="tsb-item-icon">⚔️</span>
          <span className="tsb-item-label">Attacking Patterns</span>
          <span className={`tsb-chevron${atkOpen ? ' open' : ''}`}>&#9662;</span>
        </div>
        {atkOpen && <SidebarAttackingSection activeId={activeNav === 'atk' ? subId : null} onSelect={id => selectPattern('atk', id)} />}
      </div>
      <hr className="tsb-divider" />

      <div className="tsb-section">
        <div className="tsb-item" onClick={() => setDefOpen(o => !o)}>
          <span className="tsb-item-icon">🛡️</span>
          <span className="tsb-item-label">Defensive Patterns</span>
          <span className={`tsb-chevron${defOpen ? ' open' : ''}`}>&#9662;</span>
        </div>
        {defOpen && <SidebarDefensiveSection activeId={activeNav === 'def' ? subId : null} onSelect={id => selectPattern('def', id)} />}
      </div>
      <hr className="tsb-divider" />

      <div className="tsb-section">
        <div className={`tsb-item${activeNav === 'ai' ? ' active' : ''}`} onClick={() => { setActiveNav('ai'); onOpenAi(); }}>
          <span className="tsb-item-icon">&#x1F916;</span>
          <span className="tsb-item-label">AI Tactics Assistant</span>
        </div>
        <div className="tsb-sub open">
          <div className="tsb-subitem" onClick={() => { setActiveNav('ai'); onOpenAi(); }}><span className="tsb-sub-dot" />Ask AI Panel</div>
        </div>
      </div>
      <hr className="tsb-divider" />

      <div className="tsb-section">
        <div className={`tsb-item${activeNav === 'technique' ? ' active' : ''}`} onClick={() => { setActiveNav('technique'); onOpenTechnique(); }}>
          <span className="tsb-item-icon">&#x1F3A5;</span>
          <span className="tsb-item-label">Technique Analysis</span>
        </div>
        <div className="tsb-sub open">
          <div className="tsb-subitem" onClick={() => { setActiveNav('technique'); onOpenTechnique(); }}><span className="tsb-sub-dot" />Open Technique Analyzer</div>
        </div>
      </div>
      <hr className="tsb-divider" />

      <div className="tsb-section">
        <div className={`tsb-item${activeNav === 'tactical' ? ' active' : ''}`} onClick={() => { setActiveNav('tactical'); onOpenTacticalEngine(); }}>
          <span className="tsb-item-icon">&#x1F9E0;</span>
          <span className="tsb-item-label">Tactical Geometry Engine</span>
        </div>
        <div className="tsb-sub open">
          <div className="tsb-subitem" onClick={() => { setActiveNav('tactical'); onOpenTacticalEngine(); }}><span className="tsb-sub-dot" />Line-of-Sight Analysis</div>
        </div>
      </div>
      <hr className="tsb-divider" />

      <SidebarMatchWidget />
    </nav>
    <button className="tsb-toggle" onClick={() => setCollapsed(c => !c)} title={collapsed ? 'Show sidebar' : 'Hide sidebar'}>
      {collapsed ? '›' : '‹'}
    </button>
    </div>
  );
}
