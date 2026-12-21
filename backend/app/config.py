"""Runtime configuration for the local and public editions.

The default remains the private local edition.  ``ACE_EDITION=public``
is deliberately fail-closed: a public process refuses to start unless
the operator explicitly supplies safe origins, secrets, operator
accounts, a server-side AI provider, and bounded AI quotas.  Provider
keys stay server-side and are never returned to the frontend.
"""
from __future__ import annotations

import os
import sys
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import urlparse

FROZEN = getattr(sys, "frozen", False)
ROOT = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parents[2]))
_DEFAULT_DATA = (Path.home() / ".ai-creative-ecosystem" / "data") if FROZEN else ROOT / "data"


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    try:
        return int(raw)
    except ValueError:
        return -1


def _env_tuple(name: str, default: str = "") -> tuple[str, ...]:
    return tuple(item.strip() for item in os.getenv(name, default).split(",") if item.strip())


def _env_bool(name: str) -> bool:
    return os.getenv(name, "").strip().lower() in ("1", "true", "yes", "on")


@dataclass(frozen=True)
class Settings:
    edition: str = os.getenv("ACE_EDITION", "local").strip().lower()
    data_dir: Path = Path(os.getenv("ACE_DATA_DIR", _DEFAULT_DATA))
    skills_dir: Path = Path(os.getenv("ACE_SKILLS_DIR", ROOT / "skills"))
    catalog_path: Path = Path(os.getenv("ACE_CATALOG", ROOT / "shared" / "tools.json"))
    ollama_url: str = os.getenv("OLLAMA_URL", "http://localhost:11434").rstrip("/")
    default_model: str = os.getenv("ACE_DEFAULT_MODEL", "")
    external_base_url: str = os.getenv("ACE_EXTERNAL_BASE_URL", "").rstrip("/")
    external_api_key: str = field(default=os.getenv("ACE_EXTERNAL_API_KEY", ""), repr=False)
    external_model: str = os.getenv("ACE_EXTERNAL_MODEL", "")
    max_upload_mb: int = _env_int("ACE_MAX_UPLOAD_MB", 200)
    cors_origins: tuple[str, ...] = _env_tuple(
        "ACE_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    cors_origins_explicit: bool = "ACE_CORS_ORIGINS" in os.environ
    # Host tambahan yang sengaja diizinkan (self-host/LAN), format
    # "host" atau "host:port" dipisah koma. Tanpa ini hanya loopback
    # (edisi lokal) dan host dari ACE_CORS_ORIGINS eksplisit yang lolos
    # pemeriksaan Host anti DNS-rebinding.
    allowed_hosts: tuple[str, ...] = _env_tuple("ACE_ALLOWED_HOSTS")
    # Registrasi lokal ditutup setelah akun pertama (admin) dibuat,
    # kecuali operator sengaja membukanya untuk mesin bersama.
    allow_local_registration: bool = _env_bool("ACE_ALLOW_LOCAL_REGISTRATION")
    session_secret: str = field(default=os.getenv("ACE_SESSION_SECRET", ""), repr=False)
    operator_secret: str = field(default=os.getenv("ACE_OPERATOR_SECRET", ""), repr=False)
    operator_usernames: tuple[str, ...] = _env_tuple("ACE_OPERATOR_USERNAMES")
    public_daily_ai_requests: int = _env_int("ACE_PUBLIC_DAILY_AI_REQUESTS", 20)
    public_daily_ai_units: int = _env_int("ACE_PUBLIC_DAILY_AI_UNITS", 60_000)
    public_daily_budget_units: int = _env_int("ACE_PUBLIC_DAILY_BUDGET_UNITS", 300_000)
    public_ai_max_input_chars: int = _env_int("ACE_PUBLIC_AI_MAX_INPUT_CHARS", 24_000)
    public_ai_max_output_tokens: int = _env_int("ACE_PUBLIC_AI_MAX_OUTPUT_TOKENS", 2_048)

    @property
    def is_public(self) -> bool:
        return self.edition == "public"

    @property
    def db_path(self) -> Path:
        return self.data_dir / "ace.sqlite3"

    @property
    def uploads_dir(self) -> Path:
        return self.data_dir / "uploads"


def _is_safe_public_origin(origin: str) -> bool:
    if origin == "*" or any(ch.isspace() for ch in origin):
        return False
    parsed = urlparse(origin)
    if parsed.username or parsed.password or parsed.path not in ("", "/"):
        return False
    if parsed.query or parsed.fragment or not parsed.hostname:
        return False
    if parsed.scheme == "https":
        return True
    return parsed.scheme == "http" and parsed.hostname in ("localhost", "127.0.0.1", "::1")


def _is_valid_allowed_host(entry: str) -> bool:
    if not entry or entry == "*" or any(
            ch.isspace() or ch in "/*@?#_\\" for ch in entry):
        return False
    host, port = entry, None
    if entry.startswith("["):
        end = entry.find("]")
        if end < 0:
            return False
        host, rest = entry[1:end], entry[end + 1:]
        if rest:
            if not rest.startswith(":"):
                return False
            port = rest[1:]
    elif entry.count(":") == 1:
        host, port = entry.rsplit(":", 1)
    # Bare IPv6 (many colons) is a host without a port.
    if not host:
        return False
    if port is not None and not (port.isdigit() and 1 <= int(port) <= 65535):
        return False
    return True


def validate_settings(candidate: Settings) -> None:
    """Raise ValueError when a configuration is unsafe or incomplete."""
    if candidate.edition not in ("local", "public"):
        raise ValueError("ACE_EDITION harus 'local' atau 'public'.")
    if candidate.max_upload_mb <= 0:
        raise ValueError("ACE_MAX_UPLOAD_MB harus bilangan positif.")
    for entry in candidate.allowed_hosts:
        if not _is_valid_allowed_host(entry):
            raise ValueError(
                "ACE_ALLOWED_HOSTS harus berisi host atau host:port "
                "tanpa skema/path/wildcard, mis. 192.168.1.10:8000.")
    if not candidate.is_public:
        return
    problems: list[str] = []
    if not candidate.cors_origins_explicit or not candidate.cors_origins:
        problems.append("ACE_CORS_ORIGINS wajib diisi eksplisit")
    elif not all(_is_safe_public_origin(o) for o in candidate.cors_origins):
        problems.append("ACE_CORS_ORIGINS harus origin HTTPS eksplisit tanpa wildcard/path")
    if len(candidate.session_secret) < 32:
        problems.append("ACE_SESSION_SECRET minimal 32 karakter")
    if len(candidate.operator_secret) < 32:
        problems.append("ACE_OPERATOR_SECRET minimal 32 karakter")
    if candidate.session_secret and candidate.session_secret == candidate.operator_secret:
        problems.append("ACE_SESSION_SECRET dan ACE_OPERATOR_SECRET harus berbeda")
    if not candidate.operator_usernames:
        problems.append("ACE_OPERATOR_USERNAMES wajib diisi")
    if not (candidate.external_base_url and candidate.external_model and candidate.external_api_key):
        problems.append("ACE_EXTERNAL_BASE_URL, ACE_EXTERNAL_MODEL, dan ACE_EXTERNAL_API_KEY wajib lengkap dari environment server")
    else:
        parsed = urlparse(candidate.external_base_url)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            problems.append("ACE_EXTERNAL_BASE_URL harus URL HTTPS tanpa kredensial")
        if any(ch.isspace() for ch in candidate.external_model):
            problems.append("ACE_EXTERNAL_MODEL tidak boleh memuat spasi")
    quota_values = {
        "ACE_PUBLIC_DAILY_AI_REQUESTS": candidate.public_daily_ai_requests,
        "ACE_PUBLIC_DAILY_AI_UNITS": candidate.public_daily_ai_units,
        "ACE_PUBLIC_DAILY_BUDGET_UNITS": candidate.public_daily_budget_units,
        "ACE_PUBLIC_AI_MAX_INPUT_CHARS": candidate.public_ai_max_input_chars,
        "ACE_PUBLIC_AI_MAX_OUTPUT_TOKENS": candidate.public_ai_max_output_tokens,
    }
    for name, value in quota_values.items():
        if value <= 0:
            problems.append(f"{name} harus bilangan positif")
    if candidate.public_daily_budget_units < candidate.public_daily_ai_units:
        problems.append("ACE_PUBLIC_DAILY_BUDGET_UNITS tidak boleh lebih kecil dari jatah harian satu pengguna")
    if candidate.max_upload_mb > 25:
        problems.append("ACE_MAX_UPLOAD_MB mode publik maksimal 25 sebelum worker media siap")
    if problems:
        raise ValueError("Konfigurasi mode publik belum aman/lengkap: " + "; ".join(problems) + ".")


settings = Settings()
validate_settings(settings)
settings.data_dir.mkdir(parents=True, exist_ok=True)
settings.uploads_dir.mkdir(parents=True, exist_ok=True)
