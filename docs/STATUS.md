# Status Proyek — v5.51.0 (2026-12-20)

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
126 tes backend + 97 tes E2E Playwright (termasuk audit 97 halaman
tool) + build frontend bersih. Rilis v0.1.0–v5.51.0,
zip tiap rilis, repo publik github.com/skyzendizzy-arch/ai-creative-ecosystem.

## Yang sengaja tidak dikerjakan (pilihan pemilik)
AI stem separation, AI upscaler, generasi gambar, diarization neural,
GitHub Release/CI/topics, marketplace komunitas, ekspor ICS, dan
pendalaman 5 tools (YouTube Description, Repurposing, Content Calendar,
Marketing Angle, Audience Persona).
