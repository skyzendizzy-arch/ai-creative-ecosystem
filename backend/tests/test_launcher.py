"""Regresi peluncur Windows (v5.52.0): prompt di dalam blok IF
mulai.bat tidak boleh memuat tanda kurung tak ter-escape — itu yang
membuat cmd berhenti dengan "? was unexpected at this time." di
komputer pengguna. Kegagalan penyiapan/dev juga harus berhenti
dengan pesan jelas + pause, bukan jendela langsung tertutup.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BAT = (ROOT / "mulai.bat").read_text(encoding="utf-8")


def test_mulai_bat_prompt_tidak_menutup_blok_if():
    prompt_lines = [line for line in BAT.splitlines()
                    if "set /p" in line.lower()]
    assert prompt_lines, "prompt fitur media opsional hilang"
    for line in prompt_lines:
        # Buang karakter ter-escape (^x), sisanya tidak boleh memuat
        # tanda kurung mentah yang menutup blok IF lebih awal.
        unescaped = re.sub(r"\^.", "", line)
        assert "(" not in unescaped and ")" not in unescaped, line
    assert r"^(Whisper, hapus latar, OCR^)" in BAT


def test_mulai_bat_error_berhenti_dengan_pesan_dan_pause():
    # Setiap langkah penyiapan yang bisa gagal diperiksa.
    for step in ("python -m venv", "python -m pip install",
                 "requirements.txt", "requirements-media.txt",
                 "npm install"):
        assert step in BAT
    assert BAT.count("call :wajib") >= 4
    assert "Jendela ini sengaja tidak langsung tertutup" in BAT
    # npm run dev yang berhenti karena error: pesan + pause.
    dev = BAT.split("call npm run dev", 1)[1]
    assert "if errorlevel 1" in dev
    assert "Aplikasi berhenti karena ada error" in dev
    assert "pause" in dev
    # FFmpeg absen dinyatakan bukan error (Gemini tetap bisa dipakai).
    assert "bukan error" in BAT
    # Error npm tidak boleh disembunyikan --silent; pesan penyebab
    # terakhir harus terlihat untuk di-screenshot pengguna.
    assert "npm install --silent" not in BAT
    assert "call npm install\n" in BAT.replace("\r\n", "\n")


def test_mulai_bat_pip_aman_dan_penyiapan_bisa_dilanjutkan():
    # pip.exe tidak meng-upgrade dirinya sendiri di Windows
    # ("ERROR: To modify pip..."); langkah itu tidak wajib.
    assert "--upgrade pip" not in BAT
    assert r"Scripts\pip" not in BAT
    assert BAT.count(r"Scripts\python -m pip install") == 2
    # Gagal sebagian bisa dilanjutkan: penanda nyata hasil akhir,
    # bukan sekadar folder backend\.venv / node_modules ada.
    assert r"if not exist backend\.venv (" not in BAT
    assert r"backend\.venv\Scripts\python.exe" in BAT
    assert r"backend\.venv\Scripts\uvicorn.exe" in BAT
    assert r"if not exist frontend\node_modules (" not in BAT
    assert r"frontend\node_modules\.bin\vite.cmd" in BAT
    assert r"frontend\node_modules\react\package.json" in BAT


def test_mulai_bat_enter_kosong_bukan_kegagalan():
    # Jawaban kosong pada set /p meninggalkan errorlevel 1; pola
    # "if y ... lalu cek errorlevel" keliru masuk jalur gagal.
    # Yang benar: bukan y -> langsung lanjut, cek error hanya
    # sesudah install media benar-benar jalan.
    assert 'if /i not "%JAWAB%"=="y" goto backend_siap' in BAT
    assert 'if /i "%JAWAB%"=="y"' not in BAT
    prompt = BAT.index("set /p")
    goto = BAT.index("goto backend_siap", prompt)
    media = BAT.index("requirements-media.txt")
    label = BAT.index(":backend_siap")
    assert prompt < goto < media < label


def test_dependency_frontend_nyata_dan_sinkron_lock():
    # Regresi ETARGET di komputer pengguna: bump versi aplikasi
    # v5.3.0 pernah ikut mengganti @vitejs/plugin-react ^5.2.0
    # menjadi ^5.3.0 yang tidak pernah ada. Rentang harus nyata,
    # cocok Vite 6, dan sinkron package.json <-> package-lock.
    pkg = json.loads((ROOT / "frontend/package.json").read_text())
    lock = json.loads((ROOT / "frontend/package-lock.json").read_text())
    assert pkg["devDependencies"]["@vitejs/plugin-react"] == "^4.7.0"
    root = lock["packages"][""]
    assert root["devDependencies"] == pkg["devDependencies"]
    assert root["dependencies"] == pkg["dependencies"]
    assert lock["version"] == pkg["version"] == root["version"]
    installed = lock["packages"]["node_modules/@vitejs/plugin-react"]
    assert installed["version"] == "4.7.0"
    assert "^6.0.0" in installed["peerDependencies"]["vite"]
    # Bump versi aplikasi tidak boleh menyeret rentang dependency.
    ranges = {**pkg["dependencies"], **pkg["devDependencies"]}.values()
    assert f"^{pkg['version']}" not in ranges
