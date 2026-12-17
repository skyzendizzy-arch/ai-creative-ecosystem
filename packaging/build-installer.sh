#!/usr/bin/env bash
# Build the desktop binary (macOS/Linux) from repo root.
set -e
cd "$(dirname "$0")/.."
command -v python3 >/dev/null || { echo "Python belum terpasang: https://www.python.org/downloads/"; exit 1; }
command -v npm >/dev/null || { echo "Node.js belum terpasang: https://nodejs.org"; exit 1; }
(cd frontend && npm install && npm run build)
python3 -m venv .build-venv
.build-venv/bin/pip install -r backend/requirements.txt pyinstaller
.build-venv/bin/pyinstaller packaging/ace.spec
echo "Selesai: dist/AI-Creative-Ecosystem"
