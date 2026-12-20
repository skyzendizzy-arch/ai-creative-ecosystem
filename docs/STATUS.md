# Status Proyek — v5.52.0 (2026-12-20)

AI Creative Ecosystem: platform AI kreatif open-source, local-first, Rp0.
97 tools · 6 studio · 97 AI Skills (92 dengan persona + metrik sukses) · Media Lab 87 operasi lokal ·
Konteksku tersimpan lokal · Tanya Dokumenku (bawaan dokumen tidak
disimpan; bisa disimpan opt-in di browser ini, maks 3) ·
workflow + 4 runbook tim + antrean terjadwal · autentikasi opsional · installer desktop ·
mode web statis · cadangan data · QR affiliate.
Alamat web: https://skyzendizzy-arch.github.io/ai-creative-ecosystem/
(bisa dipasang seperti aplikasi/PWA dan dibuka offline; fungsi AI dan
pemrosesan media tetap lewat backend di perangkat pengguna).

## Bahasa (2)
Antarmuka, bahasa output AI, dan transkripsi: Bahasa Indonesia dan
English saja (keputusan pemilik 2026-12-19, v5.19.0). Bahasa mengikuti
browser pada kunjungan pertama; pilihan bahasa lama yang tersimpan
otomatis kembali ke Bahasa Indonesia. Label Media Lab dan tagline
6 studio: English, dengan Indonesia sebagai bawaan.

## Kemudahan pakai
Beranda mulai dari kebutuhan, pintasan tools tersering, lanjutkan
pekerjaan, contoh isian satu klik, Media Lab berpanduan 3 langkah +
pencarian, bahasa awam di seluruh aplikasi. Prinsip: docs/PRINSIP_PRODUK.md.

## UI premium + chat Beranda + tema sendiri + pratinjau media (v5.52.0 lokal)
Arah visual gabungan prinsip Krea (studio gelap premium, aksen
terkendali), Linear (katalog/pencarian rapi cepat dipindai), dan
Framer (hero Beranda premium) dengan implementasi sendiri tanpa
aset/kode/teks referensi. Beranda kini punya kolom percakapan
utama: bubble pengguna/asisten, composer Enter/Shift+Enter,
contoh bisa diklik, pertanyaan penjelas, kartu tool per kelompok
kebutuhan, percakapan baru/hapus, dan riwayat hanya di browser
ini. Bila Ollama/provider eksternal yang dipasang pengguna siap,
jawaban datang dari model lewat backend lokal dan layanan/modelnya
disebut apa adanya (pesan ke layanan internet dinyatakan bila
provider eksternal dipakai); bila tidak ada model, balasan aturan
tetap berlabel bukan AI. Pengaturan punya lima tema bawaan dan
foto latar sendiri yang diproses/diperkecil serta disimpan hanya
di IndexedDB browser (overlay/blur, ganti/hapus/reset, tidak
diunggah dan tidak ikut cadangan). Hasil Media Lab utama, antrean
batch, hasil perbaikan, QR, dan riwayat render Video Pendek kini
bisa diputar/dilihat di aplikasi di samping unduhan lama; video/
audio memakai controls tanpa autoplay, foto bisa dibuka ukuran
penuh, format yang tidak bisa diputar browser dijelaskan apa
adanya. Katalog tetap 97 tools.

## Panel API terkunci offline + peluncur Windows (v5.52.0)
Di alamat web statis tanpa mesin aplikasi lokal, panel
"Model AI dari internet" terkunci penuh sampai status mesin
lokal terbukti termuat: layanan, alamat, nama model, kunci API,
urutan pakai, Simpan, Tes koneksi, dan hapus tidak bisa dipakai,
dengan pesan bahasa awam bahwa kunci hanya dipasang setelah
aplikasi lokal menyala dan hanya dikirim ke mesin lokal. Tidak
ada request simpan/tes berisi kunci ke origin hosting dan tidak
ada error mentah 405; mesin yang mati di tengah jalan juga
mengunci panel dan membuang kunci yang belum terkirim dari
kolom. `mulai.bat` diperbaiki: tanda kurung prompt fitur media
ter-escape (tidak lagi "? was unexpected at this time"),
kegagalan penyiapan/`npm run dev` berhenti dengan pesan jelas
+ pause, catatan FFmpeg absen dinyatakan bukan error. Upgrade
pip lewat pip.exe dihapus (kebutuhan dipasang lewat
`python -m pip`) dan penyiapan bisa dilanjutkan setelah gagal
sebagian lewat penanda nyata uvicorn.exe/vite.cmd. Error
`npm install` tidak disembunyikan `--silent`.
`@vitejs/plugin-react` diperbaiki `^5.3.0` (tidak pernah ada,
penyebab ETARGET) -> `^4.7.0`, package-lock disinkronkan.
Gemini dipanggil lewat endpoint native `generateContent` +
`x-goog-api-key` (kunci AI Studio jenis baru ditolak lapisan
OpenAI-compatible), model bawaan `gemini-3.5-flash-lite`.
Tes koneksi yang berhasil atas isian yang belum disimpan kini
dinyatakan apa adanya sebagai baru tes dengan peringatan belum
disimpan id/en — tool AI hanya memakai konfigurasi tersimpan,
jadi sukses tes tidak lagi terdengar seperti sudah aktif.

## Pasang API Gemini dari Pengaturan (v5.51.0)
Provider internet opsional (Gemini siap pakai / layanan kompatibel
lain) dipasang dari Pengaturan tanpa environment variable: tempel
kunci, simpan, tes koneksi nyata, pilihan urutan pakai eksplisit
(bawaan Ollama lokal dulu). Kunci hanya di file folder data mesin
lokal di luar database (tidak ikut cadangan), tidak pernah
dikembalikan ke frontend, hapus berkonfirmasi, admin-only bila
auth aktif, environment lama mengalahkan simpanan Pengaturan.
Batas jujur di UI: kuota gratis terbatas, brief terkirim ke
penyedia saat dipakai, simpanan tidak dienkripsi tambahan,
Tanya Dokumenku tetap lokal. Delta OpenSpec wajib
`pasang-api-gemini-pengaturan` (disetujui Sky sebelum kode)
di-archive; spec hidup tool-ai-skill-model-lokal diperbarui.

## Belajar dari caramu kendali penuh (v5.50.0)
Saran yang dimatikan bisa dinyalakan lagi dari Beranda;
pola yang dilupakan bisa ditampilkan lagi atas klik pengguna,
termasuk bila semua pola dilupakan. Delta OpenSpec singkat
`belajar-kendali-penuh` di-archive; spec hidup diperbarui.

## Tanya Dokumenku simpan opt-in di browser (v5.49.0)
Bawaannya dokumen tetap tidak disimpan. Pengguna boleh memilih
"Simpan di browser ini": potongan teks + metadata (bukan file
asli) tersimpan di IndexedDB browser perangkat ini, maks 3
dokumen, bisa dilanjutkan tanpa unggah ulang dan dihapus
berkonfirmasi sampai benar-benar hilang. UI menyatakan batasnya
apa adanya (hanya browser ini, tidak diunggah ke layanan luar,
hilang bila data browser dibersihkan/ganti perangkat, bisa
dibuka pemakai browser yang sama di komputer bersama). Delta
OpenSpec wajib `tanya-dokumenku-simpan-browser` di-archive;
mesin aplikasi tetap tidak menyimpan dokumen.

## Tanya Dokumenku paham sinonim id/en (v5.48.0)
Pencarian potongan memperluas kata pertanyaan dengan kelompok
sinonim/kata awam/singkatan umum Indonesia/English dua arah
(duit↔harga↔price, tgl↔tanggal↔date), aturan tetap berlabel
bukan AI; kata persis berbobot lebih tinggi, gerbang kejujuran
tetap (umpan sinonim di luar isi dokumen tetap tidak ditemukan),
sumber menampilkan kata dokumen yang cocok. Batas jujur:
mengenali kata + sinonim umum, bukan makna.

## AI Engineering Hub versi ringan (v5.47.0)
Halaman Tanya Dokumenku: unggah PDF/DOCX/TXT/Markdown sendiri,
ekstraksi + pemecahan potongan lokal, pencarian potongan relevan
skor kata kunci aturan tetap berlabel bukan AI (tanpa database
vektor/API), jawaban Ollama lokal hanya dari potongan itu dengan
sumber selalu ditampilkan; tanpa model potongan + prompt siap
pakai, tidak ditemukan dinyatakan terus terang. Dokumen tidak
disimpan (memori sesi halaman saja), potongan tidak pernah ke
provider eksternal. Katalog tetap 97 tools. Pola
patchy631/ai-engineering-hub (MIT), tulisan sendiri; catatan di
docs/BELAJAR_DARI_PROYEK_SERUPA.md bagian 13.

## HyperFrames versi ringan (v5.46.0)
Gaya teks adegan bergerak di Video Pendek (Diam, Muncul perlahan,
Bergeser naik, Sorot kata per kata): template tetap berlabel bukan
AI, dirender lokal FFmpeg + lapisan teks Pillow tanpa dependency
baru; pratinjau mengikuti gaya; gaya ikut resep JSON/preset
seri/pengaturan riwayat; data lama tanpa gaya terbuka sebagai
Diam. Sorot kata membagi waktu adegan rata per kata (bukan sinkron
suara). Pola heygen-com/hyperframes (Apache 2.0), tulisan sendiri;
catatan di docs/BELAJAR_DARI_PROYEK_SERUPA.md bagian 12.

## Fabric versi ringan (v5.45.0)
Konteksku (latar gaya brand/audiens/produk tersimpan di browser,
dipilih sekali, ikut transparan ke tool model AI, bisa dimatikan
per pemakaian dan dihapus dengan konfirmasi) + 5 tool baru
(Ambil Wawasan, Bedah Klaim, Nilai Kontenku, Perbaiki Tulisanku,
Perbaiki Promptku) + struktur output ketat pada 17 skill
(5 baru + 12 lama). Pola danielmiessler/Fabric (MIT), tulisan
sendiri; catatan di docs/BELAJAR_DARI_PROYEK_SERUPA.md bagian 11.

## Spec perilaku (OpenSpec versi ringan, v5.44.0)
Perilaku nyata 10 kemampuan inti tertulis sebagai spec hidup di
`openspec/specs/`; perubahan besar memakai delta
`openspec/changes/<nama>/` dengan gerbang setuju Sky sebelum kode,
rilis mikro tidak wajib delta. Cara pakai: `openspec/README.md`.
Dokumen internal Bahasa Indonesia; antarmuka tetap id/en.

## Kualitas
141 tes backend + 105 tes E2E Playwright (termasuk audit 97 halaman
tool; 104 lulus dalam satu jalan penuh, 1 tes proyek lulus saat
rerun terpisah setelah mesin lokal sesaat tak terjangkau di jalan penuh) + build frontend bersih. Rilis v0.1.0–v5.52.0,
zip tiap rilis, repo publik github.com/skyzendizzy-arch/ai-creative-ecosystem.

## Yang sengaja tidak dikerjakan (pilihan pemilik)
AI stem separation, AI upscaler, generasi gambar, diarization neural,
GitHub Release/CI/topics, marketplace komunitas, ekspor ICS, dan
pendalaman 5 tools (YouTube Description, Repurposing, Content Calendar,
Marketing Angle, Audience Persona).
