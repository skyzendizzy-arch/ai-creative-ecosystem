"""Local BPM (tempo) estimation with zero extra dependencies.

FFmpeg decodes audio to mono PCM; onset strength is the positive energy
difference between short frames; tempo is the autocorrelation peak of the
onset envelope in the 40-200 BPM range. This is a classical DSP estimate
(labelled as such), not a trained beat tracker: steady-tempo music works
well, rubato/ambient material may not have a meaningful BPM.
"""
from __future__ import annotations

import array
import math
import subprocess
from pathlib import Path

from .media import MediaError, ffmpeg_available

SAMPLE_RATE = 22050
HOP = 512  # ~23 ms per frame


def _decode_pcm(path: Path) -> array.array:
    if not ffmpeg_available():
        raise MediaError("FFmpeg tidak ditemukan. Pasang FFmpeg untuk fitur media.")
    cmd = ["ffmpeg", "-v", "error", "-i", str(path),
           "-ac", "1", "-ar", str(SAMPLE_RATE), "-f", "s16le", "-"]
    proc = subprocess.run(cmd, capture_output=True, timeout=300)
    if proc.returncode != 0 or not proc.stdout:
        raise MediaError("Audio tidak bisa dibaca untuk analisis BPM.")
    samples = array.array("h")
    samples.frombytes(proc.stdout[: len(proc.stdout) // 2 * 2])
    return samples


def estimate_bpm(path: Path) -> dict:
    samples = _decode_pcm(path)
    frames = len(samples) // HOP
    if frames < 200:  # < ~4.6 s
        raise MediaError("Audio terlalu pendek untuk estimasi BPM (minimal ~5 detik).")
    energy = []
    for f in range(frames):
        chunk = samples[f * HOP:(f + 1) * HOP]
        energy.append(math.sqrt(sum(s * s for s in chunk) / HOP))
    onset = [0.0] + [max(0.0, energy[i] - energy[i - 1]) for i in range(1, frames)]
    mean = sum(onset) / frames
    onset = [o - mean for o in onset]
    fps = SAMPLE_RATE / HOP
    min_lag = int(fps * 60 / 200)
    max_lag = int(fps * 60 / 40)
    best_lag, best_score = None, -1.0
    scores = {}
    for lag in range(min_lag, min(max_lag, frames // 2)):
        score = sum(onset[i] * onset[i + lag] for i in range(frames - lag))
        score /= (frames - lag)
        # Harmonic sum: a true beat also correlates at double the lag, so
        # credit the fundamental; plus a mild prior favouring 90-150 BPM
        # (how creators count) to avoid half/double-time errors.
        lag_bpm = 60 * fps / lag
        prior = math.exp(-0.5 * (math.log2(lag_bpm / 120) / 0.9) ** 2)
        scores[lag] = score * (0.35 + 0.65 * prior) * (min_lag / lag) ** 0.25
        if score > best_score:
            best_lag, best_score = lag, score
    # Harmonic-sum re-ranking: fundamental lag gets credit for correlation
    # at 2x/3x its period, which fixes half-time (60 vs 120) errors.
    adjusted = {lag: s + 0.6 * scores.get(lag * 2, 0) + 0.3 * scores.get(lag * 3, 0)
                for lag, s in scores.items()}
    best_lag = max(adjusted, key=adjusted.get)
    best_score = adjusted[best_lag]
    scores = adjusted
    # Parabolic interpolation for sub-frame lag precision.
    y0, y1, y2 = scores.get(best_lag - 1, 0), scores[best_lag], scores.get(best_lag + 1, 0)
    denom = (y0 - 2 * y1 + y2)
    offset = 0.5 * (y0 - y2) / denom if denom else 0.0
    bpm = 60 * fps / (best_lag + max(-1.0, min(1.0, offset)))
    # Octave correction: prefer the 70-180 range when a double/half lag is
    # nearly as strong, which matches how creators usually count tempo.
    for factor in (2, 0.5):
        alt_lag = int(best_lag * factor)
        if alt_lag in scores and scores[alt_lag] > 0.85 * best_score:
            alt_bpm = 60 * fps / alt_lag
            if 70 <= alt_bpm <= 180 and not (70 <= bpm <= 180):
                best_lag, bpm = alt_lag, alt_bpm
    ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)[:5]
    candidates = []
    for lag, score in ranked:
        cand = round(60 * fps / lag, 1)
        if all(abs(cand - c["bpm"]) > 3 for c in candidates):
            candidates.append({"bpm": cand,
                               "confidence": round(score / best_score, 3)
                               if best_score else 0})
    return {"bpm": round(bpm, 1), "candidates": candidates[:3],
            "method": "estimasi DSP klasik (autokorelasi onset), bukan AI",
            "duration_seconds": round(len(samples) / SAMPLE_RATE, 2)}
