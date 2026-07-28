// Standalone home-menu feature: upload a video, and the backend (YOLOv8
// ball detection + ffmpeg, see backend/pitch_exit_tracking.py) segments it
// server-side in a background job — no client-side tracking involved. The
// job starts working through the video the instant it's uploaded and each
// confirmed segment (the ball crossing one of the pitch's four boundary
// lines) is cut and appended to the job's result immediately, so segments
// show up here well before the rest of the video has been processed —
// never waiting for the whole file, and never waiting on the coach to stop
// anything.
import { useEffect, useRef, useState } from 'react';
import { startPitchExitJob, getPitchExitJob, pitchExitClipUrl, type PitchExitSegment, type PitchExitJobStatus } from '../../lib/pitchExitApi';

interface Props {
  open: boolean;
  onClose: () => void;
}

const POLL_INTERVAL_MS = 1500;

function fmtT(tSec: number): string {
  const m = Math.floor(tSec / 60), s = Math.floor(tSec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function clipLabel(clipUrl: string): string {
  return (clipUrl.split('/').pop() ?? '').replace(/\.mp4$/, '');
}

export function PitchExitSegmentsOverlay({ open, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<PitchExitJobStatus | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;

    function poll() {
      getPitchExitJob(jobId!)
        .then(status => {
          if (cancelled) return;
          setJob(status);
          if (status.status !== 'running') {
            if (pollRef.current) window.clearInterval(pollRef.current);
          }
        })
        .catch(err => {
          if (cancelled) return;
          setUploadError((err as Error).message);
          if (pollRef.current) window.clearInterval(pollRef.current);
        });
    }

    poll();
    pollRef.current = window.setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, [jobId]);

  function resetForNewVideo() {
    setUploadError(null);
    setJobId(null);
    setJob(null);
    setOpenIdx(null);
    if (pollRef.current) window.clearInterval(pollRef.current);
  }

  function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setVideoUrl(URL.createObjectURL(file));
    resetForNewVideo();

    startPitchExitJob(file)
      .then(id => setJobId(id))
      .catch(err => setUploadError((err as Error).message));
  }

  function handleClose() {
    videoRef.current?.pause();
    onClose();
  }

  useEffect(() => {
    function onKeydown(e: KeyboardEvent) { if (e.key === 'Escape' && open) handleClose(); }
    document.addEventListener('keydown', onKeydown);
    return () => document.removeEventListener('keydown', onKeydown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const segments: PitchExitSegment[] = job?.segments ?? [];

  return (
    <div id="pes-overlay" className={open ? 'open' : undefined}>
      <div id="pes-topbar">
        <span id="pes-title">📐 Pitch-Exit Video Segments</span>
        <label className="oppo-upload-btn">
          Upload video
          <input type="file" accept="video/*" onChange={onFileSelected} style={{ display: 'none' }} />
        </label>
        <div className="oppo-topbar-spacer" />
        <button id="pes-close-btn" onClick={handleClose}>Close</button>
      </div>

      <div id="pes-main">
        <div id="pes-video-wrap">
          {videoUrl ? (
            <video ref={videoRef} src={videoUrl} controls className="oppo-video" />
          ) : (
            <div className="oppo-empty-hint">Upload a match video. A YOLOv8 model tracks just the ball server-side and cuts a new clip the instant it crosses one of the pitch's four boundary lines — segments appear below as soon as they're found, without waiting for the rest of the video.</div>
          )}
        </div>

        <div id="pes-side-panel">
          {uploadError && <div className="oppo-assist-error">{uploadError}</div>}

          {job && (
            <div className="pes-controls">
              <div className="oppo-progress-bar-track"><div className="oppo-progress-bar-fill" style={{ width: `${Math.round(job.progress * 100)}%` }} /></div>
              <div className="oppo-progress-detail">
                {job.status === 'running' && `Analyzing — ${Math.round(job.progress * 100)}% through the video, ${segments.length} segment(s) found so far.`}
                {job.status === 'done' && `Done — ${segments.length} segment(s) total.`}
                {job.status === 'error' && job.error}
              </div>
            </div>
          )}

          <span className="pes-analysis-label">{`Analysis (${segments.length})`}</span>
          <div className="pes-segment-list">
            {segments.length === 0 ? (
              <div className="oppo-empty-hint">{job ? 'Watching for the first pitch-boundary crossing…' : 'Upload a video to start — segments appear here live as they’re found.'}</div>
            ) : (
              segments.map((seg, i) => (
                <div className={`pes-segment-card${openIdx === i ? ' open' : ''}`} key={seg.index}>
                  <div className="pes-segment-head" onClick={() => setOpenIdx(openIdx === i ? null : i)}>
                    <span className="oppo-segment-chevron">{openIdx === i ? '▾' : '▸'}</span>
                    <span className="pes-segment-title">{clipLabel(seg.clip_url)}</span>
                    <span className="pes-segment-time">{`${fmtT(seg.start_s)}–${fmtT(seg.end_s)}`}</span>
                  </div>
                  {openIdx === i && (
                    <div className="pes-segment-body">
                      <video src={pitchExitClipUrl(seg.clip_url)} controls preload="metadata" className="oppo-seq-clip-video" />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
