import { useEffect } from 'react';
import { BoardProvider } from './state/BoardContext';
import { ViewProvider, useViewState } from './state/ViewContext';
import { TeamPickerProvider } from './state/TeamPickerContext';
import { AnalysisProvider } from './state/AnalysisContext';
import { TacticalEngineProvider } from './state/TacticalEngineContext';
import { PatternPlayerProvider } from './state/PatternPlayerContext';
import { TechniqueOverlayProvider, useTechniqueOverlay } from './state/TechniqueOverlayContext';
import { OppositionAnalysisProvider, useOppositionAnalysis } from './state/OppositionAnalysisContext';
import { PitchExitSegmentsProvider, usePitchExitSegments } from './state/PitchExitSegmentsContext';
import { LandingScreen } from './components/Landing/LandingScreen';
import { TeamDrawer } from './components/Drawer/TeamDrawer';
import { BoardLayout } from './components/Board/BoardLayout';
import { AttackAnimOverlay } from './components/AnimOverlay/AttackAnimOverlay';
import { TechniqueOverlay } from './components/TechniqueOverlay/TechniqueOverlay';
import { OppositionVideoOverlay } from './components/OppositionAnalysis/OppositionVideoOverlay';
import { PitchExitSegmentsOverlay } from './components/PitchExitSegments/PitchExitSegmentsOverlay';

function AppShell() {
  const { view } = useViewState();
  const technique = useTechniqueOverlay();
  const oppo = useOppositionAnalysis();
  const pitchExit = usePitchExitSegments();

  // The landing/board view-state classes live on <body> (see styles/base.css:
  // `body.view-landing .scoreboard,.main-layout{display:none}` etc), which
  // sits outside React's render tree, so it's set imperatively here.
  useEffect(() => {
    document.body.className = `view-${view}`;
  }, [view]);

  return (
    <>
      <LandingScreen />
      {view === 'board' && <BoardLayout />}
      <TeamDrawer />
      <AttackAnimOverlay />
      <TechniqueOverlay open={technique.open} onClose={technique.hide} />
      <OppositionVideoOverlay open={oppo.open} onClose={() => oppo.setOpen(false)} />
      <PitchExitSegmentsOverlay open={pitchExit.open} onClose={() => pitchExit.setOpen(false)} />
    </>
  );
}

export default function App() {
  return (
    <BoardProvider>
      <ViewProvider>
        <TeamPickerProvider>
          <AnalysisProvider>
            <TacticalEngineProvider>
              <PatternPlayerProvider>
                <TechniqueOverlayProvider>
                  <OppositionAnalysisProvider>
                    <PitchExitSegmentsProvider>
                      <AppShell />
                    </PitchExitSegmentsProvider>
                  </OppositionAnalysisProvider>
                </TechniqueOverlayProvider>
              </PatternPlayerProvider>
            </TacticalEngineProvider>
          </AnalysisProvider>
        </TeamPickerProvider>
      </ViewProvider>
    </BoardProvider>
  );
}
