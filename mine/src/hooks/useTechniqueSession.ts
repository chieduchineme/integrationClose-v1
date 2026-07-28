// React port of the stateful parts of technique-analysis.js: session lifecycle
// (file/webcam load, reset) and phase segmentation on clip end. Video event
// wiring (ended/seeked) lives in useTechniqueClipEffects, the frame-by-frame
// detect loop in useTechniqueDetectLoop, and the analyze click handler in
// useTechniqueAnalyze — all split out to stay under the per-file line limit.
import { useCallback, useRef, useState } from 'react';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { useTechniqueDetectLoop } from './useTechniqueDetectLoop';
import { useTechniqueClipEffects } from './useTechniqueClipEffects';
import { useTechniqueAnalyze } from './useTechniqueAnalyze';
import { computeKickingSide, segmentPhases } from '../lib/techniquePhaseSegmentation';
import type { KickingSide, MicroEvents, PoseFrame, TechniquePhase, TechniqueType } from '../types/technique';

interface Params {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  landmarkerRef: React.RefObject<PoseLandmarker | null>;
}

export function useTechniqueSession({ videoRef, canvasRef, landmarkerRef }: Params) {
  const framesRef = useRef<PoseFrame[]>([]);
  const analysisCompleteRef = useRef(false);

  const [frames, setFrames] = useState<PoseFrame[]>([]);
  const [liveMicro, setLiveMicro] = useState<MicroEvents | null>(null);
  const [phases, setPhases] = useState<TechniquePhase[]>([]);
  const [touches, setTouches] = useState<number[]>([]);
  const [kickingSide, setKickingSide] = useState<KickingSide>('right');
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [technique, setTechnique] = useState<TechniqueType>('shooting');
  const [status, setStatusMsg] = useState('');
  const [statusIsError, setStatusIsError] = useState(false);
  const [hasClip, setHasClip] = useState(false);
  const [webcamActive, setWebcamActive] = useState(false);
  const webcamStreamRef = useRef<MediaStream | null>(null);

  const setStatus = useCallback((msg: string, isErr?: boolean) => {
    setStatusMsg(msg);
    setStatusIsError(!!isErr);
  }, []);

  const { analyzing, feedback, setFeedback, onAnalyzeClick } = useTechniqueAnalyze({
    phases, touches, technique, kickingSide, frames, setStatus,
  });

  const resetSession = useCallback(() => {
    framesRef.current = [];
    analysisCompleteRef.current = false;
    setFrames([]);
    setPhases([]);
    setTouches([]);
    setAnalysisComplete(false);
    setFeedback(null);
    setStatus('');
  }, [setStatus, setFeedback]);

  const onClipEnded = useCallback(() => {
    if (analysisCompleteRef.current) return;
    if (framesRef.current.length < 4) {
      setStatus('Clip too short or pose not detected clearly — try a clearer, closer shot.', true);
      return;
    }
    analysisCompleteRef.current = true;
    setAnalysisComplete(true);
    const snapshot = framesRef.current;
    setFrames(snapshot);
    const side = computeKickingSide(snapshot);
    setKickingSide(side);
    const { phases: p, touches: t } = segmentPhases(snapshot, technique, side);
    setPhases(p);
    setTouches(t);
    setStatus('Breakdown ready — scrub the timeline or click Analyze.');
  }, [technique, setStatus]);

  useTechniqueClipEffects({ videoRef, canvasRef, onClipEnded, analysisComplete, frames, setLiveMicro });
  useTechniqueDetectLoop({ videoRef, canvasRef, landmarkerRef, analysisCompleteRef, framesRef, setLiveMicro });

  const stopWebcam = useCallback(() => {
    if (webcamStreamRef.current) webcamStreamRef.current.getTracks().forEach(t => t.stop());
    webcamStreamRef.current = null;
    setWebcamActive(false);
  }, []);

  const onFileSelected = useCallback((file: File) => {
    if (webcamStreamRef.current) stopWebcam();
    resetSession();
    setHasClip(true);
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = null;
    video.src = URL.createObjectURL(file);
    video.play().catch(() => {});
  }, [resetSession, stopWebcam, videoRef]);

  const onWebcamToggle = useCallback(async () => {
    const video = videoRef.current;
    if (webcamActive) {
      video?.pause();
      stopWebcam();
      onClipEnded();
      return;
    }
    resetSession();
    setHasClip(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      webcamStreamRef.current = stream;
      if (video) {
        video.src = '';
        video.srcObject = stream;
        await video.play();
      }
      setWebcamActive(true);
    } catch (err: any) {
      setStatus('Webcam access failed: ' + err.message, true);
    }
  }, [webcamActive, onClipEnded, resetSession, stopWebcam, videoRef, setStatus]);

  const onTypeChange = useCallback((t: TechniqueType) => {
    setTechnique(t);
    if (analysisComplete && frames.length) {
      const { phases: p, touches: tc } = segmentPhases(frames, t, kickingSide);
      setPhases(p);
      setTouches(tc);
    }
  }, [analysisComplete, frames, kickingSide]);

  return {
    frames, liveMicro, phases, touches, kickingSide, analysisComplete, technique,
    status, statusIsError, analyzing, feedback, hasClip, webcamActive,
    onFileSelected, onWebcamToggle, onTypeChange, onAnalyzeClick, resetSession,
  };
}
