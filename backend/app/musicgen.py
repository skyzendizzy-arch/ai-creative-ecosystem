"""Local procedural music generation (rule-based synthesis, NOT an AI model).

Honest-labelling note (project principle): this module composes a backing
track from music-theory rules — chord progressions, a seeded pentatonic
melody, synthesized bass/pad/arpeggio and drum sounds — using only the
Python standard library. It is not a neural audio model and is never
labelled as one. A neural option (e.g. MusicGen) stays documented in
docs/MODEL_EVALUATION.md until its licence and RAM cost are verified.

Everything runs on-device, costs Rp0, needs no download, and the same
seed always produces the same track, so creators can reproduce a result.
"""
from __future__ import annotations

import math
import random
import struct
import tempfile
import wave
from pathlib import Path

SAMPLE_RATE = 44100

# style -> default bpm, chord progression (root offset in semitones from the
# tonic + chord quality), drum pattern density, melody density
STYLES = {
    "pop": {
        "label": "Pop ceria (I–V–vi–IV)",
        "bpm": 112,
        "progression": [(0, "major"), (7, "major"), (9, "minor"), (5, "major")],
        "drums": "full",
        "melody_density": 0.75,
    },
    "lofi": {
        "label": "Lo-fi santai (ii–V–I–vi)",
        "bpm": 76,
        "progression": [(2, "minor7"), (7, "dom7"), (0, "major7"), (9, "minor7")],
        "drums": "soft",
        "melody_density": 0.45,
    },
    "cinematic": {
        "label": "Sinematik (i–VI–III–VII)",
        "bpm": 84,
        "progression": [(0, "minor"), (8, "major"), (3, "major"), (10, "major")],
        "drums": "sparse",
        "melody_density": 0.35,
    },
    "energetic": {
        "label": "Enerjik (I–IV–V–IV)",
        "bpm": 132,
        "progression": [(0, "major"), (5, "major"), (7, "major"), (5, "major")],
        "drums": "full",
        "melody_density": 0.85,
    },
}

KEYS = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6,
        "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}

CHORD_TONES = {
    "major": [0, 4, 7],
    "minor": [0, 3, 7],
    "major7": [0, 4, 7, 11],
    "minor7": [0, 3, 7, 10],
    "dom7": [0, 4, 7, 10],
}

PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16]


class MusicGenError(ValueError):
    pass


def _freq(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def _add_tone(buf: list[float], start: int, dur_s: float, midi: float,
              amp: float, harmonics: tuple[float, ...], attack: float = 0.01,
              decay_tau: float | None = None) -> None:
    """Add a harmonic tone with a simple attack/decay envelope into buf."""
    n = int(dur_s * SAMPLE_RATE)
    f = _freq(midi)
    for i in range(n):
        idx = start + i
        if idx >= len(buf):
            break
        t = i / SAMPLE_RATE
        env = min(1.0, t / attack) if attack > 0 else 1.0
        if decay_tau:
            env *= math.exp(-t / decay_tau)
        else:  # gentle release in the last 15% so notes do not click
            remaining = dur_s - t
            if remaining < dur_s * 0.15:
                env *= max(0.0, remaining / (dur_s * 0.15))
        sample = 0.0
        for h, h_amp in enumerate(harmonics, start=1):
            sample += h_amp * math.sin(2 * math.pi * f * h * t)
        buf[idx] += amp * env * sample


def _add_kick(buf: list[float], start: int, amp: float) -> None:
    n = int(0.22 * SAMPLE_RATE)
    phase = 0.0
    for i in range(n):
        idx = start + i
        if idx >= len(buf):
            break
        t = i / SAMPLE_RATE
        f = 120.0 * math.exp(-t * 18) + 42.0  # pitch drop
        phase += 2 * math.pi * f / SAMPLE_RATE
        buf[idx] += amp * math.exp(-t * 14) * math.sin(phase)


def _add_noise_hit(buf: list[float], start: int, dur_s: float, amp: float,
                   rng: random.Random, highpass: bool) -> None:
    n = int(dur_s * SAMPLE_RATE)
    prev = 0.0
    for i in range(n):
        idx = start + i
        if idx >= len(buf):
            break
        t = i / SAMPLE_RATE
        white = rng.uniform(-1.0, 1.0)
        value = white - prev if highpass else white  # crude brightness
        prev = white
        buf[idx] += amp * math.exp(-t / (dur_s / 3)) * value


def describe(style: str, key: str, bpm: int, bars: int, seed: int) -> dict:
    cfg = STYLES[style]
    seconds = bars * 4 * 60.0 / bpm
    return {
        "style": style,
        "style_label": cfg["label"],
        "key": key,
        "bpm": bpm,
        "bars": bars,
        "seed": seed,
        "duration_seconds": round(seconds, 2),
        "method": "sintesis prosedural lokal (rule-based, bukan model AI)",
        "note": ("Backing track dibuat dari aturan teori musik di perangkat "
                 "Anda — tanpa unduhan model, tanpa biaya. Seed yang sama "
                 "menghasilkan trek yang sama."),
    }


def generate(style: str = "pop", key: str = "C", bpm: int | None = None,
             bars: int = 8, seed: int = 42) -> tuple[Path, dict]:
    """Render a stereo WAV backing track; returns (path, metadata)."""
    if style not in STYLES:
        raise MusicGenError(
            f"Gaya tidak dikenal: {style}. Pilihan: {', '.join(STYLES)}.")
    if key not in KEYS:
        raise MusicGenError(
            f"Nada dasar tidak dikenal: {key}. Pilihan: {', '.join(KEYS)}.")
    cfg = STYLES[style]
    bpm = int(bpm) if bpm else cfg["bpm"]
    if not 40 <= bpm <= 180:
        raise MusicGenError("BPM harus antara 40 dan 180.")
    bars = int(bars)
    if not 1 <= bars <= 32:
        raise MusicGenError("Jumlah bar harus antara 1 dan 32.")
    seed = int(seed)

    rng = random.Random(seed)
    beat_s = 60.0 / bpm
    total_s = bars * 4 * beat_s
    n = int(total_s * SAMPLE_RATE)
    left = [0.0] * n
    right = [0.0] * n
    tonic_midi = 60 + KEYS[key]  # middle C area
    progression = cfg["progression"]

    def at(beat: float) -> int:
        return int(beat * beat_s * SAMPLE_RATE)

    for bar in range(bars):
        offset, quality = progression[bar % len(progression)]
        chord_root = tonic_midi + offset
        tones = [chord_root + t for t in CHORD_TONES[quality]]
        bar_beat = bar * 4

        # Pad: whole-bar chord, slightly detuned L/R for width.
        for tone in tones:
            _add_tone(left, at(bar_beat), 4 * beat_s, tone, 0.055,
                      (1.0, 0.35, 0.12), attack=0.25)
            _add_tone(right, at(bar_beat), 4 * beat_s, tone + 0.04, 0.055,
                      (1.0, 0.35, 0.12), attack=0.25)

        # Bass: root on beats 1 & 3, fifth on beat 4 (octave below pad).
        for beat, semis in ((0, 0), (2, 0), (3, 7)):
            for buf in (left, right):
                _add_tone(buf, at(bar_beat + beat), beat_s * 0.95,
                          chord_root - 12 + semis, 0.20, (1.0, 0.25),
                          attack=0.005, decay_tau=beat_s * 0.55)

        # Arpeggio: eighth notes cycling chord tones, alternating pan.
        for step in range(8):
            tone = tones[step % len(tones)] + 12
            buf = left if step % 2 == 0 else right
            _add_tone(buf, at(bar_beat + step * 0.5), beat_s * 0.5, tone,
                      0.075, (1.0, 0.4, 0.15), attack=0.004,
                      decay_tau=beat_s * 0.30)

        # Melody: seeded pentatonic walk on quarter/eighth grid.
        degree = rng.randrange(len(PENTATONIC))
        for step in range(8):
            if rng.random() > cfg["melody_density"]:
                continue
            degree = max(0, min(len(PENTATONIC) - 1,
                                degree + rng.choice((-2, -1, -1, 0, 1, 1, 2))))
            note = tonic_midi + 12 + PENTATONIC[degree]
            length = beat_s * (1.0 if rng.random() < 0.3 else 0.5)
            for buf, gain in ((left, 0.11), (right, 0.10)):
                _add_tone(buf, at(bar_beat + step * 0.5), length, note,
                          gain, (1.0, 0.5, 0.2, 0.08), attack=0.008,
                          decay_tau=length * 0.8)

        # Drums.
        drums = cfg["drums"]
        if drums in ("full", "soft"):
            kick_amp = 0.55 if drums == "full" else 0.38
            snare_amp = 0.30 if drums == "full" else 0.16
            hat_amp = 0.16 if drums == "full" else 0.08
            for beat in (0, 2):
                for buf in (left, right):
                    _add_kick(buf, at(bar_beat + beat), kick_amp)
            for beat in (1, 3):
                for buf in (left, right):
                    _add_noise_hit(buf, at(bar_beat + beat), 0.16,
                                   snare_amp, rng, highpass=False)
                    _add_tone(buf, at(bar_beat + beat), 0.10, 62, 0.10,
                              (1.0,), attack=0.002, decay_tau=0.04)
            for step in range(8):
                buf = left if step % 2 == 0 else right
                _add_noise_hit(buf, at(bar_beat + step * 0.5), 0.05,
                               hat_amp, rng, highpass=True)
        elif drums == "sparse":  # cinematic: low pulse on beat 1 only
            for buf in (left, right):
                _add_kick(buf, at(bar_beat), 0.42)

    # Normalize to -1 dBFS peak and apply a short overall fade-out.
    peak = max(1e-9, max(max(abs(v) for v in left), max(abs(v) for v in right)))
    gain = 0.89 / peak
    fade_n = min(n, int(0.4 * SAMPLE_RATE))

    fd, tmp_name = tempfile.mkstemp(prefix="ace-music-", suffix=".wav")
    path = Path(tmp_name)
    try:
        with wave.open(tmp_name, "wb") as wav:
            wav.setnchannels(2)
            wav.setsampwidth(2)
            wav.setframerate(SAMPLE_RATE)
            frames = bytearray()
            for i in range(n):
                fade = (n - i) / fade_n if i > n - fade_n else 1.0
                for buf in (left, right):
                    value = max(-1.0, min(1.0, buf[i] * gain * fade))
                    frames += struct.pack("<h", int(value * 32767))
            wav.writeframes(bytes(frames))
    finally:
        import os
        os.close(fd)

    return path, describe(style, key, bpm, bars, seed)
