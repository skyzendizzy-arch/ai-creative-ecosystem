"""Local media processing with FFmpeg / Pillow.

Files never leave the machine. Commands are built as argument lists
(never shell strings), inputs are validated by extension and size, and
outputs get random names inside the data directory.
"""
from __future__ import annotations

import json
import shutil
import subprocess
import uuid
from pathlib import Path

from .config import settings

VIDEO_EXT = {".mp4", ".mov", ".mkv", ".webm", ".avi", ".m4v"}
AUDIO_EXT = {".mp3", ".wav", ".ogg", ".flac", ".m4a", ".aac"}
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif"}
ALLOWED_EXT = VIDEO_EXT | AUDIO_EXT | IMAGE_EXT


def ffmpeg_available() -> bool:
    return bool(shutil.which("ffmpeg") and shutil.which("ffprobe"))


class MediaError(Exception):
    pass


def save_upload(filename: str, data: bytes) -> Path:
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_EXT:
        raise MediaError(f"Tipe file '{ext or '?'}' tidak didukung. "
                         f"Didukung: {', '.join(sorted(ALLOWED_EXT))}")
    if len(data) > settings.max_upload_mb * 1024 * 1024:
        raise MediaError(f"File melebihi batas {settings.max_upload_mb} MB.")
    path = settings.uploads_dir / f"{uuid.uuid4().hex}{ext}"
    path.write_bytes(data)
    return path


def probe(path: Path) -> dict:
    if not ffmpeg_available():
        raise MediaError("FFmpeg/ffprobe tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    result = subprocess.run(
        ["ffprobe", "-v", "quiet", "-print_format", "json",
         "-show_format", "-show_streams", str(path)],
        capture_output=True, text=True, timeout=60)
    if result.returncode != 0:
        raise MediaError("ffprobe gagal membaca file media ini.")
    raw = json.loads(result.stdout)
    fmt = raw.get("format", {})
    streams = [{
        "type": s.get("codec_type"), "codec": s.get("codec_name"),
        "width": s.get("width"), "height": s.get("height"),
        "sample_rate": s.get("sample_rate"), "channels": s.get("channels"),
    } for s in raw.get("streams", [])]
    return {"format": fmt.get("format_name"),
            "duration_seconds": float(fmt.get("duration", 0) or 0),
            "size_bytes": int(fmt.get("size", 0) or 0), "streams": streams}


# operation -> (output extension, ffmpeg args builder)
def _vertical(w: int, h: int):
    return lambda src, dst: ["ffmpeg", "-y", "-i", str(src),
        "-vf", f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h}",
        "-c:a", "aac", str(dst)]


OPERATIONS = {
    "extract-audio-mp3": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s), "-vn", "-q:a", "2", str(d)]),
    "audio-to-wav": (".wav", lambda s, d: ["ffmpeg", "-y", "-i", str(s), "-vn", str(d)]),
    "vertical-9-16": (".mp4", _vertical(1080, 1920)),
    "square-1-1": (".mp4", _vertical(1080, 1080)),
    "landscape-16-9": (".mp4", _vertical(1920, 1080)),
    "thumbnail-jpg": (".jpg", lambda s, d: ["ffmpeg", "-y", "-i", str(s), "-frames:v", "1", "-q:v", "2", str(d)]),
    "compress-video": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s), "-vcodec", "libx264",
                                             "-crf", "28", "-preset", "fast", "-c:a", "aac", str(d)]),
}


def convert(path: Path, operation: str) -> Path:
    if operation in ("image-convert-png", "image-convert-jpg", "image-compress"):
        return _image_op(path, operation)
    if operation not in OPERATIONS:
        raise MediaError(f"Operasi '{operation}' tidak dikenal. Pilihan: "
                         + ", ".join(sorted(OPERATIONS) + ["image-convert-png",
                                        "image-convert-jpg", "image-compress"]))
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    ext, build = OPERATIONS[operation]
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}{ext}"
    result = subprocess.run(build(path, dst), capture_output=True, text=True, timeout=900)
    if result.returncode != 0 or not dst.exists():
        raise MediaError("FFmpeg gagal memproses file. Pastikan file tidak rusak "
                         "dan operasi sesuai tipe media.")
    return dst


def _image_op(path: Path, operation: str) -> Path:
    from PIL import Image  # local import: only needed for image ops

    if path.suffix.lower() not in IMAGE_EXT:
        raise MediaError("Operasi gambar hanya untuk file gambar.")
    ext = ".png" if operation == "image-convert-png" else ".jpg"
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}{ext}"
    with Image.open(path) as img:
        if ext == ".jpg":
            img = img.convert("RGB")
            img.save(dst, quality=55 if operation == "image-compress" else 88, optimize=True)
        else:
            img.save(dst, optimize=True)
    return dst
