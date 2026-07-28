import type { ReactNode } from 'react';

export function FeatureTile({ id, icon, title, desc, badge, badgeVariant, onClick, children }: {
  id: string; icon: string; title: string; desc: string; badge?: string; badgeVariant?: 'llm'; onClick?: () => void; children?: ReactNode;
}) {
  return (
    <div className="ls-tile" id={id} onClick={onClick}>
      <div className="ls-tile-icon">{icon}</div>
      <div className="ls-tile-title">{title}</div>
      <div className="ls-tile-desc">{desc}</div>
      {badge && <div className={`ls-tile-badge${badgeVariant === 'llm' ? ' llm' : ''}`}>{badge}</div>}
      {children}
    </div>
  );
}
