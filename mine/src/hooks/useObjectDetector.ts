// Loads MediaPipe's ObjectDetector (a pretrained COCO detector — includes
// "person" and "sports ball" categories, no custom training). Mirrors
// usePoseLandmarker.ts's loading pattern exactly: same CDN wasm fileset,
// same GPU delegate, same lifecycle handling.
import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, ObjectDetector } from '@mediapipe/tasks-vision';

export interface UseObjectDetectorResult {
  detectorRef: React.RefObject<ObjectDetector | null>;
  ready: boolean;
  error: string | null;
}

export function useObjectDetector(): UseObjectDetectorResult {
  const detectorRef = useRef<ObjectDetector | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );
        const detector = await ObjectDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          scoreThreshold: 0.35,
          maxResults: 30,
        });
        if (cancelled) {
          detector.close();
          return;
        }
        detectorRef.current = detector;
        setReady(true);
      } catch (err: any) {
        console.error('Object detector model failed to load', err);
        setError('Object detector model failed to load: ' + err.message);
      }
    })();

    return () => {
      cancelled = true;
      if (detectorRef.current) {
        detectorRef.current.close();
        detectorRef.current = null;
      }
    };
  }, []);

  return { detectorRef, ready, error };
}
