import { useEffect, useRef, useState } from 'react';
import type { Team, TeamIndex } from '../types/team';
import type { Positions, Roles } from '../lib/pitchAnalysisCore';
import { detectOverloadArea } from '../lib/pitchAnalysisOverload';

export interface ToastContent { title: string; body: string }

export function useOverloadToast(teams: [Team, Team], positions: Positions, atkTeam: TeamIndex, enabled: boolean) {
  const [toast, setToast] = useState<ToastContent | null>(null);
  const lastSig = useRef('');
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled) { setToast(null); lastSig.current = ''; return; }
    const roles: Roles = [teams[0].pl.map(p => p.pos), teams[1].pl.map(p => p.pos)];
    const overload = detectOverloadArea(positions, roles, atkTeam);
    if (!overload) { setToast(null); lastSig.current = ''; return; }

    const { atkIn, defIn } = overload;
    const sig = `${atkTeam}:${atkIn.join(',')}|${defIn.join(',')}`;
    if (sig === lastSig.current) return;
    lastSig.current = sig;

    const defTeam = (1 - atkTeam) as TeamIndex;
    const atkNames = atkIn.map(p => teams[atkTeam].pl[p].n).join(' & ');
    const defNames = defIn.map(p => teams[defTeam].pl[p].n).join(' & ');
    setToast({
      title: `⚡ ${teams[atkTeam].name} overload  (${atkIn.length}v${defIn.length})`,
      body: `${atkNames} vs ${defNames}`,
    });

    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setToast(null), 5000);
  }, [teams, positions, atkTeam, enabled]);

  useEffect(() => () => { if (hideTimer.current) clearTimeout(hideTimer.current); }, []);

  return toast;
}
