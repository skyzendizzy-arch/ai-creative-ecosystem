@echo off
rem AI Creative Ecosystem - peluncur satu klik (Windows)
rem Klik dua kali berkas ini. Menyiapkan backend + frontend lalu membukanya.
cd /d "%~dp0"
echo === AI Creative Ecosystem ===

where python >nul 2>nul
if errorlevel 1 (
  echo Python belum terpasang. Unduh gratis dari https://www.python.org/downloads/
  echo Centang "Add Python to PATH" saat memasang, lalu jalankan lagi berkas ini.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Unduh gratis dari https://nodejs.org/
  pause
  exit /b 1
)
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo Catatan: FFmpeg belum terpasang - fitur media nonaktif sampai FFmpeg dipasang.
)

if not exist backend\.venv (
  echo Menyiapkan backend ^(sekali saja^)...
  python -m venv backend\.venv
  backend\.venv\Scripts\pip install -q --upgrade pip
  backend\.venv\Scripts\pip install -q -r backend\requirements.txt
  set /p JAWAB=Pasang juga fitur media AI lokal (Whisper, hapus latar, OCR)? [y/N]
  if /i "%JAWAB%"=="y" backend\.venv\Scripts\pip install -q -r backend\requirements-media.txt
)

if not exist frontend\node_modules (
  echo Menyiapkan frontend ^(sekali saja^)...
  pushd frontend
  call npm install --silent
  popd
)

echo Menjalankan backend di http://localhost:8000 ...
start "ACE Backend" /min cmd /c "cd backend && .venv\Scripts\uvicorn app.main:app --port 8000"
timeout /t 3 >nul
echo Membuka aplikasi di http://localhost:5173
start http://localhost:5173
cd frontend
call npm run dev
