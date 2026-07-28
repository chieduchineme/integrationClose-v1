import { API_BASE } from './apiBase';

export interface PitchExitSegment {
  index: number;
  start_s: number;
  end_s: number;
  clip_url: string;
}

export interface PitchExitJobStatus {
  job_id: string;
  status: 'running' | 'done' | 'error';
  progress: number;
  segments: PitchExitSegment[];
  error: string | null;
}

// Uploads the whole video and returns immediately with a job id — the
// backend segments it in a background thread (YOLOv8 ball detection +
// ffmpeg cuts), not synchronously in this request.
export async function startPitchExitJob(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(API_BASE + '/api/pitch-exit/jobs', { method: 'POST', body: form });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.job_id;
}

export async function getPitchExitJob(jobId: string): Promise<PitchExitJobStatus> {
  const res = await fetch(`${API_BASE}/api/pitch-exit/jobs/${jobId}`);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

export function pitchExitClipUrl(clipUrl: string): string {
  return API_BASE + clipUrl;
}
