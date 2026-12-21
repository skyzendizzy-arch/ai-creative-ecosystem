"""Audit final: jalur model (tiruan API Ollama), sapuan 56 operasi
konversi Media Lab, endpoint khusus, dan penolakan file rusak.

Catatan jujur: server Ollama di file ini adalah TIRUAN API lokal
(meniru /api/tags dan /api/chat persis seperti yang dipakai aplikasi),
bukan model AI nyata. Ia membuktikan integrasi aplikasi — sukses,
model belum terunduh, error server, timeout, server mati — tanpa
mengklaim kualitas model. Uji model nyata dicatat di
docs/AUDIT_TOOLS.md bila dijalankan di mesin audit.

Jalankan:  cd backend && .venv/bin/python -m pytest tests/test_audit_final.py -q
"""
import io
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

os.environ.setdefault("ACE_DATA_DIR", tempfile.mkdtemp(prefix="ace-audit-final-"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import main as main_module  # noqa: E402
from app.config import settings  # noqa: E402
from app.main import app  # noqa: E402
from app.media import IMAGE_OPS, OPERATIONS  # noqa: E402

client = TestClient(app, base_url="http://127.0.0.1",
                    raise_server_exceptions=False)


def _authenticate() -> None:
    status = client.get("/api/auth/status").json()
    if status.get("auth_enabled"):
        resp = client.post("/api/auth/login", json={
            "username": "sky", "password": "rahasia-kuat"})
    else:
        resp = client.post("/api/auth/register", json={
            "username": "audit-final", "password": "audit-final-kuat"})
    token = resp.json().get("token")
    if token:
        client.headers.update({"Authorization": f"Bearer {token}"})


@pytest.fixture(scope="module", autouse=True)
def _auth_once():
    _authenticate()


def _reset_rate_limit():
    main_module._hits.clear()


# ---------------------------------------------------------------- Ollama

class _FakeOllama(BaseHTTPRequestHandler):
    """Tiruan API Ollama: perilaku diatur lewat atribut kelas `mode`."""
    mode = "ok"  # ok | chat-500 | slow-tags | no-models
    last_chat = None

    def log_message(self, *args):  # diam
        pass

    def _json(self, code, payload):
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/tags":
            if self.mode == "slow-tags":
                time.sleep(5)  # melewati timeout status aplikasi (3 detik)
            models = [] if self.mode == "no-models" else [
                {"name": "model-uji:latest"}]
            self._json(200, {"models": models})
        else:
            self._json(404, {"error": "not found"})

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        payload = json.loads(self.rfile.read(length) or b"{}")
        if self.path != "/api/chat":
            self._json(404, {"error": "not found"})
            return
        type(self).last_chat = payload
        if self.mode == "chat-500":
            self._json(500, {"error": "model crashed"})
            return
        self._json(200, {"message": {"role": "assistant",
                                     "content": "Hasil dari model uji."},
                         "done": True})


@pytest.fixture()
def fake_ollama():
    server = ThreadingHTTPServer(("127.0.0.1", 0), _FakeOllama)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    old_url, old_model = settings.ollama_url, settings.default_model
    # Settings beku (frozen dataclass); tes mengganti sementara lewat
    # object.__setattr__ dan selalu mengembalikan nilai aslinya.
    object.__setattr__(settings, "ollama_url",
                       f"http://127.0.0.1:{server.server_address[1]}")
    object.__setattr__(settings, "default_model", "")
    _FakeOllama.mode = "ok"
    _FakeOllama.last_chat = None
    yield server
    object.__setattr__(settings, "ollama_url", old_url)
    object.__setattr__(settings, "default_model", old_model)
    server.shutdown()


def _execute_llm(**extra):
    _reset_rate_limit()
    return client.post(
        "/api/skills/skill-creator-hook-generator/execute",
        json={"inputs": {"brief": "bikinin hook buat jualan kopi yg lucu2"},
              **extra})


def test_audit_ollama_api_success(fake_ollama):
    resp = _execute_llm()
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["output"] == "Hasil dari model uji."
    assert body["provider"] == "ollama"
    assert body["model"] == "model-uji:latest"
    # Aplikasi mengirim system+user dan stream=False, brief apa adanya.
    chat = _FakeOllama.last_chat
    assert chat["stream"] is False
    assert [m["role"] for m in chat["messages"]] == ["system", "user"]
    assert "bikinin hook" in chat["messages"][1]["content"]


def test_audit_ollama_model_not_downloaded(fake_ollama):
    resp = _execute_llm(model="model-belum-ada:7b")
    assert resp.status_code == 503, resp.text
    assert "ollama pull model-belum-ada:7b" in resp.text


def test_audit_ollama_no_models_honest(fake_ollama):
    _FakeOllama.mode = "no-models"
    resp = _execute_llm(provider="ollama")
    assert resp.status_code == 503, resp.text
    assert "rendered_prompt" in resp.text  # prompt panduan, bukan karangan


def test_audit_ollama_chat_error_is_503_not_500(fake_ollama):
    _FakeOllama.mode = "chat-500"
    resp = _execute_llm()
    assert resp.status_code == 503, resp.text
    assert "rendered_prompt" in resp.text


def test_audit_ollama_slow_status_times_out_honestly(fake_ollama):
    _FakeOllama.mode = "slow-tags"
    started = time.time()
    resp = _execute_llm(provider="ollama")
    assert resp.status_code == 503, resp.text
    assert time.time() - started < 20  # tidak menggantung tanpa batas


def test_audit_ollama_server_down_honest():
    old_url = settings.ollama_url
    object.__setattr__(settings, "ollama_url", "http://127.0.0.1:9")
    try:
        resp = _execute_llm(provider="ollama")
    finally:
        object.__setattr__(settings, "ollama_url", old_url)
    assert resp.status_code == 503, resp.text
    assert "Ollama" in resp.text and "rendered_prompt" in resp.text


# ------------------------------------------------------- sapuan Media Lab

def _ffmpeg(args, timeout=180):
    result = subprocess.run(["ffmpeg", "-y", "-v", "error", *args],
                            capture_output=True, timeout=timeout)
    assert result.returncode == 0, result.stderr.decode()[-500:]


@pytest.fixture(scope="module")
def samples(tmp_path_factory):
    """File contoh nyata kecil: video+suara stereo, audio, gambar."""
    folder = tmp_path_factory.mktemp("audit-samples")
    video = folder / "contoh.mp4"
    _ffmpeg(["-f", "lavfi", "-i", "testsrc=size=320x240:rate=10:duration=3",
             "-f", "lavfi", "-i", "sine=frequency=440:duration=3",
             "-f", "lavfi", "-i", "sine=frequency=660:duration=3",
             "-filter_complex", "[1:a][2:a]amerge=inputs=2[a]",
             "-map", "0:v", "-map", "[a]", "-c:v", "libx264",
             "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", str(video)])
    audio = folder / "contoh.wav"
    _ffmpeg(["-f", "lavfi", "-i", "sine=frequency=440:duration=3",
             "-f", "lavfi", "-i", "sine=frequency=554:duration=3",
             "-filter_complex", "[0:a][1:a]amerge=inputs=2[a]",
             "-map", "[a]", str(audio)])
    from PIL import Image, ImageDraw
    image = folder / "contoh.png"
    img = Image.new("RGB", (320, 240), (240, 240, 240))
    draw = ImageDraw.Draw(img)
    draw.ellipse([110, 40, 210, 140], fill=(200, 60, 60))
    draw.rectangle([130, 140, 190, 220], fill=(60, 60, 200))
    img.save(image)
    return {"video": video.read_bytes(), "audio": audio.read_bytes(),
            "image": image.read_bytes()}


# Operasi yang masukan wajarnya audio saja / gambar saja; sisanya video.
AUDIO_OPS = {
    "audio-to-wav", "vocal-center-mp3", "instrumental-side-mp3",
    "silence-remove-audio", "normalize-loudness-mp3", "audio-fade-mp3",
    "denoise-audio-mp3", "voice-clarity-mp3", "strip-metadata-audio",
    "pitch-up", "pitch-down", "audio-reverb",
}


def test_audit_all_56_convert_operations(samples):
    """Setiap operasi konversi menghasilkan file nyata tidak kosong."""
    ops = sorted(OPERATIONS) + sorted(IMAGE_OPS)
    assert len(ops) == 56, ops
    failures = []
    for op in ops:
        _reset_rate_limit()
        if op in IMAGE_OPS:
            name, data, mime = "contoh.png", samples["image"], "image/png"
        elif op in AUDIO_OPS:
            name, data, mime = "contoh.wav", samples["audio"], "audio/wav"
        else:
            name, data, mime = "contoh.mp4", samples["video"], "video/mp4"
        resp = client.post("/api/media/convert",
                           files={"file": (name, io.BytesIO(data), mime)},
                           data={"operation": op})
        if resp.status_code != 200 or len(resp.content) < 200:
            failures.append((op, resp.status_code, resp.text[:200]))
    assert failures == [], failures


def test_audit_special_endpoints_with_real_files(samples):
    """Endpoint khusus yang dulu hanya teruji sebagian."""
    _reset_rate_limit()
    # Label pembicara butuh transkripsi; tanpa model hasilnya harus
    # jujur (503) atau segmen berlabel — tidak pernah 500 bocor jargon.
    resp = client.post(
        "/api/media/diarize",
        files={"file": ("contoh.wav", io.BytesIO(samples["audio"]),
                        "audio/wav")})
    assert resp.status_code in (200, 503), resp.text
    if resp.status_code == 200:
        assert "bukan diarization AI" in resp.json()["method"]
    else:
        assert "Traceback" not in resp.text

    _reset_rate_limit()
    resp = client.post(
        "/api/media/clip-suggestions",
        files={"file": ("contoh.mp4", io.BytesIO(samples["video"]),
                        "video/mp4")},
        data={"min_seconds": "3", "max_seconds": "10", "count": "3"})
    assert resp.status_code in (200, 503), resp.text
    if resp.status_code == 200:
        assert "bukan prediksi viral" in resp.json()["method"]
        assert isinstance(resp.json()["suggestions"], list)

    _reset_rate_limit()
    resp = client.post(
        "/api/media/face-track",
        files={"file": ("contoh.mp4", io.BytesIO(samples["video"]),
                        "video/mp4")})
    assert resp.status_code in (200, 503), resp.text
    if resp.status_code == 200:
        assert "face_count_samples" in resp.json() or "samples" in resp.json()


def test_audit_corrupt_files_never_500():
    """File rusak ke endpoint khusus: ditolak sopan, bukan error 500."""
    bad_video = ("rusak.mp4", io.BytesIO(b"bukan video sama sekali"),
                 "video/mp4")
    bad_audio = ("rusak.wav", io.BytesIO(b"bukan audio sama sekali"),
                 "audio/wav")
    bad_image = ("rusak.png", io.BytesIO(b"bukan gambar sama sekali"),
                 "image/png")
    bad_pdf = ("rusak.pdf", io.BytesIO(b"bukan pdf sama sekali"),
               "application/pdf")
    cases = [
        ("/api/media/probe", bad_video, {}),
        ("/api/media/analyze", bad_video, {}),
        ("/api/media/clip-suggestions", bad_video, {}),
        ("/api/media/face-track", bad_video, {}),
        ("/api/media/smart-crop", bad_video, {}),
        ("/api/media/diarize", bad_audio, {}),
        ("/api/media/transcribe", bad_audio, {}),
        ("/api/media/bpm", bad_audio, {}),
        ("/api/media/pdf-text", bad_pdf, {}),
        ("/api/media/ocr", bad_image, {}),
        ("/api/media/remove-background", bad_image, {}),
        ("/api/media/trim", bad_video, {"start": "0", "end": "1"}),
        ("/api/media/watermark", bad_video, {"text": "uji"}),
        ("/api/media/review", bad_video, {}),
    ]
    failures = []
    for url, (name, data, mime), form in cases:
        _reset_rate_limit()
        resp = client.post(url, files={"file": (name, data, mime)},
                           data=form)
        if resp.status_code >= 500 and resp.status_code != 503:
            failures.append((url, resp.status_code, resp.text[:200]))
        if "Traceback" in resp.text:
            failures.append((url, "traceback", resp.text[:200]))
    assert failures == [], failures


def test_audit_background_status_is_honest(samples):
    status = client.get("/api/media/background-status")
    assert status.status_code == 200
    body = status.json()
    assert "installed" in body and "model" in body
    _reset_rate_limit()
    resp = client.post(
        "/api/media/remove-background",
        files={"file": ("contoh.png", io.BytesIO(samples["image"]),
                        "image/png")})
    if body["installed"]:
        # Terpasang: hasil harus PNG transparan nyata, atau 503 jujur
        # bila model belum bisa diunduh di mesin ini.
        assert resp.status_code in (200, 503), resp.text
        if resp.status_code == 200:
            from PIL import Image
            img = Image.open(io.BytesIO(resp.content))
            assert img.mode in ("RGBA", "LA"), img.mode
            alpha = img.getchannel("A")
            assert alpha.getextrema()[0] < 250, "latar harus transparan"
    else:
        assert resp.status_code == 503, resp.text
        assert "requirements-media" in resp.text


def test_audit_media_tool_guide_english():
    """Hasil tool media mode English tidak mencampur langkah Indonesia."""
    _reset_rate_limit()
    resp = client.post(
        "/api/skills/skill-clipper-automatic-video-clipper/execute",
        json={"inputs": {"brief": "my long podcast video",
                         "language": "English"}})
    assert resp.status_code == 200, resp.text
    output = resp.json()["output"]
    assert "Automatic Clip Suggestions" in output
    assert "Unggah" not in output and "Usulan Klip" not in output


def test_audit_pdf_summary_english():
    """Ringkasan PDF mengikuti bahasa antarmuka yang dikirim."""
    from pypdf import PdfWriter
    from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject
    writer = PdfWriter()
    page = writer.add_blank_page(width=612, height=792)
    font = DictionaryObject()
    font.update({NameObject("/Type"): NameObject("/Font"),
                 NameObject("/Subtype"): NameObject("/Type1"),
                 NameObject("/BaseFont"): NameObject("/Helvetica")})
    page[NameObject("/Resources")] = DictionaryObject(
        {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})})
    lines = [
        "Coffee farming needs steady rain and rich volcanic soil everywhere.",
        "Farmers pick ripe red cherries by hand during the harvest season.",
        "Drying the beans slowly keeps the flavor sweet and clean always.",
        "Roasting at home gives families fresh coffee every single morning.",
        "Small cafes buy beans directly from farmers at fair prices today.",
    ]
    stream = DecodedStreamObject()
    text_ops = "BT /F1 12 Tf 72 720 Td " + " ".join(
        f"({line}) Tj 0 -20 Td" for line in lines) + " ET"
    stream.set_data(text_ops.encode())
    page[NameObject("/Contents")] = stream
    buf = io.BytesIO()
    writer.write(buf)
    _reset_rate_limit()
    resp = client.post(
        "/api/media/pdf-text",
        files={"file": ("kopi.pdf", io.BytesIO(buf.getvalue()),
                        "application/pdf")},
        data={"summarize": "true", "language": "English"})
    assert resp.status_code == 200, resp.text
    summary = resp.json().get("summary", "")
    assert "Summary (key sentences)" in summary, summary
    assert "Ringkasan ekstraktif" not in summary


def test_audit_benchmark_english(fake_ollama):
    _reset_rate_limit()
    resp = client.post("/api/models/benchmark",
                       json={"inputs": {"language": "English"}})
    assert resp.status_code == 200, resp.text
    assert resp.json()["sample"] == "Hasil dari model uji."
    chat = _FakeOllama.last_chat
    assert "English" in chat["messages"][0]["content"]
