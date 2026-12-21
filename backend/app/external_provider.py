"""Optional internet AI provider configured from the Settings page.

The user may paste an API key (e.g. Gemini's free key) in Settings
instead of editing environment variables. The key is stored ONLY on
this machine, in a small file inside the backend data folder — never
in the SQLite database, so it never travels inside the backup ZIP —
and it is never returned to the frontend, logged, or put in history.

Honest limit: the file is not encrypted (no extra dependency); anyone
who can read the data folder can read the key. The file is created
with owner-only permissions where the OS supports it (0600), and the
Settings page states the limit in plain words.

Environment variables (ACE_EXTERNAL_*) still win over the Settings
page, so existing technical setups keep working unchanged; the UI
says so when that is the case.
"""
from __future__ import annotations

import ipaddress
import json
import os
from urllib.parse import urlparse

from .config import settings

# Stored Gemini base URL. providers.py derives Google's native
# generateContent endpoint from it and sends the key in the
# x-goog-api-key header, which current AI Studio authorization keys
# require; the OpenAI-compatible layer rejects those keys.
GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai"
# A current stable Flash model; the user can change it in Settings
# when Google renames/retires models.
GEMINI_DEFAULT_MODEL = "gemini-3.5-flash-lite"

SERVICES = ("gemini", "custom")
SERVICE_LABELS = {"gemini": "Gemini (Google)",
                  "custom": "Layanan lain yang kompatibel"}

_MAX_KEY_LEN = 512
_MAX_MODEL_LEN = 200
_MAX_URL_LEN = 500


def _store_path():
    return settings.data_dir / "external-provider.json"


def _read_saved() -> dict | None:
    try:
        data = json.loads(_store_path().read_text(encoding="utf-8"))
    except Exception:
        return None
    if not isinstance(data, dict):
        return None
    service = str(data.get("service", "custom"))
    base_url = str(data.get("base_url", "")).strip().rstrip("/")
    model = str(data.get("model", "")).strip()
    api_key = str(data.get("api_key", "")).strip()
    if service not in SERVICES or not base_url or not model:
        return None
    return {"service": service, "base_url": base_url, "model": model,
            "api_key": api_key,
            "prefer_external": bool(data.get("prefer_external"))}


def _env_config() -> dict | None:
    if settings.external_base_url and settings.external_model:
        return {"service": "custom",
                "base_url": settings.external_base_url,
                "model": settings.external_model,
                "api_key": settings.external_api_key,
                "prefer_external": False}
    return None


def effective_config() -> dict | None:
    """The provider config actually used. Internal only — contains key.

    Local edition: environment first, then the Settings-page save.
    Public edition: server environment only.  A Settings-page file is
    never trusted for the central provider, even if an old local data
    folder is reused.
    """
    if settings.is_public:
        return _env_config()
    return _env_config() or _read_saved()


def config_source() -> str:
    if _env_config():
        return "environment"
    if settings.is_public:
        return "none"
    if _read_saved():
        return "settings"
    return "none"


def public_status() -> dict:
    """Status safe to send to the frontend: never contains the key."""
    cfg = effective_config()
    source = config_source()
    saved = None if settings.is_public else _read_saved()
    if settings.is_public:
        # Ordinary public users only need to know the central AI is
        # operator-managed.  Do not expose its endpoint or model name.
        return {
            "configured": cfg is not None,
            "source": source,
            "service": "",
            "service_label": "AI terpusat" if cfg else "",
            "base_url": "",
            "model": "",
            "key_installed": bool(cfg and cfg["api_key"]),
            "key_masked": "",
            "prefer_external": True,
            "saved_in_settings": False,
            "gemini_base_url": "",
            "gemini_default_model": "",
        }
    return {
        "configured": cfg is not None,
        "source": source,
        "service": cfg["service"] if cfg else "",
        "service_label": SERVICE_LABELS.get(cfg["service"], "") if cfg else "",
        "base_url": cfg["base_url"] if cfg else "",
        "model": cfg["model"] if cfg else "",
        "key_installed": bool(cfg and cfg["api_key"]),
        "key_masked": "••••" if cfg and cfg["api_key"] else "",
        "prefer_external": bool(cfg and cfg["prefer_external"]),
        # A Settings-page save exists even when the environment wins,
        # so the UI can explain it is currently overridden.
        "saved_in_settings": saved is not None,
        "gemini_base_url": GEMINI_BASE_URL,
        "gemini_default_model": GEMINI_DEFAULT_MODEL,
    }


class KeyReuseConfirmationRequired(ValueError):
    """Saved key would be sent to a different service/origin."""


def _is_loopback_host(hostname: str) -> bool:
    host = (hostname or "").rstrip(".").lower()
    if host == "localhost" or host.endswith(".localhost"):
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def _origin(cfg: dict) -> tuple:
    parsed = urlparse(cfg.get("base_url", ""))
    try:
        port = parsed.port
    except ValueError:
        port = -1
    port = port or (443 if parsed.scheme == "https" else 80)
    return (cfg.get("service", ""), parsed.scheme,
            (parsed.hostname or "").lower(), port)


def require_key_reuse_confirmation(new_cfg: dict, previous: dict | None,
                                   confirm_key_reuse: bool) -> None:
    """A blank key field must not silently send the saved key to a
    different service or origin.  Changing only the model (same
    service + origin) is fine; anything else needs explicit
    confirmation from the admin in Settings."""
    if confirm_key_reuse or not previous or not previous.get("api_key"):
        return
    if _origin(new_cfg) != _origin(previous):
        raise KeyReuseConfirmationRequired(
            "Kunci API tersimpan akan dipakai ke layanan/alamat yang "
            "berbeda dari sebelumnya. Demi keamanan, konfirmasi dulu "
            "bahwa kunci itu memang boleh dipakai di alamat baru ini, "
            "atau tempel kunci yang benar untuk layanan tersebut.")


def validate(service: str, base_url: str, model: str,
             api_key: str) -> dict:
    """Validate user input; raise ValueError with a plain message."""
    service = (service or "").strip().lower()
    if service not in SERVICES:
        raise ValueError("Pilih layanannya dulu: Gemini atau layanan lain.")
    if service == "gemini":
        base_url = GEMINI_BASE_URL
    base_url = (base_url or "").strip().rstrip("/")
    model = (model or "").strip()
    api_key = (api_key or "").strip()
    if len(base_url) > _MAX_URL_LEN or len(model) > _MAX_MODEL_LEN \
            or len(api_key) > _MAX_KEY_LEN:
        raise ValueError("Isiannya kepanjangan. Periksa lagi alamat, "
                         "nama model, dan kunci API-nya.")
    if any(c.isspace() for c in base_url):
        raise ValueError("Alamat layanannya belum benar. Contoh: "
                         "https://generativelanguage.googleapis.com/v1beta/openai")
    parsed = urlparse(base_url)
    try:
        parsed_port = parsed.port
    except ValueError:
        parsed_port = -1
    if parsed.scheme not in ("http", "https") or not parsed.hostname \
            or parsed_port == -1:
        raise ValueError("Alamat layanannya belum benar. Contoh: "
                         "https://generativelanguage.googleapis.com/v1beta/openai")
    if parsed.query or parsed.fragment:
        raise ValueError("Alamat layanan tidak boleh memuat tanda tanya "
                         "atau pagar. Isi alamat dasarnya saja ya.")
    if parsed.scheme == "http" and not _is_loopback_host(parsed.hostname):
        # A key sent over plain HTTP to the internet can be read in
        # transit.  Loopback HTTP stays allowed for a provider the
        # user runs on this same machine.
        raise ValueError("Alamat layanan internet harus diawali "
                         "https:// supaya kunci API-mu tidak terkirim "
                         "terbuka. HTTP hanya boleh untuk layanan di "
                         "komputer ini sendiri (localhost).")
    if parsed.username or parsed.password:
        raise ValueError("Alamat layanan tidak boleh memuat nama "
                         "pengguna/kata sandi. Kunci API diisi di "
                         "kolom kunci saja.")
    if not model or any(c.isspace() for c in model):
        raise ValueError("Nama modelnya belum diisi. Contoh untuk "
                         f"Gemini: {GEMINI_DEFAULT_MODEL}")
    if api_key and any(c.isspace() for c in api_key):
        raise ValueError("Kunci API-nya kelihatan ada spasi di "
                         "tengahnya. Salin ulang kuncinya utuh, "
                         "tanpa spasi.")
    return {"service": service, "base_url": base_url, "model": model,
            "api_key": api_key}


def save(service: str, base_url: str, model: str, api_key: str,
         prefer_external: bool = False,
         confirm_key_reuse: bool = False) -> dict:
    """Save from the Settings page. An empty key keeps the previously
    saved key (so the model can be changed without re-pasting), but
    only for the same service/origin unless the admin explicitly
    confirms reusing it elsewhere."""
    cfg = validate(service, base_url, model, api_key)
    if not cfg["api_key"]:
        previous = _read_saved()
        if previous and previous["api_key"]:
            require_key_reuse_confirmation(cfg, previous, confirm_key_reuse)
            cfg["api_key"] = previous["api_key"]
        else:
            raise ValueError("Kunci API-nya belum diisi. Tempel kunci "
                             "dari Google AI Studio dulu ya.")
    cfg["prefer_external"] = bool(prefer_external)
    path = _store_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    # Owner-only where supported; write via a temp file in the same
    # folder so a crash cannot leave a half-written key file.
    tmp = path.with_suffix(".json.tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(cfg, fh)
    except Exception:
        tmp.unlink(missing_ok=True)
        raise
    os.replace(tmp, path)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass  # Windows: ACLs differ; the UI states the honest limit.
    return public_status()


def delete_saved() -> dict:
    _store_path().unlink(missing_ok=True)
    return public_status()


def classify_error(status_code: int | None, exc: Exception | None) -> str:
    """Map a provider failure to a plain-language code. Never
    includes the key or the provider's raw body."""
    if status_code in (401, 403):
        return "invalid_key"
    if status_code == 429:
        return "quota"
    if status_code == 404:
        return "model_not_found"
    if status_code is None:
        name = type(exc).__name__ if exc else ""
        if "Timeout" in name or "Connect" in name or "Network" in name:
            return "network"
        return "provider_error"
    return "provider_error"


ERROR_MESSAGES_ID = {
    "invalid_key": "Kunci API ditolak layanan. Periksa kuncinya "
                   "sudah tersalin utuh, atau buat kunci baru di "
                   "Google AI Studio.",
    "quota": "Kuota layanan sedang habis atau terlalu sering "
             "dipakai. Tunggu sebentar lalu coba lagi; kuota gratis "
             "memang ada batasnya.",
    "model_not_found": "Nama modelnya tidak ditemukan di layanan "
                       "itu. Periksa nama modelnya, atau ganti ke "
                       "model yang tersedia di akunmu.",
    "network": "Tidak bisa menghubungi layanan. Periksa koneksi "
               "internet perangkat ini, lalu coba lagi.",
    "provider_error": "Layanan menjawab dengan error. Coba lagi "
                      "sebentar lagi; kalau tetap gagal, periksa "
                      "alamat layanan dan nama modelnya.",
    "not_configured": "Belum ada layanan internet yang terpasang. "
                      "Tempel kunci API dulu, lalu simpan.",
}
