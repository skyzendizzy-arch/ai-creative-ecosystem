"""SQLite storage via the standard library — zero extra services to run.

PostgreSQL is the documented option for multi-user deployment (Phase 8);
the schema below is intentionally portable.
"""
from __future__ import annotations

import json
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Iterator

from .config import settings

SCHEMA = """
CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, studio TEXT DEFAULT '',
    tool_id TEXT DEFAULT '', content TEXT DEFAULT '',
    inputs_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS executions (
    id TEXT PRIMARY KEY, skill_id TEXT NOT NULL, tool_id TEXT DEFAULT '',
    studio TEXT DEFAULT '',
    inputs_json TEXT DEFAULT '{}', output TEXT DEFAULT '',
    status TEXT NOT NULL, provider TEXT DEFAULT '', model TEXT DEFAULT '',
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workflows (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, steps_json TEXT NOT NULL,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS skill_state (
    skill_id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS skill_versions (
    id TEXT PRIMARY KEY, skill_id TEXT NOT NULL, instructions TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS schedules (
    id TEXT PRIMARY KEY, workflow_id TEXT NOT NULL,
    interval_minutes INTEGER NOT NULL, inputs_json TEXT DEFAULT '{}',
    enabled INTEGER NOT NULL DEFAULT 1,
    next_run_at TEXT NOT NULL, last_run_at TEXT DEFAULT '',
    last_status TEXT DEFAULT '', created_at TEXT NOT NULL,
    owner_id TEXT
);
CREATE TABLE IF NOT EXISTS product_profiles (
    id TEXT PRIMARY KEY, owner_id TEXT,
    name TEXT NOT NULL, facts TEXT DEFAULT '', experience TEXT DEFAULT '',
    price TEXT DEFAULT '', price_recorded_at TEXT DEFAULT '',
    link TEXT DEFAULT '', audience TEXT DEFAULT '', platform TEXT DEFAULT '',
    tone TEXT DEFAULT '', language TEXT DEFAULT 'Bahasa Indonesia',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS product_packages (
    id TEXT PRIMARY KEY, owner_id TEXT, product_id TEXT NOT NULL,
    angle TEXT DEFAULT '', hook TEXT DEFAULT '',
    package_json TEXT DEFAULT '{}', claim_report_json TEXT DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'draft', posted_at TEXT DEFAULT '',
    source TEXT DEFAULT 'manual', provider TEXT DEFAULT '', model TEXT DEFAULT '',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS validation_events (
    id TEXT PRIMARY KEY, owner_id TEXT, package_id TEXT,
    event_type TEXT NOT NULL, duration_seconds INTEGER,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS url_clip_jobs (
    id TEXT PRIMARY KEY, owner_id TEXT,
    source_host TEXT NOT NULL, source_name TEXT NOT NULL,
    source_path TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'queued',
    stage TEXT NOT NULL DEFAULT 'queued', error_message TEXT NOT NULL DEFAULT '',
    error_code TEXT NOT NULL DEFAULT '',
    duration_seconds REAL NOT NULL DEFAULT 0,
    size_bytes INTEGER NOT NULL DEFAULT 0,
    transcript_status TEXT NOT NULL DEFAULT 'unavailable',
    transcript_language TEXT DEFAULT '', method TEXT NOT NULL,
    metadata_json TEXT DEFAULT '{}', suggestions_json TEXT DEFAULT '[]',
    segments_json TEXT DEFAULT '[]', created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ai_usage (
    id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, period TEXT NOT NULL,
    feature TEXT NOT NULL, provider TEXT DEFAULT '', model TEXT DEFAULT '',
    input_chars INTEGER NOT NULL DEFAULT 0,
    output_chars INTEGER NOT NULL DEFAULT 0,
    estimated_units INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL, created_at TEXT NOT NULL,
    finished_at TEXT DEFAULT ''
);
"""


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return uuid.uuid4().hex[:16]


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(settings.db_path)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with connect() as conn:
        conn.executescript(SCHEMA)
        # Additive migrations for existing databases.
        columns = {row[1] for row in conn.execute("PRAGMA table_info(projects)")}
        if "tags_json" not in columns:
            conn.execute("ALTER TABLE projects ADD COLUMN tags_json TEXT DEFAULT '[]'")
        # v5.35.0: studio tercatat pada tiap riwayat agar bisa disaring
        # per studio. Baris lama studio-nya kosong (tidak ditebak);
        # antarmuka menampilkannya sebagai "Studio tidak tercatat"
        # kecuali tool-nya masih dikenal katalog.
        exec_columns = {row[1] for row in
                        conn.execute("PRAGMA table_info(executions)")}
        if "studio" not in exec_columns:
            conn.execute(
                "ALTER TABLE executions ADD COLUMN studio TEXT DEFAULT ''")
        # Fondasi publik: kepemilikan eksplisit. Baris lama owner_id-nya
        # NULL; mode publik tidak menampilkannya ke pengguna biasa.
        for table in ("projects", "executions", "workflows", "schedules"):
            cols = {row[1] for row in conn.execute(f"PRAGMA table_info({table})")}
            if "owner_id" not in cols:
                conn.execute(f"ALTER TABLE {table} ADD COLUMN owner_id TEXT")
            conn.execute(
                f"CREATE INDEX IF NOT EXISTS idx_{table}_owner "
                f"ON {table}(owner_id)")
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_ai_usage_owner_period "
            "ON ai_usage(owner_id, period, status)")
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_ai_usage_period "
            "ON ai_usage(period, status)")
        for table in ("product_profiles", "product_packages",
                      "validation_events"):
            conn.execute(
                f"CREATE INDEX IF NOT EXISTS idx_{table}_owner "
                f"ON {table}(owner_id, created_at)")
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_url_clip_jobs_owner "
            "ON url_clip_jobs(owner_id, created_at)")
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_url_clip_jobs_expiry "
            "ON url_clip_jobs(expires_at)")
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_product_packages_product "
            "ON product_packages(product_id, created_at)")
        # v5.62.0: progres tahap Clipper yang nyata (queued ->
        # downloading -> checking -> transcribing -> scoring ->
        # ready/failed) disimpan agar bisa di-polling.
        clip_columns = {row[1] for row in
                        conn.execute("PRAGMA table_info(url_clip_jobs)")}
        for column, ddl in (
                ("stage", "TEXT NOT NULL DEFAULT ''"),
                ("error_message", "TEXT NOT NULL DEFAULT ''"),
                ("error_code", "TEXT NOT NULL DEFAULT ''")):
            if column not in clip_columns:
                conn.execute(
                    f"ALTER TABLE url_clip_jobs ADD COLUMN {column} {ddl}")


def rows_to_dicts(rows: list[sqlite3.Row], json_fields: tuple[str, ...] = ()) -> list[dict[str, Any]]:
    out = []
    for row in rows:
        d = dict(row)
        d.pop("owner_id", None)
        for f in json_fields:
            if f in d:
                try:
                    d[f.replace("_json", "")] = json.loads(d.pop(f) or "{}")
                except json.JSONDecodeError:
                    d[f.replace("_json", "")] = {}
        out.append(d)
    return out
