# Panduan Pengguna — AI Creative Ecosystem

Panduan ini untuk kreator pemula. Tidak perlu bisa coding.

## 1. Memasang (sekali saja)

1. Pasang **Python** dari https://www.python.org/downloads/
   (pengguna Windows: centang "Add Python to PATH").
2. Pasang **Node.js** dari https://nodejs.org/ (pilih versi LTS).
3. (Disarankan) Pasang **FFmpeg** untuk fitur video/audio:
   Windows `winget install ffmpeg`, macOS `brew install ffmpeg`,
   Ubuntu `sudo apt install ffmpeg`.
4. Klik dua kali **`mulai.bat`** (Windows) atau jalankan **`./mulai.sh`**
   (macOS/Linux). Saat ditanya fitur media AI lokal, jawab `y` bila ingin
   transkripsi, hapus latar, dan OCR.
5. Browser membuka http://localhost:5173. Selesai. Bila ada langkah
   yang gagal, jendela `mulai.bat` berhenti dengan pesan jelas dan
   tidak langsung tertutup — baca pesan errornya, bereskan, lalu
   jalankan lagi — penyiapan yang gagal sebagian dilanjutkan,
   bukan dilewati. Catatan FFmpeg belum terpasang bukan error; hanya
   fitur media yang nonaktif, tool AI/Gemini tetap bisa dipakai.

## 2. Menyiapkan model AI lokal (gratis, sekali pasang)

Tools berbasis AI memakai **Ollama** di perangkat Anda:

1. Pasang Ollama dari https://ollama.com
2. Unduh satu model sesuai RAM:
   - RAM 4 GB: `ollama pull llama3.2:3b`
   - RAM 8 GB: `ollama pull llama3.1:8b`
3. Buka halaman **Model Manager** di aplikasi untuk memastikan terdeteksi.

Tanpa Ollama pun aplikasi tetap berguna: 7 utilitas lokal dan seluruh
Media Lab bekerja tanpa model. Tool AI akan menampilkan prompt siap
pakai + panduan, bukan hasil palsu.

### Opsional: mencoba Gemini dari Pengaturan

Tidak wajib, dan Ollama lokal tetap pilihan paling privat. Kalau mau
mencoba layanan AI internet (mis. Gemini):

1. Ambil kunci gratis di https://aistudio.google.com/apikey (masuk
   dengan akun Google, klik "Create API key"). Jangan kirim kuncimu
   ke siapa pun.
2. Di aplikasi lokal (http://localhost:5173 setelah `mulai.bat`/
   `mulai.sh` menyala), buka **Pengaturan → Model AI dari internet
   (opsional)**, tempel kuncinya, klik **Simpan**. Di alamat web
   publik bagian ini sengaja terkunci selama mesin lokal belum
   menyala — jangan isi kunci API di alamat web.
3. Klik **Tes koneksi**. Kalau berhasil, coba tool AI mana pun.
   Pilih "Layanan internet ini dulu" di bagian itu bila mau tool AI
   memakai Gemini sebelum Ollama lokal.

Yang perlu diketahui apa adanya: kuota gratis Gemini ada batasnya;
saat Gemini dipakai, brief yang kamu tulis terkirim ke Google.
Kuncimu disimpan hanya di folder data mesin aplikasi di perangkatmu,
tidak pernah ditampilkan lagi, dan tidak ikut file cadangan — tetapi
simpanan itu tidak dienkripsi tambahan, jadi jaga perangkatmu.
Tanya Dokumenku tetap tidak mengirim potongan dokumenmu ke layanan
internet.

## 3. Ngobrol di Beranda, tema, dan melihat hasil

Di Beranda ada kolom **“Ngobrol dulu, mau buat apa?”**. Tulis saja
kebutuhanmu dengan kata-katamu sendiri, misalnya “aku mau jualan
di tiktok” atau “bantuin dong”. Enter mengirim pesan,
Shift+Enter membuat baris baru. Kalau model Ollama lokal atau
Gemini/layanan internet yang kamu pasang sendiri siap, chat
dijawab model itu dan namanya ditampilkan; kalau layanan internet
dipakai, pesanmu memang dikirim ke layanan itu. Kalau belum ada
model, chat tetap mencarikan tool dengan aturan tetap yang
dilabeli bukan AI — tidak ada jawaban karangan. Riwayat chat
hanya tersimpan di browser ini dan bisa dihapus lewat
**Percakapan baru**.

Tema bisa diganti di **Pengaturan → Tema & foto latar**: pilih
Gelap Premium, Samudra, Senja, Terang Bersih, atau Mint Segar,
atau pasang foto sendiri sebagai latar. Foto hanya diproses dan
disimpan di browser ini, tidak diunggah dan tidak ikut cadangan;
atur **Penutup agar teks terbaca** dan **Blur foto** supaya teks
tetap nyaman dibaca.

Hasil video, audio, dan foto sekarang bisa diperiksa langsung di
aplikasi: Media Lab menampilkan **Hasil Media Terakhir** dengan
pemutar/pratinjau di samping unduhan, antrean batch punya tombol
**Lihat hasil/Putar / Lihat**, dan **Hasil Render Terakhir** di
Video Pendek punya tombol **Putar / Lihat** tanpa render ulang
atau mengunduh dulu. Foto bisa dibuka ukuran penuh. Kalau browser
tidak bisa memutar formatnya, aplikasi mengatakannya apa adanya
dan file tetap bisa diunduh.

## 4. Alur kerja kreator (contoh)

**Video pendek dari video panjang**
Media Lab → pilih video → panel Auto-Clipper → dapat usulan klip
berperingkat → unduh klip vertikal 9:16 + subtitle → bakar caption
agar tampil di semua platform.

**Konten affiliate**
Agent Center → template "Paket Affiliate Lengkap" → isi brief produk
(tulis fakta produk yang benar; AI tidak akan mengarang harga/spesifikasi)
→ jalankan mode manual untuk menyetujui tiap langkah → simpan proyek →
ekspor DOCX/PDF. Jangan lupa disclosure affiliate di caption.

**Thumbnail & desain**
Design Studio → Logo Concept / Palet Warna (tanpa model) → Media Lab
hapus latar foto produk → perbesar gambar bila perlu.

**Musik**
Music Studio → lirik & struktur via model lokal → Chord Assistant
(tanpa model) → BPM Analyzer untuk mencocokkan tempo → pemisahan
vokal/instrumental klasik untuk latihan/karaoke.

## 5. Label kejujuran di aplikasi

- **Lokal · tanpa model** — algoritma deterministik, bukan AI.
- **Model AI lokal** — dijalankan Ollama di perangkat Anda.
- **Olahan media** — file-mu diolah langsung di Media Lab di perangkatmu.
- Fitur bertanda "klasik/estimasi" (stem mid/side, label pembicara,
  upscaler Lanczos) memang bukan AI dan dilabeli apa adanya.

## 6. Data & privasi

Semua proyek, riwayat, dan file tersimpan lokal (SQLite + folder data).
Tidak ada akun, tidak ada telemetri, tidak ada API berbayar wajib.
Provider eksternal bersifat opsional dan hanya aktif bila Anda sendiri
memasang API key-nya, dari halaman Pengaturan atau environment
variable server. Kunci dari Pengaturan tersimpan hanya di folder
data mesin lokal (di luar database, tidak ikut cadangan), tidak
pernah dikembalikan ke halaman web, dan bisa dihapus kapan pun;
simpanan itu tidak dienkripsi tambahan.

## 7. Masalah umum

- **Banner backend offline** — jalankan lagi `mulai.bat`/`mulai.sh`,
  atau backend manual: `cd backend && .venv/bin/uvicorn app.main:app --port 8000`.
- **Tool AI menampilkan prompt, bukan hasil** — Ollama belum jalan atau
  model belum diunduh; lihat Model Manager.
- **Fitur media error** — FFmpeg belum terpasang, atau fitur media AI
  belum dipasang (`pip install -r backend/requirements-media.txt`).
- **Transkripsi pertama lambat** — model Whisper terunduh sekali
  (±145 MB untuk `base`), setelah itu offline dan lebih cepat.

## 8. Media Lab — operasi cepat

Semua operasi berikut berjalan lokal di perangkatmu. Sebagian memakai model lokal sekali unduh (hapus latar, baca teks gambar/OCR, transkripsi); sisanya aturan tetap tanpa model AI:

- Konversi & rasio: vertikal 9:16, persegi 1:1, landscape 16:9, kompres,
  ekstrak audio, thumbnail, GIF, contact sheet.
- Audio: normalisasi loudness -14 LUFS, fade in/out, denoise,
  jernihkan suara, vokal/instrumental klasik, waveform/spektrogram PNG.
- Video: potong per detik, gabung dua video, musik latar (campur/ganti),
  watermark teks, caption burn-in, geser waktu subtitle, kecepatan
  2x/0.5x, putar/cermin, loop 3×, boomerang, color grade
  (vivid/warm/cool/hitam-putih/vintage), picture-in-picture.
- Gambar: konversi, kompres, perbesar (aturan tetap, bukan AI), hitam-putih, sepia,
  vivid, persegi latar blur, hapus latar (U2Net), OCR.
- Kreasi: audiogram (audio+sampul), slideshow gambar, generator musik
  prosedural (backing track WAV).

## 9. Akun, jadwal, cadangan

- **Akun (opsional)**: buat akun pertama dari layar masuk untuk
  mengaktifkan autentikasi multi-pengguna; tanpa akun, aplikasi terbuka
  seperti biasa di perangkat Anda.
- **Jadwal workflow**: di Agent Center klik "Jadwalkan" pada workflow
  untuk menjalankannya otomatis tiap N menit.
- **Cadangan**: Settings → Unduh cadangan (ZIP seluruh data lokal) dan
  Pulihkan cadangan kapan pun.
- **Mode web**: hosting frontend statis gratis (GitHub Pages/Netlify/
  Vercel) + backend Anda sendiri; alamat backend diatur di Settings.
