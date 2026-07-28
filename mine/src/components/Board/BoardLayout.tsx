import { useEffect, useState } from 'react';
import { Scoreboard } from './Scoreboard';
import { SquadPanel } from './SquadPanel';
import { PitchCanvas } from './PitchCanvas';
import { AnalysisPanel } from './AnalysisPanel';
import { AiPanel } from './AiPanel';
import { TacticalGeometryPanel } from './TacticalGeometryPanel';
import { TacticalSidebar } from '../Sidebar/TacticalSidebar';
import { Toast } from '../Toast';
import { useBoardState } from '../../state/BoardContext';
import { useAnalysisState } from '../../state/AnalysisContext';
import { useTacticalEngine } from '../../state/TacticalEngineContext';
import { useViewState } from '../../state/ViewContext';
import { useTechniqueOverlay } from '../../state/TechniqueOverlayContext';
import { useOverloadToast } from '../../hooks/useOverloadToast';

export function BoardLayout() {
  const { teams, positions, resetFormation, resetBoth } = useBoardState();
  const analysis = useAnalysisState();
  const tacticalEngine = useTacticalEngine();
  const { activeBoardPanel, consumeActivePanel } = useViewState();
  const technique = useTechniqueOverlay();
  const [label, setLabel] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const toast = useOverloadToast(teams, positions, analysis.atkTeam, analysis.toast === 'on');

  useEffect(() => {
    if (activeBoardPanel === 'ai') setAiOpen(true);
    else if (activeBoardPanel === 'positional') analysis.setOpen(true);
    else if (activeBoardPanel === 'tactical') tacticalEngine.setOpen(true);
    if (activeBoardPanel) consumeActivePanel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBoardPanel]);

  return (
    <>
      <Scoreboard />
      <div className="main-layout">
        <TacticalSidebar onOpenAi={() => setAiOpen(true)} onOpenTechnique={technique.show} onOpenTacticalEngine={() => tacticalEngine.setOpen(true)} />
        <SquadPanel team={teams[0]} side="home" />
        <section className="field-section">
          <div className="top-toolbar">
            <button className="ctrl-btn" onClick={() => resetFormation(0)}>&#8634; {teams[0].name || 'Home'}</button>
            <button className="ctrl-btn" onClick={() => resetFormation(1)}>&#8634; {teams[1].name || 'Away'}</button>
            <button className="ctrl-btn secondary" onClick={resetBoth}>&#8634; Both</button>
            <div className="ctrl-spacer" />
            <span className="pos-label">{label}</span>
          </div>
          <PitchCanvas onLabelChange={setLabel} />
        </section>
        <SquadPanel team={teams[1]} side="away" />
      </div>

      <AnalysisPanel />
      <TacticalGeometryPanel />
      <AiPanel open={aiOpen} onClose={() => setAiOpen(false)} />
      <Toast toast={toast} />
    </>
  );
}
