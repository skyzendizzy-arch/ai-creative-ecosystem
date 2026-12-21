"""Regresi peluncur Windows (v5.52.0, diperbarui paket v5.63.0).

Bukti pemakaian nyata 2026-12-21: prompt media mulai.bat menampilkan
caret literal "^(Whisper, hapus latar, OCR^)?" ke pengguna, prompt
itu hanya muncul pada instal pertama sehingga paket media yang belum
lengkap tidak pernah ditawarkan lagi, hanya ffmpeg yang diperiksa
(bukan ffprobe), backend lama di port 8000 membuat backend baru
gagal diam-diam dan FFmpeg baru tidak terbaca, dan browser dibuka
sebelum frontend siap. Yang terbukti bekerja di Windows pengguna
adalah file bantuan sekali klik (winget Gyan.FFmpeg + paket media
ke venv, matikan proses lama lalu mulai lagi); pola itu kini resmi
sebagai pasang-media.bat di root repo + mulai.bat yang menyembuhkan
diri. Kegagalan penyiapan/dev harus berhenti dengan pesan jelas +
pause, bukan jendela langsung tertutup.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BAT = (ROOT / "mulai.bat").read_text(encoding="utf-8")
PASANG = (ROOT / "pasang-media.bat").read_text(encoding="utf-8")
MODUL_MEDIA = ("faster_whisper", "rembg", "rapidocr_onnxruntime", "cv2")


def test_tidak_ada_caret_literal_dan_prompt_tanpa_kurung():
    # Caret ter-escape di dalam blok IF tampil apa adanya ke pengguna
    # ("^(...^)?"). Prompt kini di luar blok dan tanpa tanda kurung
    # sama sekali, jadi tidak ada yang perlu di-escape.
    for teks in (BAT, PASANG):
        assert "^(" not in teks
        assert "^)" not in teks
    prompt_lines = [line for line in BAT.splitlines()
                    if "set /p" in line.lower()]
    assert prompt_lines, "prompt fitur media opsional hilang"
    for line in prompt_lines:
        assert "(" not in line and ")" not in line, line
    assert "Pasang fitur media AI lokal sekarang? [y/N]" in BAT


def test_ffmpeg_dan_ffprobe_dua_duanya_diperiksa():
    # Fitur media butuh ffmpeg DAN ffprobe; satu saja tidak cukup.
    for teks in (BAT, PASANG):
        assert "where ffmpeg" in teks
        assert "where ffprobe" in teks
    # mulai.bat mengarahkan ke file resmi, bukan instruksi pip manual.
    assert "pasang-media.bat" in BAT
    # FFmpeg absen dinyatakan bukan error (Gemini tetap bisa dipakai).
    assert "bukan error" in BAT
    # Hasil winget dibaca tanpa restart: folder WinGet Links masuk
    # PATH jendela peluncur walau PATH Windows belum segar.
    assert r"Microsoft\WinGet\Links" in BAT
    assert r"Microsoft\WinGet\Links" in PASANG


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
    # Error npm tidak boleh disembunyikan --silent; pesan penyebab
    # terakhir harus terlihat untuk di-screenshot pengguna.
    assert "npm install --silent" not in BAT
    assert "call npm install\n" in BAT.replace("\r\n", "\n")


def test_mulai_bat_pip_aman_dan_penyiapan_bisa_dilanjutkan():
    # pip.exe tidak meng-upgrade dirinya sendiri di Windows
    # ("ERROR: To modify pip..."); langkah itu tidak wajib.
    for teks in (BAT, PASANG):
        assert "--upgrade pip" not in teks
        assert r"Scripts\pip" not in teks
        assert teks.count(r"Scripts\python -m pip install") == 2
    # Gagal sebagian bisa dilanjutkan: penanda nyata hasil akhir,
    # bukan sekadar folder backend\.venv / node_modules ada.
    assert r"if not exist backend\.venv (" not in BAT
    assert r"backend\.venv\Scripts\python.exe" in BAT
    assert r"backend\.venv\Scripts\uvicorn.exe" in BAT
    assert r"if not exist frontend\node_modules (" not in BAT
    assert r"frontend\node_modules\.bin\vite.cmd" in BAT
    assert r"frontend\node_modules\react\package.json" in BAT


def test_paket_media_diperiksa_tiap_jalan_bukan_instal_pertama():
    # Kelengkapan paket media di venv diperiksa tiap mulai.bat jalan
    # (find_spec: cepat, tanpa menjalankan paketnya). Prompt tidak
    # lagi terkunci di jalur instal pertama/uvicorn belum ada.
    for modul in MODUL_MEDIA:
        assert modul in BAT
        assert modul in PASANG
    assert "find_spec" in BAT
    assert "goto backend_siap" not in BAT
    dasar = BAT.index("requirements.txt")
    cek = BAT.index("find_spec")
    prompt = BAT.index("set /p")
    media = BAT.index("requirements-media.txt")
    label = BAT.index(":media_siap")
    assert dasar < cek < prompt < media < label
    # Paket lengkap = langsung lanjut tanpa prompt; belum lengkap
    # sesudah install = berhenti jelas, bukan diam-diam lanjut.
    assert "if not errorlevel 1 goto media_siap" in BAT
    assert "Paket media belum lengkap sesudah dipasang" in BAT


def test_mulai_bat_enter_kosong_bukan_kegagalan():
    # Jawaban kosong pada set /p meninggalkan errorlevel 1; pola
    # "if y ... lalu cek errorlevel" keliru masuk jalur gagal.
    # Yang benar: bukan y -> langsung lanjut, cek error hanya
    # sesudah install media benar-benar jalan. JAWAB dikosongkan
    # dulu supaya Enter tidak mewarisi nilai lama dari lingkungan.
    assert 'set "JAWAB="' in BAT
    assert BAT.index('set "JAWAB="') < BAT.index("set /p")
    assert 'if /i not "%JAWAB%"=="y" goto media_siap' in BAT
    prompt = BAT.index("set /p")
    goto = BAT.index("goto media_siap", prompt)
    media = BAT.index("requirements-media.txt")
    label = BAT.index(":media_siap")
    assert prompt < goto < media < label


def test_backend_lama_port_8000_dimatikan_proses_asing_tidak():
    # Backend lama milik aplikasi ini dikenali dari perintahnya
    # (uvicorn + app.main:app) lalu dimatikan supaya versi dan PATH
    # FFmpeg terbaru terbaca. Proses asing tidak dibunuh: berhenti
    # dengan pesan jelas + pause.
    assert "Get-NetTCPConnection" in BAT
    assert "-LocalPort 8000" in BAT
    assert "uvicorn" in BAT and r"app\.main:app" in BAT
    assert "Stop-Process" in BAT
    assert "Backend lama aplikasi ini masih jalan di port 8000" in BAT
    assert "bukan backend aplikasi ini" in BAT
    # Semua pendengar port 8000 diklasifikasi dulu; ada satu saja
    # yang asing = tidak ada yang dimatikan sama sekali.
    assert "OwningProcess -Unique" in BAT
    assert BAT.index("bukan backend aplikasi ini") < BAT.index(
        "Stop-Process")
    port = BAT.split(":port_bermasalah", 1)[1].split(":port_siap", 1)[0]
    assert "pause" in port
    assert "exit /b 1" in port
    # Pemeriksaan port terjadi sebelum backend baru dinyalakan.
    assert BAT.index("Get-NetTCPConnection") < BAT.index(
        'start "ACE Backend"')


def test_browser_dibuka_setelah_frontend_siap_bukan_jeda_tetap():
    # Poll terbatas localhost:5173 sampai frontend menjawab, baru
    # browser dibuka; bukan timeout tetap yang bisa terlalu cepat
    # di mesin lambat atau terlalu lama di mesin cepat.
    assert "timeout /t 3" not in BAT
    assert "Invoke-WebRequest" in BAT
    assert "http://localhost:5173" in BAT
    assert "$i -lt 60" in BAT
    assert "Start-Process http://localhost:5173" in BAT
    # Penunggu browser dimulai sebelum npm run dev mengambil alih
    # jendela ini, dan sesudah backend dinyalakan.
    assert BAT.index('start "ACE Backend"') < BAT.index(
        'start "ACE Browser"') < BAT.index("call npm run dev")


def test_pasang_media_bat_resmi_relatif_dan_lengkap():
    # Relatif terhadap foldernya sendiri, bukan path Downloads
    # pengguna tertentu; bekerja sebelum mulai.bat pertama jalan.
    assert 'cd /d "%~dp0"' in PASANG
    assert "Downloads" not in PASANG
    assert "%USERPROFILE%" not in PASANG
    # FFmpeg via winget hanya bila ffmpeg/ffprobe belum ada.
    assert PASANG.index("where ffmpeg") < PASANG.index("winget install")
    assert PASANG.index("where ffprobe") < PASANG.index("winget install")
    assert "winget install -e --id Gyan.FFmpeg" in PASANG
    assert "--accept-source-agreements" in PASANG
    assert "--accept-package-agreements" in PASANG
    # winget gagal padahal paket sudah terpasang (PATH belum segar)
    # tidak langsung dinyatakan gagal: folder WinGet Links diperiksa.
    assert r"WinGet\Links\ffprobe.exe" in PASANG
    # venv dibuat dan kebutuhan dasar dipasang sebelum paket media
    # penuh, supaya bisa jalan sebelum mulai.bat pertama.
    venv = PASANG.index("python -m venv backend\\.venv")
    dasar = PASANG.index("requirements.txt")
    media = PASANG.index("requirements-media.txt")
    assert venv < dasar < media
    assert r"backend\.venv\Scripts\python.exe" in PASANG
    # Hasil akhir diverifikasi, bukan hanya pip bilang berhasil.
    assert PASANG.index("find_spec") > media
    # Sukses: bahasa awam, tanpa restart, langkah berikutnya jelas.
    assert "BERHASIL" in PASANG
    assert "tidak perlu restart komputer" in PASANG
    assert "klik dua kali mulai.bat" in PASANG
    # Gagal: berhenti + pause, tidak langsung tertutup.
    assert PASANG.count("pause") >= 4
    assert PASANG.count("exit /b 1") >= 4
    assert "Jendela ini sengaja tidak langsung tertutup" in PASANG
    assert PASANG.count("call :wajib") >= 3


def test_berkas_bat_crlf_dan_ascii():
    # cmd.exe paling aman dengan CRLF; ASCII murni supaya tidak ada
    # karakter rusak di code page Windows mana pun.
    for nama in ("mulai.bat", "pasang-media.bat"):
        data = (ROOT / nama).read_bytes()
        data.decode("ascii")
        assert b"\r\n" in data, nama
        assert b"\n" not in data.replace(b"\r\n", b""), nama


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
