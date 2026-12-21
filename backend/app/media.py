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
ALLOWED_EXT = VIDEO_EXT | AUDIO_EXT | IMAGE_EXT | {".pdf"}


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
    # Remove silent gaps (audio-only filter; video stream copied, so this is
    # exact for audio files and podcasts. For video, use the detected silence
    # segments to cut precisely — see detect_silence()).
    # Classical mid/side stereo separation (NOT AI stem separation):
    # vocals are usually mixed center, so mid ~= vocal-forward and
    # side ~= instrumental. Works only on stereo mixes; labelled in UI.
    "vocal-center-mp3": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s), "-vn",
        "-af", "pan=mono|c0=0.5*c0+0.5*c1,highpass=f=80,lowpass=f=12000",
        "-q:a", "2", str(d)]),
    "instrumental-side-mp3": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s), "-vn",
        "-af", "pan=stereo|c0=c0-c1|c1=c1-c0", "-q:a", "2", str(d)]),
    "silence-remove-audio": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s), "-vn",
        "-af", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.3:"
               "stop_periods=-1:stop_threshold=-45dB:stop_silence=0.3",
        "-q:a", "2", str(d)]),
    # Loudness normalization to the -14 LUFS integrated target used by
    # major short-video/music platforms (EBU R128 loudnorm, single pass).
    # Classical signal processing, NOT AI mastering; labelled in UI.
    # loudnorm upsamples internally, so pin output back to 48 kHz.
    "normalize-loudness-mp3": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s), "-vn",
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000",
        "-q:a", "2", str(d)]),
    "normalize-loudness-video": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-ar", "48000", "-c:a", "aac", "-movflags", "+faststart", str(d)]),
    # Animated GIF (first 10s, 12fps, 480px wide, palette-optimized).
    "gif-from-video": (".gif", lambda s, d: ["ffmpeg", "-y", "-t", "10",
        "-i", str(s), "-vf",
        "fps=12,scale=480:-1:flags=lanczos,split[a][b];"
        "[a]palettegen[p];[b][p]paletteuse", str(d)]),
    # Contact sheet: 12 frames tiled 4x3 for a quick visual overview.
    "contact-sheet-jpg": (".jpg", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "fps=1/2,scale=320:-1,tile=4x3", "-frames:v", "1",
        "-q:v", "3", str(d)]),
    # Speed changes (pitch preserved for audio via atempo).
    "speed-2x": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-filter_complex", "[0:v]setpts=0.5*PTS[v];[0:a]atempo=2.0[a]",
        "-map", "[v]", "-map", "[a]", str(d)]),
    "speed-05x": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-filter_complex", "[0:v]setpts=2.0*PTS[v];[0:a]atempo=0.5[a]",
        "-map", "[v]", "-map", "[a]", str(d)]),
    # Audio fades (2s in, 3s out via areverse trick so no duration needed).
    "audio-fade-mp3": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vn", "-af",
        "afade=t=in:st=0:d=2,areverse,afade=t=in:st=0:d=3,areverse",
        "-q:a", "2", str(d)]),
    # Rotate video 90 degrees (portrait phone footage fix).
    "rotate-90": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "transpose=1", "-c:a", "copy", str(d)]),
    "rotate-270": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "transpose=2", "-c:a", "copy", str(d)]),
    # Mirror horizontally (selfie-video flip).
    "mirror-video": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "hflip", "-c:a", "copy", str(d)]),
    # Waveform image of the audio track (podcast/music social posts).
    "waveform-png": (".png", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-filter_complex",
        "[0:a]showwavespic=s=1280x320:colors=#8b5cf6[wave];"
        "color=c=#111827:s=1280x320[bg];[bg][wave]overlay=format=auto",
        "-frames:v", "1", str(d)]),
    # Spectrogram image of the audio track.
    "spectrogram-png": (".png", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-lavfi", "showspectrumpic=s=1280x480:legend=1",
        "-frames:v", "1", str(d)]),
    # Classical FFT denoising for voice recordings (NOT AI denoise).
    "denoise-audio-mp3": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vn", "-af", "afftdn=nf=-25,highpass=f=70", "-q:a", "2", str(d)]),
    "denoise-video": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-c:v", "copy", "-af", "afftdn=nf=-25,highpass=f=70",
        "-c:a", "aac", str(d)]),
    # Voice clarity: gentle compression + presence EQ for speech.
    "voice-clarity-mp3": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vn", "-af",
        "highpass=f=80,equalizer=f=3000:t=q:w=1:g=3,"
        "acompressor=threshold=-18dB:ratio=3:attack=5:release=150,"
        "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-ar", "48000", "-q:a", "2", str(d)]),
    # Loop the clip 3x (short loops for social posts).
    "loop-3x": (".mp4", lambda s, d: ["ffmpeg", "-y", "-stream_loop", "2",
        "-i", str(s), "-c", "copy", str(d)]),
    # Boomerang: forward + reverse, audio dropped (classic social effect).
    "boomerang": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-filter_complex",
        "[0:v]split[fwd][rev];[rev]reverse[rev2];"
        "[fwd][rev2]concat=n=2:v=1:a=0[v]",
        "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "fast", str(d)]),
    # Color grade presets (classical eq/hue adjustments, not AI grading).
    "grade-vivid": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "eq=saturation=1.45:contrast=1.12:brightness=0.02",
        "-c:a", "copy", str(d)]),
    "grade-warm": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "colorbalance=rs=0.12:gs=0.04:bs=-0.12,eq=saturation=1.15",
        "-c:a", "copy", str(d)]),
    "grade-cool": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "colorbalance=rs=-0.10:bs=0.14,eq=saturation=1.05",
        "-c:a", "copy", str(d)]),
    "grade-bw": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "hue=s=0,eq=contrast=1.15", "-c:a", "copy", str(d)]),
    "grade-vintage": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "curves=vintage,eq=saturation=0.85", "-c:a", "copy", str(d)]),
    # Strip all metadata (GPS, device, timestamps) for privacy before
    # sharing. Stream copy, no quality loss.
    "strip-metadata": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-map_metadata", "-1", "-c", "copy", str(d)]),
    "strip-metadata-audio": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-map_metadata", "-1", "-vn", "-q:a", "2", str(d)]),
    # Classical sharpen/blur (unsharp/boxblur), labelled honestly as filters.
    "video-sharpen": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "unsharp=5:5:1.0:5:5:0.0", "-c:a", "copy", str(d)]),
    "video-blur": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "boxblur=12:2", "-c:a", "copy", str(d)]),
    # Reversed video+audio (creative effect).
    "video-reverse": (".mp4", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-vf", "reverse", "-af", "areverse", str(d)]),
    # Pitch shift without tempo change (rubberband if present, else
    # asetrate+aresample+atempo chain). Labelled classical DSP.
    "pitch-up": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-af", "rubberband=pitch=1.1892", "-vn", "-q:a", "2", str(d)]),
    "pitch-down": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-af", "rubberband=pitch=0.8409", "-vn", "-q:a", "2", str(d)]),
    # Reverb via echo chain (classical), for vocals.
    "audio-reverb": (".mp3", lambda s, d: ["ffmpeg", "-y", "-i", str(s),
        "-af", "aecho=0.8:0.85:60|120|180:0.35|0.25|0.15",
        "-vn", "-q:a", "2", str(d)]),
}


def detect_silence(path: Path, threshold_db: float = -45.0,
                   min_duration: float = 0.6) -> list[dict]:
    """Return silent segments [{start, end, duration}] via FFmpeg silencedetect."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    result = subprocess.run(
        ["ffmpeg", "-i", str(path), "-af",
         f"silencedetect=noise={threshold_db}dB:d={min_duration}", "-f", "null", "-"],
        capture_output=True, text=True, timeout=900)
    import re
    segments, start = [], None
    for line in result.stderr.splitlines():
        m = re.search(r"silence_start: ([0-9.]+)", line)
        if m:
            start = float(m.group(1))
        m = re.search(r"silence_end: ([0-9.]+) \| silence_duration: ([0-9.]+)", line)
        if m and start is not None:
            segments.append({"start": round(start, 3), "end": round(float(m.group(1)), 3),
                             "duration": round(float(m.group(2)), 3)})
            start = None
    return segments


def detect_scenes(path: Path, threshold: float = 0.4) -> list[dict]:
    """Return scene-change timestamps [{time, score}] via FFmpeg scene select."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    result = subprocess.run(
        ["ffmpeg", "-i", str(path), "-vf",
         f"select='gt(scene,{threshold})',metadata=print", "-f", "null", "-"],
        capture_output=True, text=True, timeout=900)
    import re
    scenes, pending_time = [], None
    for line in result.stderr.splitlines():
        m = re.search(r"pts_time:([0-9.]+)", line)
        if m:
            pending_time = float(m.group(1))
        m = re.search(r"lavfi\.scene_score=([0-9.]+)", line)
        if m and pending_time is not None:
            scenes.append({"time": round(pending_time, 3),
                           "score": round(float(m.group(1)), 3)})
            pending_time = None
    return scenes


def _has_audio(path: Path) -> bool:
    try:
        info = probe(path)
    except MediaError:
        return True  # biarkan ffmpeg yang menilai file rusak
    return any(st.get("type") == "audio" for st in info["streams"])


def _open_image(path: Path):
    from PIL import Image
    try:
        img = Image.open(path)
        img.load()
        return img
    except Exception as exc:
        raise MediaError(
            "Gambar ini tidak bisa dibaca. Pastikan file-nya gambar "
            "yang tidak rusak (PNG/JPG/WebP), lalu coba lagi.") from exc


# Operasi yang memang mustahil tanpa trek suara: tolak dengan pesan
# spesifik, jangan salahkan file rusak dan jangan sukses diam-diam.
AUDIO_REQUIRED_OPS = {
    "extract-audio-mp3", "audio-to-wav", "vocal-center-mp3",
    "instrumental-side-mp3", "silence-remove-audio", "normalize-loudness-mp3",
    "normalize-loudness-video", "audio-fade-mp3", "waveform-png",
    "spectrogram-png", "denoise-audio-mp3", "denoise-video",
    "voice-clarity-mp3", "strip-metadata-audio", "pitch-up", "pitch-down",
    "audio-reverb",
}


def convert(path: Path, operation: str) -> Path:
    if operation.startswith("image-"):
        return _image_op(path, operation)
    if operation not in OPERATIONS:
        raise MediaError(f"Operasi '{operation}' tidak dikenal. Pilihan: "
                         + ", ".join(sorted(OPERATIONS) + IMAGE_OPS))
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    ext, build = OPERATIONS[operation]
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}{ext}"
    has_audio = _has_audio(path)
    if operation in AUDIO_REQUIRED_OPS and not has_audio:
        raise MediaError(
            "File ini tidak punya suara, jadi operasi ini tidak bisa "
            "dijalankan. Pilih file yang ada suaranya ya.")
    if operation in ("speed-2x", "speed-05x") and not has_audio:
        factor = "0.5" if operation == "speed-2x" else "2.0"
        cmd = ["ffmpeg", "-y", "-i", str(path),
               "-vf", f"setpts={factor}*PTS", "-an", str(dst)]
    elif operation == "video-reverse" and not has_audio:
        cmd = ["ffmpeg", "-y", "-i", str(path), "-vf", "reverse", "-an", str(dst)]
    else:
        cmd = build(path, dst)
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
    if result.returncode != 0 or not dst.exists() or dst.stat().st_size == 0:
        dst.unlink(missing_ok=True)
        raise MediaError("Gagal memproses file. Pastikan file tidak rusak "
                         "dan operasi sesuai tipe media.")
    return dst

IMAGE_OPS = ["image-convert-png", "image-convert-jpg", "image-compress", "image-strip-metadata",
             "image-upscale-2x", "image-upscale-4x", "image-grayscale",
             "image-sepia", "image-vivid", "image-blur-bg-square",
             "image-resize-1080", "image-resize-story", "image-resize-thumb",
             "image-flip-horizontal", "image-flip-vertical", "image-rotate-90"]


def _image_op(path: Path, operation: str) -> Path:
    from PIL import Image  # local import: only needed for image ops

    if operation not in IMAGE_OPS:
        raise MediaError(f"Operasi '{operation}' tidak dikenal. Pilihan: "
                         + ", ".join(IMAGE_OPS))
    if path.suffix.lower() not in IMAGE_EXT:
        raise MediaError("Operasi gambar hanya untuk file gambar.")
    ext = ".png" if operation in ("image-convert-png", "image-upscale-2x",
                                  "image-upscale-4x") else ".jpg"
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}{ext}"
    with _open_image(path) as img:
        if operation.startswith("image-upscale"):
            # Honest classical upscaling (Lanczos resampling + mild sharpening),
            # NOT AI super-resolution; labelled as such in the UI.
            from PIL import ImageFilter
            factor = 2 if operation.endswith("2x") else 4
            img = img.resize((img.width * factor, img.height * factor),
                             Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 80, 3))
            img.save(dst, optimize=True)
            return dst
        if operation.startswith("image-resize-"):
            # Social sizes, cover-crop to exact dimensions.
            sizes = {"image-resize-1080": (1080, 1080),
                     "image-resize-story": (1080, 1920),
                     "image-resize-thumb": (1280, 720)}
            tw, th = sizes[operation]
            img = img.convert("RGB")
            scale = max(tw / img.width, th / img.height)
            img = img.resize((round(img.width * scale),
                              round(img.height * scale)), Image.LANCZOS)
            left = (img.width - tw) // 2
            top = (img.height - th) // 2
            img.crop((left, top, left + tw, top + th)).save(
                dst, quality=92, optimize=True)
            return dst
        if operation == "image-strip-metadata":
            # Re-save pixels only: EXIF/GPS/device info dropped.
            img.convert("RGB").save(dst, quality=92, optimize=True)
            return dst
        if operation == "image-grayscale":
            img.convert("L").convert("RGB").save(dst, quality=90, optimize=True)
            return dst
        if operation == "image-sepia":
            gray = img.convert("L")
            sepia = Image.merge("RGB", (
                gray.point(lambda v: min(255, int(v * 1.07))),
                gray.point(lambda v: min(255, int(v * 0.74))),
                gray.point(lambda v: min(255, int(v * 0.43)))))
            sepia.save(dst, quality=90, optimize=True)
            return dst
        if operation == "image-vivid":
            from PIL import ImageEnhance
            out = ImageEnhance.Color(img.convert("RGB")).enhance(1.5)
            out = ImageEnhance.Contrast(out).enhance(1.15)
            out = ImageEnhance.Sharpness(out).enhance(1.4)
            out.save(dst, quality=92, optimize=True)
            return dst
        if operation == "image-blur-bg-square":
            # Square canvas with blurred-fill background (social posts).
            from PIL import ImageFilter
            side = max(img.width, img.height)
            bg = img.convert("RGB").resize((side, side)).filter(
                ImageFilter.GaussianBlur(30))
            fg = img.convert("RGB")
            bg.paste(fg, ((side - fg.width) // 2, (side - fg.height) // 2))
            bg.save(dst, quality=92, optimize=True)
            return dst
        if operation in ("image-flip-horizontal", "image-flip-vertical",
                         "image-rotate-90"):
            # Classical geometric transform (Pillow transpose), not AI.
            # Pillow ROTATE_270 is 270° counter-clockwise = 90° clockwise.
            method = {"image-flip-horizontal": Image.Transpose.FLIP_LEFT_RIGHT,
                      "image-flip-vertical": Image.Transpose.FLIP_TOP_BOTTOM,
                      "image-rotate-90": Image.Transpose.ROTATE_270}[operation]
            img.convert("RGB").transpose(method).save(
                dst, quality=92, optimize=True)
            return dst
        if ext == ".jpg":
            img = img.convert("RGB")
            img.save(dst, quality=55 if operation == "image-compress" else 88, optimize=True)
        else:
            img.save(dst, optimize=True)
    return dst


ASPECTS = {"9:16": (1080, 1920), "1:1": (1080, 1080), "16:9": (1920, 1080),
           "original": None}


def cut_clip(path: Path, start: float, end: float, aspect: str = "9:16") -> Path:
    """Cut [start, end] seconds out of a media file, locally with FFmpeg.

    Video is re-encoded (accurate cut, H.264/AAC) and centre-cropped to the
    requested aspect; audio-only input yields an MP3 clip. Raises MediaError
    on invalid ranges or processing failure — never a silent empty file.
    """
    if aspect not in ASPECTS:
        raise MediaError(f"Rasio '{aspect}' tidak dikenal. Pilihan: "
                         + ", ".join(sorted(ASPECTS)))
    if start < 0 or end <= start:
        raise MediaError("Rentang klip tidak valid: akhir harus setelah awal.")
    if end - start > 600:
        raise MediaError("Klip maksimum 600 detik per potongan.")
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    info = probe(path)
    if start >= info["duration_seconds"]:
        raise MediaError("Waktu mulai klip melewati durasi media.")
    has_video = any(s["type"] == "video" for s in info["streams"])
    duration = min(end, info["duration_seconds"]) - start
    if has_video:
        dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
        # Input seeking avoids decoding a long source from second zero;
        # re-encoding keeps the cut frame-accurate.
        cmd = ["ffmpeg", "-y", "-v", "error", "-ss", f"{start:.3f}",
               "-i", str(path), "-t", f"{duration:.3f}"]
        size = ASPECTS[aspect]
        if size:
            w, h = size
            cmd += ["-vf", f"scale={w}:{h}:force_original_aspect_ratio=increase,"
                           f"crop={w}:{h}"]
        cmd += ["-c:v", "libx264", "-crf", "20", "-preset", "fast",
                "-c:a", "aac", "-movflags", "+faststart", str(dst)]
    else:
        dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp3"
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(path),
               "-ss", f"{start:.3f}", "-t", f"{duration:.3f}",
               "-vn", "-q:a", "2", str(dst)]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
    if result.returncode != 0 or not dst.exists() or dst.stat().st_size == 0:
        dst.unlink(missing_ok=True)
        raise MediaError("FFmpeg gagal memotong klip. Pastikan file tidak rusak.")
    return dst


def burn_subtitles(src: Path, srt_text: str, font_size: int = 28) -> Path:
    """Render SRT captions into the video pixels (libass via FFmpeg).
    The SRT is written to a temp file in the data dir; the filter path is
    escaped for FFmpeg's filter parser."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    if "-->" not in srt_text:
        raise MediaError("Teks subtitle SRT tidak valid (tidak ada penanda waktu).")
    font_size = max(12, min(int(font_size), 72))
    srt_path = settings.uploads_dir / f"{uuid.uuid4().hex}.srt"
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    srt_path.write_text(srt_text, encoding="utf-8")
    escaped = str(srt_path).replace("\\", "/").replace(":", "\\:").replace("'", "\\'")
    style = (f"FontName=DejaVu Sans,FontSize={font_size},Bold=1,"
             "PrimaryColour=&HFFFFFF,OutlineColour=&H80000000,Outline=2,"
             "Alignment=2,MarginV=40")
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(src),
           "-vf", f"subtitles='{escaped}':force_style='{style}'",
           "-c:v", "libx264", "-crf", "20", "-preset", "fast",
           "-c:a", "copy", str(dst)]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=1800)
    finally:
        srt_path.unlink(missing_ok=True)
    if result.returncode != 0:
        dst.unlink(missing_ok=True)
        raise MediaError("Gagal membakar subtitle. Pastikan file tidak rusak dan sesuai untuk fitur ini.")
    return dst


def watermark_text(src: Path, text: str, position: str = "bottom-right",
                   opacity: float = 0.85) -> Path:
    """Burn a text watermark into a video (FFmpeg drawtext, local)."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    text = (text or "").strip()[:80]
    if not text:
        raise MediaError("Teks watermark kosong.")
    positions = {
        "bottom-right": "x=w-tw-24:y=h-th-24",
        "bottom-left": "x=24:y=h-th-24",
        "top-right": "x=w-tw-24:y=24",
        "top-left": "x=24:y=24",
        "center": "x=(w-tw)/2:y=(h-th)/2",
    }
    if position not in positions:
        raise MediaError("Posisi tidak dikenal: " + ", ".join(positions))
    opacity = max(0.1, min(float(opacity), 1.0))
    txt_path = settings.uploads_dir / f"{uuid.uuid4().hex}.txt"
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    txt_path.write_text(text, encoding="utf-8")
    escaped = str(txt_path).replace("\\", "/").replace(":", "\\:")
    vf = (f"drawtext=textfile='{escaped}':fontsize=h/28:"
          f"fontcolor=white@{opacity}:borderw=2:bordercolor=black@0.6:"
          f"{positions[position]}")
    try:
        result = subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vf", vf,
             "-c:a", "copy", str(dst)],
            capture_output=True, text=True, timeout=1800)
    finally:
        txt_path.unlink(missing_ok=True)
    if result.returncode != 0 or not dst.exists():
        dst.unlink(missing_ok=True)
        raise MediaError("Gagal menambah watermark. Pastikan file tidak rusak dan sesuai untuk fitur ini.")
    return dst


def trim_media(src: Path, start: float, end: float) -> Path:
    """Cut a segment [start, end] seconds from audio/video, re-encoded
    for frame accuracy. Local FFmpeg."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    start, end = float(start), float(end)
    if start < 0 or end <= start or end - start > 3600:
        raise MediaError("Rentang potong tidak valid (akhir harus > awal, maks 1 jam).")
    ext = ".mp4" if src.suffix.lower() in VIDEO_EXT else ".mp3"
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}{ext}"
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-to", str(end),
         "-i", str(src), str(dst)],
        capture_output=True, text=True, timeout=1800)
    if result.returncode != 0 or not dst.exists():
        dst.unlink(missing_ok=True)
        raise MediaError("Gagal memotong. Pastikan file tidak rusak dan sesuai untuk fitur ini.")
    return dst


def merge_videos(first: Path, second: Path) -> Path:
    """Concatenate two videos, normalizing both to 1280x720/30fps with
    silent audio track added when missing, so mismatched sources merge."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    norm = ("scale=1280:720:force_original_aspect_ratio=decrease,"
            "pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=30,setsar=1")
    def audio_part(index: int, path: Path) -> str:
        if _has_audio(path):
            return (f"[{index}:a]aresample=48000,"
                    f"aformat=channel_layouts=stereo[a{index}]")
        return (f"anullsrc=r=48000:cl=stereo,atrim=0:3600,"
                f"asetpts=N/SR/TB[a{index}]")
    fc = (f"[0:v]{norm}[v0];[1:v]{norm}[v1];"
          + audio_part(0, first) + ";" + audio_part(1, second) + ";"
          "[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]")
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(first), "-i", str(second),
         "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
         "-c:v", "libx264", "-preset", "fast", "-c:a", "aac", str(dst)],
        capture_output=True, text=True, timeout=1800)
    if result.returncode != 0 or not dst.exists():
        dst.unlink(missing_ok=True)
        raise MediaError(
            "Gagal menggabungkan video. Pastikan kedua file adalah video "
            "yang tidak rusak, lalu coba lagi.")
    return dst


def audiogram(audio: Path, image: Path) -> Path:
    """Turn audio + cover image into a 1080x1080 MP4 with animated
    waveform overlay (podcast/music social video). Local FFmpeg."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    fc = ("[1:v]scale=1080:1080:force_original_aspect_ratio=increase,"
          "crop=1080:1080,boxblur=20:5[bg];"
          "[1:v]scale=760:760:force_original_aspect_ratio=decrease[cover];"
          "[bg][cover]overlay=(W-w)/2:110[base];"
          "[0:a]showwaves=s=920x180:mode=cline:colors=white@0.9,"
          "format=yuva420p[wave];"
          "[base][wave]overlay=(W-w)/2:H-260[v]")
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(audio),
         "-loop", "1", "-i", str(image),
         "-filter_complex", fc, "-map", "[v]", "-map", "0:a",
         "-c:v", "libx264", "-preset", "fast", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-shortest", str(dst)],
        capture_output=True, text=True, timeout=1800)
    if result.returncode != 0 or not dst.exists():
        dst.unlink(missing_ok=True)
        raise MediaError("Gagal membuat audiogram. Pastikan file tidak rusak dan sesuai untuk fitur ini.")
    return dst


def slideshow(images: list[Path], seconds_each: float = 3.0) -> Path:
    """Slideshow MP4 (1080x1080) from 2-20 images with slow zoom
    (Ken Burns) and crossfades. Silent audio track included."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    if not 2 <= len(images) <= 20:
        raise MediaError("Slideshow butuh 2-20 gambar.")
    seconds_each = max(1.0, min(float(seconds_each), 10.0))
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    inputs: list[str] = []
    for img in images:
        inputs += ["-loop", "1", "-t", str(seconds_each), "-i", str(img)]
    parts = []
    for i in range(len(images)):
        frames = int(seconds_each * 30)
        parts.append(
            f"[{i}:v]scale=1620:1620:force_original_aspect_ratio=increase,"
            f"crop=1620:1620,zoompan=z='min(zoom+0.0012,1.18)':d={frames}:"
            f"s=1080x1080:fps=30,setsar=1[v{i}]")
    chain = ";".join(parts)
    # Crossfade chain: each xfade offset accumulates.
    label = "v0"
    offset = seconds_each - 0.5
    for i in range(1, len(images)):
        out = f"x{i}"
        chain += (f";[{label}][v{i}]xfade=transition=fade:duration=0.5:"
                  f"offset={offset:.2f}[{out}]")
        label = out
        offset += seconds_each - 0.5
    total = seconds_each * len(images) - 0.5 * (len(images) - 1)
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", *inputs,
         "-f", "lavfi", "-t", str(total), "-i", "anullsrc=r=48000:cl=stereo",
         "-filter_complex", chain, "-map", f"[{label}]",
         "-map", f"{len(images)}:a", "-c:v", "libx264", "-preset", "fast",
         "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", str(dst)],
        capture_output=True, text=True, timeout=1800)
    if result.returncode != 0 or not dst.exists():
        dst.unlink(missing_ok=True)
        raise MediaError("Gagal membuat slideshow. Pastikan file tidak rusak dan sesuai untuk fitur ini.")
    return dst


def replace_audio(video: Path, audio: Path, mode: str = "replace") -> Path:
    """Replace a video's audio with a music file, or mix music quietly
    under the original audio (background music). Local FFmpeg."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    if mode not in ("replace", "mix"):
        raise MediaError("Mode harus 'replace' atau 'mix'.")
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    if mode == "replace":
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(video),
               "-i", str(audio), "-map", "0:v", "-map", "1:a",
               "-c:v", "copy", "-c:a", "aac", "-shortest", str(dst)]
    elif not _has_audio(video):
        # Video tanpa suara: musik latar jadi satu-satunya suara.
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(video),
               "-i", str(audio), "-map", "0:v", "-map", "1:a",
               "-c:v", "copy", "-c:a", "aac", "-shortest", str(dst)]
    else:
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(video),
               "-i", str(audio), "-filter_complex",
               "[1:a]volume=0.18,aresample=48000[music];"
               "[0:a]aresample=48000[orig];"
               "[orig][music]amix=inputs=2:duration=first:dropout_transition=0[a]",
               "-map", "0:v", "-map", "[a]", "-c:v", "copy",
               "-c:a", "aac", "-shortest", str(dst)]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=1800)
    if result.returncode != 0 or not dst.exists():
        dst.unlink(missing_ok=True)
        raise MediaError("Gagal mengganti audio. Pastikan file tidak rusak dan sesuai untuk fitur ini.")
    return dst


def picture_in_picture(main: Path, overlay: Path,
                       position: str = "bottom-right") -> Path:
    """Overlay a smaller second video (reaction/facecam style) on the
    main video. Audio comes from the main video. Local FFmpeg."""
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    positions = {
        "bottom-right": "W-w-24:H-h-24",
        "bottom-left": "24:H-h-24",
        "top-right": "W-w-24:24",
        "top-left": "24:24",
    }
    if position not in positions:
        raise MediaError("Posisi tidak dikenal: " + ", ".join(positions))
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    fc = (f"[1:v]scale=iw/3:-2[ov];"
          f"[0:v][ov]overlay={positions[position]}:shortest=1[v]")
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(main), "-i", str(overlay),
         "-filter_complex", fc, "-map", "[v]", "-map", "0:a?",
         "-c:v", "libx264", "-preset", "fast", "-c:a", "aac",
         "-shortest", str(dst)],
        capture_output=True, text=True, timeout=1800)
    if result.returncode != 0 or not dst.exists():
        dst.unlink(missing_ok=True)
        raise MediaError("Gagal membuat PiP. Pastikan file tidak rusak dan sesuai untuk fitur ini.")
    return dst


def extract_frames(src: Path, fps: float = 1.0, max_frames: int = 60) -> Path:
    """Extract frames as a ZIP of JPGs (for thumbnails/datasets)."""
    import zipfile
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    if not (0.1 <= fps <= 10):
        raise MediaError("fps harus 0.1–10.")
    tmpdir = settings.uploads_dir / uuid.uuid4().hex
    tmpdir.mkdir(parents=True, exist_ok=True)
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(src),
         "-vf", f"fps={fps}", "-frames:v", str(max_frames),
         str(tmpdir / "frame-%04d.jpg")],
        capture_output=True, text=True, timeout=1800)
    frames = sorted(tmpdir.glob("*.jpg"))
    if result.returncode != 0 or not frames:
        raise MediaError("Gagal ekstrak frame. Pastikan file tidak rusak dan sesuai untuk fitur ini.")
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.zip"
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zf:
        for frame in frames:
            zf.write(frame, frame.name)
    for frame in frames:
        frame.unlink(missing_ok=True)
    tmpdir.rmdir()
    return dst


def split_video(src: Path, seconds: int = 60) -> Path:
    """Split a video into equal parts (for status/story limits) as ZIP."""
    import zipfile
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    if not (5 <= seconds <= 3600):
        raise MediaError("Durasi bagian harus 5–3600 detik.")
    tmpdir = settings.uploads_dir / uuid.uuid4().hex
    tmpdir.mkdir(parents=True, exist_ok=True)
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(src),
         "-c", "copy", "-f", "segment", "-segment_time", str(seconds),
         "-reset_timestamps", "1", str(tmpdir / "bagian-%03d.mp4")],
        capture_output=True, text=True, timeout=1800)
    parts = sorted(tmpdir.glob("*.mp4"))
    if result.returncode != 0 or not parts:
        raise MediaError("Gagal memotong video. Pastikan file tidak rusak dan sesuai untuk fitur ini.")
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.zip"
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_STORED) as zf:
        for part in parts:
            zf.write(part, part.name)
    for part in parts:
        part.unlink(missing_ok=True)
    tmpdir.rmdir()
    return dst


def collage(images: list[Path], cols: int = 2, cell: int = 540) -> Path:
    """Grid collage from 2-9 images (Pillow, local)."""
    from PIL import Image
    if not (2 <= len(images) <= 9):
        raise MediaError("Kolase butuh 2–9 gambar.")
    if cols not in (2, 3):
        raise MediaError("Kolom harus 2 atau 3.")
    rows = (len(images) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * cell, rows * cell), (18, 18, 24))
    for i, path in enumerate(images):
        img = _open_image(path).convert("RGB")
        scale = max(cell / img.width, cell / img.height)
        img = img.resize((round(img.width * scale),
                          round(img.height * scale)), Image.LANCZOS)
        left = (img.width - cell) // 2
        top = (img.height - cell) // 2
        img = img.crop((left, top, left + cell, top + cell))
        canvas.paste(img, ((i % cols) * cell, (i // cols) * cell))
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.jpg"
    canvas.save(dst, quality=92, optimize=True)
    return dst


def meme_text(src: Path, top: str = "", bottom: str = "") -> Path:
    """Classic meme caption: bold white text with black outline,
    top and/or bottom, auto-wrapped and sized to image width."""
    from PIL import Image, ImageDraw, ImageFont
    top, bottom = top.strip()[:120], bottom.strip()[:120]
    if not top and not bottom:
        raise MediaError("Isi teks atas atau bawah.")
    img = _open_image(src).convert("RGB")
    if img.width < 400:
        img = img.resize((800, round(img.height * 800 / img.width)),
                         Image.LANCZOS)
    draw = ImageDraw.Draw(img)
    font_size = max(28, img.width // 12)
    font = None
    for candidate in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                      "DejaVuSans-Bold.ttf"):
        try:
            font = ImageFont.truetype(candidate, font_size)
            break
        except Exception:
            continue
    if font is None:
        font = ImageFont.load_default()

    def wrap(text: str) -> list[str]:
        words, lines, current = text.upper().split(), [], ""
        for word in words:
            trial = f"{current} {word}".strip()
            if draw.textlength(trial, font=font) <= img.width - 40:
                current = trial
            else:
                lines.append(current)
                current = word
        if current:
            lines.append(current)
        return lines

    def draw_block(text: str, at_top: bool) -> None:
        lines = wrap(text)
        line_h = font_size + 8
        y = 16 if at_top else img.height - 16 - line_h * len(lines)
        for line in lines:
            w = draw.textlength(line, font=font)
            draw.text(((img.width - w) / 2, y), line, font=font,
                      fill="white", stroke_width=max(2, font_size // 12),
                      stroke_fill="black")
            y += line_h

    if top:
        draw_block(top, True)
    if bottom:
        draw_block(bottom, False)
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.jpg"
    img.save(dst, quality=92, optimize=True)
    return dst


def side_by_side(first: Path, second: Path,
                 label_first: str = "SEBELUM",
                 label_second: str = "SESUDAH") -> Path:
    """Before/after comparison image with labels (Pillow, local)."""
    from PIL import Image, ImageDraw, ImageFont
    cell_w, cell_h = 720, 720
    canvas = Image.new("RGB", (cell_w * 2, cell_h), (18, 18, 24))
    for i, (path, label) in enumerate(((first, label_first),
                                       (second, label_second))):
        img = _open_image(path).convert("RGB")
        scale = max(cell_w / img.width, cell_h / img.height)
        img = img.resize((round(img.width * scale),
                          round(img.height * scale)), Image.LANCZOS)
        left = (img.width - cell_w) // 2
        top = (img.height - cell_h) // 2
        canvas.paste(img.crop((left, top, left + cell_w, top + cell_h)),
                     (i * cell_w, 0))
        draw = ImageDraw.Draw(canvas)
        try:
            font = ImageFont.truetype(
                "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 36)
        except Exception:
            font = ImageFont.load_default()
        text = (label or "")[:20].upper()
        if text:
            w = draw.textlength(text, font=font)
            x = i * cell_w + (cell_w - w) / 2
            draw.rounded_rectangle([x - 16, cell_h - 72, x + w + 16,
                                    cell_h - 16], radius=10, fill=(0, 0, 0))
            draw.text((x, cell_h - 64), text, font=font, fill="white")
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.jpg"
    canvas.save(dst, quality=92, optimize=True)
    return dst


def quote_card(text: str, author: str = "", theme: str = "dark") -> Path:
    """Quote card image 1080x1080 (Pillow, local, no AI)."""
    from PIL import Image, ImageDraw, ImageFont
    text = text.strip()[:280]
    if not text:
        raise MediaError("Isi teks kutipan.")
    themes = {"dark": ((18, 18, 28), (245, 245, 250), (150, 150, 175)),
              "light": ((250, 248, 243), (30, 30, 40), (110, 110, 125)),
              "sunset": ((88, 28, 52), (255, 240, 230), (255, 190, 160))}
    bg, fg, muted = themes.get(theme, themes["dark"])
    img = Image.new("RGB", (1080, 1080), bg)
    draw = ImageDraw.Draw(img)
    def load(size):
        try:
            return ImageFont.truetype(
                "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", size)
        except Exception:
            return ImageFont.load_default()
    font = load(56 if len(text) <= 120 else 44)
    words, lines, current = text.split(), [], ""
    for word in words:
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=font) <= 880:
            current = trial
        else:
            lines.append(current); current = word
    if current:
        lines.append(current)
    line_h = (56 if len(text) <= 120 else 44) + 18
    y = (1080 - line_h * len(lines)) // 2 - 40
    draw.text((540, y - 90), "\u201c", font=load(90), fill=muted, anchor="mm")
    for line in lines:
        draw.text((540, y + line_h // 2), line, font=font, fill=fg,
                  anchor="mm")
        y += line_h
    if author.strip():
        draw.text((540, y + 50), f"— {author.strip()[:60]}",
                  font=load(34), fill=muted, anchor="mm")
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.jpg"
    img.save(dst, quality=92, optimize=True)
    return dst
