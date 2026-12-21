"""URL Clipper: SSRF guards, direct-media limits, owner isolation."""
import io
import os
import sys
import tempfile
from pathlib import Path

import pytest

os.environ.setdefault("ACE_DATA_DIR", tempfile.mkdtemp(prefix="ace-url-clip-"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import db, media, transcription, url_clipper  # noqa: E402
from app.clipper import clip_srt, suggest_clips, suggest_clips_without_transcript  # noqa: E402


class FakeSocket:
    def __init__(self, payload: bytes):
        self.payload = io.BytesIO(payload)
        self.sent = b""
        self.timeout = None

    def settimeout(self, timeout):
        self.timeout = timeout

    def sendall(self, data):
        self.sent += data

    def makefile(self, mode, buffering=None):
        return self.payload

    def close(self):
        pass


def public_resolver(host, port, type=None):
    return [(2, 1, 6, "", ("93.184.216.34", port))]


def response_bytes(body=b"video-bytes", content_type="video/mp4",
                   status="200 OK", extra_headers=""):
    return (
        f"HTTP/1.1 {status}\r\nContent-Type: {content_type}\r\n"
        f"Content-Length: {len(body)}\r\n{extra_headers}"
        "Connection: close\r\n\r\n"
    ).encode() + body


def test_platform_and_unsafe_url_shapes_are_rejected():
    cases = [
        "https://www.youtube.com/watch?v=abc",
        "https://www.tiktok.com/@user/video/123",
        "https://user:pass@example.com/video.mp4",
        "http://localhost/video.mp4",
        "https://example.com:8443/video.mp4",
        "https://example.com/watch",
        "file:///tmp/video.mp4",
    ]
    for url in cases:
        with pytest.raises(url_clipper.UrlClipperError):
            url_clipper.validate_direct_video_url(url)


def test_dns_private_and_metadata_addresses_are_rejected():
    def private_resolver(host, port, type=None):
        return [(2, 1, 6, "", ("169.254.169.254", port))]

    with pytest.raises(url_clipper.UrlClipperError) as exc:
        url_clipper.resolve_public_ips(
            "metadata.example", 443, resolver=private_resolver)
    assert exc.value.code == "blocked_address"

    def mixed_resolver(host, port, type=None):
        return [
            (2, 1, 6, "", ("93.184.216.34", port)),
            (2, 1, 6, "", ("10.0.0.5", port)),
        ]

    with pytest.raises(url_clipper.UrlClipperError):
        url_clipper.resolve_public_ips(
            "mixed.example", 443, resolver=mixed_resolver)


def test_download_connects_to_validated_ip_and_checks_content(tmp_path):
    seen = {}

    def connector(ip, port, host, scheme, timeout):
        seen.update(ip=ip, port=port, host=host, scheme=scheme)
        return FakeSocket(response_bytes())

    path, info = url_clipper.download_direct_video(
        "https://media.example/video-saya.mp4?token=rahasia",
        tmp_path, resolver=public_resolver, connector=connector)
    assert path.read_bytes() == b"video-bytes"
    assert info["source_host"] == "media.example"
    assert info["source_name"] == "video-saya.mp4"
    assert seen == {
        "ip": "93.184.216.34", "port": 443,
        "host": "media.example", "scheme": "https",
    }

    def html_connector(ip, port, host, scheme, timeout):
        return FakeSocket(response_bytes(b"<html>", "text/html"))

    with pytest.raises(url_clipper.UrlClipperError) as exc:
        url_clipper.download_direct_video(
            "https://media.example/video.mp4", tmp_path,
            resolver=public_resolver, connector=html_connector)
    assert exc.value.code == "unsupported_content_type"


def test_redirect_to_private_address_is_revalidated(tmp_path):
    def connector(ip, port, host, scheme, timeout):
        return FakeSocket(response_bytes(
            b"", "text/plain", "302 Found",
            "Location: http://127.0.0.1/private.mp4\r\n"))

    with pytest.raises(url_clipper.UrlClipperError):
        url_clipper.download_direct_video(
            "https://media.example/video.mp4", tmp_path,
            resolver=public_resolver, connector=connector)


def test_download_size_limit_cleans_partial_file(tmp_path):
    def connector(ip, port, host, scheme, timeout):
        return FakeSocket(response_bytes(b"x" * 32))

    with pytest.raises(url_clipper.UrlClipperError) as exc:
        url_clipper.download_direct_video(
            "https://media.example/video.mp4", tmp_path, max_bytes=8,
            resolver=public_resolver, connector=connector)
    assert exc.value.code == "too_large"
    assert list(tmp_path.iterdir()) == []


def test_timing_fallback_never_invents_transcript():
    suggestions = suggest_clips_without_transcript(
        120, silence=[{"start": 0, "end": 5, "duration": 5}],
        scenes=[{"time": 30, "score": 0.8}], count=3)
    assert suggestions
    assert all(s["transcript"] == "" for s in suggestions)
    assert all(s["score_breakdown"]["hook"] == 0 for s in suggestions)
    assert all("Transkrip belum tersedia" in s["reasons"][0]
               for s in suggestions)


def test_job_owner_isolation_render_and_delete(tmp_path, monkeypatch):
    db.init_db()
    monkeypatch.setattr(media, "ffmpeg_available", lambda: True)
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake-video")

    monkeypatch.setattr(
        url_clipper, "download_direct_video",
        lambda url: (source, {
            "source_host": "media.example", "source_name": "source.mp4",
            "size_bytes": source.stat().st_size,
            "content_type": "video/mp4", "redirects": 0,
        }))
    monkeypatch.setattr(media, "probe", lambda path: {
        "format": "mp4", "duration_seconds": 90.0,
        "size_bytes": source.stat().st_size,
        "streams": [{"type": "video", "codec": "h264"}],
    })
    monkeypatch.setattr(media, "detect_silence", lambda path: [])
    monkeypatch.setattr(media, "detect_scenes", lambda path: [])
    segments = [
        {"start": float(i * 5), "end": float(i * 5 + 5),
         "text": text, "words": []}
        for i, text in enumerate([
            "Kenapa 90 persen kreator gagal di awal?",
            "Karena hook pertamanya tidak jelas.",
            "Penonton memutuskan dalam tiga detik.",
            "Mulai dengan masalah yang mereka rasakan.",
            "Lalu beri bukti yang konkret.",
            "Terakhir ajak mereka bertindak.",
            "Itulah struktur klip yang utuh.",
            "Cara ini bisa dipakai berulang.",
        ])
    ]
    monkeypatch.setattr(transcription, "transcribe", lambda path, language="": {
        "segments": segments, "language": "id", "text": " ".join(
            s["text"] for s in segments),
    })

    job = url_clipper.create_job(
        "https://media.example/source.mp4", True, "id", owner_id="owner-a")
    assert job["suggestions"]
    assert job["suggestions"][0]["score_breakdown"]["hook"] > 0
    assert "source_path" not in job
    with pytest.raises(url_clipper.UrlClipperError) as exc:
        url_clipper.get_job(job["id"], owner_id="owner-b")
    assert exc.value.status_code == 404

    rendered = tmp_path / "rendered.mp4"
    rendered.write_bytes(b"rendered")
    captioned = tmp_path / "captioned.mp4"
    captioned.write_bytes(b"captioned")
    monkeypatch.setattr(media, "cut_clip", lambda *args: rendered)
    monkeypatch.setattr(media, "burn_subtitles", lambda *args: captioned)
    path, filename = url_clipper.render_job_clip(
        job["id"], job["suggestions"][0]["rank"], True, owner_id="owner-a")
    assert path == captioned
    assert filename.endswith(".mp4")
    assert not rendered.exists()

    assert url_clipper.delete_job(job["id"], owner_id="owner-a")["ok"]
    assert not source.exists()


def test_public_edition_fails_closed():
    object.__setattr__(url_clipper.settings, "edition", "public")
    try:
        with pytest.raises(url_clipper.UrlClipperError) as exc:
            url_clipper.create_job(
                "https://media.example/video.mp4", True, owner_id="owner-a")
    finally:
        object.__setattr__(url_clipper.settings, "edition", "local")
    assert exc.value.status_code == 403
    assert exc.value.code == "public_unavailable"


def test_rights_confirmation_is_required():
    with pytest.raises(url_clipper.UrlClipperError) as exc:
        url_clipper.create_job(
            "https://media.example/video.mp4", False, owner_id=None)
    assert exc.value.code == "rights_required"


def test_clip_srt_splits_long_segments_and_excludes_outside_words():
    words = [
        {"word": word, "start": float(i), "end": float(i + 1)}
        for i, word in enumerate([
            "sebelum", "Kenapa", "hook", "pertama", "sangat", "penting",
            "untuk", "penonton", "baru", "hari", "ini", "sesudah",
        ])
    ]
    segments = [{"start": 0.0, "end": 12.0,
                 "text": " ".join(w["word"] for w in words), "words": words}]
    srt = clip_srt(segments, 1.0, 11.0)
    assert "sebelum" not in srt and "sesudah" not in srt
    cue_texts = [line for line in srt.splitlines()
                 if line and not line.isdigit() and "-->" not in line]
    assert len(cue_texts) >= 2
    assert all(len(text) <= 42 for text in cue_texts)


def test_fragment_opening_and_repeated_phrase_scoring():
    fragment = [
        {"start": float(i * 5), "end": float(i * 5 + 5),
         "text": text, "words": []}
        for i, text in enumerate([
            "still far from complete comprehension. No man can grasp how far.",
            "But condense the long history into one short span.",
            "We know very little about the first years.",
            "Then people emerged to construct shelter.",
            "That change took a very long time.",
            "It still shapes how we live today.",
        ])
    ]
    top_fragment = suggest_clips(fragment, count=1)[0]
    assert top_fragment["score_breakdown"]["hook"] == 0
    assert top_fragment["score_breakdown"]["context"] == 2.0

    repeated = [
        {"start": float(i * 5), "end": float(i * 5 + 5),
         "text": text, "words": []}
        for i, text in enumerate([
            "We choose to go to the moon.",
            "We choose to go to the moon in this decade.",
            "We choose to go to the moon and do the other things.",
            "Because that goal will organize our energies.",
            "That challenge is one we intend to win.",
            "It is a decision for the future.",
        ])
    ]
    top_repeated = suggest_clips(repeated, count=1)[0]
    assert any(code["code"] == "repeated_phrase"
               for code in top_repeated["reason_codes"])

    question = [
        {"start": float(i * 5), "end": float(i * 5 + 5),
         "text": text, "words": []}
        for i, text in enumerate([
            "Kenapa hook pertama menentukan hasil?",
            "Penonton memutuskan sangat cepat.",
            "Pembuka yang jelas membuat mereka bertahan.",
            "Lalu bukti konkret menjaga kepercayaan.",
            "Akhiri dengan ajakan yang spesifik.",
            "Struktur itu bisa dipakai berulang.",
        ])
    ]
    top_question = suggest_clips(question, count=1)[0]
    assert any(code["code"] == "opening_question"
               for code in top_question["reason_codes"])


def _wait_job(job_id, owner_id, statuses, timeout=10.0):
    import time
    deadline = time.monotonic() + timeout
    job = url_clipper.get_job(job_id, owner_id=owner_id)
    while job["status"] not in statuses and time.monotonic() < deadline:
        time.sleep(0.02)
        job = url_clipper.get_job(job_id, owner_id=owner_id)
    return job


def test_start_job_real_stage_polling_and_render_only_ready(
        tmp_path, monkeypatch):
    import threading
    db.init_db()
    monkeypatch.setattr(media, "ffmpeg_available", lambda: True)
    source = tmp_path / "async-source.mp4"
    release = threading.Event()

    def slow_download(url):
        release.wait(timeout=10)
        source.write_bytes(b"fake-video")
        return source, {
            "source_host": "media.example", "source_name": "async-source.mp4",
            "size_bytes": source.stat().st_size,
            "content_type": "video/mp4", "redirects": 0,
        }

    monkeypatch.setattr(url_clipper, "download_direct_video", slow_download)
    monkeypatch.setattr(media, "probe", lambda path: {
        "format": "mp4", "duration_seconds": 90.0,
        "streams": [{"type": "video", "codec": "h264"}],
    })
    monkeypatch.setattr(media, "detect_silence", lambda path: [])
    monkeypatch.setattr(media, "detect_scenes", lambda path: [])
    monkeypatch.setattr(transcription, "transcribe", lambda path, language="": {
        "segments": [{"start": 0.0, "end": 20.0,
                      "text": "Kenapa hook pertama menentukan hasil?",
                      "words": []}],
        "language": "id", "text": "Kenapa hook pertama menentukan hasil?",
    })

    job = url_clipper.start_job(
        "https://media.example/async-source.mp4?token=rahasia",
        True, "id", owner_id="owner-async")
    assert job["status"] in ("queued", "downloading")
    assert job["stage"] == job["status"]
    assert job["error_message"] == ""
    assert "rahasia" not in str(job)
    downloading = _wait_job(job["id"], "owner-async", {"downloading"})
    assert downloading["stage"] == "downloading"
    # Polling/render/delete orang lain tetap 404, render belum ready 409.
    with pytest.raises(url_clipper.UrlClipperError) as exc:
        url_clipper.get_job(job["id"], owner_id="owner-lain")
    assert exc.value.status_code == 404
    with pytest.raises(url_clipper.UrlClipperError) as exc:
        url_clipper.render_job_clip(job["id"], 1, True, owner_id="owner-async")
    assert exc.value.status_code == 409
    assert exc.value.code == "not_ready"

    release.set()
    ready = _wait_job(job["id"], "owner-async", {"ready", "failed"})
    assert ready["status"] == "ready", ready
    assert ready["stage"] == "ready"
    assert ready["error_message"] == ""
    assert ready["suggestions"]
    assert ready["metadata"]["content_type"] == "video/mp4"
    assert url_clipper.delete_job(job["id"], owner_id="owner-async")["ok"]
    assert not source.exists()


def test_start_job_failure_is_stored_and_temp_file_cleaned(
        tmp_path, monkeypatch):
    db.init_db()
    monkeypatch.setattr(media, "ffmpeg_available", lambda: True)
    partial = tmp_path / "partial.mp4"
    partial.write_bytes(b"setengah")

    def failing_download(url):
        raise url_clipper.UrlClipperError(
            "Video dari tautan itu belum bisa diunduh.",
            code="download_failed", status_code=502)

    monkeypatch.setattr(url_clipper, "download_direct_video", failing_download)
    job = url_clipper.start_job(
        "https://media.example/gagal.mp4", True, "", owner_id="owner-gagal")
    failed = _wait_job(job["id"], "owner-gagal", {"failed"})
    assert failed["stage"] == "failed"
    assert "belum bisa diunduh" in failed["error_message"]
    assert failed["error_code"] == "download_failed"
    assert failed["suggestions"] == []
    with pytest.raises(url_clipper.UrlClipperError) as exc:
        url_clipper.render_job_clip(job["id"], 1, True, owner_id="owner-gagal")
    assert exc.value.status_code == 409
    assert exc.value.code == "job_failed"
    assert url_clipper.delete_job(job["id"], owner_id="owner-gagal")["ok"]

    # Kegagalan sesudah unduh (probe rusak) membersihkan file sumber.
    source = tmp_path / "rusak.mp4"
    source.write_bytes(b"bukan-video")
    monkeypatch.setattr(url_clipper, "download_direct_video", lambda url: (
        source, {"source_host": "media.example", "source_name": "rusak.mp4",
                 "size_bytes": source.stat().st_size,
                 "content_type": "video/mp4", "redirects": 0}))
    monkeypatch.setattr(media, "probe", lambda path: {
        "format": "mp4", "duration_seconds": 0, "streams": []})
    job = url_clipper.start_job(
        "https://media.example/rusak.mp4", True, "", owner_id="owner-gagal")
    failed = _wait_job(job["id"], "owner-gagal", {"failed"})
    assert failed["error_code"] == "duration_limit"
    assert not source.exists()
    assert url_clipper.delete_job(job["id"], owner_id="owner-gagal")["ok"]


def test_ffmpeg_preflight_rejects_before_any_download(monkeypatch):
    db.init_db()
    monkeypatch.setattr(media, "ffmpeg_available", lambda: False)
    downloads = []
    monkeypatch.setattr(
        url_clipper, "download_direct_video",
        lambda url: downloads.append(url))
    with db.connect() as conn:
        jobs_before = conn.execute(
            "SELECT COUNT(*) AS total FROM url_clip_jobs").fetchone()["total"]
    for start in (url_clipper.start_job, url_clipper.create_job):
        with pytest.raises(url_clipper.UrlClipperError) as exc:
            start("https://media.example/video.mp4", True, "id",
                  owner_id="owner-preflight")
        assert exc.value.code == "ffmpeg_missing"
        assert exc.value.status_code == 503
        assert "pasang-media.bat" in str(exc.value)
        assert "belum diunduh" in str(exc.value)
    # Tidak ada unduhan dan tidak ada job yang dibuat.
    assert downloads == []
    with db.connect() as conn:
        jobs_after = conn.execute(
            "SELECT COUNT(*) AS total FROM url_clip_jobs").fetchone()["total"]
    assert jobs_after == jobs_before


def test_missing_whisper_does_not_block_clipper(tmp_path, monkeypatch):
    db.init_db()
    monkeypatch.setattr(media, "ffmpeg_available", lambda: True)
    source = tmp_path / "tanpa-whisper.mp4"
    source.write_bytes(b"fake-video")
    monkeypatch.setattr(
        url_clipper, "download_direct_video",
        lambda url: (source, {
            "source_host": "media.example",
            "source_name": "tanpa-whisper.mp4",
            "size_bytes": source.stat().st_size,
            "content_type": "video/mp4", "redirects": 0,
        }))
    monkeypatch.setattr(media, "probe", lambda path: {
        "format": "mp4", "duration_seconds": 90.0,
        "streams": [{"type": "video", "codec": "h264"}],
    })
    monkeypatch.setattr(media, "detect_silence", lambda path: [])
    monkeypatch.setattr(media, "detect_scenes", lambda path: [])

    def no_whisper(path, language=""):
        raise transcription.TranscriptionUnavailable(
            "faster-whisper belum terpasang.")

    monkeypatch.setattr(transcription, "transcribe", no_whisper)
    job = url_clipper.create_job(
        "https://media.example/tanpa-whisper.mp4", True, "id",
        owner_id="owner-tanpa-whisper")
    assert job["status"] == "ready"
    assert job["transcript_status"] == "unavailable"
    assert job["method"] == "timing-rule-based-no-transcript"
    assert job["suggestions"]
    assert url_clipper.delete_job(
        job["id"], owner_id="owner-tanpa-whisper")["ok"]


def test_readiness_media_next_steps_use_one_click_installer(monkeypatch):
    import asyncio

    from app import main

    monkeypatch.setattr(main.media, "ffmpeg_available", lambda: False)
    for module in (main.transcription, main.background, main.ocr,
                   main.smartcrop):
        monkeypatch.setattr(module, "status",
                            lambda: {"installed": False})
    monkeypatch.setattr(main.auth, "user_count", lambda: 0)

    async def no_ollama():
        return {"available": False, "models": []}

    monkeypatch.setattr(main.providers, "ollama_status", no_ollama)
    body = asyncio.run(main.readiness(None))
    parts = {part["key"]: part for part in body["parts"]}
    for key in ("ffmpeg", "transcription", "background", "ocr", "face"):
        part = parts[key]
        # Status kesiapan terbaca frontend sebelum tombol Analisis.
        assert part["ready"] is False, key
        step = part["next_step"]
        assert "pasang-media.bat" in step, key
        assert "Klik dua kali" in step or "klik dua kali" in step, key
        assert "folder aplikasi" in step, key
        assert "nyalakan ulang aplikasi" in step, key
        assert "tidak perlu direstart" in step, key
        assert "pip" not in step.lower(), key
        assert "ffmpeg.org" not in step, key
