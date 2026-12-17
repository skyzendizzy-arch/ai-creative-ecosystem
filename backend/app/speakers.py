"""Lightweight speaker labelling heuristic (NOT neural diarization).

Whisper gives timed segments; each segment's median pitch (F0 via
autocorrelation) and energy are estimated from the PCM audio, then
segments are clustered into up to N speakers by pitch. This works when
speakers have clearly different voices (e.g. adult male vs female) and
is labelled honestly as an estimate. Same-voice speakers will merge.
"""
from __future__ import annotations

import array
import math
import subprocess
from pathlib import Path

from .media import MediaError, ffmpeg_available

SAMPLE_RATE = 16000


def _decode_pcm(path: Path) -> array.array:
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1",
         "-ar", str(SAMPLE_RATE), "-f", "s16le", "-"],
        capture_output=True, timeout=300)
    if proc.returncode != 0 or not proc.stdout:
        raise MediaError("Audio tidak bisa dibaca untuk label pembicara.")
    samples = array.array("h")
    samples.frombytes(proc.stdout[: len(proc.stdout) // 2 * 2])
    return samples


def _median_pitch(samples: array.array, start: float, end: float) -> float | None:
    """Median F0 (Hz) over 40 ms windows via autocorrelation, 70-400 Hz."""
    lo, hi = int(start * SAMPLE_RATE), int(end * SAMPLE_RATE)
    window = int(0.04 * SAMPLE_RATE)
    min_lag, max_lag = SAMPLE_RATE // 400, SAMPLE_RATE // 70
    pitches = []
    pos = lo
    while pos + window < min(hi, len(samples)):
        chunk = samples[pos:pos + window]
        energy = sum(s * s for s in chunk) / window
        if energy > 200_000:  # voiced-ish frames only
            best_lag, best = None, 0.0
            for lag in range(min_lag, max_lag):
                corr = sum(chunk[i] * chunk[i + lag]
                           for i in range(window - lag)) / (window - lag)
                if corr > best:
                    best, best_lag = corr, lag
            # Octave correction: if double the lag correlates almost as
            # well, the true period is the longer one.
            if best_lag and best_lag * 2 < max_lag:
                lag2 = best_lag * 2
                corr2 = sum(chunk[i] * chunk[i + lag2]
                            for i in range(window - lag2)) / (window - lag2)
                if corr2 > 0.8 * best:
                    best_lag = lag2
            if best_lag and best > 0.35 * energy:
                pitches.append(SAMPLE_RATE / best_lag)
        pos += window
    if not pitches:
        return None
    pitches.sort()
    return pitches[len(pitches) // 2]


def label_speakers(path: Path, segments: list[dict],
                   max_speakers: int = 2) -> list[dict]:
    samples = _decode_pcm(path)
    enriched = []
    for seg in segments:
        pitch = _median_pitch(samples, seg["start"], seg["end"])
        enriched.append({**seg, "pitch_hz": round(pitch, 1) if pitch else None})
    known = sorted(s["pitch_hz"] for s in enriched if s["pitch_hz"])
    if not known or max_speakers < 2:
        for seg in enriched:
            seg["speaker"] = "Pembicara 1"
        return enriched
    # Split at the largest pitch gap if it is meaningful (>25% ratio).
    gaps = [(known[i + 1] / known[i], (known[i] + known[i + 1]) / 2)
            for i in range(len(known) - 1)]
    ratio, threshold = max(gaps) if gaps else (1.0, known[0])
    if ratio < 1.25:
        for seg in enriched:
            seg["speaker"] = "Pembicara 1"
        return enriched
    last = "Pembicara 1"
    for seg in enriched:
        if seg["pitch_hz"]:
            last = "Pembicara 1" if seg["pitch_hz"] <= threshold else "Pembicara 2"
        seg["speaker"] = last
    return enriched
