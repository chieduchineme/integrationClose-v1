// Lets the coach click >=4 known pitch landmarks on the paused video frame.
// Must be redone whenever the broadcast camera cuts or zooms significantly
// — a homography only holds for a fixed camera shot.
import { useState, type RefObject } from 'react';
import type { NormPoint } from '../../types/team';
import { computeHomography, type Mat3 } from '../../lib/videoTracking/homography';

interface Landmark { id: string; label: string; pitch: NormPoint }

// Reuses the same penalty-box thresholds as pitchAnalysisCore.ts's inAttackingBox
// so calibration landmarks line up exactly with the app's pitch coordinate space.
const LANDMARKS: Landmark[] = [
  { id: 'corner-tl', label: 'Corner flag — top-left', pitch: { x: 0, y: 0 } },
  { id: 'corner-bl', label: 'Corner flag — bottom-left', pitch: { x: 0, y: 1 } },
  { id: 'corner-tr', label: 'Corner flag — top-right', pitch: { x: 1, y: 0 } },
  { id: 'corner-br', label: 'Corner flag — bottom-right', pitch: { x: 1, y: 1 } },
  { id: 'box-l-top', label: 'Left penalty box — top corner', pitch: { x: 0.157, y: 0.204 } },
  { id: 'box-l-bot', label: 'Left penalty box — bottom corner', pitch: { x: 0.157, y: 0.796 } },
  { id: 'box-r-top', label: 'Right penalty box — top corner', pitch: { x: 0.843, y: 0.204 } },
  { id: 'box-r-bot', label: 'Right penalty box — bottom corner', pitch: { x: 0.843, y: 0.796 } },
  { id: 'halfway-top', label: 'Halfway line — top touchline', pitch: { x: 0.5, y: 0 } },
  { id: 'halfway-bot', label: 'Halfway line — bottom touchline', pitch: { x: 0.5, y: 1 } },
  { id: 'centre-spot', label: 'Centre spot', pitch: { x: 0.5, y: 0.5 } },
];

interface PlacedPoint { landmarkId: string; video: NormPoint }

interface Props {
  videoRef: RefObject<HTMLVideoElement | null>;
  onCalibrated: (H: Mat3) => void;
  onCancel: () => void;
}

export function CalibrationOverlay({ videoRef, onCalibrated, onCancel }: Props) {
  const [selectedLandmark, setSelectedLandmark] = useState(LANDMARKS[0].id);
  const [placed, setPlaced] = useState<PlacedPoint[]>([]);
  const [error, setError] = useState<string | null>(null);

  const remaining = LANDMARKS.filter(l => !placed.some(p => p.landmarkId === l.id));

  function onOverlayClick(e: React.MouseEvent<HTMLDivElement>) {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const videoPoint = { x: nx * video.videoWidth, y: ny * video.videoHeight };

    setPlaced(prev => [...prev.filter(p => p.landmarkId !== selectedLandmark), { landmarkId: selectedLandmark, video: videoPoint }]);
    const next = LANDMARKS.find(l => !placed.some(p => p.landmarkId === l.id) && l.id !== selectedLandmark);
    if (next) setSelectedLandmark(next.id);
  }

  function computeAndApply() {
    if (placed.length < 4) { setError('Place at least 4 landmarks to calibrate.'); return; }
    const pairs = placed.map(p => ({ video: p.video, pitch: LANDMARKS.find(l => l.id === p.landmarkId)!.pitch }));
    const H = computeHomography(pairs);
    if (!H) { setError('Calibration failed — the placed points may be too close together or collinear. Try spreading them further apart.'); return; }
    onCalibrated(H);
  }

  return (
    <div className="cal-overlay">
      <div className="cal-overlay-click" onClick={onOverlayClick}>
        {placed.map(p => {
          const landmark = LANDMARKS.find(l => l.id === p.landmarkId)!;
          const video = videoRef.current;
          const px = video?.videoWidth ? (p.video.x / video.videoWidth) * 100 : 0;
          const py = video?.videoHeight ? (p.video.y / video.videoHeight) * 100 : 0;
          return (
            <div key={p.landmarkId} className="cal-marker" style={{ left: `${px}%`, top: `${py}%` }} title={landmark.label}>
              <span className="cal-marker-dot" />
              <span className="cal-marker-label">{landmark.label}</span>
            </div>
          );
        })}
      </div>
      <div className="cal-panel">
        <div className="cal-title">Calibrate this camera shot</div>
        <div className="cal-hint">Pick a pitch landmark below, then click where it appears in the frame. Repeat for at least 4 landmarks spread across the pitch.</div>
        <select className="cal-select" value={selectedLandmark} onChange={e => setSelectedLandmark(e.target.value)}>
          {LANDMARKS.map(l => (
            <option key={l.id} value={l.id}>{placed.some(p => p.landmarkId === l.id) ? `✓ ${l.label}` : l.label}</option>
          ))}
        </select>
        <div className="cal-progress">{placed.length} / {LANDMARKS.length} landmarks placed ({Math.max(0, 4 - placed.length)} more needed)</div>
        {error && <div className="cal-error">{error}</div>}
        <div className="cal-actions">
          <button className="cal-btn secondary" onClick={onCancel}>Cancel</button>
          <button className="cal-btn" disabled={placed.length < 4} onClick={computeAndApply}>Compute Calibration</button>
        </div>
        {remaining.length === 0 && placed.length < LANDMARKS.length && <div className="cal-hint">All landmarks placed.</div>}
      </div>
    </div>
  );
}
