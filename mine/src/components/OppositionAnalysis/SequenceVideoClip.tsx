// The actual playable video segment a sequence was cut from — not just its
// still frames. Reuses the same uploaded video's object URL (no server-side
// trimming/re-encoding needed) and bounds playback to [startT, endT] purely
// in JS: seeks there on load, and pauses the instant playback reaches the
// segment's end, so pressing play always replays just this one attacking
// possession rather than running on into the next.
import { useEffect, useRef } from 'react';

interface Props {
  videoUrl: string;
  startT: number;
  endT: number;
}

export function SequenceVideoClip({ videoUrl, startT, endT }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    function clampIntoRange() {
      if (!video) return;
      if (video.currentTime < startT || video.currentTime >= endT) video.currentTime = startT;
    }
    function onLoadedMetadata() { clampIntoRange(); }
    function onPlay() { clampIntoRange(); }
    function onTimeUpdate() { if (video!.currentTime >= endT) video!.pause(); }

    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('play', onPlay);
    video.addEventListener('timeupdate', onTimeUpdate);
    if (video.readyState >= 1) clampIntoRange();

    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('timeupdate', onTimeUpdate);
    };
  }, [videoUrl, startT, endT]);

  return (
    <video
      ref={videoRef}
      src={videoUrl}
      controls
      preload="metadata"
      className="oppo-seq-clip-video"
    />
  );
}
