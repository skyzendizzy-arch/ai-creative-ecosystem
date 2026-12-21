@echo off
rem AI Creative Ecosystem - peluncur satu klik Windows, paket v5.63.0
rem Klik dua kali berkas ini. Menyiapkan backend + frontend lalu membukanya.
chcp 65001 >nul
title AI Creative Ecosystem
cd /d "%~dp0"
echo === AI Creative Ecosystem ===
echo.

rem FFmpeg hasil winget tinggal di folder WinGet Links. Tambahkan ke
rem PATH jendela ini supaya backend baru membacanya tanpa restart
rem komputer, walau PATH Windows belum segar di proses ini.
if exist "%LOCALAPPDATA%\Microsoft\WinGet\Links\ffmpeg.exe" set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"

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

rem Fitur media butuh ffmpeg DAN ffprobe; periksa dua-duanya.
set "FFMPEG_SIAP=1"
where ffmpeg >nul 2>nul
if errorlevel 1 set "FFMPEG_SIAP=0"
where ffprobe >nul 2>nul
if errorlevel 1 set "FFMPEG_SIAP=0"
if "%FFMPEG_SIAP%"=="1" goto ffmpeg_siap
echo Catatan: FFmpeg atau ffprobe belum terbaca, jadi fitur media belum bisa dipakai.
echo Untuk memasangnya, klik dua kali pasang-media.bat di folder yang sama,
echo lalu jalankan lagi mulai.bat. Komputer tidak perlu direstart.
echo Catatan ini bukan error; tool AI dan Gemini tetap bisa dipakai tanpa FFmpeg.
echo.
:ffmpeg_siap

rem Penyiapan bisa dilanjutkan setelah gagal sebagian: yang diperiksa
rem penanda nyata hasil akhir, bukan sekadar foldernya ada.
if not exist backend\.venv\Scripts\python.exe (
  echo Menyiapkan backend, sekali saja...
  python -m venv backend\.venv
  call :wajib "Menyiapkan backend gagal."
  if errorlevel 1 exit /b 1
)
if exist backend\.venv\Scripts\uvicorn.exe goto dasar_siap
echo Memasang kebutuhan backend...
rem Selalu lewat python -m pip; pip.exe tidak boleh meng-upgrade
rem dirinya sendiri di Windows dan langkah itu tidak wajib.
backend\.venv\Scripts\python -m pip install -q -r backend\requirements.txt
call :wajib "Memasang kebutuhan backend gagal."
if errorlevel 1 exit /b 1
:dasar_siap

rem Paket media diperiksa TIAP jalan, bukan hanya instal pertama:
rem sekali dijawab tidak, pengguna tetap bisa memasangnya lain kali.
rem find_spec hanya memeriksa paketnya ada, tanpa menjalankannya,
rem jadi pemeriksaan ini cepat.
backend\.venv\Scripts\python -c "import importlib.util,sys; sys.exit(0 if all(importlib.util.find_spec(m) for m in ('faster_whisper','rembg','rapidocr_onnxruntime','cv2')) else 1)" >nul 2>nul
if not errorlevel 1 goto media_siap
echo Fitur media AI lokal belum lengkap: transkripsi Whisper, hapus latar, OCR.
echo Jawab y untuk memasangnya sekarang, atau tekan Enter saja untuk lanjut
echo tanpa fitur media. Nanti tetap bisa dipasang lewat pasang-media.bat.
set "JAWAB="
set /p "JAWAB=Pasang fitur media AI lokal sekarang? [y/N] "
rem Enter kosong berarti tidak: langsung lanjut. Jangan periksa
rem errorlevel sesudah prompt, karena jawaban kosong meninggalkannya 1
rem dan itu bukan kegagalan penyiapan.
if /i "%JAWAB%"=="ya" set "JAWAB=y"
if /i not "%JAWAB%"=="y" goto media_siap
echo Memasang fitur media AI lokal, bisa makan waktu beberapa menit...
backend\.venv\Scripts\python -m pip install -q -r backend\requirements-media.txt
call :wajib "Memasang fitur media AI lokal gagal."
if errorlevel 1 exit /b 1
backend\.venv\Scripts\python -c "import importlib.util,sys; sys.exit(0 if all(importlib.util.find_spec(m) for m in ('faster_whisper','rembg','rapidocr_onnxruntime','cv2')) else 1)" >nul 2>nul
if not errorlevel 1 goto media_siap
echo.
echo Paket media belum lengkap sesudah dipasang.
echo Klik dua kali pasang-media.bat di folder yang sama untuk mencoba lagi
echo dengan pesan yang lebih lengkap. Jendela ini sengaja tidak langsung tertutup.
pause
exit /b 1
:media_siap

if exist frontend\node_modules\.bin\vite.cmd if exist frontend\node_modules\react\package.json goto frontend_siap
echo Menyiapkan frontend, sekali saja...
cd frontend
rem Tanpa --silent: bila gagal, pesan penyebab npm harus tetap
rem terlihat dan bisa di-screenshot pengguna.
call npm install
call :wajib "Menyiapkan frontend gagal."
if errorlevel 1 exit /b 1
cd ..
:frontend_siap

rem Backend lama aplikasi ini di port 8000 dimatikan dulu, supaya
rem backend baru membaca versi dan PATH FFmpeg terbaru. Proses asing
rem TIDAK dimatikan: bila port 8000 dipakai program lain, berhenti
rem dengan pesan jelas. Yang dikenali sebagai milik aplikasi ini
rem hanya proses yang perintahnya memuat uvicorn dan app.main:app.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$c=@(Get-NetTCPConnection -State Listen -LocalPort 8000 -ErrorAction SilentlyContinue); if ($c.Count -eq 0) { exit 0 }; $ids=@($c | Select-Object -ExpandProperty OwningProcess -Unique); $asing=''; foreach ($id in $ids) { $p=Get-CimInstance Win32_Process -Filter ('ProcessId=' + $id) -ErrorAction SilentlyContinue; $cmd=''; if ($p) { $cmd=[string]$p.CommandLine }; if (-not ($cmd -match 'uvicorn' -and $cmd -match 'app\.main:app')) { $asing='program lain'; if ($p -and $p.Name) { $asing=$p.Name } } }; if ($asing) { Write-Host ('Port 8000 sedang dipakai ' + $asing + ', bukan backend aplikasi ini.'); exit 2 }; Write-Host 'Backend lama aplikasi ini masih jalan di port 8000, dimatikan dulu supaya versi dan FFmpeg terbaru terbaca.'; foreach ($id in $ids) { Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }; for ($i=0; $i -lt 10; $i++) { if (-not (Get-NetTCPConnection -State Listen -LocalPort 8000 -ErrorAction SilentlyContinue)) { exit 0 }; Start-Sleep -Milliseconds 500 }; Write-Host 'Backend lama belum mau berhenti.'; exit 1"
if errorlevel 1 goto port_bermasalah
goto port_siap
:port_bermasalah
echo.
echo Aplikasi belum dinyalakan supaya tidak bentrok dengan yang sudah jalan.
echo Tutup program yang memakai port 8000 itu, lalu klik dua kali mulai.bat lagi.
echo Jendela ini sengaja tidak langsung tertutup.
pause
exit /b 1
:port_siap

echo Menjalankan backend di http://localhost:8000 ...
start "ACE Backend" /min cmd /k "cd backend && .venv\Scripts\uvicorn app.main:app --port 8000"

rem Browser dibuka setelah frontend benar-benar menjawab, bukan jeda
rem tetap: jendela kecil ini mencoba sampai 60 kali, lalu menyerah
rem diam-diam bila frontend gagal jalan dan errornya tampil di sini.
echo Menyiapkan aplikasi di http://localhost:5173 ...
echo Browser akan terbuka sendiri begitu aplikasi siap. Jangan tutup jendela ini.
start "ACE Browser" /min powershell -NoProfile -ExecutionPolicy Bypass -Command "for ($i=0; $i -lt 60; $i++) { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://localhost:5173 | Out-Null; Start-Process http://localhost:5173; break } catch { Start-Sleep -Seconds 1 } }"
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
