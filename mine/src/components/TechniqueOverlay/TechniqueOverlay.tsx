// Top-level Technique Analysis overlay: wires usePoseLandmarker +
// useTechniqueSession together and composes the sub-components. Ported from
// technique-analysis.js's overlay open/close + sidebar wiring section.
// Follows this codebase's existing overlay convention (see DraggablePanel)
// of always rendering and toggling an 'open' class, rather than returning
// null, so #tech-overlay's CSS (display:none by default, flex when .open)
// keeps working unmodified.
import { useEffect, useRef } from 'react';
import { usePoseLandmarker } from '../../hooks/usePoseLandmarker';
import { useTechniqueSession } from '../../hooks/useTechniqueSession';
import { TechniqueTopbar } from './TechniqueTopbar';
import { TechniqueVideoPane } from './TechniqueVideoPane';
import { TechniqueSidePanel } from './TechniqueSidePanel';
import { TechniqueTimeline } from './TechniqueTimeline';
import { TechniqueTransport } from './TechniqueTransport';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function TechniqueOverlay({ open, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { landmarkerRef } = usePoseLandmarker();
  const session = useTechniqueSession({ videoRef, canvasRef, landmarkerRef });

  const handleClose = () => {
    videoRef.current?.pause();
    if (session.webcamActive) session.onWebcamToggle();
    onClose();
  };

  useEffect(() => {
    function onKeydown(e: KeyboardEvent) {
      if (e.key === 'Escape' && open) handleClose();
    }
    document.addEventListener('keydown', onKeydown);
    return () => document.removeEventListener('keydown', onKeydown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, session.webcamActive]);

  return (
    <div id="tech-overlay" className={open ? 'open' : undefined}>
      <TechniqueTopbar
        technique={session.technique}
        onTypeChange={session.onTypeChange}
        onFileSelected={session.onFileSelected}
        webcamActive={session.webcamActive}
        onWebcamToggle={session.onWebcamToggle}
        onClose={handleClose}
      />
      <div id="tech-main">
        <TechniqueVideoPane videoRef={videoRef} canvasRef={canvasRef} hasClip={session.hasClip} />
        <TechniqueSidePanel
          liveMicro={session.liveMicro}
          analyzing={session.analyzing}
          analyzeDisabled={!session.analysisComplete}
          status={session.status}
          statusIsError={session.statusIsError}
          feedback={session.feedback}
          onAnalyzeClick={session.onAnalyzeClick}
        />
      </div>
      <div id="tech-timeline-wrap">
        <TechniqueTimeline videoRef={videoRef} frames={session.frames} phases={session.phases} touches={session.touches} />
        <TechniqueTransport videoRef={videoRef} frames={session.frames} disabled={!session.analysisComplete} />
      </div>
    </div>
  );
}
