// Topbar controls: technique-type select, upload button, webcam toggle, close.
// Ids/classes kept identical to index_att.html's #tech-topbar markup.
import type { TechniqueType } from '../../types/technique';

interface Props {
  technique: TechniqueType;
  onTypeChange: (t: TechniqueType) => void;
  onFileSelected: (file: File) => void;
  webcamActive: boolean;
  onWebcamToggle: () => void;
  onClose: () => void;
}

export function TechniqueTopbar({ technique, onTypeChange, onFileSelected, webcamActive, onWebcamToggle, onClose }: Props) {
  return (
    <div id="tech-topbar">
      <span id="tech-title">🎥 Technique Analysis</span>
      <select
        className="tech-select"
        id="tech-type"
        value={technique}
        onChange={(e) => onTypeChange(e.target.value as TechniqueType)}
      >
        <option value="shooting">Shooting</option>
        <option value="passing">Passing</option>
        <option value="dribbling">Dribbling</option>
      </select>
      <label className="tech-upload-btn" htmlFor="tech-file">Upload Clip</label>
      <input
        type="file"
        id="tech-file"
        accept="video/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileSelected(f);
          e.target.value = '';
        }}
      />
      <button className="tech-btn" id="tech-webcam-btn" onClick={onWebcamToggle}>
        {webcamActive ? 'Stop Webcam' : 'Use Webcam'}
      </button>
      <button id="tech-close-btn" onClick={onClose}>Close</button>
    </div>
  );
}
