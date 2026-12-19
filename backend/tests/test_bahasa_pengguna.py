"""Tool paham bahasa pengguna (v5.26.0): brief santai, singkatan,
salah ketik, dan campuran Indonesia-Inggris harus ditafsirkan,
bukan ditolak karena tidak baku — tanpa mengarang fakta.

Jalankan: cd backend && .venv/bin/python -m pytest tests/test_bahasa_pengguna.py -q
"""
import os
import sys
import tempfile
from pathlib import Path

os.environ.setdefault("ACE_DATA_DIR", tempfile.mkdtemp(prefix="ace-awam-"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.skills import registry, render_prompt  # noqa: E402

# Contoh tulisan awam nyata: santai, singkatan, typo, campur Inggris.
BRIEF_AWAM = [
    "bikinin caption ig buat jualan kopi, yg lucu2 aja biar org save",
    "tolong buatin naskah vidio pendek 30 dtk ttg tips hemat buat anak kos",
    "pengen lirik lagu galau campur english dikit, vibesnya sad bgt",
    "caption tiktok produk skincare harga 50rb, jgn lebay klaimnya ya",
    "help me bikin hook yg nendang buat reels masak2 rumahan",
]


def _any_skill():
    skills = registry.all()
    assert skills, "registry skill kosong"
    return skills[0]


def test_prompt_mengajarkan_penafsiran_bahasa_awam():
    system, _ = render_prompt(_any_skill(), {"brief": BRIEF_AWAM[0]})
    assert "Memahami bahasa pengguna" in system
    assert "jangan menolak" in system
    assert "Saya pahami maksudmu" in system


def test_pemahaman_tidak_mengizinkan_karang_fakta():
    system, _ = render_prompt(_any_skill(), {"brief": BRIEF_AWAM[3]})
    assert "tidak pernah mengizinkan mengarang" in system
    assert "spesifikasi, harga, dan klaim produk hanya dari yang" in system


def test_brief_awam_tetap_terpagar_sebagai_data():
    for brief in BRIEF_AWAM:
        _, user = render_prompt(_any_skill(), {"brief": brief})
        assert brief in user
        assert "<user_input>" in user and "</user_input>" in user


# --- Tahap kedua (v5.27.0): penafsiran masukan tool lokal ---

from app.local_tools import chords, hashtags, icon_svg, palette, summarize  # noqa: E402


def test_akor_paham_solmisasi_dan_variasi_nama_kunci():
    for brief, kunci in [
        ("akor gitar la minor yg galau", "kunci A minor"),
        ("a minor", "kunci A minor"),
        ("Am", "kunci A minor"),
        ("kunci G", "kunci G mayor"),
        ("nada dasar fis minor", "kunci F# minor"),
        ("do mayor ceria", "kunci C mayor"),
        ("bes mayor", "kunci Bb mayor"),
    ]:
        out = chords({"brief": brief})
        assert kunci in out, brief
        assert "Saya pahami maksudmu" in out, brief
        assert "bukan model AI" in out


def test_akor_suasana_galau_mendahulukan_melankolis():
    out = chords({"brief": "la minor galau bgt"})
    assert out.index("Melankolis minor") < out.index("Pop minor")
    assert "Am – G – F – G" in out


def test_palet_paham_nama_warna_dan_suasana_santai():
    out = palette({"brief": "warna biru pastel buat logo toko"})
    assert "Saya pahami maksudmu: biru, pastel/lembut" in out
    out_en = palette({"brief": "something warm and cheerful", "language": "English"})
    assert "I understand you mean: warm, cheerful/bright" in out_en
    # Warna dasar eksplisit pengguna tetap dipertahankan apa adanya.
    assert "#6F4E37" in palette({"brief": "dasar #6F4E37"})


def test_hashtag_mengabaikan_kata_pengisi_santai():
    out = hashtags({"brief": "bikinin hasteg buat jualan kopi rumahan yg lucu2 dong"})
    assert "#jualan" in out and "#kopi" in out and "#lucu" in out
    assert "#bikinin" not in out and "#hasteg" not in out and "#dong" not in out


def test_ikon_paham_kata_santai():
    assert "M5 19C5" in icon_svg({"brief": "ikon daun buat toko tanaman"})
    assert "M13 2L4 14" in icon_svg({"brief": "ikon petir"})


def test_ringkasan_paham_permintaan_singkat():
    text = " ".join(
        f"Kalimat penting nomor {i} membahas topik utama yang sangat "
        "relevan untuk pembaca." for i in range(12))
    singkat = summarize({"brief": text + " Ringkas singkat saja ya."})
    biasa = summarize({"brief": text})
    assert singkat.count("\n- ") < biasa.count("\n- ")
