"""Fabric versi ringan (v5.45.0): 5 tool baru kategori
extract/analyze/rate/improve/meta, Konteksku ikut prompt secara
transparan, dan struktur output ketat pada 17 skill (5 baru + 12
lama). Tanpa model, tool baru harus jujur: 503 + prompt panduan.
"""
import json
import os
import sys
import tempfile
from pathlib import Path

os.environ.setdefault("ACE_DATA_DIR", tempfile.mkdtemp(prefix="ace-fabric-"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import main as main_module  # noqa: E402
from app.main import app  # noqa: E402

client = TestClient(app, base_url="http://127.0.0.1")
ROOT = Path(__file__).resolve().parents[2]
CATALOG = json.loads((ROOT / "shared" / "tools.json").read_text(encoding="utf-8"))
NEW_TOOLS = {
    "writing-ambil-wawasan": "writing",
    "writing-bedah-klaim": "writing",
    "creator-nilai-kontenku": "creator",
    "writing-perbaiki-tulisanku": "writing",
    "writing-perbaiki-promptku": "writing",
}
TIGHTENED_OLD = [
    "creator-content-idea-generator", "creator-script-writer",
    "creator-blog-writer", "creator-content-planner",
    "creator-content-analyzer", "affiliate-campaign-planner",
    "affiliate-affiliate-copywriting", "design-brand-identity-assistant",
    "design-visual-content-planner", "music-songwriter",
    "writing-document-writer", "writing-research-assistant",
]


def _authenticate() -> None:
    status = client.get("/api/auth/status").json()
    if status.get("auth_enabled"):
        resp = client.post("/api/auth/login", json={
            "username": "sky", "password": "rahasia-kuat"})
        if resp.status_code != 200:
            resp = client.post("/api/auth/login", json={
                "username": "audit", "password": "audit-kuat-sekali"})
    else:
        resp = client.post("/api/auth/register", json={
            "username": "audit", "password": "audit-kuat-sekali"})
    token = resp.json().get("token") if resp.status_code == 200 else None
    if token:
        client.headers.update({"Authorization": f"Bearer {token}"})


@pytest.fixture(scope="module", autouse=True)
def _auth_once():
    _authenticate()


def test_catalog_97_with_new_tools_id_en():
    tools = CATALOG["tools"]
    assert len(tools) == 97
    assert len(CATALOG["studios"]) == 6
    by_id = {t["id"]: t for t in tools}
    for tool_id, studio in NEW_TOOLS.items():
        tool = by_id[tool_id]
        assert tool["studio"] == studio
        assert tool["execution_mode"] == "llm"
        assert tool["description"] and tool["description_en"]
        assert tool["deliverable"] and tool["deliverable_en"]
        assert tool["skill_id"] == f"skill-{tool_id}"


def test_new_skills_complete_and_strict():
    for tool_id in NEW_TOOLS:
        folder = ROOT / "skills" / f"skill-{tool_id}"
        text = (folder / "SKILL.md").read_text(encoding="utf-8")
        for section in ("## Persona & gaya komunikasi", "## Metrik sukses",
                        "## Anti-patterns", "## Struktur output ketat"):
            assert section in text, (tool_id, section)
        assert "Bahan kurang, bilang kurang" in text
    # Nilai bukan jaminan viral; bedah klaim bukan vonis karangan.
    nilai = (ROOT / "skills/skill-creator-nilai-kontenku/SKILL.md").read_text(encoding="utf-8")
    assert "bukan jaminan" in nilai and "viral" in nilai
    bedah = (ROOT / "skills/skill-writing-bedah-klaim/SKILL.md").read_text(encoding="utf-8")
    assert "belum terverifikasi" in bedah


def test_tightened_old_skills_exactly_12_plus_5_new():
    strict = [p.parent.name for p in (ROOT / "skills").glob("*/SKILL.md")
              if "## Struktur output ketat" in p.read_text(encoding="utf-8")]
    assert len(strict) == 17, strict
    for tool_id in TIGHTENED_OLD:
        assert f"skill-{tool_id}" in strict


def test_new_tools_honest_without_model_and_konteksku_in_prompt():
    main_module._hits.clear()
    latar = ("Nama konteks: Kedai Kopiku\nGaya brand: santai dan hangat\n"
             "Audiens: mahasiswa\nProduk: kopi susu Rp18.000")
    for tool_id in NEW_TOOLS:
        preview = client.post(
            f"/api/skills/skill-{tool_id}/preview",
            json={"inputs": {"brief": "bahan contoh untuk tool ini",
                             "konteksku_latar": latar,
                             "language": "Bahasa Indonesia"}})
        assert preview.status_code == 200, (tool_id, preview.text[:200])
        body = preview.json()
        # Latar ikut apa adanya dan terlihat; instruksi anti-karang ada.
        assert "Kedai Kopiku" in body["user"]
        assert "Konteksku (latar dari pengguna)" in body["user"]
        assert "brief yang menang" in body["system"]
        # Tanpa latar, tidak ada bagian Konteksku yang diselipkan.
        plain = client.post(
            f"/api/skills/skill-{tool_id}/preview",
            json={"inputs": {"brief": "bahan contoh untuk tool ini"}})
        assert "Konteksku" not in plain.json()["user"]
        # Eksekusi: model lokal menjawab, atau 503 jujur + prompt.
        resp = client.post(
            f"/api/skills/skill-{tool_id}/execute",
            json={"inputs": {"brief": "bahan contoh untuk tool ini",
                             "konteksku_latar": latar}})
        if resp.status_code == 503:
            detail = resp.json()["detail"]
            assert "Kedai Kopiku" in detail["rendered_prompt"]["user"]
            assert "output" not in resp.json()
        else:
            assert resp.status_code == 200 and resp.json().get("output")
