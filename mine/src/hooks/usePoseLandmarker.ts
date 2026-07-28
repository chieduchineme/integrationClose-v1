// React port of technique-analysis.js's top-level `poseReady` IIFE that loads
// MediaPipe's PoseLandmarker. The source dynamically imports the CDN bundle
// (needed there only because the vanilla file is loaded as a classic script
// under file://); here we statically import the npm package instead, but
// keep the exact same CDN wasm URL, model URL, and options.
import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

export interface UsePoseLandmarkerResult {
  landmarkerRef: React.RefObject<PoseLandmarker | null>;
  ready: boolean;
  error: string | null;
}

export function usePoseLandmarker(): UsePoseLandmarkerResult {
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );
        const landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });
        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker;
        setReady(true);
      } catch (err: any) {
        console.error('Pose model failed to load', err);
        setError('Pose model failed to load: ' + err.message);
      }
    })();

    return () => {
      cancelled = true;
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, []);

  return { landmarkerRef, ready, error };
}
