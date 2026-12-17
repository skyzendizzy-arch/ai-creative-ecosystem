"""Local speech-to-text with faster-whisper (CTranslate2, MIT).

Optional dependency: install with `pip install -r requirements-media.txt`.
The Whisper model itself is downloaded once from Hugging Face on first use
(tiny ≈ 75 MB, base ≈ 145 MB, small ≈ 485 MB) and then runs fully offline
on CPU (int8) or GPU. Audio never leaves the device.

Model choice via ACE_WHISPER_MODEL (default "base": good Indonesian quality
for its size; use "tiny" on very limited RAM, "small"/"medium" for quality).
"""
from __future__ import annotations

import os
import threading
from dataclasses import dataclass
from pathlib import Path

_model = None
_lock = threading.Lock()

MODEL_SIZES = {
    "tiny": "~75 MB, RAM ±1 GB — tercepat, kualitas dasar",
    "base": "~145 MB, RAM ±1 GB — seimbang (default)",
    "small": "~485 MB, RAM ±2 GB — kualitas baik",
    "medium": "~1,5 GB, RAM ±5 GB — kualitas tinggi, lambat di CPU",
    "large-v3": "~3 GB, RAM ±10 GB — terbaik, disarankan GPU",
}


class TranscriptionUnavailable(Exception):
    pass


def status() -> dict:
    try:
        import faster_whisper  # noqa: F401
        installed = True
    except ImportError:
        installed = False
    return {
        "installed": installed,
        "model": os.getenv("ACE_WHISPER_MODEL", "base"),
        "models": MODEL_SIZES,
        "install_hint": "pip install -r requirements-media.txt "
                        "(model terunduh sekali saat pertama dipakai, lalu offline)",
    }


def _get_model():
    global _model
    with _lock:
        if _model is None:
            try:
                from faster_whisper import WhisperModel
            except ImportError as exc:
                raise TranscriptionUnavailable(
                    "faster-whisper belum terpasang. Jalankan: "
                    "pip install -r requirements-media.txt") from exc
            name = os.getenv("ACE_WHISPER_MODEL", "base")
            device = os.getenv("ACE_WHISPER_DEVICE", "cpu")
            compute = os.getenv("ACE_WHISPER_COMPUTE", "int8" if device == "cpu" else "float16")
            _model = WhisperModel(name, device=device, compute_type=compute)
        return _model


@dataclass
class Segment:
    start: float
    end: float
    text: str
    words: list[dict]


def _decode_audio(path: Path):
    """Decode any media file to a 16 kHz mono float32 array via FFmpeg.

    Bypasses faster-whisper's PyAV decoder, whose API has broken across
    PyAV releases; FFmpeg is already a project dependency.
    """
    import subprocess
    import tempfile
    import wave

    import numpy as np

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = Path(tmp.name)
    try:
        result = subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(path),
             "-vn", "-ac", "1", "-ar", "16000", str(tmp_path)],
            capture_output=True, text=True, timeout=900)
        if result.returncode != 0:
            raise TranscriptionUnavailable(
                "FFmpeg gagal mengekstrak audio dari file ini. "
                "Pastikan file berisi trek audio yang valid.")
        with wave.open(str(tmp_path), "rb") as wav:
            frames = wav.readframes(wav.getnframes())
        return np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
    finally:
        tmp_path.unlink(missing_ok=True)


def transcribe(path: Path, language: str = "") -> dict:
    model = _get_model()
    audio = _decode_audio(path)
    segments_iter, info = model.transcribe(
        audio, language=language or None, vad_filter=True,
        word_timestamps=True, beam_size=5)
    segments = [Segment(s.start, s.end, s.text.strip(),
                        [{"word": w.word.strip(), "start": round(w.start, 3),
                          "end": round(w.end, 3)} for w in (s.words or [])])
                for s in segments_iter]
    return {
        "language": info.language,
        "language_probability": round(info.language_probability, 3),
        "duration": round(info.duration, 2),
        "segments": [{"start": round(s.start, 3), "end": round(s.end, 3),
                      "text": s.text, "words": s.words} for s in segments],
        "text": " ".join(s.text for s in segments).strip(),
    }


def _timestamp(seconds: float, separator: str) -> str:
    ms = int(round(seconds * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}{separator}{ms:03d}"


def to_srt(result: dict) -> str:
    blocks = [f"{i}\n{_timestamp(s['start'], ',')} --> {_timestamp(s['end'], ',')}\n{s['text']}"
              for i, s in enumerate(result["segments"], 1)]
    return "\n\n".join(blocks) + ("\n" if blocks else "")


def to_vtt(result: dict) -> str:
    blocks = [f"{_timestamp(s['start'], '.')} --> {_timestamp(s['end'], '.')}\n{s['text']}"
              for s in result["segments"]]
    return "WEBVTT\n\n" + "\n\n".join(blocks) + ("\n" if blocks else "")


def to_word_timed_text(result: dict) -> str:
    """Karaoke-style word timing, one line per segment: [0.42]kata ..."""
    lines = []
    for s in result["segments"]:
        if s["words"]:
            lines.append(" ".join(f"[{w['start']:.2f}]{w['word']}" for w in s["words"]))
        else:
            lines.append(s["text"])
    return "\n".join(lines)
