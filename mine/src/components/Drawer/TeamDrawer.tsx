import { useEffect, useState } from 'react';
import { TeamPickerSide } from './TeamPickerSide';
import { useTeamPicker } from '../../state/TeamPickerContext';
import { useViewState } from '../../state/ViewContext';
import { fetchUsage } from '../../lib/footballApi';
import type { UsageStatus } from '../../types/football';

export function TeamDrawer() {
  const { drawerOpen, closeDrawer } = useViewState();
  const { picked, error, continueToBoard } = useTeamPicker();
  const [usage, setUsage] = useState<UsageStatus | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    fetchUsage().then(setUsage).catch(() => {});
  }, [drawerOpen, picked.home, picked.away]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape' && drawerOpen) closeDrawer(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen, closeDrawer]);

  const bothPicked = !!(picked.home && picked.away);
  const status = error ? error : bothPicked ? 'Both teams loaded — ready to go.' : (picked.home || picked.away) ? 'Pick the other team to continue.' : '';

  return (
    <>
      <div id="drawer-backdrop" className={drawerOpen ? 'open' : ''} onClick={closeDrawer} />
      <div id="team-drawer" className={drawerOpen ? 'open' : ''}>
        <div className="drawer-head">
          <span className="drawer-title">Select Match Teams</span>
          <button className="drawer-close" onClick={closeDrawer}>Close</button>
        </div>
        <div className="drawer-body">
          <TeamPickerSide side="home" dotColor="#ef5555" />
          <TeamPickerSide side="away" dotColor="#5599ee" />
        </div>
        <div className="drawer-foot">
          <div className={`drawer-status${error ? ' error' : ''}`}>{status}</div>
          <button className="drawer-continue-btn" disabled={!bothPicked} onClick={continueToBoard}>Continue to Board</button>
          {usage && <div className="drawer-usage">api-football: {usage.used} / {usage.limit} requests used today (cached responses don&apos;t count)</div>}
        </div>
      </div>
    </>
  );
}
