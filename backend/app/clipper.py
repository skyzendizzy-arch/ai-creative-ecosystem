"""Auto-clipper suggestions from transcript + silence/scene analysis.

Transparent rule-based scorer (NOT an AI virality predictor): hook,
completeness, lexical energy, clarity, rhythm, duration, and standalone
context. Scores are editing estimates, never a promise of going viral.
All processing is local; nothing here calls a model or network service.
"""
from __future__ import annotations

import math
import re
import statistics

HOOK_PHRASES = (
    "cara", "kenapa", "mengapa", "bagaimana", "rahasia", "jangan",
    "ternyata", "kesalahan", "tips", "gratis", "penting", "pernah",
    "stop", "dengar", "lihat", "bayangkan", "jujur", "gagal", "berhasil",
    "how", "why", "secret", "mistake", "never", "free", "tips",
    "you need", "watch", "listen", "imagine", "honestly", "failed",
)
ENERGY_WORDS = {
    "banget", "sangat", "paling", "gila", "kaget", "senang", "sedih",
    "marah", "takut", "cinta", "benci", "menang", "kalah", "berani",
    "mustahil", "wow", "amazing", "crazy", "shocked", "happy", "sad",
    "angry", "afraid", "love", "hate", "win", "lose", "always", "best",
    "worst", "huge", "tiny",
}
CONTEXT_DEPENDENT_OPENINGS = (
    "dia ", "mereka ", "itu ", "ini ", "tersebut", "yang tadi",
    "seperti tadi", "lalu ", "kemudian ", "jadi dia", "jadi mereka",
    "he ", "she ", "they ", "it ", "that ", "this ", "then ",
    "as i said", "like i said",
)
SCORE_WEIGHTS = {"hook": 20.0, "completeness": 15.0, "energy": 10.0,
                 "clarity": 20.0, "rhythm": 10.0, "duration": 15.0,
                 "context": 10.0}


def _words(text: str) -> list[str]:
    return re.findall(r"[\w']+", text.lower())


def _silence_ratio(start: float, end: float, silence: list[dict]) -> float:
    total = sum(max(min(end, s["end"]) - max(start, s["start"]), 0.0)
                for s in silence)
    return total / max(end - start, 0.001)


def _clamp(value: float, maximum: float) -> float:
    return round(max(0.0, min(value, maximum)), 1)


def _score(window, silence, scenes, target):
    start, end = window[0]["start"], window[-1]["end"]
    duration = max(end - start, 0.001)
    text = " ".join(s["text"] for s in window).strip()
    words = _words(text)
    opening = window[0]["text"].strip()
    opening_lower = opening.lower()
    reasons, reason_codes = [], []

    def reason(code, text_id, value=""):
        reasons.append(text_id)
        reason_codes.append({"code": code, "value": value})

    # Only the first sentence / first ten words are the opening hook.
    # Substring matches later in a long transcript segment (for example
    # "how" in the second sentence) must not inflate the score.
    opening_sentence = re.split(r"(?<=[.!?])\s+", opening_lower, maxsplit=1)[0]
    opening_head = " ".join(_words(opening_sentence)[:10])
    hooks = sorted({
        phrase for phrase in HOOK_PHRASES
        if re.search(r"(?<![\w'])" + re.escape(phrase) + r"(?![\w'])",
                     opening_head)
    })
    hook = min(12.0, 5.0 * len(hooks))
    if hooks:
        reason("hook_words", f"Pembuka mengandung sinyal hook: {', '.join(hooks[:3])}", ", ".join(hooks[:3]))
    if "?" in opening_sentence:
        hook += 5.0
        reason("opening_question", "Dibuka dengan pertanyaan")
    if re.search(r"\d", opening_head):
        hook += 3.0
        reason("opening_number", "Pembuka menyebut angka konkret")

    endings = len(re.findall(r"[.!?](?:\s|$)", text))
    completeness = min(7.0, endings * 2.0)
    if window[-1]["text"].rstrip().endswith((".", "!", "?")):
        completeness += 6.0
        reason("complete_ending", "Berakhir di akhir kalimat")
    if 2 <= endings <= 8:
        completeness += 2.0
        reason("complete_idea", "Memuat gagasan yang relatif utuh")

    hits = sorted(set(words) & ENERGY_WORDS)
    energy = min(6.0, len(hits) * 2.0) + min(2.0, text.count("!")) + min(2.0, text.count("?") * 0.7)
    if hits:
        reason("energy_words", f"Ada kata berenergi/emosi: {', '.join(hits[:3])}", ", ".join(hits[:3]))
    # A repeated short phrase is often deliberate emphasis ("we choose
    # to go to the moon" x3). It is a transparent lexical signal only,
    # not a semantic or virality judgment.
    trigrams = [" ".join(words[i:i + 3]) for i in range(max(len(words) - 2, 0))]
    repeated = sorted({gram for gram in trigrams if trigrams.count(gram) >= 2})
    if repeated:
        energy += min(4.0, 2.0 * len(repeated))
        reason("repeated_phrase",
               f"Ada frasa penekanan yang diulang: {repeated[0]}",
               repeated[0])

    density = len(words) / duration
    if 1.6 <= density <= 3.2:
        density_score = 11.0
        reason("speech_density", f"Kepadatan ucapan pas ({density:.1f} kata/detik)", f"{density:.1f}")
    elif density > 0:
        density_score = max(0.0, 11.0 - abs(density - 2.4) * 5.0)
    else:
        density_score = 0.0
    ratio = _silence_ratio(start, end, silence)
    clarity = density_score + max(0.0, 9.0 * (1.0 - ratio * 2.5))
    if ratio < 0.08:
        reason("little_silence", "Hampir tanpa jeda hening")
    elif ratio > 0.25:
        reason("much_silence", "Perhatian: banyak jeda hening di dalam klip")

    durations = [max(s["end"] - s["start"], 0.001) for s in window]
    if len(durations) > 1:
        variation = statistics.pstdev(durations) / max(statistics.mean(durations), 0.001)
        rhythm = max(3.0, 7.0 - variation * 4.0)
    else:
        rhythm = 5.0
    gaps = [max(window[i + 1]["start"] - window[i]["end"], 0.0) for i in range(len(window) - 1)]
    if not gaps or max(gaps) <= 1.2:
        rhythm += 3.0
        reason("steady_rhythm", "Ritme ucapan relatif stabil")
    elif max(gaps) > 3.0:
        reason("uneven_rhythm", "Perhatian: ada jeda panjang antarucapan")

    duration_score = max(0.0, 15.0 * (1.0 - abs(duration - target) / max(target, 1.0)))
    reason("duration", f"Durasi {duration:.0f} detik (target ±{target:.0f})", f"{duration:.0f}/{target:.0f}")

    fragment_opening = (
        opening[:1].islower()
        or opening_lower.startswith((
            "because ", "and ", "but ", "so ", "karena ", "dan ",
            "tetapi ", "tapi ", "jadi ", "expenses ")))
    if opening_lower.startswith(CONTEXT_DEPENDENT_OPENINGS) or fragment_opening:
        context = 2.0
        reason("context_dependent", "Perhatian: pembuka mungkin bergantung pada konteks sebelumnya")
    else:
        context = 7.0
        reason("standalone", "Pembuka cukup bisa dipahami sendiri")
    if any(abs(s["time"] - start) <= 1.0 or abs(s["time"] - end) <= 1.0 for s in scenes):
        context += 3.0
        reason("scene_boundary", "Batas klip sejajar pergantian adegan")

    breakdown = {
        "hook": _clamp(hook, 20), "completeness": _clamp(completeness, 15),
        "energy": _clamp(energy, 10), "clarity": _clamp(clarity, 20),
        "rhythm": _clamp(rhythm, 10), "duration": _clamp(duration_score, 15),
        "context": _clamp(context, 10),
    }
    return round(min(sum(breakdown.values()), 100.0), 1), reasons, reason_codes, breakdown


def _choose(candidates, count):
    candidates.sort(key=lambda c: c["score"], reverse=True)
    chosen = []
    for cand in candidates:
        if any(cand["start"] < c["end"] and c["start"] < cand["end"] for c in chosen):
            continue
        chosen.append(cand)
        if len(chosen) >= max(count, 1):
            break
    for rank, cand in enumerate(chosen, 1):
        cand["rank"] = rank
    return chosen


def suggest_clips(segments, silence=None, scenes=None, min_seconds=15.0,
                  max_seconds=60.0, target_seconds=40.0, count=5):
    """Rank non-overlapping candidates from transcript segments."""
    silence, scenes = silence or [], scenes or []
    segs = [s for s in segments if s.get("text", "").strip() and s["end"] > s["start"]]
    if not segs:
        return []
    min_seconds = min(min_seconds, segs[-1]["end"] - segs[0]["start"])
    candidates = []
    for i in range(len(segs)):
        for j in range(i, len(segs)):
            duration = segs[j]["end"] - segs[i]["start"]
            if duration > max_seconds and j > i:
                break
            if duration >= min_seconds:
                window = segs[i:j + 1]
                score, reasons, codes, breakdown = _score(window, silence, scenes, target_seconds)
                candidates.append({
                    "start": round(max(segs[i]["start"] - 0.2, 0.0), 3),
                    "end": round(segs[j]["end"] + 0.2, 3),
                    "duration": round(duration, 2), "score": score,
                    "score_breakdown": breakdown, "score_weights": SCORE_WEIGHTS,
                    "reasons": reasons, "reason_codes": codes,
                    "title": _title(window[0]["text"]),
                    "transcript": " ".join(s["text"] for s in window).strip(),
                    "method": "transcript-rule-based",
                })
    return _choose(candidates, count)


def _time_label(seconds):
    seconds = max(int(round(seconds)), 0)
    return f"{seconds // 60:02d}:{seconds % 60:02d}"


def suggest_clips_without_transcript(duration_seconds, silence=None, scenes=None,
                                     min_seconds=15.0, max_seconds=60.0,
                                     target_seconds=40.0, count=5):
    """Timing-only fallback; never invents transcript/title/hook claims."""
    duration_seconds = max(float(duration_seconds or 0), 0.0)
    if duration_seconds <= 0 or not math.isfinite(duration_seconds):
        return []
    silence, scenes = silence or [], scenes or []
    min_seconds = min(min_seconds, duration_seconds)
    max_seconds = min(max_seconds, duration_seconds)
    lengths = sorted({min_seconds, min(target_seconds, max_seconds), max_seconds})
    starts, cursor = {0.0}, 0.0
    step = max(5.0, min_seconds / 2)
    while cursor < duration_seconds:
        starts.add(round(cursor, 3)); cursor += step
    starts.update(round(max(float(s.get("time", 0)), 0.0), 3) for s in scenes)
    starts.update(round(max(float(s.get("end", 0)), 0.0), 3) for s in silence)
    candidates = []
    for start in sorted(starts):
        for length in lengths:
            end = min(start + length, duration_seconds)
            actual = end - start
            if actual < min_seconds:
                continue
            ratio = _silence_ratio(start, end, silence)
            aligned = any(abs(float(s.get("time", -99)) - start) <= 1.0 or
                          abs(float(s.get("time", -99)) - end) <= 1.0 for s in scenes)
            breakdown = {
                "hook": 0.0, "completeness": 0.0, "energy": 0.0,
                "clarity": _clamp(20.0 * (1.0 - ratio * 1.8), 20),
                "rhythm": _clamp(10.0 * (1.0 - ratio), 10),
                "duration": _clamp(15.0 * (1.0 - abs(actual - target_seconds) / max(target_seconds, 1.0)), 15),
                "context": 6.0 if aligned else 3.0,
            }
            reasons = ["Transkrip belum tersedia, jadi isi ucapan belum dinilai",
                       f"Durasi {actual:.0f} detik (target ±{target_seconds:.0f})"]
            codes = [{"code": "no_transcript", "value": ""},
                     {"code": "duration", "value": f"{actual:.0f}/{target_seconds:.0f}"}]
            if ratio < 0.15:
                reasons.append("Sebagian besar rentang berisi suara")
                codes.append({"code": "speech_present", "value": ""})
            elif ratio > 0.4:
                reasons.append("Perhatian: banyak jeda hening di dalam klip")
                codes.append({"code": "much_silence", "value": ""})
            if aligned:
                reasons.append("Batas klip sejajar pergantian adegan")
                codes.append({"code": "scene_boundary", "value": ""})
            candidates.append({
                "start": round(start, 3), "end": round(end, 3),
                "duration": round(actual, 2), "score": round(sum(breakdown.values()), 1),
                "score_breakdown": breakdown, "score_weights": SCORE_WEIGHTS,
                "reasons": reasons, "reason_codes": codes,
                "title": f"Bagian {_time_label(start)}–{_time_label(end)}",
                "transcript": "", "method": "timing-rule-based-no-transcript",
            })
    return _choose(candidates, count)


def _title(opening, limit=80):
    title = " ".join(opening.split()).strip()
    if len(title) > limit:
        title = title[:limit].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    return title


def clip_srt(segments, start, end):
    """Caption cues for one clip, split into short readable phrases.

    Word timestamps are used when present so a long Whisper segment does
    not become one giant subtitle block and words outside the selected
    range are not shown. Without word timestamps, text is split into
    short chunks and timed proportionally inside its segment.
    """
    from .transcription import to_srt

    cues: list[dict] = []

    def add_cue(cue_start: float, cue_end: float, text: str) -> None:
        text = " ".join(str(text).split()).strip()
        cue_start = max(cue_start, start)
        cue_end = min(cue_end, end)
        if text and cue_end - cue_start >= 0.25:
            cues.append({
                "start": round(cue_start - start, 3),
                "end": round(cue_end - start, 3),
                "text": text,
            })

    for segment in segments:
        if segment["end"] <= start or segment["start"] >= end:
            continue
        words = [
            word for word in segment.get("words", [])
            if str(word.get("word", "")).strip()
            and float(word.get("end", 0)) > start
            and float(word.get("start", 0)) < end
        ]
        if words:
            chunk: list[dict] = []
            chunk_chars = 0
            for word in words:
                text = str(word["word"]).strip()
                if chunk and (len(chunk) >= 7 or chunk_chars + len(text) + 1 > 42):
                    add_cue(float(chunk[0]["start"]), float(chunk[-1]["end"]),
                            " ".join(str(w["word"]).strip() for w in chunk))
                    chunk, chunk_chars = [], 0
                chunk.append(word)
                chunk_chars += len(text) + 1
                if text.endswith((".", "!", "?", ";", ":")) and len(chunk) >= 3:
                    add_cue(float(chunk[0]["start"]), float(chunk[-1]["end"]),
                            " ".join(str(w["word"]).strip() for w in chunk))
                    chunk, chunk_chars = [], 0
            if chunk:
                add_cue(float(chunk[0]["start"]), float(chunk[-1]["end"]),
                        " ".join(str(w["word"]).strip() for w in chunk))
            continue

        text = " ".join(str(segment.get("text", "")).split()).strip()
        if not text:
            continue
        tokens = text.split()
        chunks: list[str] = []
        current: list[str] = []
        for token in tokens:
            if current and (len(current) >= 7
                            or len(" ".join(current + [token])) > 42):
                chunks.append(" ".join(current))
                current = []
            current.append(token)
        if current:
            chunks.append(" ".join(current))
        seg_start = max(float(segment["start"]), start)
        seg_end = min(float(segment["end"]), end)
        span = max(seg_end - seg_start, 0.001)
        total_chars = max(sum(len(chunk) for chunk in chunks), 1)
        cursor = seg_start
        for index, chunk in enumerate(chunks):
            cue_end = (seg_end if index == len(chunks) - 1
                       else cursor + span * len(chunk) / total_chars)
            add_cue(cursor, cue_end, chunk)
            cursor = cue_end

    cues.sort(key=lambda cue: cue["start"])
    return to_srt({"segments": cues})
