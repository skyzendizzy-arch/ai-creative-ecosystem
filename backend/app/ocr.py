"""Local OCR with RapidOCR (ONNX Runtime, Apache-2.0).

Optional dependency (requirements-media.txt). Models ship inside the
package, so OCR works offline after install. Best for Latin script
(including Indonesian/English); handwriting is not supported.
"""
from __future__ import annotations

import threading
from pathlib import Path

_engine = None
_lock = threading.Lock()


class OcrUnavailable(Exception):
    pass


def status() -> dict:
    try:
        import rapidocr_onnxruntime  # noqa: F401
        installed = True
    except ImportError:
        installed = False
    return {"installed": installed,
            "install_hint": "pip install -r requirements-media.txt"}


def _get_engine():
    global _engine
    with _lock:
        if _engine is None:
            try:
                from rapidocr_onnxruntime import RapidOCR
            except ImportError as exc:
                raise OcrUnavailable(
                    "RapidOCR belum terpasang. Jalankan: "
                    "pip install -r requirements-media.txt") from exc
            _engine = RapidOCR()
        return _engine


def ocr_image(path: Path) -> dict:
    result, _ = _get_engine()(str(path))
    lines = []
    for item in result or []:
        _box, text, score = item
        lines.append({"text": text, "confidence": round(float(score), 3)})
    return {"lines": lines,
            "text": "\n".join(line["text"] for line in lines),
            "method": "RapidOCR lokal (ONNX), bukan layanan cloud"}
