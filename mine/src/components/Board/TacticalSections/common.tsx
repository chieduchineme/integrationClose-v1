import type { ReactNode } from 'react';
import type { Team } from '../../../types/team';

export function playerLabel(teams: [Team, Team], team: 0 | 1, idx: number): string {
  const p = teams[team].pl[idx];
  return p ? (p.n || p.pos) : `#${idx}`;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="tge-section-label">{children}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="tge-empty">{children}</div>;
}

export function MetaRow({ items }: { items: (string | number)[] }) {
  return <div className="tge-lane-meta">{items.map((it, k) => <span key={k}>{it}</span>)}</div>;
}

export function ConfidenceBar({ pct }: { pct: number }) {
  return <div className="tge-lane-bar-track"><div className="tge-lane-bar-fill" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>;
}

export function RiskPill({ risk }: { risk: 'Low' | 'Medium' | 'High' }) {
  return <span className={`tge-risk tge-risk-${risk.toLowerCase()}`}>{risk} risk</span>;
}

export function StatGrid({ rows }: { rows: [string, string | number][] }) {
  return (
    <div className="tge-stat-grid">
      {rows.map(([label, value]) => (
        <div className="tge-stat-cell" key={label}><span className="tge-stat-label">{label}</span><span className="tge-stat-value">{value}</span></div>
      ))}
    </div>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return <span className="tge-upcoming-chip">{children}</span>;
}
