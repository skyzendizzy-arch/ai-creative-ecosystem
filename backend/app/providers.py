"""AI model providers.

Priority is local-first: Ollama on the user's own machine. An external
internet endpoint (Gemini native or another OpenAI-compatible
service) is strictly optional and
user-configured, either via environment variables or from the
Settings page (see external_provider.py). The user may explicitly
choose "internet service first" in Settings to try tools with it;
the default stays Ollama first. Nothing here ever fabricates a model
response: when no provider is reachable, callers get
ProviderUnavailable and can show the rendered prompt plus setup
instructions instead. Error messages never contain the API key.
"""
from __future__ import annotations

from urllib.parse import quote, urlparse

import httpx

from . import external_provider
from .config import settings


class ProviderUnavailable(Exception):
    def __init__(self, message: str, code: str = ""):
        super().__init__(message)
        self.message = message
        self.code = code


async def ollama_status() -> dict:
    try:
        async with httpx.AsyncClient(timeout=3.0, trust_env=False,
                              follow_redirects=False) as client:
            resp = await client.get(f"{settings.ollama_url}/api/tags")
            resp.raise_for_status()
            models = [m["name"] for m in resp.json().get("models", [])]
        return {"provider": "ollama", "url": settings.ollama_url,
                "available": True, "models": models}
    except Exception:
        return {"provider": "ollama", "url": settings.ollama_url,
                "available": False, "models": []}


def external_status() -> dict:
    status = external_provider.public_status()
    if status["source"] == "environment":
        note = ("Opsional, diatur lewat environment variable mesin "
                "aplikasi (mengalahkan simpanan halaman Pengaturan).")
    elif status["source"] == "settings":
        note = ("Opsional, dipasang sendiri dari halaman Pengaturan; "
                "kuncinya tersimpan hanya di mesin ini.")
    else:
        note = ("Opsional dan tidak wajib. Bisa dipasang dari halaman "
                "Pengaturan (mis. kunci Gemini gratis) atau lewat "
                "environment variable mesin aplikasi.")
    return {"provider": "openai-compatible",
            "available": status["configured"],
            "models": [status["model"]] if status["configured"] else [],
            "service": status["service"],
            "service_label": status["service_label"],
            "source": status["source"],
            "key_installed": status["key_installed"],
            "prefer_external": status["prefer_external"],
            "note": note}


async def _generate_ollama(system: str, user: str,
                           model: str,
                           max_output_tokens: int | None = None
                           ) -> tuple[str, str, str] | None:
    """Try Ollama; None when it is not reachable/has no model.

    ``think: false`` keeps thinking models (mis. qwen3.5) from
    spending minutes on hidden reasoning for a short tool answer, and
    ``options.num_predict`` carries the caller's output budget the
    same way the external path carries ``max_output_tokens``.  An old
    Ollama that does not know the ``think`` field rejects the request
    with HTTP 400 before generating anything, so retry exactly once
    without that field (keeping ``num_predict``).
    """
    status = await ollama_status()
    if not (status["available"] and status["models"]):
        return None
    chosen = model or settings.default_model or status["models"][0]
    if chosen not in status["models"]:
        raise ProviderUnavailable(
            f"Model '{chosen}' belum terunduh di Ollama. "
            f"Jalankan: ollama pull {chosen}")
    payload: dict = {"model": chosen, "stream": False, "think": False,
                     "messages": [
                         {"role": "system", "content": system},
                         {"role": "user", "content": user}]}
    if max_output_tokens:
        payload["options"] = {"num_predict": max_output_tokens}
    try:
        async with httpx.AsyncClient(timeout=300.0, trust_env=False,
                                     follow_redirects=False) as client:
            resp = await client.post(
                f"{settings.ollama_url}/api/chat", json=payload)
            if resp.status_code == 400:
                # Ollama lama menolak field "think" yang belum
                # dikenalnya. 400 berarti belum ada yang dihasilkan,
                # jadi aman dicoba sekali lagi tanpa field itu.
                retry_payload = {key: value for key, value
                                 in payload.items() if key != "think"}
                resp = await client.post(
                    f"{settings.ollama_url}/api/chat", json=retry_payload)
            resp.raise_for_status()
            return resp.json()["message"]["content"], "ollama", chosen
    except ProviderUnavailable:
        raise
    except Exception as exc:
        raise ProviderUnavailable(f"Ollama gagal merespons: {exc}") from exc


def _is_gemini(cfg: dict) -> bool:
    host = urlparse(cfg["base_url"]).hostname or ""
    return (cfg.get("service") == "gemini"
            or host == "generativelanguage.googleapis.com")


def _gemini_native_url(cfg: dict, model: str) -> str:
    """Native Gemini generateContent URL for the configured model.

    Settings stores Google's OpenAI-compatible base URL for backward
    compatibility, but current AI Studio authorization keys (AQ....)
    are not reliably accepted by that layer. The native endpoint is
    the documented route for x-goog-api-key authentication.
    """
    parsed = urlparse(cfg["base_url"])
    path = parsed.path.rstrip("/")
    if path.endswith("/openai"):
        path = path[:-len("/openai")]
    if not path:
        path = "/v1beta"
    model_name = model.removeprefix("models/")
    return (f"{parsed.scheme}://{parsed.netloc}{path}/models/"
            f"{quote(model_name, safe='')}:generateContent")


def _provider_error_code(resp) -> str:
    """Classify a provider HTTP error without exposing its body/key."""
    try:
        body = resp.json()
    except Exception:
        body = {}
    if isinstance(body, list) and body:
        body = body[0]
    error = body.get("error", {}) if isinstance(body, dict) else {}
    if isinstance(error, dict):
        details = error.get("details", [])
        reasons = {
            str(detail.get("reason", ""))
            for detail in details if isinstance(detail, dict)
        } if isinstance(details, list) else set()
        message = str(error.get("message", "")).lower()
        if "API_KEY_INVALID" in reasons or "api key not valid" in message:
            return "invalid_key"
        if "API_KEY_SERVICE_BLOCKED" in reasons:
            return "invalid_key"
    return external_provider.classify_error(resp.status_code, None)


def _provider_error_detail(resp) -> str:
    """Safe diagnostic label: HTTP status + Google status/reason only.

    Never includes the provider's raw message or the API key. This is
    enough for a user screenshot to distinguish a bad request, a
    blocked key, and a service-side failure.
    """
    labels = []
    try:
        body = resp.json()
    except Exception:
        body = {}
    if isinstance(body, list) and body:
        body = body[0]
    error = body.get("error", {}) if isinstance(body, dict) else {}
    if isinstance(error, dict):
        status = str(error.get("status", "")).strip()
        if status and all(c.isalnum() or c in "_-" for c in status):
            labels.append(status)
        details = error.get("details", [])
        if isinstance(details, list):
            for detail in details:
                if not isinstance(detail, dict):
                    continue
                reason = str(detail.get("reason", "")).strip()
                if reason and all(c.isalnum() or c in "_-" for c in reason):
                    labels.append(reason)
    unique = list(dict.fromkeys(labels))
    suffix = f", {', '.join(unique)}" if unique else ""
    return f"Kode layanan: HTTP {resp.status_code}{suffix}."


async def _chat_external(cfg: dict, system: str, user: str,
                         model: str = "", timeout: float = 300.0,
                         max_tokens: int | None = None) -> str:
    """One external-provider call.

    Gemini uses Google's native generateContent endpoint with the
    x-goog-api-key header; other services use OpenAI-compatible chat
    completions with Bearer auth. Raises ProviderUnavailable with a
    plain message that never contains the key or raw provider body.
    """
    chosen_model = model or cfg["model"]
    headers = {"Content-Type": "application/json"}
    if _is_gemini(cfg):
        if cfg["api_key"]:
            headers["x-goog-api-key"] = cfg["api_key"]
        url = _gemini_native_url(cfg, chosen_model)
        payload: dict = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{
                "role": "user",
                "parts": [{"text": user}],
            }],
        }
        if max_tokens:
            payload["generationConfig"] = {
                "maxOutputTokens": max_tokens,
            }
    else:
        if cfg["api_key"]:
            headers["Authorization"] = f"Bearer {cfg['api_key']}"
        url = f"{cfg['base_url']}/chat/completions"
        payload = {"model": chosen_model, "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user}]}
        if max_tokens:
            payload["max_tokens"] = max_tokens
    try:
        async with httpx.AsyncClient(timeout=timeout, trust_env=False,
                                     follow_redirects=False) as client:
            resp = await client.post(url, headers=headers, json=payload)
    except Exception as exc:
        code = external_provider.classify_error(None, exc)
        raise ProviderUnavailable(
            external_provider.ERROR_MESSAGES_ID[code], code=code) from exc
    if 300 <= resp.status_code < 400:
        # Never follow a provider redirect with the API key attached:
        # the Location could point at a different origin entirely.
        raise ProviderUnavailable(
            "Layanan mengalihkan alamatnya, jadi permintaan dihentikan "
            "demi keamanan kunci API. Periksa alamat layanan di "
            "Pengaturan dan pakai alamat akhirnya langsung.",
            code="provider_error")
    if resp.status_code >= 400:
        code = _provider_error_code(resp)
        message = external_provider.ERROR_MESSAGES_ID[code]
        if code == "provider_error":
            # Unknown code on purpose: older frontends fall back to
            # this backend message, so the safe diagnostic label is
            # visible in the user's screenshot.
            code = "provider_error_detail"
            message = f"{message} {_provider_error_detail(resp)}"
        raise ProviderUnavailable(message, code=code)
    try:
        body = resp.json()
        if _is_gemini(cfg):
            parts = body["candidates"][0]["content"]["parts"]
            text = "".join(
                str(part.get("text", ""))
                for part in parts
                if isinstance(part, dict) and not part.get("thought")
            ).strip()
            if not text:
                finish = str(body["candidates"][0].get(
                    "finishReason", "")).strip()
                detail = (f" Kode layanan: jawaban kosong ({finish})."
                          if finish and all(
                              c.isalnum() or c in "_-" for c in finish)
                          else " Kode layanan: jawaban kosong.")
                raise ProviderUnavailable(
                    external_provider.ERROR_MESSAGES_ID["provider_error"]
                    + detail,
                    code="provider_error_detail")
            return text
        return body["choices"][0]["message"]["content"]
    except ProviderUnavailable:
        raise
    except Exception as exc:
        raise ProviderUnavailable(
            external_provider.ERROR_MESSAGES_ID["provider_error"],
            code="provider_error") from exc


async def _generate_external(system: str, user: str,
                             model: str,
                             max_output_tokens: int | None = None) -> tuple[str, str, str] | None:
    cfg = external_provider.effective_config()
    if cfg is None:
        return None
    # Public users cannot choose the operator's model.
    chosen_model = cfg["model"] if settings.is_public else model
    text = await _chat_external(
        cfg, system, user, model=chosen_model,
        max_tokens=max_output_tokens)
    return text, "openai-compatible", chosen_model or cfg["model"]


async def generate(system: str, user: str, model: str = "",
                   provider: str = "",
                   max_output_tokens: int | None = None) -> tuple[str, str, str]:
    """Return (text, provider, model) or raise ProviderUnavailable."""
    if settings.is_public:
        # The public gateway is the only caller allowed to reach this
        # branch in normal routes; even here, never fall back to a
        # user's Ollama or a Settings-page key.
        result = await _generate_external(
            system, user, "", max_output_tokens=max_output_tokens)
        if result:
            return result
        raise ProviderUnavailable(
            "AI terpusat belum siap. Coba lagi nanti ya.",
            code="not_configured")
    if provider == "ollama":
        result = await _generate_ollama(
            system, user, model, max_output_tokens=max_output_tokens)
        if result:
            return result
        raise ProviderUnavailable(
            "Ollama tidak terdeteksi di " + settings.ollama_url +
            ". Pasang dari https://ollama.com lalu jalankan misalnya: "
            "ollama pull llama3.1:8b (atau model yang lebih kecil untuk RAM terbatas).")
    if provider == "openai-compatible":
        result = await _generate_external(
            system, user, model, max_output_tokens=max_output_tokens)
        if result:
            return result
        raise ProviderUnavailable(
            external_provider.ERROR_MESSAGES_ID["not_configured"])
    # Automatic: Ollama local first (local-first default), unless the
    # user explicitly chose "internet service first" in Settings.
    cfg = external_provider.effective_config()
    order = ("external", "ollama") if cfg and cfg["prefer_external"] \
        else ("ollama", "external")
    for which in order:
        result = await (_generate_external(
                            system, user, model,
                            max_output_tokens=max_output_tokens)
                        if which == "external"
                        else _generate_ollama(
                            system, user, model,
                            max_output_tokens=max_output_tokens))
        if result:
            return result
    raise ProviderUnavailable(
        "Belum ada model AI yang tersedia. Pasang Ollama (gratis, lokal) dari "
        "https://ollama.com, lalu unduh model sesuai RAM Anda, mis. "
        "'ollama pull llama3.2:3b' untuk perangkat ringan. Atau pasang "
        "kunci layanan internet opsional (mis. Gemini) di Pengaturan. "
        "Prompt yang sudah dirender ditampilkan agar bisa dipakai di model mana pun.")


async def test_external(cfg: dict | None = None) -> dict:
    """One small real call to the provider. Returns a plain result
    dict; never raises, never includes the key."""
    cfg = cfg or external_provider.effective_config()
    if cfg is None:
        return {"ok": False, "code": "not_configured",
                "message": external_provider.ERROR_MESSAGES_ID["not_configured"],
                "service_label": "", "model": ""}
    label = external_provider.SERVICE_LABELS.get(cfg["service"], "")
    try:
        # Gemini thinking models spend output budget on hidden
        # reasoning first; 64 tokens can end with no visible text.
        await _chat_external(cfg, "Jawab singkat saja.", "Balas: ok",
                             timeout=30.0, max_tokens=2048)
    except ProviderUnavailable as exc:
        code = exc.code or next((c for c, m in
                     external_provider.ERROR_MESSAGES_ID.items()
                     if m == exc.message), "provider_error")
        return {"ok": False, "code": code, "message": exc.message,
                "service_label": label, "model": cfg["model"]}
    return {"ok": True, "code": "ok",
            "message": f"Berhasil terhubung ke {label} "
                       f"(model {cfg['model']}). Tool AI siap memakai "
                       "layanan ini sesuai pilihan urutan pakaimu.",
            "service_label": label, "model": cfg["model"]}
