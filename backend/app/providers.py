"""AI model providers.

Priority is local-first: Ollama on the user's own machine. An external
OpenAI-compatible endpoint is strictly optional and user-configured.
Nothing here ever fabricates a model response: when no provider is
reachable, callers get ProviderUnavailable and can show the rendered
prompt plus setup instructions instead.
"""
from __future__ import annotations

import httpx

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
    configured = bool(settings.external_base_url and settings.external_model)
    return {"provider": "openai-compatible", "available": configured,
            "models": [settings.external_model] if configured else [],
            "note": "Opsional, dikonfigurasi pengguna via environment variable server."}


async def generate(system: str, user: str, model: str = "",
                   provider: str = "") -> tuple[str, str, str]:
    """Return (text, provider, model) or raise ProviderUnavailable."""
    if provider in ("", "ollama"):
        status = await ollama_status()
        if status["available"] and status["models"]:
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
        if provider == "ollama":
            raise ProviderUnavailable(
                "Ollama tidak terdeteksi di " + settings.ollama_url +
                ". Pasang dari https://ollama.com lalu jalankan misalnya: "
                "ollama pull llama3.1:8b (atau model yang lebih kecil untuk RAM terbatas).")
    if provider in ("", "openai-compatible") and external_status()["available"]:
        headers = {"Content-Type": "application/json"}
        if settings.external_api_key:
            headers["Authorization"] = f"Bearer {settings.external_api_key}"
        try:
            async with httpx.AsyncClient(timeout=300.0) as client:
                resp = await client.post(
                    f"{settings.external_base_url}/chat/completions", headers=headers,
                    json={"model": model or settings.external_model, "messages": [
                        {"role": "system", "content": system},
                        {"role": "user", "content": user}]})
                resp.raise_for_status()
                data = resp.json()
                return (data["choices"][0]["message"]["content"],
                        "openai-compatible", model or settings.external_model)
        except Exception as exc:
            raise ProviderUnavailable(f"Provider eksternal gagal: {exc}") from exc
    raise ProviderUnavailable(
        "Belum ada model AI yang tersedia. Pasang Ollama (gratis, lokal) dari "
        "https://ollama.com, lalu unduh model sesuai RAM Anda, mis. "
        "'ollama pull llama3.2:3b' untuk perangkat ringan. "
        "Prompt yang sudah dirender ditampilkan agar bisa dipakai di model mana pun.")
