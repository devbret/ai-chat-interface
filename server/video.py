import os, base64, shutil, tempfile, subprocess
from typing import List
from flask import abort

from server.config import VIDEO_FRAMES, VIDEO_FRAME_WIDTH

VIDEO_EXTS = {".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v"}

def _probe_duration(path: str) -> float:
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", path],
            capture_output=True, text=True, timeout=30
        )
        return float(out.stdout.strip())
    except Exception:
        return 0.0

def extract_video_frames(file_storage, num_frames: int = VIDEO_FRAMES,
                         width: int = VIDEO_FRAME_WIDTH) -> List[str]:
    name = (file_storage.filename or "").lower()
    ext = os.path.splitext(name)[1]
    if ext not in VIDEO_EXTS:
        abort(400, description="Unsupported video type. Allowed: " + ", ".join(sorted(VIDEO_EXTS)))
    if shutil.which("ffmpeg") is None or shutil.which("ffprobe") is None:
        abort(500, description="ffmpeg/ffprobe are required for video analysis but were not found on the server.")

    tmpdir = tempfile.mkdtemp(prefix="vid_")
    frames: List[str] = []
    try:
        in_path = os.path.join(tmpdir, "input" + ext)
        file_storage.save(in_path)

        duration = _probe_duration(in_path)
        if duration and duration > 0:
            timestamps = [duration * (i + 0.5) / num_frames for i in range(num_frames)]
        else:
            timestamps = [0.0]

        for idx, ts in enumerate(timestamps):
            out_path = os.path.join(tmpdir, f"frame_{idx:03d}.jpg")
            cmd = ["ffmpeg", "-nostdin", "-loglevel", "error", "-ss", f"{ts:.3f}",
                   "-i", in_path, "-frames:v", "1",
                   "-vf", f"scale='min({width},iw)':-2", "-q:v", "3", out_path]
            try:
                subprocess.run(cmd, capture_output=True, timeout=60, check=False)
            except Exception:
                continue
            if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
                with open(out_path, "rb") as fh:
                    frames.append(base64.b64encode(fh.read()).decode("ascii"))

        if not frames:
            abort(400, description="Could not extract any frames from the video.")
        return frames
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)

def resolve_frame_count(raw) -> int:
    if not raw:
        return VIDEO_FRAMES
    try:
        return max(1, min(32, int(raw)))
    except (TypeError, ValueError):
        return VIDEO_FRAMES
