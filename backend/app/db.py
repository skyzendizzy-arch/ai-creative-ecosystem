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


def rows_to_dicts(rows: list[sqlite3.Row], json_fields: tuple[str, ...] = ()) -> list[dict[str, Any]]:
    out = []
    for row in rows:
        d = dict(row)
        for f in json_fields:
            if f in d:
                try:
                    d[f.replace("_json", "")] = json.loads(d.pop(f) or "{}")
                except json.JSONDecodeError:
                    d[f.replace("_json", "")] = {}
        out.append(d)
    return out
