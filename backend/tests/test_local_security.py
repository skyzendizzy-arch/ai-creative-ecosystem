"""Keamanan lokal bersama (v5.62.0): registrasi tertutup, backfill
data lama ke admin pertama, isolasi antar-akun, tindakan global
khusus admin, CSRF/DNS-rebinding, dan pemakaian ulang kunci provider.

Semua skenario berjalan di subprocess dengan data/skills temp dan
kunci palsu; tidak menyentuh data asli dan tidak memanggil jaringan.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import textwrap
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
BACKEND = Path(__file__).resolve().parents[1]


def _run(script: str, env_extra: dict | None = None):
    root = Path(tempfile.mkdtemp(prefix="ace-local-sec-"))
    skills_copy = root / "skills"
    shutil.copytree(REPO / "skills", skills_copy)
    env = {
        **os.environ,
        "ACE_EDITION": "local",
        "ACE_DATA_DIR": str(root / "data"),
        "ACE_SKILLS_DIR": str(skills_copy),
    }
    env.pop("ACE_ALLOW_LOCAL_REGISTRATION", None)
    env.pop("ACE_ALLOWED_HOSTS", None)
    env.pop("ACE_CORS_ORIGINS", None)
    env.update(env_extra or {})
    result = subprocess.run(
        [sys.executable, "-c", textwrap.dedent(script)], cwd=BACKEND,
        env=env, capture_output=True, text=True, timeout=180)
    assert result.returncode == 0, result.stdout + result.stderr


def test_registration_closed_by_default_and_legacy_backfilled_to_admin():
    _run("""
        from fastapi.testclient import TestClient
        from app import db
        from app.main import app

        client = TestClient(app, base_url="http://127.0.0.1")
        now = db.now()
        # Data lama sebelum ada akun: semua owner_id NULL.
        with db.connect() as conn:
            conn.execute("INSERT INTO projects (id,title,content,created_at,updated_at,owner_id) VALUES ('legacy-p','Lama','isi',?,?,NULL)", (now, now))
            conn.execute("INSERT INTO executions (id,skill_id,inputs_json,output,status,created_at,owner_id) VALUES ('legacy-e','s','{}','hasil','completed',?,NULL)", (now,))
            conn.execute("INSERT INTO workflows (id,name,steps_json,created_at,updated_at,owner_id) VALUES ('legacy-w','Alur lama','[]',?,?,NULL)", (now, now))
            conn.execute("INSERT INTO schedules (id,workflow_id,interval_minutes,inputs_json,enabled,next_run_at,created_at,owner_id) VALUES ('legacy-s','legacy-w',60,'{}',1,?,?,NULL)", (now, now))
            conn.execute("INSERT INTO product_profiles (id,owner_id,name,facts,created_at,updated_at) VALUES ('legacy-prod',NULL,'Produk lama','fakta',?,?)", (now, now))
            conn.execute("INSERT INTO product_packages (id,owner_id,product_id,created_at,updated_at) VALUES ('legacy-pack',NULL,'legacy-prod',?,?)", (now, now))
            conn.execute("INSERT INTO validation_events (id,owner_id,package_id,event_type,created_at) VALUES ('legacy-v',NULL,'legacy-pack','completed',?)", (now,))
            conn.execute("INSERT INTO url_clip_jobs (id,owner_id,source_host,source_name,source_path,status,method,created_at,expires_at) VALUES ('legacy-clip',NULL,'media.example','lama.mp4','','ready','timing-rule-based-no-transcript',?,?)", (now, '2999-01-01T00:00:00+00:00'))

        status = client.get("/api/auth/status").json()
        assert status["registration_open"] is True
        assert status["capabilities"]["can_backup"] is True

        reg = client.post("/api/auth/register", json={
            "username": "pemilik", "password": "kata-sandi-pemilik"})
        assert reg.status_code == 200, reg.text
        assert reg.json()["user"]["role"] == "admin"
        admin_id = reg.json()["user"]["id"]
        ha = {"Authorization": "Bearer " + reg.json()["token"]}

        # Backfill sekali: data lama jadi milik admin, bukan hilang.
        with db.connect() as conn:
            for table, row_id in (
                    ("projects", "legacy-p"), ("executions", "legacy-e"),
                    ("workflows", "legacy-w"), ("schedules", "legacy-s"),
                    ("product_profiles", "legacy-prod"),
                    ("product_packages", "legacy-pack"),
                    ("validation_events", "legacy-v"),
                    ("url_clip_jobs", "legacy-clip")):
                owner = conn.execute(
                    f"SELECT owner_id FROM {table} WHERE id=?",
                    (row_id,)).fetchone()[0]
                assert owner == admin_id, (table, owner)
        assert client.get("/api/projects/legacy-p", headers=ha).status_code == 200

        # Registrasi kedua ditolak secara default.
        status = client.get("/api/auth/status", headers=ha).json()
        assert status["registration_open"] is False
        assert status["capabilities"] == {
            "can_backup": True, "can_manage_skills": True,
            "can_view_system": True, "can_manage_provider": True}
        second = client.post("/api/auth/register", json={
            "username": "orang-asing", "password": "kata-sandi-asing"})
        assert second.status_code == 403, second.text
    """)


def test_registration_env_opens_deliberately():
    _run("""
        from fastapi.testclient import TestClient
        from app.main import app
        client = TestClient(app, base_url="http://127.0.0.1")
        first = client.post("/api/auth/register", json={
            "username": "pemilik", "password": "kata-sandi-pemilik"})
        assert first.json()["user"]["role"] == "admin"
        second = client.post("/api/auth/register", json={
            "username": "pengguna", "password": "kata-sandi-pengguna"})
        assert second.status_code == 200, second.text
        assert second.json()["user"]["role"] == "user"
    """, {"ACE_ALLOW_LOCAL_REGISTRATION": "1"})


def test_shared_machine_isolation_and_global_admin_only():
    _run("""
        import asyncio
        import json
        from fastapi.testclient import TestClient
        from app import db, main as main_module
        from app.main import app

        client = TestClient(app, base_url="http://127.0.0.1")
        def register(name):
            resp = client.post("/api/auth/register", json={
                "username": name, "password": "kata-sandi-" + name})
            assert resp.status_code == 200, resp.text
            return resp.json()
        admin = register("pemilik")
        b = register("penggunab")
        c = register("penggunac")
        ha = {"Authorization": "Bearer " + admin["token"]}
        hb = {"Authorization": "Bearer " + b["token"]}
        hc = {"Authorization": "Bearer " + c["token"]}

        status_b = client.get("/api/auth/status", headers=hb).json()
        assert status_b["capabilities"] == {
            "can_backup": False, "can_manage_skills": False,
            "can_view_system": False, "can_manage_provider": False}

        # --- Data milik B di semua permukaan ---
        project = client.post("/api/projects", headers=hb, json={
            "title": "Rahasia B", "content": "isi B"}).json()
        pid = project["id"]
        local = client.post(
            "/api/skills/skill-creator-hashtag-generator/execute",
            headers=hb, json={"inputs": {"brief": "kopi rumahan pemula"}})
        assert local.status_code == 200, local.text
        exec_id = local.json()["execution_id"]
        wf = client.post("/api/workflows", headers=hb, json={
            "name": "Alur B",
            "steps": [{"skill_id": "skill-creator-hashtag-generator"}]}).json()
        wid = wf["id"]
        sched = client.post("/api/schedules", headers=hb, json={
            "workflow_id": wid, "interval_minutes": 60,
            "inputs": {"brief": "kopi B"}})
        assert sched.status_code == 200, sched.text
        sid = sched.json()["id"]
        product = client.post("/api/product-content/products", headers=hb, json={
            "name": "Produk B", "facts": "fakta B", "platform": "TikTok"})
        assert product.status_code == 200, product.text
        prod_id = product.json()["id"]
        package = client.post("/api/product-content/packages", headers=hb, json={
            "product_id": prod_id, "angle": "A", "hook": "Hook B?",
            "package": {"script_scenes": [], "caption": "B", "cta": "Klik",
                        "hashtags": [], "disclosure": "Disclosure"}})
        assert package.status_code == 200, package.text
        pack_id = package.json()["id"]
        now = db.now()
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO url_clip_jobs (id,owner_id,source_host,source_name,source_path,status,stage,method,created_at,expires_at) VALUES ('clip-b',?,'media.example','b.mp4','','ready','ready','timing-rule-based-no-transcript',?,?)",
                (b["user"]["id"], now, "2999-01-01T00:00:00+00:00"))
            # Baris legacy NULL sesudah akun aktif (mis. hasil restore):
            # hanya admin yang boleh melihatnya.
            conn.execute("INSERT INTO projects (id,title,content,created_at,updated_at,owner_id) VALUES ('legacy2','Legacy','rahasia lama',?,?,NULL)", (now, now))
            conn.execute("INSERT INTO url_clip_jobs (id,owner_id,source_host,source_name,source_path,status,stage,method,created_at,expires_at) VALUES ('clip-legacy',NULL,'media.example','lama.mp4','','ready','ready','timing-rule-based-no-transcript',?,?)", (now, "2999-01-01T00:00:00+00:00"))

        # --- C tidak bisa menyentuh data B ---
        assert client.get("/api/projects", headers=hc).json()["projects"] == []
        assert client.get(f"/api/projects/{pid}", headers=hc).status_code == 404
        assert client.put(f"/api/projects/{pid}", headers=hc, json={
            "title": "Diambil", "content": "x"}).status_code == 404
        assert client.delete(f"/api/projects/{pid}", headers=hc).status_code == 404
        assert client.get(f"/api/projects/{pid}/export", headers=hc).status_code == 404
        assert client.get("/api/executions", headers=hc).json()["total"] == 0
        assert client.post("/api/executions/delete", headers=hc,
                           json={"ids": [exec_id]}).json()["deleted"] == 0
        assert client.delete(f"/api/executions/{exec_id}", headers=hc).status_code == 404
        assert client.get("/api/workflows", headers=hc).json()["workflows"] == []
        assert client.post(f"/api/workflows/{wid}/run", headers=hc,
                           json={"inputs": {"brief": "kopi"}}).status_code == 404
        assert client.delete(f"/api/workflows/{wid}", headers=hc).status_code == 404
        assert client.post("/api/schedules", headers=hc, json={
            "workflow_id": wid, "interval_minutes": 60}).status_code == 404
        assert client.get("/api/schedules", headers=hc).json()["schedules"] == []
        assert client.post(f"/api/schedules/{sid}/toggle", headers=hc).status_code == 404
        assert client.delete(f"/api/schedules/{sid}", headers=hc).status_code == 404
        home_c = client.get("/api/product-content", headers=hc).json()
        assert home_c["products"] == [] and home_c["packages"] == []
        assert client.post("/api/product-content/hooks", headers=hc,
                           json={"product_id": prod_id}).status_code == 404
        assert client.post("/api/product-content/claim-check", headers=hc, json={
            "product_id": prod_id, "package": {}}).status_code == 404
        assert client.put(f"/api/product-content/packages/{pack_id}",
                          headers=hc, json={"status": "posted"}).status_code == 404
        assert client.delete(f"/api/product-content/packages/{pack_id}",
                             headers=hc).status_code == 404
        assert client.put(f"/api/product-content/products/{prod_id}", headers=hc, json={
            "name": "Diambil", "facts": "x", "platform": "TikTok"}).status_code == 404
        assert client.delete(f"/api/product-content/products/{prod_id}",
                             headers=hc).status_code == 404
        assert client.post("/api/product-content/validation-events", headers=hc, json={
            "event_type": "posted", "package_id": pack_id,
            "consent": True}).status_code == 404
        assert client.get("/api/media/url-clipper/clip-b", headers=hc).status_code == 404
        assert client.post("/api/media/url-clipper/clip-b/render", headers=hc,
                           json={"rank": 1}).status_code == 404
        assert client.delete("/api/media/url-clipper/clip-b", headers=hc).status_code == 404
        # Admin pun tidak membaca data milik B; legacy hanya admin.
        assert client.get(f"/api/projects/{pid}", headers=ha).status_code == 404
        assert client.get("/api/media/url-clipper/clip-b", headers=ha).status_code == 404
        assert client.get("/api/projects/legacy2", headers=hb).status_code == 404
        assert client.get("/api/projects/legacy2", headers=ha).status_code == 200
        assert client.get("/api/media/url-clipper/clip-legacy", headers=hb).status_code == 404
        legacy_job = client.get("/api/media/url-clipper/clip-legacy", headers=ha)
        assert legacy_job.status_code == 200, legacy_job.text
        assert legacy_job.json()["stage"] == "ready"
        assert legacy_job.json()["error_message"] == ""

        # --- Jadwal B berjalan sebagai B, bukan memakai data C/admin ---
        with db.connect() as conn:
            conn.execute("UPDATE schedules SET next_run_at=? WHERE id=?",
                         ("2000-01-01T00:00:00+00:00", sid))
        ran = asyncio.run(main_module._run_due_schedules())
        assert ran == 1
        assert client.get("/api/executions", headers=hb).json()["total"] >= 2
        assert client.get("/api/executions", headers=hc).json()["total"] == 0

        # --- Tindakan global: non-admin ditolak, UI biasa tetap jalan ---
        skill_id = client.get("/api/skills", headers=hb).json()["skills"][0]["id"]
        assert client.get("/api/catalog", headers=hb).status_code == 200
        assert client.get(f"/api/skills/{skill_id}", headers=hb).status_code == 200
        assert client.get("/api/backup", headers=hb).status_code == 403
        assert client.post("/api/backup/restore", headers=hb, files={
            "file": ("x.zip", b"x", "application/zip")}).status_code == 403
        assert client.get("/api/skills/export", headers=hb).status_code == 403
        assert client.post("/api/skills/import", headers=hb, json={
            "manifest": {}, "instructions": "x"}).status_code == 403
        assert client.post(f"/api/skills/{skill_id}/toggle", headers=hb).status_code == 403
        assert client.put(f"/api/skills/{skill_id}/instructions", headers=hb, json={
            "instructions": "x" * 60}).status_code == 403
        assert client.get(f"/api/skills/{skill_id}/versions", headers=hb).status_code == 403
        assert client.post(
            f"/api/skills/{skill_id}/versions/apa-saja/restore",
            headers=hb).status_code == 403
        assert client.get("/api/system", headers=hb).status_code == 403
        assert client.post("/api/models/benchmark", headers=hb, json={
            "inputs": {}}).status_code == 403
        assert client.put("/api/settings/external-provider", headers=hb, json={
            "service": "gemini", "model": "x",
            "api_key": "palsu"}).status_code == 403
        assert client.delete("/api/settings/external-provider",
                             headers=hb).status_code == 403
        assert client.post("/api/settings/external-provider/test",
                           headers=hb, json={}).status_code == 403

        # Readiness/models boleh untuk user login, detail teredaksi.
        readiness = client.get("/api/readiness", headers=hb)
        assert readiness.status_code == 200, readiness.text
        assert readiness.json()["ram_gb"] is None
        assert all(p["detail"] in ("Siap dipakai.",
                                   "Belum siap. Minta admin mesin ini memeriksanya ya.")
                   for p in readiness.json()["parts"])
        models = client.get("/api/models", headers=hb)
        assert models.status_code == 200, models.text
        assert models.json()["ollama"]["url"] == ""
        assert models.json()["ollama"]["models"] == []
        assert models.json()["external"]["models"] == []
        assert models.json()["ram_gb"] is None

        # Provider status non-admin teredaksi seperti publik.
        saved = client.put("/api/settings/external-provider", headers=ha, json={
            "service": "gemini", "base_url": "", "model": "model-admin",
            "api_key": "kunci-palsu-admin"})
        assert saved.status_code == 200, saved.text
        status_b = client.get("/api/settings/external-provider", headers=hb).json()
        assert status_b["configured"] is True
        assert status_b["can_edit"] is False
        assert status_b["base_url"] == "" and status_b["model"] == ""
        assert "kunci-palsu-admin" not in json.dumps(status_b)
        status_a = client.get("/api/settings/external-provider", headers=ha).json()
        assert status_a["model"] == "model-admin"
        assert status_a["base_url"] != ""

        # Admin tetap bisa tindakan global.
        assert client.get("/api/backup", headers=ha).status_code == 200
        assert client.get("/api/skills/export", headers=ha).status_code == 200
        assert client.get("/api/system", headers=ha).status_code == 200
        assert client.get(f"/api/skills/{skill_id}/versions",
                          headers=ha).status_code == 200
        toggled = client.post(f"/api/skills/{skill_id}/toggle", headers=ha)
        assert toggled.status_code == 200
        client.post(f"/api/skills/{skill_id}/toggle", headers=ha)
    """, {"ACE_ALLOW_LOCAL_REGISTRATION": "1"})


def test_csrf_and_dns_rebinding_rejected_loopback_allowed():
    _run("""
        from fastapi.testclient import TestClient
        from app.main import app
        client = TestClient(app, base_url="http://127.0.0.1")
        evil_origin = {"Origin": "https://evil.example"}

        # Host asing (DNS rebinding) ditolak walau tanpa Origin.
        assert client.get("/api/health", headers={
            "Host": "evil.example"}).status_code == 403
        assert client.post("/api/projects", headers={"Host": "evil.example"},
                           json={"title": "Rebind", "content": "x"}).status_code == 403
        # Origin asing: JSON, multipart, dan no-body semuanya ditolak.
        assert client.post("/api/projects", headers=evil_origin, json={
            "title": "CSRF", "content": "x"}).status_code == 403
        assert client.post("/api/backup/restore", headers=evil_origin, files={
            "file": ("x.zip", b"x", "application/zip")}).status_code == 403
        skill_id = client.get("/api/skills").json()["skills"][0]["id"]
        assert client.post(f"/api/skills/{skill_id}/toggle",
                           headers=evil_origin).status_code == 403
        assert client.get("/api/catalog", headers=evil_origin).status_code == 403
        assert client.post("/api/projects", headers={
            "Referer": "https://evil.example/serang"}, json={
            "title": "CSRF", "content": "x"}).status_code == 403
        # Sec-Fetch-Site cross-site pada mutasi ditolak.
        assert client.post("/api/projects", headers={
            "Origin": "http://127.0.0.1",
            "Sec-Fetch-Site": "cross-site"}, json={
            "title": "CSRF", "content": "x"}).status_code == 403
        titles = [p["title"] for p in
                  client.get("/api/projects").json()["projects"]]
        assert "Rebind" not in titles and "CSRF" not in titles

        # Loopback port apa pun + same-origin + tanpa Origin (curl) sah.
        assert client.get("/api/health", headers={
            "Host": "localhost:8000"}).status_code == 200
        assert client.get("/api/health", headers={
            "Host": "[::1]:8000"}).status_code == 200
        assert client.get("/api/health", headers={
            "Host": "127.0.0.2:8000"}).status_code == 200
        for headers in ({"Origin": "http://localhost:5173"},
                        {"Origin": "http://127.0.0.1:9999"},
                        {"Origin": "http://127.0.0.1"},
                        {"Origin": "http://localhost:5173",
                         "Sec-Fetch-Site": "same-site"},
                        {}):
            resp = client.post("/api/projects", headers=headers, json={
                "title": "Sah", "content": "x"})
            assert resp.status_code == 200, (headers, resp.text)
    """)


def test_allowed_hosts_and_explicit_cors_origin():
    _run("""
        from fastapi.testclient import TestClient
        from app.main import app
        lan = TestClient(app, base_url="http://192.168.1.10:8000")
        assert lan.get("/api/health").status_code == 200
        resp = lan.post("/api/projects", headers={
            "Origin": "http://192.168.1.10:8000"}, json={
            "title": "LAN sah", "content": "x"})
        assert resp.status_code == 200, resp.text
        assert lan.get("/api/health", headers={
            "Host": "app.lan:1234"}).status_code == 200
        assert lan.get("/api/health", headers={
            "Host": "other.lan"}).status_code == 403
        assert lan.post("/api/projects", headers={
            "Origin": "https://evil.example"}, json={
            "title": "CSRF", "content": "x"}).status_code == 403
        # Origin CORS eksplisit boleh memanggil API loopback.
        local = TestClient(app, base_url="http://127.0.0.1")
        resp = local.post("/api/projects", headers={
            "Origin": "https://pages.example.com"}, json={
            "title": "Pages sah", "content": "x"})
        assert resp.status_code == 200, resp.text
        assert local.get("/api/health", headers={
            "Host": "pages.example.com"}).status_code == 200
    """, {"ACE_ALLOWED_HOSTS": "192.168.1.10:8000,app.lan",
          "ACE_CORS_ORIGINS": "https://pages.example.com"})


def test_provider_key_reuse_https_and_redirect():
    _run("""
        import asyncio
        from fastapi.testclient import TestClient
        from app import providers
        from app.main import app
        client = TestClient(app, base_url="http://127.0.0.1")
        fake_key = "kunci-palsu-uji"

        saved = client.put("/api/settings/external-provider", json={
            "service": "gemini", "base_url": "", "model": "model-satu",
            "api_key": fake_key})
        assert saved.status_code == 200, saved.text
        # Ganti model origin sama, kunci kosong: boleh.
        saved = client.put("/api/settings/external-provider", json={
            "service": "gemini", "base_url": "", "model": "model-dua",
            "api_key": ""})
        assert saved.status_code == 200, saved.text
        # Kunci lama ke origin lain tanpa konfirmasi: 409.
        moved = client.put("/api/settings/external-provider", json={
            "service": "custom", "base_url": "https://other.example/v1",
            "model": "model-x", "api_key": ""})
        assert moved.status_code == 409, moved.text
        assert fake_key not in moved.text
        moved = client.put("/api/settings/external-provider", json={
            "service": "custom", "base_url": "https://other.example/v1",
            "model": "model-x", "api_key": "", "confirm_key_reuse": True})
        assert moved.status_code == 200, moved.text
        assert moved.json()["key_installed"] is True
        # HTTP internet ditolak, HTTP loopback boleh.
        plain = client.put("/api/settings/external-provider", json={
            "service": "custom", "base_url": "http://other.example/v1",
            "model": "model-x", "api_key": fake_key})
        assert plain.status_code == 422, plain.text
        assert "https" in plain.json()["detail"]
        loop = client.put("/api/settings/external-provider", json={
            "service": "custom", "base_url": "http://127.0.0.1:9999/v1",
            "model": "model-x", "api_key": fake_key})
        assert loop.status_code == 200, loop.text

        # Tes koneksi: kunci tersimpan tidak dikirim ke origin lain
        # tanpa konfirmasi, dan redirect tidak diikuti.
        assert client.put("/api/settings/external-provider", json={
            "service": "gemini", "base_url": "", "model": "model-satu",
            "api_key": fake_key}).status_code == 200
        calls = []
        class FakeResponse:
            def __init__(self, status_code):
                self.status_code = status_code
            def json(self):
                return {"choices": [{"message": {"content": "ok"}}]}
        class FakeClient:
            def __init__(self, *args, **kwargs):
                calls.append({"kwargs": kwargs})
            async def __aenter__(self):
                return self
            async def __aexit__(self, *args):
                return False
            async def post(self, url, headers=None, json=None):
                calls.append({"url": url, "headers": headers or {}})
                return FakeResponse(200)
        providers.httpx.AsyncClient = FakeClient
        refused = client.post("/api/settings/external-provider/test", json={
            "service": "custom", "base_url": "https://other.example/v1",
            "model": "model-x", "api_key": ""})
        assert refused.status_code == 409, refused.text
        assert calls == []
        allowed = client.post("/api/settings/external-provider/test", json={
            "service": "custom", "base_url": "https://other.example/v1",
            "model": "model-x", "api_key": "", "confirm_key_reuse": True})
        assert allowed.status_code == 200, allowed.text
        assert allowed.json()["ok"] is True
        assert calls[0]["kwargs"]["follow_redirects"] is False
        assert calls[1]["headers"]["Authorization"] == "Bearer " + fake_key

        class RedirectClient(FakeClient):
            async def post(self, url, headers=None, json=None):
                calls.append({"url": url, "headers": headers or {}})
                return FakeResponse(302)
        providers.httpx.AsyncClient = RedirectClient
        result = asyncio.run(providers.test_external({
            "service": "custom", "base_url": "https://other.example/v1",
            "model": "model-x", "api_key": fake_key,
            "prefer_external": False}))
        assert result["ok"] is False
        assert fake_key not in str(result)
    """)
