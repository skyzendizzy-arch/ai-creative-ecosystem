# Tool AI, AI Skill, dan Model Lokal

> Spec hidup perilaku saat ini (v5.45.0, ditulis v5.44.0). Bahasa
> Indonesia sederhana karena ini dokumen internal pengembang, bukan
> teks antarmuka (antarmuka tetap id/en).
> Tujuan: 97 tool di 6 studio, tiap tool punya AI Skill sendiri, berjalan local-first Rp0.
> Bukti: `backend/app/main.py` (`execute_skill`), `backend/app/providers.py`, `backend/app/skills.py`, `docs/AUDIT_TOOLS.md` (audit lama 92 tool), `backend/tests/test_fabric_ringan.py` (66 tool model AI, 7 lokal, 24 media).

## Requirements

### Requirement: Model lokal lebih dulu, tanpa API berbayar wajib
Tool AI HARUS memakai model lokal via Ollama di perangkat pengguna
sebagai jalur utama; API eksternal hanya opsional dan TIDAK BOLEH
menjadi syarat memakai aplikasi.

#### Scenario: Model tersedia
- WHEN Ollama menyala dan model terunduh
- THEN tool menjalankan AI Skill-nya dan hasil dicatat di Riwayat

### Requirement: Tanpa model, prompt + panduan, bukan hasil karangan
Bila model tidak ada, sistem TIDAK BOLEH mengarang hasil AI; sistem
HARUS mengembalikan prompt yang sudah dirender beserta panduan
memasang model, dan mencatat eksekusi sebagai `no-model`.

#### Scenario: Ollama belum terpasang
- WHEN pengguna menjalankan tool AI tanpa model tersedia
- THEN respons 503 berisi pesan awam + `rendered_prompt`, bukan teks hasil karangan

### Requirement: Tool media tidak mengarang dari teks
Tool yang bekerja dari file nyata HARUS mengarahkan pengguna ke
Media Lab dengan fitur yang benar; sistem TIDAK BOLEH mengarang
timestamp atau skor dari brief teks.

#### Scenario: Tool klip dari brief saja
- WHEN pengguna menjalankan tool olahan media tanpa file
- THEN hasil berisi langkah membuka Media Lab dan menyatakan tidak ada timestamp/skor karangan

### Requirement: Tool lokal aturan tetap dilabeli bukan AI
Tool lokal deterministik HARUS berlabel aturan tetap bukan AI dan
menghasilkan hasil nyata tanpa model.

#### Scenario: Tool lokal tanpa Ollama
- WHEN pengguna menjalankan tool lokal (mis. akor/palet)
- THEN hasil nyata tampil dengan label bukan AI, tanpa menunggu model

### Requirement: Struktur output ketat pada skill terpilih
Skill kategori extract/analyze/rate/improve/meta (Ambil Wawasan,
Bedah Klaim, Nilai Kontenku, Perbaiki Tulisanku, Perbaiki
Promptku) dan 12 skill lama yang diperketat (tepat 17 skill) HARUS
punya struktur output berbatas maksimum tegas dan aturan "bahan
kurang, bilang kurang" — bukan minimum paksa dan bukan mengarang
pengisi. Nilai Kontenku HARUS dinyatakan sebagai penilaian model,
bukan jaminan viral/FYP; Bedah Klaim TIDAK BOLEH memvonis
benar/salah di luar bahan pengguna.

#### Scenario: Bahan kurang
- WHEN pengguna menjalankan Bedah Klaim tanpa bahan yang cukup
- THEN hasil menyebut bahan yang kurang / "belum terverifikasi",
  bukan mengarang verifikasi fakta
