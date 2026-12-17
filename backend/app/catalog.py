"""Tool catalog loaded from shared/tools.json (single source of truth)."""
from __future__ import annotations

import json
from functools import lru_cache

from .config import settings


@lru_cache(maxsize=1)
def load_catalog() -> dict:
    return json.loads(settings.catalog_path.read_text(encoding="utf-8"))


def get_tool(tool_id: str) -> dict | None:
    return next((t for t in load_catalog()["tools"] if t["id"] == tool_id), None)
