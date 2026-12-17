"""Auto-clipper suggestions from transcript + silence/scene analysis.

This is a transparent, rule-based scorer (NOT an AI "virality predictor"):
it ranks candidate windows of transcript segments by signals a human editor
would look for — a strong opening line, steady speech density, little dead
air, a clean ending, and boundaries that line up with scene changes.
Every suggestion carries its reasons so the user can judge for themselves.
All processing is local; nothing here calls a model or a network service.
"""
from __future__ import annotations

import re

# Opening-line signals (Indonesian + English). Presence in the first segment
# suggests a hook; absence is not penalised heavily.
HOOK_PHRASES = (
    "cara", "kenapa", "bagaimana", "rahasia", "jangan", "ternyata",
    "kesalahan", "tips", "gratis", "penting", "pernah", "stop",
    "how", "why", "secret", "mistake", "never", "free", "tips",
    "you need", "watch", "listen",
)


def _words(text: str) -> list[str]:
    return re.findall(r"[\w']+", text.lower())


def _silence_ratio(start: float, end: float, silence: list[dict]) -> float:
    total = 0.0
    for seg in silence:
        overlap = min(end, seg["end"]) - max(start, seg["start"])
        if overlap > 0:
            total += overlap
    return total / max(end - start, 0.001)


def _score(window: list[dict], silence: list[dict], scenes: list[dict],
           target: float) -> tuple[float, list[str]]:
    start, end = window[0]["start"], window[-1]["end"]
    duration = max(end - start, 0.001)
    text = " ".join(s["text"] for s in window).strip()
    words = _words(text)
    reasons: list[str] = []
    score = 0.0

    # Opening hook (first segment only).
    opening = window[0]["text"].lower()
    hooks = [p for p in HOOK_PHRASES if p in opening]
    if hooks:
        score += min(18.0, 6.0 * len(hooks))
        reasons.append(f"Pembuka mengandung sinyal hook: {', '.join(sorted(set(hooks))[:3])}")
    if "?" in window[0]["text"]:
        score += 8.0
        reasons.append("Dibuka dengan pertanyaan")
    if re.search(r"\d", window[0]["text"]):
        score += 6.0
        reasons.append("Pembuka menyebut angka konkret")

    # Speech density: ~2-3 words/second is a comfortable speaking pace.
    density = len(words) / duration
    if 1.6 <= density <= 3.2:
        score += 20.0
        reasons.append(f"Kepadatan ucapan pas ({density:.1f} kata/detik)")
    elif density > 0:
        score += max(0.0, 20.0 - abs(density - 2.4) * 8.0)

    # Dead air inside the clip.
    ratio = _silence_ratio(start, end, silence)
    score += max(0.0, 18.0 * (1.0 - ratio * 2.5))
    if ratio < 0.08:
        reasons.append("Hampir tanpa jeda hening")
    elif ratio > 0.25:
        reasons.append("Perhatian: banyak jeda hening di dalam klip")

    # Clean ending on sentence punctuation.
    if window[-1]["text"].rstrip().endswith((".", "!", "?")):
        score += 10.0
        reasons.append("Berakhir di akhir kalimat")

    # Duration close to the target length.
    score += max(0.0, 16.0 * (1.0 - abs(duration - target) / max(target, 1.0)))
    reasons.append(f"Durasi {duration:.0f} detik (target ±{target:.0f})")

    # Boundaries aligned with scene changes cut more cleanly.
    for scene in scenes:
        if abs(scene["time"] - start) <= 1.0 or abs(scene["time"] - end) <= 1.0:
            score += 8.0
            reasons.append("Batas klip sejajar pergantian adegan")
            break

    return round(min(score, 100.0), 1), reasons


def suggest_clips(segments: list[dict], silence: list[dict] | None = None,
                  scenes: list[dict] | None = None,
                  min_seconds: float = 15.0, max_seconds: float = 60.0,
                  target_seconds: float = 40.0, count: int = 5) -> list[dict]:
    """Rank non-overlapping clip candidates from transcript segments.

    Segments are dicts with start/end/text (the transcription result shape).
    Returns suggestions sorted by score, each with start/end, an extractive
    title (the opening line, never invented), the transcript excerpt, the
    score, and human-readable reasons.
    """
    silence = silence or []
    scenes = scenes or []
    segs = [s for s in segments if s.get("text", "").strip() and s["end"] > s["start"]]
    if not segs:
        return []
    # A short video should still yield a suggestion.
    total = segs[-1]["end"] - segs[0]["start"]
    min_seconds = min(min_seconds, total)

    candidates: list[dict] = []
    for i in range(len(segs)):
        for j in range(i, len(segs)):
            duration = segs[j]["end"] - segs[i]["start"]
            if duration > max_seconds and j > i:
                break
            if duration >= min_seconds:
                window = segs[i:j + 1]
                score, reasons = _score(window, silence, scenes, target_seconds)
                candidates.append({
                    "start": round(max(segs[i]["start"] - 0.2, 0.0), 3),
                    "end": round(segs[j]["end"] + 0.2, 3),
                    "duration": round(duration, 2),
                    "score": score,
                    "reasons": reasons,
                    "title": _title(window[0]["text"]),
                    "transcript": " ".join(s["text"] for s in window).strip(),
                })

    candidates.sort(key=lambda c: c["score"], reverse=True)
    chosen: list[dict] = []
    for cand in candidates:
        if any(cand["start"] < c["end"] and c["start"] < cand["end"] for c in chosen):
            continue
        chosen.append(cand)
        if len(chosen) >= max(count, 1):
            break
    for rank, cand in enumerate(chosen, 1):
        cand["rank"] = rank
    return chosen


def _title(opening: str, limit: int = 80) -> str:
    """Extractive title: the opening line itself, trimmed — never invented."""
    title = " ".join(opening.split()).strip()
    if len(title) > limit:
        title = title[:limit].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    return title


def clip_srt(segments: list[dict], start: float, end: float) -> str:
    """Subtitle for one clip: segments inside [start, end], times re-based."""
    from .transcription import to_srt

    inside = [{"start": round(max(s["start"], start) - start, 3),
               "end": round(min(s["end"], end) - start, 3),
               "text": s["text"]}
              for s in segments
              if s["end"] > start and s["start"] < end and s.get("text", "").strip()]
    return to_srt({"segments": inside})
