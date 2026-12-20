# Tool AI, AI Skill, dan Model Lokal

> Spec hidup perilaku saat ini (v5.52.0, ditulis v5.44.0). Bahasa
> Indonesia sederhana karena ini dokumen internal pengembang, bukan
> teks antarmuka (antarmuka tetap id/en).
> Tujuan: 97 tool di 6 studio, tiap tool punya AI Skill sendiri, berjalan local-first Rp0.
> Bukti: `backend/app/main.py` (`execute_skill`), `backend/app/providers.py`, `backend/app/skills.py`, `docs/AUDIT_TOOLS.md` (audit lama 92 tool), `backend/tests/test_fabric_ringan.py` (66 tool model AI, 7 lokal, 24 media), `backend/app/external_provider.py` + `backend/tests/test_external_provider.py` (pasang API dari Pengaturan, v5.51.0).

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

### Requirement: Provider internet opsional bisa dipasang dari Pengaturan
Pengguna HARUS bisa memasang provider AI internet yang kompatibel
OpenAI dari halaman Pengaturan tanpa environment variable, dengan
pilihan siap pakai Gemini (alamat terisi otomatis, tinggal tempel
kunci + nama model yang bisa diganti) dan pilihan layanan lain
manual. Provider ini TIDAK BOLEH menjadi syarat memakai aplikasi;
Ollama lokal dan tool tanpa model tetap jalan tanpanya.

#### Scenario: Pasang Gemini
- WHEN pengguna memilih Gemini, menempel kunci API, lalu menyimpan
- THEN status menunjukkan Gemini + model terpasang dengan kunci
  tersamar (••••), dan tool AI bisa memakai provider itu

#### Scenario: Urutan pakai eksplisit
- WHEN pengguna memilih "layanan internet dulu"
- THEN tool AI memakai provider internet sebelum Ollama; bawaan
  otomatis tetap Ollama lokal dulu

### Requirement: Kunci API tidak pernah bocor ke halaman web atau cadangan
Kunci yang dipasang dari Pengaturan HARUS disimpan hanya di mesin
lokal di luar database (tidak ikut cadangan ZIP), TIDAK BOLEH
dikembalikan ke frontend, tampil di status/log/riwayat/ekspor,
atau muncul di pesan error. Status hanya boleh menyebut layanan,
model, dan bahwa kunci sudah terpasang. Kunci HARUS bisa dihapus
dengan konfirmasi, dan bila akun multi-pengguna aktif hanya admin
yang boleh mengubah/menghapus/menguji.

#### Scenario: Status sesudah simpan
- WHEN pengguna membuka lagi Pengaturan sesudah menyimpan kunci
- THEN kunci tidak ditampilkan; hanya "sudah terpasang ••••"

#### Scenario: Cadangan data
- WHEN pengguna mengunduh cadangan ZIP
- THEN file cadangan tidak memuat kunci API

#### Scenario: Mesin lokal belum menyala di alamat web
- WHEN panel provider dibuka di hosting web statis dan status mesin
  lokal gagal dimuat
- THEN seluruh form provider terkunci, tidak ada request
  simpan/tes/hapus berisi kunci ke origin hosting, dan pesan bahasa
  awam menyatakan kunci hanya dipasang setelah aplikasi lokal
  menyala (tanpa kode error mentah seperti 405)

### Requirement: Environment lama mengalahkan simpanan Pengaturan
Bila `ACE_EXTERNAL_BASE_URL` + `ACE_EXTERNAL_MODEL` terisi di
environment mesin aplikasi, konfigurasi environment HARUS yang
dipakai dan prioritas itu HARUS dinyatakan di UI, supaya simpanan
halaman Pengaturan tidak diam-diam tidak berpengaruh.

#### Scenario: Environment terisi
- WHEN environment provider terisi dan pengguna membuka Pengaturan
- THEN UI menyatakan pengaturan mesin (environment) yang sedang
  dipakai mengalahkan simpanan halaman ini

### Requirement: Tes koneksi nyata dan jujur
Tombol tes koneksi HARUS benar-benar memanggil penyedia sekali dan
melaporkan hasil bahasa awam yang membedakan berhasil, kunci
salah, kuota habis, model tidak ditemukan, dan tidak ada
internet sejauh respons penyedia memungkinkan, tanpa membocorkan
kunci dan tanpa mengarang keberhasilan.

#### Scenario: Kunci salah
- WHEN penyedia menolak kunci (401/403)
- THEN hasil tes menyatakan kunci ditolak, bukan "berhasil"

### Requirement: Tanya Dokumenku tetap lokal
Potongan dokumen Tanya Dokumenku TIDAK BOLEH dikirim ke provider
internet walaupun provider itu terpasang dan dipilih lebih dulu;
jawabannya tetap hanya dari Ollama lokal atau potongan + prompt.

#### Scenario: Gemini terpasang, tanya dokumen
- WHEN provider internet terpasang dan pengguna bertanya di
  Tanya Dokumenku tanpa Ollama
- THEN yang tampil potongan relevan + prompt, bukan jawaban dari
  provider internet
