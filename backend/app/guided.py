"""Guided short-video assembly and pre-publish media review.

Written from scratch for AI Creative Ecosystem, inspired by concepts seen
in similar open-source projects (topic-to-video pipelines, human approval
gates, post-render self-review) — no code copied from them.

Everything here is local and deterministic (rule-based, NOT AI): the user
supplies their own script and images, scenes are split by simple text
rules, text is drawn onto the images with Pillow, and FFmpeg assembles
the video on this machine. No stock footage is fetched, no voice is
synthesised, and no paid service is involved. Optional background music
comes from the project's own procedural music generator (musicgen.py —
music-theory rules, honestly labelled as not AI) and is automatically
ducked under the user's own voice recording.
"""
from __future__ import annotations

import math
import re
import subprocess
import uuid
from pathlib import Path

from . import media, musicgen
from .config import settings

# Plain-language tempo choices for background music, as a multiplier of
# each style's natural tempo.
MUSIC_TEMPOS = {"pelan": 0.85, "sedang": 1.0, "cepat": 1.15}
MUSIC_VOLUME_MAX = 80  # percent; background stays below the main voice

ASPECTS = {"9:16": (1080, 1920), "1:1": (1080, 1080), "16:9": (1920, 1080)}
# Plain-language caption placement. Defaults (bawah/sedang) match the
# look recipes from before these choices existed.
CAPTION_POSITIONS = ("atas", "tengah", "bawah")
CAPTION_SIZES = {"kecil": 0.04, "sedang": 0.052, "besar": 0.068}
# Moving caption text styles (v5.46.0, lightweight lesson from
# HyperFrames' "video as an editable document" idea — Apache 2.0,
# written from scratch, no HTML/Chrome/Node): fixed templates drawn
# as a transparent text layer with Pillow and animated per scene by
# FFmpeg. Rule-based, NOT AI. "diam" is the long-standing static look
# and the default, so old recipes render exactly as before.
TEXT_STYLES = ("diam", "muncul", "naik", "kata")
# Word-highlight steps per scene are capped so a long caption does
# not turn into dozens of overlay layers; words are grouped instead.
MAX_HIGHLIGHT_STEPS = 24
# One-click fixes the review can offer, all local rule-based operations.
FIXES = ("naikkan-volume", "rapikan-volume", "potong-hening")
MAX_SCENES = 12
WORDS_PER_SECOND = 2.2  # comfortable narration pace, for duration estimates

_FONT_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/Library/Fonts/Arial Bold.ttf",
)


def _font(size: int):
    from PIL import ImageFont
    for candidate in _FONT_CANDIDATES:
        try:
            return ImageFont.truetype(candidate, size)
        except Exception:
            continue
    return ImageFont.load_default()


def split_scenes(script: str, max_scenes: int = MAX_SCENES) -> list[str]:
    """Split a user script into scenes with plain text rules (not AI).

    One scene per line/paragraph when the user wrote lines; otherwise one
    scene per sentence. Very short fragments are merged with the next
    scene so text does not flash by unreadably.
    """
    text = (script or "").strip()
    if not text:
        return []
    lines = [ln.strip() for ln in re.split(r"\n+", text) if ln.strip()]
    if len(lines) == 1:
        lines = [s.strip() for s in re.split(r"(?<=[.!?…])\s+", lines[0])
                 if s.strip()]
    scenes: list[str] = []
    for line in lines:
        if scenes and len(scenes[-1].split()) < 4:
            scenes[-1] = f"{scenes[-1]} {line}"
        else:
            scenes.append(line)
    if len(scenes) > max_scenes:
        scenes = scenes[:max_scenes - 1] + [" ".join(scenes[max_scenes - 1:])]
    return [s[:280] for s in scenes]


def scene_seconds(scene: str) -> float:
    """How long a scene stays on screen, from its word count."""
    words = max(len(scene.split()), 1)
    return round(max(2.5, min(8.0, words / WORDS_PER_SECOND + 0.8)), 2)


def _scene_image(src: Path, text: str, title: str, width: int,
                 height: int, caption_position: str = "bawah",
                 caption_size: str = "sedang") -> Path:
    """Cover-crop one user image and draw the scene text on a dark band.

    ``caption_position`` is atas/tengah/bawah and ``caption_size`` is
    kecil/sedang/besar, exactly as the user picked them in the UI.
    """
    from PIL import Image, ImageDraw
    img = Image.open(src).convert("RGB")
    scale = max(width / img.width, height / img.height)
    img = img.resize((round(img.width * scale), round(img.height * scale)),
                     Image.LANCZOS)
    left = (img.width - width) // 2
    top = (img.height - height) // 2
    img = img.crop((left, top, left + width, top + height))
    draw = ImageDraw.Draw(img, "RGBA")
    margin = round(width * 0.07)
    font_size = max(28, round(width * CAPTION_SIZES[caption_size]))
    font = _font(font_size)
    # Caption band; skipped entirely when the user cleared this
    # scene's caption (the title below still shows on scene one).
    if text.strip():
        lines, current = [], ""
        for word in text.split():
            trial = f"{current} {word}".strip()
            if draw.textlength(trial, font=font) <= width - 2 * margin:
                current = trial
            else:
                lines.append(current)
                current = word
        if current:
            lines.append(current)
        lines = lines[:6]
        line_h = round(font_size * 1.3)
        band_h = line_h * len(lines) + round(font_size * 1.2)
        if caption_position == "atas":
            # Below the title band when scene one shows a title.
            band_top = round(height * 0.06)
            if title.strip():
                band_top = max(band_top, round(height * 0.05)
                               + round(width * 0.07) + round(height * 0.02))
        elif caption_position == "tengah":
            band_top = round((height - band_h) / 2)
        else:  # bawah, the long-standing default
            band_top = height - band_h - round(height * 0.06)
        draw.rounded_rectangle(
            [margin // 2, band_top, width - margin // 2, band_top + band_h],
            radius=28, fill=(10, 10, 16, 178))
        y = band_top + round(font_size * 0.6)
        for line in lines:
            draw.text((width / 2, y + line_h / 2), line, font=font,
                      fill=(255, 255, 255), anchor="mm")
            y += line_h
    if title.strip():
        title_font = _font(max(30, round(width * 0.045)))
        title_text = title.strip()[:60]
        tw = draw.textlength(title_text, font=title_font)
        tx = (width - tw) / 2
        ty = round(height * 0.05)
        draw.rounded_rectangle(
            [tx - 24, ty - 14, tx + tw + 24, ty + round(width * 0.07)],
            radius=20, fill=(10, 10, 16, 178))
        draw.text((width / 2, ty + round(width * 0.028)), title_text,
                  font=title_font, fill=(255, 255, 255), anchor="mm")
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.jpg"
    img.save(dst, quality=90, optimize=True)
    return dst


def _base_scene_image(src: Path, title: str, width: int,
                      height: int) -> Path:
    """Cover-crop one user image and draw only the title band.

    The caption itself is a separate transparent layer (see
    ``_caption_overlay``) so FFmpeg can move/fade/highlight it.
    """
    from PIL import Image, ImageDraw
    img = Image.open(src).convert("RGB")
    scale = max(width / img.width, height / img.height)
    img = img.resize((round(img.width * scale), round(img.height * scale)),
                     Image.LANCZOS)
    left = (img.width - width) // 2
    top = (img.height - height) // 2
    img = img.crop((left, top, left + width, top + height))
    if title.strip():
        draw = ImageDraw.Draw(img, "RGBA")
        title_font = _font(max(30, round(width * 0.045)))
        title_text = title.strip()[:60]
        tw = draw.textlength(title_text, font=title_font)
        tx = (width - tw) / 2
        ty = round(height * 0.05)
        draw.rounded_rectangle(
            [tx - 24, ty - 14, tx + tw + 24, ty + round(width * 0.07)],
            radius=20, fill=(10, 10, 16, 178))
        draw.text((width / 2, ty + round(width * 0.028)), title_text,
                  font=title_font, fill=(255, 255, 255), anchor="mm")
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.jpg"
    img.save(dst, quality=90, optimize=True)
    return dst


def _caption_overlay(text: str, width: int, height: int,
                     caption_position: str, caption_size: str,
                     has_title: bool,
                     highlight: tuple[int, int] | None = None
                     ) -> tuple[Path, int, int] | None:
    """Transparent PNG of just the caption band, plus its position.

    ``highlight`` is a (first, last) word-index range drawn in amber
    for the word-by-word style; ``None`` draws every word white.
    Returns ``None`` when the scene has no caption text. The PNG is
    cropped to the band so FFmpeg decodes a small layer per frame
    instead of a full frame.
    """
    from PIL import Image, ImageDraw
    words = text.split()
    if not words:
        return None
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img, "RGBA")
    margin = round(width * 0.07)
    font_size = max(28, round(width * CAPTION_SIZES[caption_size]))
    font = _font(font_size)
    space_w = draw.textlength(" ", font=font)
    # Wrap words into centered lines, keeping each word's position so
    # a single word (or group) can be highlighted in place.
    lines: list[list[tuple[int, str, float]]] = []
    current: list[tuple[int, str, float]] = []
    current_w = 0.0
    for index, word in enumerate(words):
        word_w = draw.textlength(word, font=font)
        added = word_w if not current else current_w + space_w + word_w
        if current and added > width - 2 * margin:
            lines.append(current)
            current, current_w = [(index, word, word_w)], word_w
        else:
            current.append((index, word, word_w))
            current_w = added
    if current:
        lines.append(current)
    lines = lines[:6]
    line_h = round(font_size * 1.3)
    band_h = line_h * len(lines) + round(font_size * 1.2)
    if caption_position == "atas":
        band_top = round(height * 0.06)
        if has_title:
            band_top = max(band_top, round(height * 0.05)
                           + round(width * 0.07) + round(height * 0.02))
    elif caption_position == "tengah":
        band_top = round((height - band_h) / 2)
    else:  # bawah
        band_top = height - band_h - round(height * 0.06)
    draw.rounded_rectangle(
        [margin // 2, band_top, width - margin // 2, band_top + band_h],
        radius=28, fill=(10, 10, 16, 178))
    y = band_top + round(font_size * 0.6)
    for line in lines:
        line_w = sum(w for _, _, w in line) + space_w * (len(line) - 1)
        x = (width - line_w) / 2
        for index, word, word_w in line:
            lit = highlight is not None and highlight[0] <= index <= highlight[1]
            draw.text((x + word_w / 2, y + line_h / 2), word, font=font,
                      fill=(255, 209, 102, 255) if lit
                      else (255, 255, 255, 255), anchor="mm")
            x += word_w + space_w
        y += line_h
    band_x = margin // 2
    cropped = img.crop((band_x, band_top, width - margin // 2,
                        band_top + band_h))
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.png"
    cropped.save(dst, optimize=True)
    return dst, band_x, band_top


def _scene_segment(base: Path, caption: str, duration: float,
                   width: int, height: int, caption_position: str,
                   caption_size: str, has_title: bool,
                   text_style: str, temp_files: list[Path]) -> Path:
    """Render one scene as a silent video segment with moving text.

    Fixed templates only (rule-based, not AI): ``muncul`` fades the
    caption layer in, ``naik`` slides it up while fading, ``kata``
    highlights the caption word by word, splitting the scene time
    evenly across the words (not synced to any voice recording).
    """
    overlays: list[tuple[Path, int, int, str]] = []  # png, x, y, enable
    if text_style == "kata":
        words = caption.split()
        if words:
            group = max(1, math.ceil(len(words) / MAX_HIGHLIGHT_STEPS))
            steps = math.ceil(len(words) / group)
            step_seconds = duration / steps
            for step in range(steps):
                first = step * group
                last = min(first + group, len(words)) - 1
                made = _caption_overlay(
                    caption, width, height, caption_position,
                    caption_size, has_title, highlight=(first, last))
                if made is not None:
                    png, ox, oy = made
                    temp_files.append(png)
                    start = step * step_seconds
                    end = duration + 0.1 if step == steps - 1 \
                        else (step + 1) * step_seconds
                    overlays.append(
                        (png, ox, oy,
                         f"enable='between(t,{start:.3f},{end:.3f})'"))
    else:
        made = _caption_overlay(caption, width, height, caption_position,
                                caption_size, has_title)
        if made is not None:
            png, ox, oy = made
            temp_files.append(png)
            overlays.append((png, ox, oy, ""))
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    temp_files.append(dst)
    cmd = ["ffmpeg", "-y", "-v", "error",
           "-loop", "1", "-framerate", "30", "-t", f"{duration:.2f}",
           "-i", str(base)]
    for png, _, _, _ in overlays:
        cmd += ["-loop", "1", "-framerate", "30", "-t", f"{duration:.2f}",
                "-i", str(png)]
    if not overlays:
        cmd += ["-vf", "fps=30,format=yuv420p"]
    else:
        chain = ["[0:v]fps=30[base]"]
        current = "base"
        for i, (_, ox, oy, enable) in enumerate(overlays, start=1):
            layer = f"ov{i}"
            if text_style == "muncul":
                chain.append(
                    f"[{i}:v]format=rgba,fade=t=in:st=0:d=0.6:alpha=1[{layer}]")
                chain.append(f"[{current}][{layer}]overlay={ox}:{oy}[v{i}]")
            elif text_style == "naik":
                chain.append(
                    f"[{i}:v]format=rgba,fade=t=in:st=0:d=0.6:alpha=1[{layer}]")
                chain.append(
                    f"[{current}][{layer}]"
                    f"overlay={ox}:'{oy}+90*(1-min(t/0.6,1))'[v{i}]")
            else:  # kata
                chain.append(f"[{i}:v]format=rgba[{layer}]")
                chain.append(
                    f"[{current}][{layer}]overlay={ox}:{oy}:{enable}[v{i}]")
            current = f"v{i}"
        chain.append(f"[{current}]format=yuv420p[vout]")
        cmd += ["-filter_complex", ";".join(chain), "-map", "[vout]"]
    cmd += ["-t", f"{duration:.2f}", "-c:v", "libx264",
            "-preset", "veryfast", "-crf", "20",
            "-an", str(dst)]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
    if result.returncode != 0 or not dst.exists():
        raise media.MediaError(
            "Video gagal dibuat. Periksa gambar dan file suaranya, "
            "lalu coba lagi.")
    return dst


def _background_music(music: dict, total_seconds: float) -> tuple[Path, dict]:
    """Generate a local procedural backing track sized to the video.

    ``music`` is {"style", "tempo", "volume", "seed"} with plain-language
    values from the UI. Returns (wav_path, meta). Rule-based synthesis,
    not AI — the UI labels it that way.
    """
    style = str(music.get("style") or "")
    if style not in musicgen.STYLES:
        raise media.MediaError(
            "Suasana musiknya tidak dikenal. Pilih salah satu suasana "
            "yang tersedia, atau pilih tanpa musik latar.")
    tempo = str(music.get("tempo") or "sedang")
    if tempo not in MUSIC_TEMPOS:
        raise media.MediaError(
            "Tempo musik harus pelan, sedang, atau cepat.")
    try:
        volume = int(music.get("volume", 25))
        seed = int(music.get("seed", 42))
    except (TypeError, ValueError):
        raise media.MediaError(
            "Volume musik harus berupa angka persen.")
    if not 0 <= volume <= MUSIC_VOLUME_MAX:
        raise media.MediaError(
            f"Volume musik latar antara 0-{MUSIC_VOLUME_MAX} persen, "
            "supaya suara utamamu tetap paling jelas.")
    bpm = round(musicgen.STYLES[style]["bpm"] * MUSIC_TEMPOS[tempo])
    bar_seconds = 4 * 60.0 / bpm
    bars = max(1, min(32, math.ceil(total_seconds / bar_seconds)))
    try:
        path, meta = musicgen.generate(style=style, bpm=bpm, bars=bars,
                                       seed=seed)
    except musicgen.MusicGenError as exc:
        raise media.MediaError(str(exc))
    meta = {**meta, "tempo": tempo, "volume_percent": volume}
    return path, meta


def short_video(images: list[Path], script: str, aspect: str = "9:16",
                title: str = "", audio: Path | None = None,
                music: dict | None = None,
                captions: list[str] | None = None,
                caption_position: str = "bawah",
                caption_size: str = "sedang",
                text_style: str = "diam") -> dict:
    """Assemble a short video from the user's own images + script.

    Returns {"path": Path, "scenes": [...], "duration_seconds": float}.
    Images cycle if there are more scenes than images. Optional user
    audio (voiceover they recorded) is looped/trimmed to fit. Optional
    ``music`` adds a locally generated procedural backing track (not AI)
    at the chosen volume, automatically ducked under the user's voice.
    Without either, the video is silent and says so in the UI.
    Optional ``captions`` is the on-screen text per scene, exactly as
    the user edited it (one entry per scene; an empty entry shows no
    caption band on that scene). Scene timing still follows the script.
    ``text_style`` is a fixed moving-text template (diam/muncul/naik/
    kata, rule-based, not AI); "diam" keeps the original static look.
    """
    if not media.ffmpeg_available():
        raise media.MediaError(
            "Bagian pengolah video belum terpasang di perangkat ini. "
            "Pasang FFmpeg (gratis) lalu coba lagi — panduan ada di README.")
    if aspect not in ASPECTS:
        raise media.MediaError("Ukuran video harus 9:16, 1:1, atau 16:9.")
    if caption_position not in CAPTION_POSITIONS:
        raise media.MediaError(
            "Posisi teks caption harus atas, tengah, atau bawah.")
    if caption_size not in CAPTION_SIZES:
        raise media.MediaError(
            "Ukuran teks caption harus kecil, sedang, atau besar.")
    if text_style not in TEXT_STYLES:
        raise media.MediaError(
            "Gaya teks caption harus diam, muncul perlahan, bergeser "
            "naik, atau sorot kata per kata.")
    if not 1 <= len(images) <= 12:
        raise media.MediaError("Pilih 1-12 gambar milikmu untuk video ini.")
    scenes = split_scenes(script)
    if not scenes:
        raise media.MediaError(
            "Naskahnya masih kosong. Tulis dulu kalimat yang mau tampil, "
            "satu kalimat per baris.")
    if captions is None:
        shown_captions = list(scenes)
    else:
        if len(captions) != len(scenes):
            raise media.MediaError(
                "Jumlah teks caption harus sama dengan jumlah adegan. "
                "Periksa lagi caption tiap adegan, lalu coba lagi.")
        shown_captions = []
        for caption in captions:
            if not isinstance(caption, str) or len(caption) > 280:
                raise media.MediaError(
                    "Teks caption tiap adegan maksimal 280 huruf.")
            shown_captions.append(caption.strip())
    width, height = ASPECTS[aspect]
    durations = [scene_seconds(s) for s in scenes]
    total = round(sum(durations), 2)
    scene_files: list[Path] = []
    list_file = settings.uploads_dir / f"{uuid.uuid4().hex}.txt"
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}.mp4"
    music_path: Path | None = None
    music_meta: dict | None = None
    try:
        if music:
            music_path, music_meta = _background_music(music, total)
        if text_style == "diam":
            for i, caption in enumerate(shown_captions):
                try:
                    scene_files.append(_scene_image(
                        images[i % len(images)], caption,
                        title if i == 0 else "", width, height,
                        caption_position, caption_size))
                except Exception:
                    raise media.MediaError(
                        "Salah satu gambar tidak bisa dibaca. Pilih gambar "
                        "JPG atau PNG milikmu, lalu coba lagi.")
            entries = []
            for path, dur in zip(scene_files, durations):
                entries.append(f"file '{path}'\nduration {dur}")
            entries.append(f"file '{scene_files[-1]}'")
        else:
            # Moving text: each scene is rendered as its own silent
            # segment (base image + animated caption layer), then the
            # segments are concatenated and the usual audio is muxed.
            entries = []
            for i, caption in enumerate(shown_captions):
                try:
                    base = _base_scene_image(
                        images[i % len(images)],
                        title if i == 0 else "", width, height)
                except Exception:
                    raise media.MediaError(
                        "Salah satu gambar tidak bisa dibaca. Pilih gambar "
                        "JPG atau PNG milikmu, lalu coba lagi.")
                scene_files.append(base)
                segment = _scene_segment(
                    base, caption, durations[i], width, height,
                    caption_position, caption_size,
                    bool(title.strip()) and i == 0, text_style,
                    scene_files)
                entries.append(f"file '{segment}'")
        list_file.write_text("\n".join(entries), encoding="utf-8")
        cmd = ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
               "-i", str(list_file)]
        fade = f"afade=t=out:st={max(total - 1.5, 0)}:d=1.5"
        if audio is not None and music_path is not None:
            # Voice stays in front: the music is lowered to the chosen
            # volume and ducked further whenever the voice is present
            # (sidechain), then mixed under it.
            gain = (music_meta["volume_percent"] / 100.0)
            cmd += ["-stream_loop", "-1", "-i", str(audio),
                    "-stream_loop", "-1", "-i", str(music_path),
                    "-filter_complex",
                    "[1:a]aresample=48000,asplit=2[main][key];"
                    f"[2:a]aresample=48000,volume={gain:.3f},{fade}[bg];"
                    "[bg][key]sidechaincompress=threshold=0.03:ratio=8:"
                    "attack=20:release=300[ducked];"
                    "[main][ducked]amix=inputs=2:duration=first:"
                    "dropout_transition=0:normalize=0,"
                    "alimiter=limit=0.95[aout]",
                    "-map", "0:v", "-map", "[aout]", "-t", str(total)]
        elif music_path is not None:
            gain = (music_meta["volume_percent"] / 100.0)
            cmd += ["-stream_loop", "-1", "-i", str(music_path),
                    "-map", "0:v", "-map", "1:a", "-t", str(total),
                    "-af", f"volume={gain:.3f},{fade}"]
        elif audio is not None:
            cmd += ["-stream_loop", "-1", "-i", str(audio),
                    "-map", "0:v", "-map", "1:a", "-t", str(total),
                    "-af", fade]
        else:
            cmd += ["-f", "lavfi", "-t", str(total),
                    "-i", "anullsrc=r=48000:cl=stereo",
                    "-map", "0:v", "-map", "1:a"]
        if text_style == "diam":
            cmd += ["-vf", "fps=30,format=yuv420p", "-c:v", "libx264",
                    "-preset", "fast"]
        else:
            # Scene segments are already encoded at the final size and
            # frame rate; copying them avoids a second full encode.
            cmd += ["-c:v", "copy"]
        cmd += ["-c:a", "aac", "-shortest", str(dst)]
        result = subprocess.run(cmd, capture_output=True, text=True,
                                timeout=900)
        if result.returncode != 0 or not dst.exists():
            dst.unlink(missing_ok=True)
            raise media.MediaError(
                "Video gagal dibuat. Periksa gambar dan file suaranya, "
                "lalu coba lagi.")
        return {"path": dst, "scenes": scenes, "captions": shown_captions,
                "caption_position": caption_position,
                "caption_size": caption_size,
                "text_style": text_style,
                "durations": durations, "duration_seconds": total,
                "aspect": aspect, "has_audio": audio is not None,
                "music": music_meta}
    finally:
        for path in scene_files:
            path.unlink(missing_ok=True)
        list_file.unlink(missing_ok=True)
        if music_path is not None:
            music_path.unlink(missing_ok=True)


def _volume_stats(path: Path) -> tuple[float | None, float | None]:
    result = subprocess.run(
        ["ffmpeg", "-i", str(path), "-af", "volumedetect",
         "-f", "null", "-"], capture_output=True, text=True, timeout=900)
    mean = re.search(r"mean_volume:\s*(-?[0-9.]+) dB", result.stderr)
    peak = re.search(r"max_volume:\s*(-?[0-9.]+) dB", result.stderr)
    return (float(mean.group(1)) if mean else None,
            float(peak.group(1)) if peak else None)


def _black_seconds(path: Path) -> float:
    result = subprocess.run(
        ["ffmpeg", "-i", str(path), "-vf", "blackdetect=d=0.5:pix_th=0.10",
         "-an", "-f", "null", "-"], capture_output=True, text=True,
        timeout=900)
    return round(sum(float(m) for m in
                     re.findall(r"black_duration:([0-9.]+)", result.stderr)), 2)


def review_media(path: Path) -> dict:
    """Plain-language quality check before publishing (rule-based, not AI).

    Mirrors the post-render self-review idea: measure the actual file —
    duration, size/aspect, sound presence and level, long silences, long
    black stretches — and report each as ok / perlu dicek with a next step.
    """
    info = media.probe(path)
    duration = info["duration_seconds"]
    video = next((s for s in info["streams"] if s["type"] == "video"), None)
    audio = next((s for s in info["streams"] if s["type"] == "audio"), None)
    checks: list[dict] = []
    # Measured numbers behind the plain-language checks, so the UI can
    # show an honest before/after comparison after a one-click repair.
    mean_volume: float | None = None
    peak_volume: float | None = None
    silent_seconds: float | None = None

    def add(name: str, status: str, detail: str, saran: str = "",
            fix: str = "") -> None:
        # ``fix`` names a real one-click repair the UI can offer for
        # this exact finding (see fix_media); empty when there is none.
        checks.append({"name": name, "status": status,
                       "detail": detail, "saran": saran, "fix": fix})

    if duration <= 0:
        add("Durasi", "warn", "Durasi tidak terbaca.",
            "File mungkin rusak — coba ekspor ulang.")
    elif duration < 3:
        add("Durasi", "warn", f"Sangat pendek ({duration:.1f} detik).",
            "Untuk video pendek, 15-60 detik biasanya lebih enak ditonton.")
    elif duration > 180:
        add("Durasi", "info", f"{duration:.0f} detik (lebih dari 3 menit).",
            "Kalau tujuannya video pendek, pertimbangkan memotongnya di Media Lab.")
    else:
        add("Durasi", "ok", f"{duration:.1f} detik.")

    if video and video.get("width") and video.get("height"):
        w, h = video["width"], video["height"]
        ratio = w / h
        label = ("vertikal 9:16 (pas untuk Shorts/Reels/TikTok)"
                 if abs(ratio - 9 / 16) < 0.03 else
                 "persegi 1:1" if abs(ratio - 1) < 0.03 else
                 "landscape 16:9 (pas untuk YouTube)"
                 if abs(ratio - 16 / 9) < 0.03 else "ukuran tidak standar")
        status = "ok" if label != "ukuran tidak standar" else "warn"
        add("Ukuran gambar", status, f"{w}×{h} — {label}.",
            "" if status == "ok" else
            "Ubah ke 9:16, 1:1, atau 16:9 lewat Media Lab supaya tidak terpotong platform.")
        black = _black_seconds(path) if duration > 0 else 0.0
        if duration and black / duration > 0.25:
            add("Gambar hitam", "warn",
                f"Sekitar {black:.0f} detik gambarnya hitam/gelap.",
                "Periksa apakah ada bagian kosong di awal/akhir, lalu potong bila perlu.")
        else:
            add("Gambar hitam", "ok", "Tidak ada bagian hitam yang panjang.")
    elif video:
        add("Ukuran gambar", "info", "Ukuran gambar tidak terbaca.")
    else:
        add("Ukuran gambar", "info", "File ini tidak punya gambar (audio saja).")

    if not audio:
        add("Suara", "warn", "Tidak ada suara sama sekali.",
            "Tambahkan musik atau suara rekamanmu, misalnya lewat alur Video Pendek atau Media Lab.")
    else:
        mean, peak = _volume_stats(path)
        mean_volume, peak_volume = mean, peak
        if mean is None:
            add("Suara", "info", "Ada suara, tapi levelnya tidak terukur.")
        elif mean < -35:
            add("Suara", "warn", f"Suara sangat pelan (rata-rata {mean:.0f} dB).",
                "Klik tombol Naikkan Volume & Buat Ulang di bawah — "
                "volumenya dirapikan ke level standar platform, di "
                "perangkat ini juga.",
                fix="naikkan-volume")
        elif peak is not None and peak > -0.5:
            add("Suara", "warn",
                f"Suara nyaris pecah di bagian terkeras ({peak:.1f} dB).",
                "Klik tombol Rapikan Volume & Buat Ulang di bawah — "
                "bagian terkerasnya diturunkan ke batas aman, di "
                "perangkat ini juga.",
                fix="rapikan-volume")
        else:
            add("Suara", "ok",
                f"Level suara wajar (rata-rata {mean:.0f} dB).")
        if duration > 0:
            segments = media.detect_silence(path)
            silent = sum(s["duration"] for s in segments)
            silent_seconds = round(silent, 2)
            # Only leading/trailing silence can be trimmed safely in
            # one click without cutting into the middle of the video.
            edge = _edge_silence(segments, duration)
            if silent / duration > 0.35:
                if edge:
                    add("Jeda hening", "warn",
                        f"Sekitar {silent:.0f} detik hening dari {duration:.0f} detik, "
                        "termasuk di awal/akhir video.",
                        "Klik tombol Potong Hening di Awal/Akhir di bawah — "
                        "bagian hening di ujungnya saja yang dibuang.",
                        fix="potong-hening")
                else:
                    add("Jeda hening", "warn",
                        f"Sekitar {silent:.0f} detik hening dari {duration:.0f} detik.",
                        "Potong jeda panjangnya, atau pakai operasi hapus jeda hening di Media Lab.")
            elif edge and edge[0] + edge[1] >= 2.0:
                add("Jeda hening", "warn",
                    f"Ada hening {edge[0] + edge[1]:.0f} detik di awal/akhir video.",
                    "Klik tombol Potong Hening di Awal/Akhir di bawah — "
                    "bagian hening di ujungnya saja yang dibuang.",
                    fix="potong-hening")
            else:
                add("Jeda hening", "ok", "Jeda hening masih wajar.")

    warn_count = sum(1 for c in checks if c["status"] == "warn")
    return {
        "method": "pemeriksaan aturan tetap (rule-based), bukan AI",
        "duration_seconds": round(duration, 2),
        "metrics": {
            "duration_seconds": round(duration, 2),
            "mean_volume_db": (round(mean_volume, 1)
                               if mean_volume is not None else None),
            "peak_volume_db": (round(peak_volume, 1)
                               if peak_volume is not None else None),
            "silent_seconds": silent_seconds,
        },
        "checks": checks,
        "summary": ("Siap posting — tidak ada yang perlu dicek."
                    if warn_count == 0 else
                    f"Ada {warn_count} hal yang sebaiknya dicek sebelum posting."),
    }


def _edge_silence(segments: list[dict],
                  duration: float) -> tuple[float, float] | None:
    """(leading, trailing) silent seconds at the file's edges, or None.

    A segment counts as edge silence only when it touches the very
    start/end and lasts at least a second, so trimming it can never
    cut into real content.
    """
    leading = trailing = 0.0
    for seg in segments:
        if seg["start"] <= 0.15 and seg["duration"] >= 1.0:
            leading = max(leading, seg["end"])
        if seg["end"] >= duration - 0.15 and seg["duration"] >= 1.0:
            trailing = max(trailing, duration - seg["start"])
    if leading == 0.0 and trailing == 0.0:
        return None
    return (round(leading, 2), round(trailing, 2))


def fix_media(path: Path, fix: str) -> Path:
    """Apply one review finding's repair locally (rule-based, not AI).

    ``naikkan-volume`` / ``rapikan-volume`` reuse the Media Lab
    loudness-normalization operation (-14 LUFS, the level short-video
    platforms target). ``potong-hening`` trims only the silent head
    and tail the review measured. Returns the new file; the original
    is left untouched.
    """
    if fix not in FIXES:
        raise media.MediaError(
            "Perbaikan itu tidak dikenal. Periksa hasilmu lagi, lalu "
            "pakai tombol perbaikan yang muncul di sana.")
    if not media.ffmpeg_available():
        raise media.MediaError(
            "Bagian pengolah video belum terpasang di perangkat ini. "
            "Pasang FFmpeg (gratis) lalu coba lagi — panduan ada di README.")
    info = media.probe(path)
    has_video = any(s["type"] == "video" for s in info["streams"])
    has_audio = any(s["type"] == "audio" for s in info["streams"])
    if not has_audio:
        raise media.MediaError(
            "File ini tidak punya suara, jadi tidak ada yang bisa "
            "diperbaiki dari sisi suara.")
    if fix in ("naikkan-volume", "rapikan-volume"):
        operation = ("normalize-loudness-video" if has_video
                     else "normalize-loudness-mp3")
        return media.convert(path, operation)
    # potong-hening: trim exactly the measured silent edges.
    duration = info["duration_seconds"]
    edge = _edge_silence(media.detect_silence(path), duration)
    if not edge:
        raise media.MediaError(
            "Tidak ditemukan hening panjang di awal/akhir file ini, "
            "jadi tidak ada yang dipotong.")
    start = max(edge[0] - 0.2, 0.0)  # keep a breath before the sound
    end = min(duration - edge[1] + 0.2, duration)
    if end - start < 1.0:
        raise media.MediaError(
            "Setelah heningnya dipotong, sisanya terlalu pendek. "
            "Periksa file aslinya dulu ya.")
    ext = ".mp4" if has_video else ".mp3"
    dst = settings.uploads_dir / f"{uuid.uuid4().hex}{ext}"
    cmd = ["ffmpeg", "-y", "-v", "error", "-ss", f"{start:.2f}",
           "-to", f"{end:.2f}", "-i", str(path)]
    if has_video:
        cmd += ["-c:v", "libx264", "-preset", "fast", "-c:a", "aac"]
    else:
        cmd += ["-vn", "-q:a", "2"]
    cmd.append(str(dst))
    result = subprocess.run(cmd, capture_output=True, text=True,
                            timeout=900)
    if result.returncode != 0 or not dst.exists():
        dst.unlink(missing_ok=True)
        raise media.MediaError(
            "Pemotongan gagal. Periksa file-nya, lalu coba lagi.")
    return dst
