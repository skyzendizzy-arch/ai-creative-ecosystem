"""Audit menyeluruh: setiap tool di katalog + regresi bug audit v5.23.0.

Jalankan:  cd backend && .venv/bin/python -m pytest tests/test_audit_tools.py -q
Audit ini tidak butuh model AI: tool LLM harus jujur (503 + prompt panduan)
atau menjawab dari model lokal pengguna; tool lokal harus memberi hasil
nyata; tool media harus mengarahkan ke Media Lab, bukan mengarang hasil.
"""
import io
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

os.environ.setdefault("ACE_DATA_DIR", tempfile.mkdtemp(prefix="ace-audit-"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import main as main_module  # noqa: E402
from app.main import app  # noqa: E402

client = TestClient(app, base_url="http://127.0.0.1")


def _authenticate() -> None:
    """Suite lama mengaktifkan akun di akhir; audit harus tetap bisa jalan
    baik sendiri maupun sesudah suite lama (data dir yang sama)."""
    status = client.get("/api/auth/status").json()
    if status.get("auth_enabled"):
        resp = client.post("/api/auth/login", json={
            "username": "sky", "password": "rahasia-kuat"})
    else:
        resp = client.post("/api/auth/register", json={
            "username": "audit", "password": "audit-kuat-sekali"})
    token = resp.json().get("token")
    if token:
        client.headers.update({"Authorization": f"Bearer {token}"})


@pytest.fixture(scope="module", autouse=True)
def _auth_once():
    # Bukan saat import: mendaftar saat collection akan mengunci API
    # sebelum suite lama sempat berjalan.
    _authenticate()
CATALOG = json.loads(
    (Path(__file__).resolve().parents[2] / "shared" / "tools.json")
    .read_text(encoding="utf-8"))
TOOLS = CATALOG["tools"]

BRIEFS = {
    "creator": "Konten TikTok 30 detik tentang kopi rumahan untuk pemula, gaya santai.",
    "clipper": "Saya punya file podcast-kuliner.mp4 durasi 45 menit tentang bisnis kuliner.",
    "affiliate": ("Produk: botol minum 1 liter, bahan stainless, harga Rp89.000, "
                  "garansi 1 tahun. Target: pekerja kantoran."),
    "music": "Lagu pop akustik ceria kunci G tentang semangat pagi, tempo sedang.",
    "design": "Poster promo kedai kopi warna #6F4E37, gaya minimalis hangat.",
    "writing": ("Produktivitas pagi dimulai dari tidur cukup. Sarapan bergizi memberi "
                "energi stabil sepanjang hari. Olahraga ringan meningkatkan fokus dan "
                "suasana hati. Rencana tertulis membantu menyelesaikan pekerjaan penting. "
                "Istirahat cukup menjaga konsistensi kebiasaan baik setiap hari."),
}


def _reset_rate_limit():
    main_module._hits.clear()


def test_audit_every_tool_behaves_honestly():
    assert len(TOOLS) == 97
    assert len(CATALOG["studios"]) == 6
    failures = []
    for tool in TOOLS:
        _reset_rate_limit()
        brief = BRIEFS[tool["studio"]]
        resp = client.post(f"/api/skills/{tool['skill_id']}/execute",
                           json={"inputs": {"brief": brief,
                                            "language": "Bahasa Indonesia"}})
        mode = tool["execution_mode"]
        if mode == "local":
            ok = (resp.status_code == 200
                  and resp.json().get("provider") == "local-rule-based"
                  and len(resp.json().get("output", "")) > 50
                  and "bukan model AI" in resp.json()["output"])
        elif mode == "media":
            body = resp.json() if resp.status_code == 200 else {}
            ok = (resp.status_code == 200 and body.get("mode") == "media"
                  and "Media Lab" in body.get("output", "")
                  and body.get("media_lab", {}).get("feature"))
        else:  # llm: model lokal menjawab, atau 503 jujur + prompt panduan
            if resp.status_code == 200:
                ok = bool(resp.json().get("output"))
            elif resp.status_code == 503:
                detail = resp.json()["detail"]
                ok = ("Ollama" in detail["detail"]
                      and "user_input" in detail["rendered_prompt"]["user"]
                      and "output" not in resp.json())
            else:
                ok = False
        if not ok:
            failures.append((tool["id"], mode, resp.status_code, resp.text[:200]))
        # Brief kosong selalu ditolak sopan, tidak pernah crash.
        empty = client.post(f"/api/skills/{tool['skill_id']}/execute",
                            json={"inputs": {"brief": "   "}})
        if empty.status_code != 422 or "brief" not in empty.text.lower():
            failures.append((tool["id"], "empty-brief", empty.status_code,
                             empty.text[:200]))
        # Bahasa output hanya Indonesia + English di katalog.
        for field in tool["inputs"]:
            if field["name"] == "language":
                assert field["options"] == ["Bahasa Indonesia", "English"], tool["id"]
    assert failures == [], failures[:10]


def test_audit_local_save_to_project_and_english():
    _reset_rate_limit()
    resp = client.post(
        "/api/skills/skill-creator-hashtag-generator/execute",
        json={"inputs": {"brief": "tips kopi rumahan untuk pemula"},
              "save_to_project": True})
    assert resp.status_code == 200
    assert resp.json().get("project_id"), "hasil lokal harus benar-benar tersimpan"
    projects = client.get("/api/projects").json()["projects"]
    assert any(p["id"] == resp.json()["project_id"] for p in projects)

    english = client.post(
        "/api/skills/skill-creator-hashtag-generator/execute",
        json={"inputs": {"brief": "home coffee tips for beginners",
                         "language": "English"}}).json()
    assert "Main hashtags" in english["output"]
    assert "not an AI model" in english["output"]


def test_audit_local_tool_regressions():
    chords = client.post(
        "/api/skills/skill-music-chord-progression-assistant/execute",
        json={"inputs": {"brief": "lagu sedih kunci Am"}}).json()
    assert "A minor" in chords["output"]
    assert "Am" in chords["output"]
    palette = client.post(
        "/api/skills/skill-design-color-palette-generator/execute",
        json={"inputs": {"brief": "brand kopi #6F4E37 hangat"}}).json()
    assert "#6F4E37" in palette["output"], "warna dasar pengguna harus dipertahankan"
    logo = client.post(
        "/api/skills/skill-design-logo-concept-generator/execute",
        json={"inputs": {"brief": "Kopi Senja kedai kopi rumahan yang hangat"}}).json()
    assert "rumaha</text>" not in logo["output"]


def test_audit_input_validation_is_plain():
    bad_lang = client.post(
        "/api/skills/skill-creator-hook-generator/execute",
        json={"inputs": {"brief": "video kopi", "language": "Français"}})
    assert bad_lang.status_code == 422
    assert "Bahasa Indonesia dan English" in bad_lang.text
    bad_provider = client.post(
        "/api/skills/skill-creator-hook-generator/execute",
        json={"inputs": {"brief": "video kopi"}, "provider": "acak-ngawur"})
    assert bad_provider.status_code == 422
    bad_platform = client.post(
        "/api/skills/skill-creator-hook-generator/execute",
        json={"inputs": {"brief": "video kopi", "platform": "PlatformNgawur"}})
    assert bad_platform.status_code == 422


def test_audit_media_operations_list_complete():
    data = client.get("/api/media/operations").json()
    assert len(data["operations"]) == 56, data["operations"]
    assert "image-rotate-90" in data["operations"]


def test_audit_corrupt_image_is_422_not_500():
    _reset_rate_limit()
    bad = ("rusak.png", io.BytesIO(b"bukan gambar sama sekali"), "image/png")
    resp = client.post("/api/media/convert", files={"file": bad},
                       data={"operation": "image-convert-jpg"})
    assert resp.status_code == 422, resp.text
    assert "tidak bisa dibaca" in resp.text
    meme = client.post(
        "/api/media/meme",
        files={"file": ("rusak.png", io.BytesIO(b"rusak"), "image/png")},
        data={"top": "HALO"})
    assert meme.status_code == 422, meme.text


def test_audit_subtitle_shift_milliseconds_valid():
    resp = client.post("/api/subtitles/shift", json={
        "srt": "1\n00:00:00,999 --> 00:00:02,000\nHalo\n",
        "shift_seconds": 0.0006})
    assert resp.status_code == 200
    assert ",1000" not in resp.json()["srt"]
    assert "00:00:01,000" in resp.json()["srt"]


def test_audit_transcription_validation():
    _reset_rate_limit()
    resp = client.post(
        "/api/media/transcribe",
        files={"file": ("suara.wav", io.BytesIO(b"RIFF...."), "audio/wav")},
        data={"language": "xx"})
    assert resp.status_code == 422
    assert "Bahasa Indonesia" in resp.text
    resp = client.post(
        "/api/media/transcribe",
        files={"file": ("gambar.png", io.BytesIO(b"\x89PNG"), "image/png")},
        data={"format": "xyz"})
    assert resp.status_code == 422


def _make_silent_video(path: Path) -> bool:
    result = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "lavfi",
         "-i", "testsrc=size=320x240:rate=10:duration=2",
         "-c:v", "libx264", "-pix_fmt", "yuv420p", str(path)],
        capture_output=True, timeout=120)
    return result.returncode == 0 and path.exists()


def test_audit_video_without_audio(tmp_path):
    _reset_rate_limit()
    src = tmp_path / "tanpa-suara.mp4"
    if not _make_silent_video(src):
        return  # ffmpeg tidak ada di mesin ini; jalur lain sudah teruji
    data = src.read_bytes()
    # Operasi kecepatan tetap bekerja untuk video tanpa suara.
    speed = client.post(
        "/api/media/convert",
        files={"file": ("tanpa-suara.mp4", io.BytesIO(data), "video/mp4")},
        data={"operation": "speed-2x"})
    assert speed.status_code == 200, speed.text
    assert len(speed.content) > 1000
    # Operasi yang butuh suara menolak dengan pesan spesifik, bukan
    # sukses diam-diam dan bukan menyalahkan file rusak.
    for op in ("normalize-loudness-video", "denoise-video", "extract-audio-mp3"):
        _reset_rate_limit()
        resp = client.post(
            "/api/media/convert",
            files={"file": ("tanpa-suara.mp4", io.BytesIO(data), "video/mp4")},
            data={"operation": op})
        assert resp.status_code == 422, (op, resp.text)
        assert "tidak punya suara" in resp.text, (op, resp.text)
    # Gabung dua video tanpa suara tetap berhasil (trek hening ditambah).
    _reset_rate_limit()
    merged = client.post(
        "/api/media/merge",
        files={"file": ("a.mp4", io.BytesIO(data), "video/mp4"),
               "second": ("b.mp4", io.BytesIO(data), "video/mp4")})
    assert merged.status_code == 200, merged.text
    assert len(merged.content) > 1000
