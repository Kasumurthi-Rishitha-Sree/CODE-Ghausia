import os
import uuid
import subprocess
from pathlib import Path
from fastapi import UploadFile

UPLOAD_DIR = "static/uploads"

def ensure_dir():
    os.makedirs(UPLOAD_DIR, exist_ok=True)

def save_upload(file: UploadFile) -> str:
    ensure_dir()
    name = file.filename or "upload.bin"
    base = uuid.uuid4().hex + "_" + os.path.basename(name)
    path = os.path.join(UPLOAD_DIR, base)
    with open(path, "wb") as f:
        f.write(file.file.read())
    return path

def split_video_audio(path: str) -> tuple[str, str]:
    """Split the uploaded video into separate video (no audio) and audio files.
    Tries ffmpeg if available; falls back to returning the original path for both.
    """
    try:
        src = Path(path)
        base = src.with_suffix("")
        out_video = base.with_name(base.name + "_video").with_suffix(src.suffix or ".webm")
        out_audio = base.with_name(base.name + "_audio").with_suffix(".wav")

        # Ensure directory exists
        out_video.parent.mkdir(parents=True, exist_ok=True)
        out_audio.parent.mkdir(parents=True, exist_ok=True)

        # Extract audio track
        subprocess.run([
            "ffmpeg", "-y", "-i", str(src), "-vn", "-ac", "2", "-ar", "44100", str(out_audio)
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

        # Create video-only file (copy stream, drop audio)
        subprocess.run([
            "ffmpeg", "-y", "-i", str(src), "-c", "copy", "-an", str(out_video)
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

        return str(out_video), str(out_audio)
    except Exception:
        # Fallback: use the original file for both
        return path, path
