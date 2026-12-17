"""Runtime configuration. Everything is local-first and free by default.

No paid API is required. An external OpenAI-compatible provider can be
enabled by the user via environment variables; its key stays server-side
and is never sent to the frontend.
"""
from __future__ import annotations

import os
import sys
from dataclasses import dataclass
from pathlib import Path

# Frozen (PyInstaller) builds bundle resources under sys._MEIPASS and keep
# user data in the home directory; source runs use the repository layout.
FROZEN = getattr(sys, "frozen", False)
ROOT = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parents[2]))
_DEFAULT_DATA = (Path.home() / ".ai-creative-ecosystem" / "data") if FROZEN else ROOT / "data"


@dataclass(frozen=True)
class Settings:
    data_dir: Path = Path(os.getenv("ACE_DATA_DIR", _DEFAULT_DATA))
    skills_dir: Path = Path(os.getenv("ACE_SKILLS_DIR", ROOT / "skills"))
    catalog_path: Path = Path(os.getenv("ACE_CATALOG", ROOT / "shared" / "tools.json"))
    ollama_url: str = os.getenv("OLLAMA_URL", "http://localhost:11434").rstrip("/")
    default_model: str = os.getenv("ACE_DEFAULT_MODEL", "")
    # Optional external provider (OpenAI-compatible). Empty = disabled.
    external_base_url: str = os.getenv("ACE_EXTERNAL_BASE_URL", "").rstrip("/")
    external_api_key: str = os.getenv("ACE_EXTERNAL_API_KEY", "")
    external_model: str = os.getenv("ACE_EXTERNAL_MODEL", "")
    max_upload_mb: int = int(os.getenv("ACE_MAX_UPLOAD_MB", "200"))
    cors_origins: tuple[str, ...] = tuple(
        o.strip() for o in os.getenv(
            "ACE_CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ).split(",") if o.strip()
    )

    @property
    def db_path(self) -> Path:
        return self.data_dir / "ace.sqlite3"

    @property
    def uploads_dir(self) -> Path:
        return self.data_dir / "uploads"


settings = Settings()
settings.data_dir.mkdir(parents=True, exist_ok=True)
settings.uploads_dir.mkdir(parents=True, exist_ok=True)
