@echo off
REM Build AI-Creative-Ecosystem.exe (Windows) from repo root.
setlocal
cd /d %~dp0..
where python >nul 2>nul || (echo Python belum terpasang: https://www.python.org/downloads/ & pause & exit /b 1)
where npm >nul 2>nul || (echo Node.js belum terpasang: https://nodejs.org & pause & exit /b 1)
cd frontend && call npm install && call npm run build && cd ..
python -m venv .build-venv
.build-venv\Scripts\pip install -r backend\requirements.txt pyinstaller
.build-venv\Scripts\pyinstaller packaging\ace.spec
echo.
echo Selesai: dist\AI-Creative-Ecosystem\AI-Creative-Ecosystem.exe
pause
