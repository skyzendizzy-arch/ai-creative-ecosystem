#!/usr/bin/env bash
# AI Creative Ecosystem — peluncur satu klik (macOS / Linux)
# Menyiapkan backend + frontend lalu membukanya di browser.
set -e
cd "$(dirname "$0")"

echo "=== AI Creative Ecosystem ==="

if ! command -v python3 >/dev/null; then
  echo "Python 3 belum terpasang. Unduh gratis dari https://www.python.org/downloads/"
  exit 1
fi
if ! command -v npm >/dev/null; then
  echo "Node.js belum terpasang. Unduh gratis dari https://nodejs.org/"
  exit 1
fi
if ! command -v ffmpeg >/dev/null; then
  echo "Catatan: FFmpeg belum terpasang — fitur media nonaktif sampai FFmpeg dipasang."
  echo "  macOS: brew install ffmpeg | Ubuntu/Debian: sudo apt install ffmpeg"
fi

if [ ! -d backend/.venv ]; then
  echo "Menyiapkan backend (sekali saja)..."
  python3 -m venv backend/.venv
  backend/.venv/bin/pip install -q --upgrade pip
  backend/.venv/bin/pip install -q -r backend/requirements.txt
  read -r -p "Pasang juga fitur media AI lokal (Whisper, hapus latar, OCR)? [y/N] " jawab
  if [ "$jawab" = "y" ] || [ "$jawab" = "Y" ]; then
    backend/.venv/bin/pip install -q -r backend/requirements-media.txt
  fi
fi

if [ ! -d frontend/node_modules ]; then
  echo "Menyiapkan frontend (sekali saja)..."
  (cd frontend && npm install --silent)
fi

echo "Menjalankan backend di http://localhost:8000 ..."
(cd backend && .venv/bin/uvicorn app.main:app --port 8000) &
BACKEND_PID=$!
trap 'kill $BACKEND_PID 2>/dev/null || true' EXIT INT TERM

sleep 2
echo "Membuka aplikasi di http://localhost:5173 (Ctrl+C untuk berhenti)"
(command -v xdg-open >/dev/null && xdg-open http://localhost:5173) || \
(command -v open >/dev/null && open http://localhost:5173) || true

cd frontend && npm run dev
