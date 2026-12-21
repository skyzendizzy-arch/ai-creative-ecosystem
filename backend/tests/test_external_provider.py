"""Pasang API Gemini dari Pengaturan (v5.51.0): simpan kunci hanya
di mesin lokal di luar database/cadangan, status tanpa kunci bocor,
prioritas environment, tes koneksi mock lokal (tidak pernah memakai
kunci asli / memanggil Gemini sungguhan), urutan pakai eksplisit,
Tanya Dokumenku tetap lokal, admin-only bila auth aktif.
"""
import asyncio
import io
import os
import sys
import tempfile
import zipfile
from pathlib import Path

os.environ.setdefault("ACE_DATA_DIR", tempfile.mkdtemp(prefix="ace-ext-"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import httpx  # noqa: E402
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import external_provider, providers  # noqa: E402
from app.config import settings  # noqa: E402
from app.main import app  # noqa: E402

client = TestClient(app, base_url="http://127.0.0.1")
FAKE_KEY = "kunci-contoh-palsu-12345"


def _authenticate_admin() -> None:
    status = client.get("/api/auth/status").json()
    if not status.get("auth_enabled"):
        return  # single-user local: owner at the machine
    for username, password in (("sky", "rahasia-kuat"),
                               ("audit", "audit-kuat-sekali")):
        resp = client.post("/api/auth/login", json={
            "username": username, "password": password})
        if resp.status_code == 200:
            client.headers.update(
                {"Authorization": f"Bearer {resp.json()['token']}"})
            return


@pytest.fixture(autouse=True)
def clean_provider():
    _authenticate_admin()
    external_provider.delete_saved()
    yield
    external_provider.delete_saved()


class _FakeResponse:
    def __init__(self, status_code, payload=None):
        self.status_code = status_code
        self._payload = payload or {}

    def json(self):
        return self._payload

    def raise_for_status(self):
        if self.status_code >= 400:
            raise httpx.HTTPStatusError("err", request=None, response=None)


def _fake_client_factory(calls, status_code=200, exc=None,
                         content="ok dari layanan contoh"):
    class _FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, headers=None, json=None):
            calls.append({"url": url, "headers": headers or {},
                          "json": json or {}})
            if exc is not None:
                raise exc
            if status_code >= 400:
                return _FakeResponse(status_code, {"error": "contoh"})
            if "/api/chat" in url:  # Ollama shape
                return _FakeResponse(200, {"message": {"content": content}})
            if ":generateContent" in url:  # Gemini native shape
                return _FakeResponse(200, {"candidates": [{
                    "content": {"parts": [{"text": content}]}}]})
            return _FakeResponse(200, {"choices": [
                {"message": {"content": content}}]})

        async def get(self, url):
            return _FakeResponse(200, {"models": [{"name": "model-lokal"}]})
    return _FakeClient


def _save_gemini(**overrides):
    body = {"service": "gemini", "base_url": "",
            "model": external_provider.GEMINI_DEFAULT_MODEL,
            "api_key": FAKE_KEY, "prefer_external": False}
    body.update(overrides)
    return client.put("/api/settings/external-provider", json=body)


def test_save_gemini_status_masked_and_not_in_backup():
    resp = _save_gemini()
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["configured"] is True
    assert body["source"] == "settings"
    assert body["service"] == "gemini"
    assert body["base_url"] == external_provider.GEMINI_BASE_URL
    assert body["key_installed"] is True
    assert body["key_masked"] == "••••"
    assert FAKE_KEY not in resp.text
    status = client.get("/api/settings/external-provider")
    assert FAKE_KEY not in status.text
    models = client.get("/api/models")
    assert models.json()["external"]["available"] is True
    assert FAKE_KEY not in models.text
    # Cadangan ZIP tidak memuat kunci (file kunci di luar database).
    backup = client.get("/api/backup")
    assert backup.status_code == 200
    assert FAKE_KEY.encode() not in backup.content
    with zipfile.ZipFile(io.BytesIO(backup.content)) as zf:
        assert "external-provider.json" not in zf.namelist()
        for name in zf.namelist():
            assert FAKE_KEY.encode() not in zf.read(name)
    # Ganti model tanpa menempel ulang kunci: kunci lama dipertahankan.
    resp = _save_gemini(model="gemini-model-lain", api_key="")
    assert resp.status_code == 200, resp.text
    assert resp.json()["model"] == "gemini-model-lain"
    assert resp.json()["key_installed"] is True
    # Hapus -> benar-benar tidak terpasang lagi.
    resp = client.delete("/api/settings/external-provider")
    assert resp.json()["configured"] is False
    assert external_provider.effective_config() is None


def test_validation_plain_language():
    resp = _save_gemini(api_key="")
    assert resp.status_code == 422
    assert "Kunci API" in resp.json()["detail"]
    resp = _save_gemini(api_key="ada spasi di tengah")
    assert resp.status_code == 422
    assert "spasi" in resp.json()["detail"]
    resp = client.put("/api/settings/external-provider", json={
        "service": "custom", "base_url": "bukan-alamat",
        "model": "model-x", "api_key": FAKE_KEY})
    assert resp.status_code == 422
    assert "Alamat" in resp.json()["detail"]
    assert FAKE_KEY not in resp.text


def test_environment_wins_over_settings_save():
    assert _save_gemini().status_code == 200
    old = (settings.external_base_url, settings.external_model,
           settings.external_api_key)
    try:
        object.__setattr__(settings, "external_base_url",
                           "https://contoh.invalid/v1")
        object.__setattr__(settings, "external_model", "model-env")
        object.__setattr__(settings, "external_api_key", "kunci-env-palsu")
        status = client.get("/api/settings/external-provider").json()
        assert status["source"] == "environment"
        assert status["model"] == "model-env"
        assert status["saved_in_settings"] is True
        assert "kunci-env-palsu" not in str(status)
    finally:
        object.__setattr__(settings, "external_base_url", old[0])
        object.__setattr__(settings, "external_model", old[1])
        object.__setattr__(settings, "external_api_key", old[2])
    status = client.get("/api/settings/external-provider").json()
    assert status["source"] == "settings"


def test_connection_mock_success_and_failures(monkeypatch):
    calls = []
    monkeypatch.setattr(providers.httpx, "AsyncClient",
                        _fake_client_factory(calls))
    resp = client.post("/api/settings/external-provider/test", json={
        "service": "gemini", "base_url": "",
        "model": external_provider.GEMINI_DEFAULT_MODEL,
        "api_key": FAKE_KEY})
    assert resp.status_code == 200, resp.text
    assert resp.json()["ok"] is True
    assert FAKE_KEY not in resp.text
    # Gemini memakai endpoint native generateContent: kunci jenis
    # baru (AQ....) lewat x-goog-api-key, bukan Bearer ke lapisan
    # OpenAI-compatible yang menolaknya.
    assert calls[0]["url"].endswith(
        f"/models/{external_provider.GEMINI_DEFAULT_MODEL}:generateContent")
    assert calls[0]["headers"]["x-goog-api-key"] == FAKE_KEY
    assert "Authorization" not in calls[0]["headers"]
    assert calls[0]["json"]["systemInstruction"]["parts"][0]["text"]
    assert calls[0]["json"]["contents"][0]["parts"][0]["text"] == "Balas: ok"
    # Model berpikir Gemini memakai anggaran output untuk reasoning
    # tersembunyi; tes koneksi tidak boleh memakai batas terlalu kecil.
    assert calls[0]["json"]["generationConfig"]["maxOutputTokens"] == 2048

    for status_code, code in ((401, "invalid_key"), (429, "quota"),
                              (404, "model_not_found")):
        monkeypatch.setattr(
            providers.httpx, "AsyncClient",
            _fake_client_factory([], status_code=status_code))
        resp = client.post("/api/settings/external-provider/test", json={
            "service": "gemini", "base_url": "", "model": "model-x",
            "api_key": FAKE_KEY})
        assert resp.json()["ok"] is False
        assert resp.json()["code"] == code
        assert FAKE_KEY not in resp.text

    # Google melaporkan kunci tidak valid sebagai HTTP 400 dengan
    # reason API_KEY_INVALID; pengguna tetap harus membaca pesan
    # "kunci ditolak", bukan error generik.
    class _InvalidKeyClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, headers=None, json=None):
            return _FakeResponse(400, {"error": {
                "code": 400,
                "message": "API key not valid. Please pass a valid API key.",
                "status": "INVALID_ARGUMENT",
                "details": [{"reason": "API_KEY_INVALID"}],
            }})

    monkeypatch.setattr(providers.httpx, "AsyncClient", _InvalidKeyClient)
    resp = client.post("/api/settings/external-provider/test", json={
        "service": "gemini", "base_url": "", "model": "model-x",
        "api_key": FAKE_KEY})
    assert resp.json()["code"] == "invalid_key"
    assert FAKE_KEY not in resp.text

    monkeypatch.setattr(
        providers.httpx, "AsyncClient",
        _fake_client_factory([], exc=httpx.ConnectError("contoh")))
    resp = client.post("/api/settings/external-provider/test", json={
        "service": "gemini", "base_url": "", "model": "model-x",
        "api_key": FAKE_KEY})
    assert resp.json()["code"] == "network"
    assert FAKE_KEY not in resp.text


def test_prefer_external_order_is_explicit(monkeypatch):
    calls = []
    monkeypatch.setattr(providers.httpx, "AsyncClient",
                        _fake_client_factory(calls))

    async def fake_ollama_status():
        return {"provider": "ollama", "url": settings.ollama_url,
                "available": True, "models": ["model-lokal"]}
    monkeypatch.setattr(providers, "ollama_status", fake_ollama_status)

    # Bawaan otomatis: Ollama lokal dulu.
    assert _save_gemini(prefer_external=False).status_code == 200
    _, provider, _ = asyncio.run(providers.generate("sistem", "halo"))
    assert provider == "ollama"

    # Pilihan eksplisit pengguna: layanan internet dulu.
    assert _save_gemini(prefer_external=True).status_code == 200
    text, provider, model = asyncio.run(providers.generate("sistem", "halo"))
    assert provider == "openai-compatible"
    assert model == external_provider.GEMINI_DEFAULT_MODEL
    assert text == "ok dari layanan contoh"


def _fake_ollama_status(monkeypatch):
    async def fake_status():
        return {"provider": "ollama", "url": settings.ollama_url,
                "available": True, "models": ["model-lokal"]}
    monkeypatch.setattr(providers, "ollama_status", fake_status)


def test_ollama_payload_disables_thinking_and_caps_output(monkeypatch):
    calls = []
    monkeypatch.setattr(providers.httpx, "AsyncClient",
                        _fake_client_factory(calls))
    _fake_ollama_status(monkeypatch)
    text, provider, model = asyncio.run(providers.generate(
        "sistem", "halo", provider="ollama", max_output_tokens=123))
    assert (text, provider, model) == (
        "ok dari layanan contoh", "ollama", "model-lokal")
    payload = calls[0]["json"]
    # Model berpikir tidak boleh menghabiskan menit untuk jawaban tool.
    assert payload["think"] is False
    assert payload["options"] == {"num_predict": 123}
    assert payload["stream"] is False
    # Tanpa anggaran dari pemanggil: think tetap mati, tanpa options.
    calls.clear()
    asyncio.run(providers.generate("sistem", "halo", provider="ollama"))
    assert calls[0]["json"]["think"] is False
    assert "options" not in calls[0]["json"]


def test_ollama_old_version_400_retries_once_without_think(monkeypatch):
    calls = []

    class _OldOllamaClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, headers=None, json=None):
            calls.append(json or {})
            if "think" in (json or {}):
                return _FakeResponse(
                    400, {"error": "unknown field think"})
            return _FakeResponse(
                200, {"message": {"content": "ok tanpa think"}})

    monkeypatch.setattr(providers.httpx, "AsyncClient", _OldOllamaClient)
    _fake_ollama_status(monkeypatch)
    text, provider, _ = asyncio.run(providers.generate(
        "sistem", "halo", provider="ollama", max_output_tokens=64))
    assert (text, provider) == ("ok tanpa think", "ollama")
    assert len(calls) == 2
    assert calls[0]["think"] is False
    assert "think" not in calls[1]
    # Anggaran keluaran tetap dibawa pada percobaan ulang.
    assert calls[1]["options"] == {"num_predict": 64}

    # 400 yang menetap: tepat satu percobaan ulang, lalu gagal jujur.
    calls.clear()

    class _Always400Client(_OldOllamaClient):
        async def post(self, url, headers=None, json=None):
            calls.append(json or {})
            return _FakeResponse(400, {"error": "bad request"})

    monkeypatch.setattr(providers.httpx, "AsyncClient", _Always400Client)
    with pytest.raises(providers.ProviderUnavailable):
        asyncio.run(providers.generate(
            "sistem", "halo", provider="ollama"))
    assert len(calls) == 2
    assert "think" not in calls[1]


def test_doc_qa_never_uses_external_provider(monkeypatch):
    calls = []
    monkeypatch.setattr(providers.httpx, "AsyncClient",
                        _fake_client_factory(calls))
    assert _save_gemini(prefer_external=True).status_code == 200
    extract = client.post("/api/doc-qa/extract", files={
        "file": ("kedai.txt",
                 "Kedai buka jam tujuh pagi setiap hari.".encode(),
                 "text/plain")})
    assert extract.status_code == 200, extract.text
    chunks = extract.json()["chunks"]
    ask = client.post("/api/doc-qa/ask", json={
        "filename": "kedai.txt", "question": "jam berapa kedai buka?",
        "chunks": chunks})
    assert ask.status_code == 200, ask.text
    # Tanpa Ollama nyata: potongan + prompt, bukan jawaban internet.
    assert ask.json()["mode"] in ("no-model", "ollama")
    external_calls = [c for c in calls if "generativelanguage" in c["url"]]
    assert external_calls == []


def test_non_admin_cannot_change_provider():
    status = client.get("/api/auth/status").json()
    if not status.get("auth_enabled"):
        reg = client.post("/api/auth/register", json={
            "username": "admin-ext", "password": "admin-kuat-sekali"})
        assert reg.status_code == 200, reg.text
        client.headers.update(
            {"Authorization": f"Bearer {reg.json()['token']}"})
    # Registrasi lokal tertutup secara default; buka sengaja seperti
    # operator mesin bersama (ACE_ALLOW_LOCAL_REGISTRATION=1).
    object.__setattr__(settings, "allow_local_registration", True)
    try:
        reg = client.post("/api/auth/register", json={
            "username": "pengguna-ext", "password": "pengguna-kuat"})
    finally:
        object.__setattr__(settings, "allow_local_registration", False)
    if reg.status_code != 200:  # sudah ada dari jalan sebelumnya
        reg = client.post("/api/auth/login", json={
            "username": "pengguna-ext", "password": "pengguna-kuat"})
    assert reg.status_code == 200, reg.text
    assert reg.json()["user"]["role"] == "user"
    user_headers = {"Authorization": f"Bearer {reg.json()['token']}"}
    resp = client.put("/api/settings/external-provider", json={
        "service": "gemini", "base_url": "", "model": "model-x",
        "api_key": FAKE_KEY}, headers=user_headers)
    assert resp.status_code == 403
    assert "admin" in resp.json()["detail"].lower()
    resp = client.delete("/api/settings/external-provider",
                         headers=user_headers)
    assert resp.status_code == 403
    status = client.get("/api/settings/external-provider",
                        headers=user_headers).json()
    assert status["can_edit"] is False
    assert FAKE_KEY not in str(status)
