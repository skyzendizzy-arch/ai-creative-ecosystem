"""Fondasi edisi publik: fail-closed, isolasi pemilik, kuota AI.

Mode publik diuji dalam subprocess karena konfigurasi dibaca saat
import. Provider diganti fake di dalam subprocess; tidak ada panggilan
eksternal dan tidak ada kunci asli.
"""
import dataclasses
import json
import os
import subprocess
import sys
import tempfile
import textwrap
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import settings, validate_settings  # noqa: E402


def test_default_edition_is_local_and_valid():
    assert settings.edition == "local"
    validate_settings(settings)


def test_public_config_rejects_unsafe_or_incomplete_values():
    base = dataclasses.replace(
        settings,
        edition="public",
        cors_origins=("https://app.example.com",),
        cors_origins_explicit=True,
        session_secret="s" * 40,
        operator_secret="o" * 40,
        operator_usernames=("operator",),
        external_base_url="https://provider.example/v1",
        external_model="fake-model",
        external_api_key="fake-key-for-test",
        max_upload_mb=25,
    )
    validate_settings(base)  # konfigurasi lengkap diterima

    unsafe = [
        {"cors_origins_explicit": False},
        {"cors_origins": ("*",)},
        {"cors_origins": ("http://app.example.com",)},
        {"session_secret": "pendek"},
        {"operator_secret": "s" * 40},
        {"operator_usernames": ()},
        {"external_api_key": ""},
        {"external_base_url": "http://provider.example/v1"},
        {"public_daily_ai_requests": 0},
        {"public_daily_budget_units": 1},
        {"max_upload_mb": 200},
    ]
    for change in unsafe:
        try:
            validate_settings(dataclasses.replace(base, **change))
        except ValueError:
            pass
        else:
            raise AssertionError(f"konfigurasi tidak aman diterima: {change}")


def test_public_foundation_end_to_end_with_fake_provider():
    script = textwrap.dedent("""
        import json
        from fastapi.testclient import TestClient
        from app import db, providers
        from app.main import app

        calls = {"count": 0}
        async def fake_generate(system, user, model="", provider="",
                                max_output_tokens=None):
            calls["count"] += 1
            assert max_output_tokens == 2048
            return "Hasil fake terpusat.", "openai-compatible", "fake-model"
        providers.generate = fake_generate

        client = TestClient(app, base_url="https://app.example.com")
        def auth(token):
            return {"Authorization": f"Bearer {token}"}

        # Publik wajib masuk, katalog/health boleh dibuka.
        assert client.get("/api/health").json()["edition"] == "public"
        catalog = client.get("/api/catalog")
        assert catalog.status_code == 200
        assert catalog.json()["public_readiness_counts"] == {
            "central_ai": 66, "browser": 7,
            "media_unavailable": 24, "public_ready": 73, "total": 97}
        assert sum(1 for tool in catalog.json()["tools"]
                   if tool["public_readiness"] == "media_unavailable") == 24
        assert client.get("/api/projects").status_code == 401

        # Pendaftar pertama bukan admin; nama operator tidak bisa diserobot.
        a = client.post("/api/auth/register", json={
            "username": "penggunaa", "password": "kata-sandi-a"})
        assert a.status_code == 200, a.text
        assert a.json()["user"]["role"] == "user"
        token_a = a.json()["token"]
        squat = client.post("/api/auth/register", json={
            "username": "operator", "password": "kata-sandi-x"})
        assert squat.status_code == 422
        op = client.post("/api/auth/register", json={
            "username": "operator", "password": "kata-sandi-op",
            "operator_secret": "o" * 40})
        assert op.status_code == 200, op.text
        assert op.json()["user"]["role"] == "admin"
        token_op = op.json()["token"]
        b = client.post("/api/auth/register", json={
            "username": "penggunab", "password": "kata-sandi-b"})
        token_b = b.json()["token"]
        ha, hb, hop = auth(token_a), auth(token_b), auth(token_op)

        status = client.get("/api/auth/status", headers=ha).json()
        assert status["edition"] == "public"
        assert status["usage"]["requests_remaining"] == 2

        # Proyek: B tidak bisa membaca/mengubah/menghapus/mengekspor A.
        project = client.post("/api/projects", headers=ha, json={
            "title": "Rahasia A", "content": "isi A"}).json()
        pid = project["id"]
        assert client.get("/api/projects", headers=hb).json()["projects"] == []
        assert client.get(f"/api/projects/{pid}", headers=hb).status_code == 404
        assert client.put(f"/api/projects/{pid}", headers=hb, json={
            "title": "Diambil B", "content": "x"}).status_code == 404
        assert client.delete(f"/api/projects/{pid}", headers=hb).status_code == 404
        assert client.get(f"/api/projects/{pid}/export", headers=hb).status_code == 404
        assert client.get(f"/api/projects/{pid}", headers=ha).status_code == 200

        # Data lama tanpa pemilik tidak bocor ke pengguna publik.
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO projects (id, title, content, created_at, "
                "updated_at, owner_id) VALUES ('legacy1','Lama','rahasia',?,?,NULL)",
                (db.now(), db.now()))
        assert client.get("/api/projects/legacy1", headers=ha).status_code == 404
        assert all(p["id"] != "legacy1" for p in
                   client.get("/api/projects", headers=ha).json()["projects"])

        # Riwayat lokal A terisolasi dari B.
        local = client.post(
            "/api/skills/skill-creator-hashtag-generator/execute",
            headers=ha, json={"inputs": {"brief": "kopi rumahan pemula"}})
        assert local.status_code == 200, local.text
        exec_id = local.json()["execution_id"]
        assert client.get("/api/executions", headers=hb).json()["total"] == 0
        assert client.post("/api/executions/delete", headers=hb,
                           json={"ids": [exec_id]}).json()["deleted"] == 0
        assert client.get("/api/executions", headers=ha).json()["total"] == 1

        # Workflow + jadwal A terisolasi dari B.
        wf = client.post("/api/workflows", headers=ha, json={
            "name": "Alur A",
            "steps": [{"skill_id": "skill-creator-hashtag-generator"}]}).json()
        wid = wf["id"]
        assert client.get("/api/workflows", headers=hb).json()["workflows"] == []
        assert client.post(f"/api/workflows/{wid}/run", headers=hb,
                           json={"inputs": {"brief": "kopi"}}).status_code == 404
        assert client.delete(f"/api/workflows/{wid}", headers=hb).status_code == 404
        assert client.post("/api/schedules", headers=hb, json={
            "workflow_id": wid, "interval_minutes": 60,
            "inputs": {"brief": "kopi"}}).status_code == 404
        sched = client.post("/api/schedules", headers=ha, json={
            "workflow_id": wid, "interval_minutes": 60,
            "inputs": {"brief": "kopi"}})
        assert sched.status_code == 200, sched.text
        sid = sched.json()["id"]
        assert "owner_id" not in sched.json()
        assert client.get("/api/schedules", headers=hb).json()["schedules"] == []
        assert client.post(f"/api/schedules/{sid}/toggle", headers=hb).status_code == 404
        assert client.delete(f"/api/schedules/{sid}", headers=hb).status_code == 404

        # Route global/media/provider ditutup untuk biasa dan operator.
        for headers in (ha, hop):
            assert client.get("/api/backup", headers=headers).status_code == 403
            assert client.post("/api/backup/restore", headers=headers,
                               files={"file": ("x.zip", b"x", "application/zip")}).status_code == 403
            assert client.post("/api/skills/skill-creator-hook-generator/toggle",
                               headers=headers).status_code == 403
            assert client.post("/api/skills/import", headers=headers,
                               json={"manifest": {}, "instructions": "x"}).status_code == 403
            assert client.put("/api/settings/external-provider", headers=headers,
                              json={"service": "gemini", "model": "x",
                                    "api_key": "tidak-boleh"}).status_code == 403
            assert client.delete("/api/settings/external-provider",
                                 headers=headers).status_code == 403
            assert client.post("/api/settings/external-provider/test",
                               headers=headers, json={}).status_code == 403
            assert client.get("/api/system", headers=headers).status_code == 403
            assert client.get("/api/media/operations", headers=headers).status_code == 403
            assert client.post("/api/doc-qa/ask", headers=headers, json={
                "question": "apa?", "chunks": [{"text": "isi"}]}).status_code == 403
        provider_status = client.get(
            "/api/settings/external-provider", headers=ha).json()
        assert provider_status["can_edit"] is False
        assert provider_status["model"] == ""
        assert provider_status["base_url"] == ""
        assert "fake-key" not in json.dumps(provider_status)

        # Media publik ditolak jujur, bukan panduan seolah siap.
        media = client.post(
            "/api/skills/skill-clipper-subtitle-generator/execute",
            headers=ha, json={"inputs": {"brief": "buat subtitle"}})
        assert media.status_code == 409, media.text
        assert "belum tersedia di edisi publik" in media.text
        preview = client.post(
            "/api/skills/skill-creator-hook-generator/preview",
            headers=ha, json={"inputs": {"brief": "kopi"}})
        assert preview.status_code == 403, preview.text
        media_wf = client.post("/api/workflows", headers=ha, json={
            "name": "Media publik",
            "steps": [{"skill_id": "skill-clipper-subtitle-generator"}]})
        assert media_wf.status_code == 409, media_wf.text

        # AI tool + chat melewati gateway; kuota 2/hari.
        brief = "brief-rahasia-a"
        tool = client.post(
            "/api/skills/skill-creator-hook-generator/execute",
            headers=ha, json={"inputs": {"brief": brief,
                                        "language": "Bahasa Indonesia"}})
        assert tool.status_code == 200, tool.text
        assert tool.json()["model"] == ""
        assert calls["count"] == 1
        chat = client.post("/api/chat", headers=ha, json={
            "messages": [{"role": "user", "content": "bantu hook kopi"}],
            "language": "English"})
        assert chat.status_code == 200 and chat.json()["ok"] is True, chat.text
        assert chat.json()["usage"]["requests_remaining"] == 0
        assert calls["count"] == 2

        # Kuota habis: provider tidak dipanggil lagi.
        quota = client.post(
            "/api/skills/skill-creator-hook-generator/execute",
            headers=ha, json={"inputs": {"brief": "lagi",
                                        "language": "English"}})
        assert quota.status_code == 429, quota.text
        assert quota.json()["detail"]["code"] == "quota_exceeded"
        assert "allowance" in quota.json()["detail"]["detail"]
        assert calls["count"] == 2

        # Langkah workflow LLM juga melewati gateway yang sama.
        wf_b = client.post("/api/workflows", headers=hb, json={
            "name": "Alur AI B",
            "steps": [{"skill_id": "skill-creator-hook-generator"}]}).json()
        run_b = client.post(f"/api/workflows/{wf_b['id']}/run", headers=hb,
                            json={"inputs": {"brief": "kopi B"}})
        assert run_b.status_code == 200, run_b.text
        assert run_b.json()["results"][0]["status"] == "completed"
        assert calls["count"] == 3

        # Masukan terlalu panjang ditolak sebelum provider.
        too_long = client.post(
            "/api/skills/skill-creator-hook-generator/execute",
            headers=hb, json={"inputs": {"brief": "x" * 10000}})
        assert too_long.status_code == 429, too_long.text
        assert too_long.json()["detail"]["code"] == "input_too_long"
        assert calls["count"] == 3

        # Pemutus anggaran global: isi buku besar mendekati pagu.
        from datetime import datetime, timezone
        period = datetime.now(timezone.utc).date().isoformat()
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO ai_usage (id, owner_id, period, feature, "
                "input_chars, estimated_units, status, created_at) "
                "VALUES ('budget-fill','orang-lain',?,'uji',0,19999,"
                "'completed',?)", (period, db.now()))
        budget = client.post(
            "/api/skills/skill-creator-hook-generator/execute",
            headers=hb, json={"inputs": {"brief": "kopi"}})
        assert budget.status_code == 429, budget.text
        assert budget.json()["detail"]["code"] == "budget_exhausted"
        assert calls["count"] == 3

        # Buku besar tidak memuat brief/kunci.
        with db.connect() as conn:
            rows = [dict(r) for r in conn.execute("SELECT * FROM ai_usage")]
        ledger = json.dumps(rows)
        assert brief not in ledger
        assert "fake-key-for-test" not in ledger
        assert any(r["status"] == "completed" for r in rows)

        print(json.dumps({"ok": True, "provider_calls": calls["count"]}))
    """)
    env = {
        **os.environ,
        "ACE_EDITION": "public",
        "ACE_DATA_DIR": tempfile.mkdtemp(prefix="ace-public-test-"),
        "ACE_CORS_ORIGINS": "https://app.example.com",
        "ACE_SESSION_SECRET": "s" * 40,
        "ACE_OPERATOR_SECRET": "o" * 40,
        "ACE_OPERATOR_USERNAMES": "operator",
        "ACE_EXTERNAL_BASE_URL": "https://provider.example/v1",
        "ACE_EXTERNAL_MODEL": "fake-model",
        "ACE_EXTERNAL_API_KEY": "fake-key-for-test",
        "ACE_MAX_UPLOAD_MB": "25",
        "ACE_PUBLIC_DAILY_AI_REQUESTS": "2",
        "ACE_PUBLIC_DAILY_AI_UNITS": "20000",
        "ACE_PUBLIC_DAILY_BUDGET_UNITS": "20000",
        "ACE_PUBLIC_AI_MAX_INPUT_CHARS": "12000",
        "ACE_PUBLIC_AI_MAX_OUTPUT_TOKENS": "2048",
    }
    backend = Path(__file__).resolve().parents[1]
    result = subprocess.run(
        [sys.executable, "-c", script], cwd=backend, env=env,
        capture_output=True, text=True, timeout=120)
    assert result.returncode == 0, result.stdout + result.stderr
    assert json.loads(result.stdout.strip().splitlines()[-1]) == {
        "ok": True, "provider_calls": 3}
