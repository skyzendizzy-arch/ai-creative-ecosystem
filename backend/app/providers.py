"""AI model providers.

Priority is local-first: Ollama on the user's own machine. An external
OpenAI-compatible endpoint (e.g. Gemini) is strictly optional and
user-configured, either via environment variables or from the
Settings page (see external_provider.py). The user may explicitly
choose "internet service first" in Settings to try tools with it;
the default stays Ollama first. Nothing here ever fabricates a model
response: when no provider is reachable, callers get
ProviderUnavailable and can show the rendered prompt plus setup
instructions instead. Error messages never contain the API key.
"""
from __future__ import annotations

import httpx

from . import external_provider
from .config import settings


class ProviderUnavailable(Exception):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


async def ollama_status() -> dict:
    try:
        async with httpx.AsyncClient(timeout=3.0, trust_env=False) as client:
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
                           model: str) -> tuple[str, str, str] | None:
    """Try Ollama; None when it is not reachable/has no model."""
    status = await ollama_status()
    if not (status["available"] and status["models"]):
        return None
    chosen = model or settings.default_model or status["models"][0]
    if chosen not in status["models"]:
        raise ProviderUnavailable(
            f"Model '{chosen}' belum terunduh di Ollama. "
            f"Jalankan: ollama pull {chosen}")
    try:
        async with httpx.AsyncClient(timeout=300.0,
                                     trust_env=False) as client:
            resp = await client.post(
                f"{settings.ollama_url}/api/chat",
                json={"model": chosen, "stream": False, "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": user}]})
            resp.raise_for_status()
            return resp.json()["message"]["content"], "ollama", chosen
    except ProviderUnavailable:
        raise
    except Exception as exc:
        raise ProviderUnavailable(f"Ollama gagal merespons: {exc}") from exc


async def _chat_external(cfg: dict, system: str, user: str,
                         model: str = "", timeout: float = 300.0,
                         max_tokens: int | None = None) -> str:
    """One chat-completions call. Raises ProviderUnavailable with a
    plain message that never contains the key or raw provider body."""
    headers = {"Content-Type": "application/json"}
    if cfg["api_key"]:
        headers["Authorization"] = f"Bearer {cfg['api_key']}"
    payload: dict = {"model": model or cfg["model"], "messages": [
        {"role": "system", "content": system},
        {"role": "user", "content": user}]}
    if max_tokens:
        payload["max_tokens"] = max_tokens
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                f"{cfg['base_url']}/chat/completions",
                headers=headers, json=payload)
    except Exception as exc:
        code = external_provider.classify_error(None, exc)
        raise ProviderUnavailable(
            external_provider.ERROR_MESSAGES_ID[code]) from exc
    if resp.status_code >= 400:
        code = external_provider.classify_error(resp.status_code, None)
        raise ProviderUnavailable(
            external_provider.ERROR_MESSAGES_ID[code])
    try:
        return resp.json()["choices"][0]["message"]["content"]
    except Exception as exc:
        raise ProviderUnavailable(
            external_provider.ERROR_MESSAGES_ID["provider_error"]) from exc


async def _generate_external(system: str, user: str,
                             model: str) -> tuple[str, str, str] | None:
    cfg = external_provider.effective_config()
    if cfg is None:
        return None
    text = await _chat_external(cfg, system, user, model=model)
    return text, "openai-compatible", model or cfg["model"]


async def generate(system: str, user: str, model: str = "",
                   provider: str = "") -> tuple[str, str, str]:
    """Return (text, provider, model) or raise ProviderUnavailable."""
    if provider == "ollama":
        result = await _generate_ollama(system, user, model)
        if result:
            return result
        raise ProviderUnavailable(
            "Ollama tidak terdeteksi di " + settings.ollama_url +
            ". Pasang dari https://ollama.com lalu jalankan misalnya: "
            "ollama pull llama3.1:8b (atau model yang lebih kecil untuk RAM terbatas).")
    if provider == "openai-compatible":
        result = await _generate_external(system, user, model)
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
        result = await (_generate_external(system, user, model)
                        if which == "external"
                        else _generate_ollama(system, user, model))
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
        await _chat_external(cfg, "Jawab singkat saja.", "Balas: ok",
                             timeout=30.0, max_tokens=64)
    except ProviderUnavailable as exc:
        code = next((c for c, m in
                     external_provider.ERROR_MESSAGES_ID.items()
                     if m == exc.message), "provider_error")
        return {"ok": False, "code": code, "message": exc.message,
                "service_label": label, "model": cfg["model"]}
    return {"ok": True, "code": "ok",
            "message": f"Berhasil terhubung ke {label} "
                       f"(model {cfg['model']}). Tool AI siap memakai "
                       "layanan ini sesuai pilihan urutan pakaimu.",
            "service_label": label, "model": cfg["model"]}
