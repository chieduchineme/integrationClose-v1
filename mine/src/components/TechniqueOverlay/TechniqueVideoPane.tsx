// Video + skeleton canvas + empty-state hint. The video/canvas are inherently
// imperative (playback, 2D drawing) so the parent owns refs to them directly
// via videoRef/canvasRef rather than this component modeling their state.
interface Props {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  hasClip: boolean;
}

export function TechniqueVideoPane({ videoRef, canvasRef, hasClip }: Props) {
  return (
    <div id="tech-video-wrap">
      {!hasClip && (
        <div id="tech-empty-hint">
          Upload a short clip (2–6s) of a shot, pass, or dribble<br />— or use your webcam — to begin the breakdown.
        </div>
      )}
      <video id="tech-video" ref={videoRef} playsInline muted />
      <canvas id="tech-skeleton-canvas" ref={canvasRef} />
    </div>
  );
}
