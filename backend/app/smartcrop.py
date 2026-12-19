"""Smart vertical crop that follows faces (OpenCV Haar cascade).

Optional dependency (requirements-media.txt). Classical computer vision,
labelled honestly: Haar detection works for frontal faces in decent
light; when no face is found the crop falls back to the frame center and
says so. The crop window is fixed per render (median face position) to
avoid jittery panning.
"""
from __future__ import annotations

import subprocess
import uuid
from pathlib import Path

from .config import settings
from .media import MediaError, ffmpeg_available, probe


class SmartCropUnavailable(Exception):
    pass


def status() -> dict:
    try:
        import cv2  # noqa: F401
        installed = True
    except ImportError:
        installed = False
    return {"installed": installed,
            "install_hint": "pip install -r requirements-media.txt"}


def _detector():
    try:
        import cv2
    except ImportError as exc:
        raise SmartCropUnavailable(
            "OpenCV belum terpasang. Jalankan: "
            "pip install -r requirements-media.txt") from exc
    cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    if cascade.empty():
        raise SmartCropUnavailable("Model deteksi wajah OpenCV tidak ditemukan.")
    return cv2, cascade


def analyze_faces(path: Path, sample_every: float = 0.5) -> dict:
    cv2, cascade = _detector()
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise MediaError("Video tidak bisa dibaca untuk deteksi wajah.")
    fps = cap.get(cv2.CAP_PROP_FPS) or 25
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    step = max(1, int(fps * sample_every))
    detections, frame_idx = [], 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if frame_idx % step == 0:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = cascade.detectMultiScale(gray, 1.1, 5, minSize=(40, 40))
            for (x, y, w, h) in faces:
                detections.append({"time": round(frame_idx / fps, 2),
                                   "x": int(x), "y": int(y),
                                   "w": int(w), "h": int(h),
                                   "center_x": round((x + w / 2) / width, 3)})
        frame_idx += 1
    cap.release()
    centers = sorted(d["center_x"] for d in detections)
    median_center = centers[len(centers) // 2] if centers else 0.5
    return {"width": width, "height": height, "detections": detections,
            "face_count_samples": len(detections),
            "median_center_x": median_center,
            "method": "deteksi wajah klasik OpenCV Haar (bukan AI tracking)"}


def smart_crop_vertical(path: Path) -> tuple[Path, dict]:
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    info = analyze_faces(path)
    width, height = info["width"], info["height"]
    crop_w = min(width, int(height * 9 / 16) // 2 * 2)
    center_px = info["median_center_x"] * width
    x = int(max(0, min(width - crop_w, center_px - crop_w / 2))) // 2 * 2
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(path),
           "-vf", f"crop={crop_w}:{height}:{x}:0,scale=1080:1920",
           "-c:a", "copy", str(dst)]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=1800)
    if result.returncode != 0 or not dst.exists():
        dst.unlink(missing_ok=True)
        raise MediaError("Gagal membuat crop vertikal. Pastikan video tidak rusak, lalu coba lagi.")
    info["crop_x"] = x
    info["crop_width"] = crop_w
    info["fallback_center"] = info["face_count_samples"] == 0
    return dst, info
