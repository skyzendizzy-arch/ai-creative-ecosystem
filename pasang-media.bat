@echo off
rem AI Creative Ecosystem - pasang fitur media satu klik, paket v5.63.0
rem Klik dua kali berkas ini untuk memasang FFmpeg dan paket media
rem lengkap. Semua jalur relatif terhadap folder berkas ini sendiri,
rem jadi berkas ini bekerja di folder aplikasi mana pun.
chcp 65001 >nul
title Pasang Fitur Media - AI Creative Ecosystem
cd /d "%~dp0"
echo === Pasang fitur media AI Creative Ecosystem ===
echo.
echo File ini memasang FFmpeg dan paket media lengkap: transkripsi Whisper,
echo hapus latar foto, dan OCR baca tulisan dari gambar.
echo Butuh internet dan bisa makan waktu beberapa menit. Jangan tutup jendela ini.
echo Kamu tidak perlu restart komputer.
echo.

rem FFmpeg hasil winget tinggal di folder WinGet Links. Tambahkan ke
rem PATH jendela ini supaya pemeriksaan di bawah membacanya walau
rem PATH Windows belum segar di proses ini.
if exist "%LOCALAPPDATA%\Microsoft\WinGet\Links\ffmpeg.exe" set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"

echo Langkah 1 dari 3: memeriksa FFmpeg dan ffprobe...
set "FFMPEG_SIAP=1"
where ffmpeg >nul 2>nul
if errorlevel 1 set "FFMPEG_SIAP=0"
where ffprobe >nul 2>nul
if errorlevel 1 set "FFMPEG_SIAP=0"
if "%FFMPEG_SIAP%"=="1" goto ffmpeg_sudah_ada
where winget >nul 2>nul
if errorlevel 1 goto winget_tidak_ada
echo Memasang FFmpeg lewat winget bawaan Windows...
echo Kalau Windows bertanya setuju, ketik Y lalu tekan Enter.
winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
if not errorlevel 1 goto ffmpeg_terpasang
rem winget bisa melaporkan gagal padahal paketnya sudah terpasang dan
rem hanya PATH jendela ini yang belum segar. Periksa folder WinGet
rem Links dulu sebelum menyatakan gagal.
set "FFMPEG_SIAP=1"
if not exist "%LOCALAPPDATA%\Microsoft\WinGet\Links\ffmpeg.exe" set "FFMPEG_SIAP=0"
if not exist "%LOCALAPPDATA%\Microsoft\WinGet\Links\ffprobe.exe" set "FFMPEG_SIAP=0"
if "%FFMPEG_SIAP%"=="1" goto ffmpeg_terpasang
echo.
echo Pemasangan FFmpeg belum berhasil.
echo Baca pesan error di atas. Jendela ini sengaja tidak langsung tertutup.
echo Periksa koneksi internetmu, lalu klik dua kali pasang-media.bat lagi.
pause
exit /b 1
:ffmpeg_terpasang
echo FFmpeg terpasang. mulai.bat yang dibuka sesudah ini akan membacanya.
goto ffmpeg_siap
:ffmpeg_sudah_ada
echo FFmpeg dan ffprobe sudah ada, tidak perlu dipasang lagi.
:ffmpeg_siap
echo.

echo Langkah 2 dari 3: menyiapkan tempat paket Python aplikasi...
if exist backend\.venv\Scripts\python.exe goto venv_siap
where python >nul 2>nul
if errorlevel 1 goto python_belum
echo Membuat backend\.venv, sekali saja...
python -m venv backend\.venv
call :wajib "Membuat backend\.venv gagal."
if errorlevel 1 exit /b 1
:venv_siap
if exist backend\.venv\Scripts\uvicorn.exe goto dasar_siap
echo Memasang kebutuhan dasar aplikasi dulu...
rem Selalu lewat python -m pip; pip.exe tidak boleh meng-upgrade
rem dirinya sendiri di Windows dan langkah itu tidak wajib.
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
call :wajib "Memasang kebutuhan dasar aplikasi gagal."
if errorlevel 1 exit /b 1
:dasar_siap
echo.

echo Langkah 3 dari 3: memasang paket media lengkap ke backend\.venv...
echo Ini bagian paling lama. Tunggu sampai ada tulisan BERHASIL di bawah.
backend\.venv\Scripts\python -m pip install -r backend\requirements-media.txt
call :wajib "Memasang paket media gagal."
if errorlevel 1 exit /b 1
rem Periksa hasil akhirnya, bukan hanya pip bilang berhasil.
backend\.venv\Scripts\python -c "import importlib.util,sys; sys.exit(0 if all(importlib.util.find_spec(m) for m in ('faster_whisper','rembg','rapidocr_onnxruntime','cv2')) else 1)" >nul 2>nul
if not errorlevel 1 goto media_lengkap
echo.
echo Paket media belum lengkap sesudah dipasang.
echo Baca pesan error di atas. Jendela ini sengaja tidak langsung tertutup.
echo Periksa koneksi internetmu, lalu klik dua kali pasang-media.bat lagi.
pause
exit /b 1
:media_lengkap

echo.
echo BERHASIL. FFmpeg dan paket media lengkap sudah terpasang.
echo Kamu tidak perlu restart komputer.
echo Langkah berikutnya: klik dua kali mulai.bat di folder yang sama.
echo mulai.bat akan menyalakan ulang backend lama bila masih jalan,
echo supaya FFmpeg yang baru terpasang langsung terbaca.
echo.
pause
exit /b 0

:winget_tidak_ada
echo.
echo Pemasangan otomatis belum bisa jalan: winget, pemasang bawaan
echo Windows, belum ada di komputer ini.
echo Perbarui Windows lewat Settings lalu Windows Update, sesudah itu
echo klik dua kali pasang-media.bat lagi.
echo Jendela ini sengaja tidak langsung tertutup.
pause
exit /b 1

:python_belum
echo.
echo Python belum terpasang, jadi paket media belum bisa dipasang.
echo Unduh gratis dari https://www.python.org/downloads/
echo Centang "Add Python to PATH" saat memasang, lalu klik dua kali
echo pasang-media.bat lagi. Jendela ini sengaja tidak langsung tertutup.
pause
exit /b 1

:wajib
if not errorlevel 1 exit /b 0
echo.
echo %~1
echo Baca pesan error di atas. Jendela ini sengaja tidak langsung tertutup.
echo Setelah masalahnya beres, jalankan lagi pasang-media.bat.
pause
exit /b 1
