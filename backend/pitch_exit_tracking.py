"""Standalone ball-only pitch-exit video segmentation.

Detect the ball in sampled frames with YOLOv8, track a hysteresis-smoothed
"is it at the pitch boundary right now" signal (same principle as
mine/src/lib/videoAnalysis/pitchBoundary.ts, kept in sync by hand — it's a
one-line predicate plus two constants, not worth cross-language sharing
infra for), and the instant a crossing is confirmed, cut that segment out
with ffmpeg immediately and record it — before the rest of the video has
even been processed. Runs in a background thread per job so the upload
request returns right away and polling stays responsive; jobs live only in
this process's memory plus their cut clips on disk under .cache/pitch_exit,
matching this backend's existing no-DB style (see cache.py).
"""
import logging
import subprocess
import threading
import uuid
from pathlib import Path

import cv2
import imageio_ffmpeg
from ultralytics import YOLO

log = logging.getLogger("tactics-ai")

JOBS_DIR = Path(__file__).resolve().parent / ".cache" / "pitch_exit"
JOBS_DIR.mkdir(parents=True, exist_ok=True)

FFMPEG_EXE = imageio_ffmpeg.get_ffmpeg_exe()

# Same numbers as mine/src/lib/videoAnalysis/pitchBoundary.ts.
OUT_OF_BOUNDS_MARGIN = 0.02
# Same principle as mine/src/lib/videoAnalysis/pitchExitSegmentation.ts's
# EXIT_HYSTERESIS — consecutive near-boundary sampled frames required before
# counting it as a real exit, not one noisy detection.
EXIT_HYSTERESIS = 2
# Sampled, not every frame — full-video YOLO inference frame-by-frame is far
# more CPU than this needs; a few samples a second is plenty to catch a ball
# crossing the boundary while keeping a full match tractable on CPU.
SAMPLE_FPS = 3.0

_model_lock = threading.Lock()
_model: YOLO | None = None


def _get_model() -> YOLO:
    global _model
    with _model_lock:
        if _model is None:
            log.info("Loading YOLOv8 model for pitch-exit tracking (first use only)...")
            _model = YOLO("yolov8n.pt")
        return _model


def _is_near_boundary(x: float, y: float) -> bool:
    return (
        x < OUT_OF_BOUNDS_MARGIN or x > 1 - OUT_OF_BOUNDS_MARGIN
        or y < OUT_OF_BOUNDS_MARGIN or y > 1 - OUT_OF_BOUNDS_MARGIN
    )


def _cut_clip(source: Path, start_s: float, end_s: float, dest: Path) -> None:
    duration = max(0.1, end_s - start_s)
    # Stream-copy first — fast, no re-encode, good enough second-level
    # accuracy for reviewing a clip. Falls back to a re-encode only if the
    # source codec can't be cut cleanly without landing on a keyframe.
    copy_cmd = [
        FFMPEG_EXE, "-y", "-ss", f"{start_s:.3f}", "-i", str(source),
        "-t", f"{duration:.3f}", "-c", "copy", str(dest),
    ]
    result = subprocess.run(copy_cmd, capture_output=True, text=True)
    if result.returncode != 0 or not dest.exists() or dest.stat().st_size == 0:
        reencode_cmd = [
            FFMPEG_EXE, "-y", "-ss", f"{start_s:.3f}", "-i", str(source),
            "-t", f"{duration:.3f}", str(dest),
        ]
        subprocess.run(reencode_cmd, capture_output=True, text=True, check=True)


class PitchExitJob:
    def __init__(self, job_id: str, source_path: Path, out_dir: Path):
        self.job_id = job_id
        self.source_path = source_path
        self.out_dir = out_dir
        self.status = "running"  # running | done | error
        self.progress = 0.0
        self.segments: list[dict] = []
        self.error: str | None = None
        self._lock = threading.Lock()

    def add_segment(self, start_s: float, end_s: float, filename: str) -> None:
        with self._lock:
            self.segments.append({
                "index": len(self.segments),
                "start_s": start_s,
                "end_s": end_s,
                "clip_url": f"/api/pitch-exit/jobs/{self.job_id}/clips/{filename}",
            })

    def snapshot(self) -> dict:
        with self._lock:
            return {
                "job_id": self.job_id,
                "status": self.status,
                "progress": self.progress,
                "segments": list(self.segments),
                "error": self.error,
            }


_jobs: dict[str, PitchExitJob] = {}
_jobs_lock = threading.Lock()


def get_job(job_id: str) -> PitchExitJob | None:
    with _jobs_lock:
        return _jobs.get(job_id)


def _process(job: PitchExitJob) -> None:
    try:
        cap = cv2.VideoCapture(str(job.source_path))
        if not cap.isOpened():
            raise RuntimeError("Could not open uploaded video")

        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 0
        sample_every = max(1, round(fps / SAMPLE_FPS))
        model = _get_model()

        seg_start_s = 0.0
        boundary_streak = 0
        last_t = 0.0
        frame_idx = 0

        while True:
            ok, frame = cap.read()
            if not ok:
                break
            if frame_idx % sample_every != 0:
                frame_idx += 1
                continue

            t = frame_idx / fps
            last_t = t
            h, w = frame.shape[:2]

            results = model(frame, verbose=False)[0]
            names = model.names
            best_conf = -1.0
            best_xy: tuple[float, float] | None = None
            for box in results.boxes:
                if names.get(int(box.cls[0])) != "sports ball":
                    continue
                conf = float(box.conf[0])
                if conf <= best_conf:
                    continue
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                best_conf = conf
                best_xy = ((x1 + x2) / 2 / w, (y1 + y2) / 2 / h)

            boundary_streak = boundary_streak + 1 if best_xy is not None and _is_near_boundary(*best_xy) else 0

            if boundary_streak >= EXIT_HYSTERESIS:
                filename = f"tracking_{len(job.segments) + 1}.mp4"
                _cut_clip(job.source_path, seg_start_s, t, job.out_dir / filename)
                job.add_segment(seg_start_s, t, filename)
                seg_start_s = t
                boundary_streak = 0

            if total_frames > 0:
                job.progress = min(0.99, frame_idx / total_frames)

            frame_idx += 1

        cap.release()

        if last_t > seg_start_s or not job.segments:
            filename = f"tracking_{len(job.segments) + 1}.mp4"
            _cut_clip(job.source_path, seg_start_s, last_t, job.out_dir / filename)
            job.add_segment(seg_start_s, last_t, filename)

        job.progress = 1.0
        job.status = "done"
    except Exception as e:  # noqa: BLE001 — background thread must not die silently
        log.exception("Pitch-exit tracking job %s failed", job.job_id)
        job.status = "error"
        job.error = str(e)


def start_job(video_bytes: bytes, filename_hint: str) -> str:
    job_id = uuid.uuid4().hex[:12]
    job_dir = JOBS_DIR / job_id
    job_dir.mkdir(parents=True, exist_ok=True)
    suffix = Path(filename_hint).suffix or ".mp4"
    source_path = job_dir / f"source{suffix}"
    source_path.write_bytes(video_bytes)

    job = PitchExitJob(job_id, source_path, job_dir)
    with _jobs_lock:
        _jobs[job_id] = job

    threading.Thread(target=_process, args=(job,), daemon=True).start()
    return job_id
