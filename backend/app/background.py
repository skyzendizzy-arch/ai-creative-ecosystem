"""Local image background removal with rembg (U2Net, Apache-2.0).

Optional dependency (requirements-media.txt). The U2Net model (~170 MB)
downloads once on first use, then runs fully offline on CPU via
ONNX Runtime. Images never leave the device.
"""
from __future__ import annotations

import os
import threading
from pathlib import Path

_session = None
_lock = threading.Lock()


class BackgroundUnavailable(Exception):
    pass


def status() -> dict:
    try:
        import rembg  # noqa: F401
        installed = True
    except ImportError:
        installed = False
    return {"installed": installed,
            "model": os.getenv("ACE_REMBG_MODEL", "u2net"),
            "install_hint": "pip install -r requirements-media.txt "
                            "(model U2Net ~170 MB terunduh sekali, lalu offline)"}


def _get_session():
    global _session
    with _lock:
        if _session is None:
            try:
                from rembg import new_session
            except ImportError as exc:
                raise BackgroundUnavailable(
                    "rembg belum terpasang. Jalankan: "
                    "pip install -r requirements-media.txt") from exc
            _session = new_session(os.getenv("ACE_REMBG_MODEL", "u2net"))
        return _session


def remove_background(src: Path, dst: Path) -> Path:
    session = _get_session()  # raises BackgroundUnavailable bila rembg absen
    from rembg import remove
    from PIL import Image

    try:
        with Image.open(src) as img:
            img.load()
            result = remove(img.convert("RGB"), session=session)
    except BackgroundUnavailable:
        raise
    except Exception as exc:
        raise BackgroundUnavailable(
            "Gambar ini tidak bisa dibaca. Pastikan file-nya gambar "
            "yang tidak rusak, lalu coba lagi.") from exc
    result.save(dst, format="PNG")
    return dst
