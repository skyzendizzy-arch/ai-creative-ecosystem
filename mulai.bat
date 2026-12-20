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
  echo Catatan ini bukan error; tool AI dan Gemini tetap bisa dipakai tanpa FFmpeg.
)

rem Penyiapan bisa dilanjutkan setelah gagal sebagian: yang diperiksa
rem penanda nyata hasil akhir, bukan sekadar foldernya ada.
if not exist backend\.venv\Scripts\python.exe (
  echo Menyiapkan backend ^(sekali saja^)...
  python -m venv backend\.venv
  call :wajib "Menyiapkan backend gagal."
  if errorlevel 1 exit /b 1
)
if exist backend\.venv\Scripts\uvicorn.exe goto backend_siap
echo Memasang kebutuhan backend...
rem Selalu lewat python -m pip; pip.exe tidak boleh meng-upgrade
rem dirinya sendiri di Windows dan langkah itu tidak wajib.
backend\.venv\Scripts\python -m pip install -q -r backend\requirements.txt
call :wajib "Memasang kebutuhan backend gagal."
if errorlevel 1 exit /b 1
set /p "JAWAB=Pasang juga fitur media AI lokal ^(Whisper, hapus latar, OCR^)? [y/N] "
rem Enter kosong berarti tidak: langsung lanjut. Jangan periksa
rem errorlevel sesudah prompt, karena jawaban kosong meninggalkannya 1
rem dan itu bukan kegagalan penyiapan.
if /i not "%JAWAB%"=="y" goto backend_siap
backend\.venv\Scripts\python -m pip install -q -r backend\requirements-media.txt
call :wajib "Memasang fitur media AI lokal gagal."
if errorlevel 1 exit /b 1
:backend_siap

if exist frontend\node_modules\.bin\vite.cmd if exist frontend\node_modules\react\package.json goto frontend_siap
echo Menyiapkan frontend ^(sekali saja^)...
cd frontend
rem Tanpa --silent: bila gagal, pesan penyebab npm harus tetap
rem terlihat dan bisa di-screenshot pengguna.
call npm install
call :wajib "Menyiapkan frontend gagal."
if errorlevel 1 exit /b 1
cd ..
:frontend_siap

echo Menjalankan backend di http://localhost:8000 ...
start "ACE Backend" /min cmd /k "cd backend && .venv\Scripts\uvicorn app.main:app --port 8000"
timeout /t 3 >nul
echo Membuka aplikasi di http://localhost:5173
start http://localhost:5173
cd frontend
call npm run dev
if errorlevel 1 (
  echo.
  echo Aplikasi berhenti karena ada error.
  echo Baca pesan error di atas. Jendela ini sengaja tidak langsung tertutup.
  echo Setelah masalahnya beres, jalankan lagi mulai.bat.
  pause
  exit /b 1
)
goto :eof

:wajib
if not errorlevel 1 exit /b 0
echo.
echo %~1
echo Baca pesan error di atas. Jendela ini sengaja tidak langsung tertutup.
echo Setelah masalahnya beres, jalankan lagi mulai.bat.
pause
exit /b 1
