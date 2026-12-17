"""Desktop entrypoint for the packaged installer build.

Starts the local backend (which also serves the built frontend) and opens
the user's browser. Everything stays on this machine; Ollama and FFmpeg
remain optional local tools detected at runtime.
"""
from __future__ import annotations

import os
import threading
import webbrowser

import uvicorn

from app.main import app


def main() -> None:
    port = int(os.getenv("ACE_PORT", "8000"))
    url = f"http://127.0.0.1:{port}"
    threading.Timer(1.5, lambda: webbrowser.open(url)).start()
    print(f"AI Creative Ecosystem berjalan di {url} (Ctrl+C untuk berhenti)")
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="info")


if __name__ == "__main__":
    main()
