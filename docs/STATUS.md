# Status Proyek — v5.63.0 lokal, live v5.62.1 (2026-12-21)

AI Creative Ecosystem: platform AI kreatif open-source. Edisi lokal yang
berjalan hari ini local-first/Rp0 tanpa API berbayar wajib; target final
aplikasi publik tinggal pakai yang membiayai dirinya sendiri belum tercapai
(fondasi kode ada, layanan belum live; publik kelak server/provider
terpusat berkuota).
97 tools · 6 studio (Creator 17, Clipper 15, Affiliate 15, Music 16,
Design 18, Writing 16) = 66 tool model AI + 7 aturan tetap browser bukan
AI + 24 media; katalog fondasi publik 73 siap + 24 media belum tersedia.
97 AI Skills · Media Lab 56 operasi konversi terverifikasi dari kode
(40+16; kemampuan khusus/panel lain belum diinventarisasi satu per satu —
angka 87 adalah klaim lama yang dikoreksi, bukan total terverifikasi) ·
Konteksku tersimpan lokal · Tanya Dokumenku (bawaan dokumen tidak
disimpan; bisa disimpan opt-in di browser ini, maks 3) ·
workflow + 4 runbook tim + antrean terjadwal · autentikasi opsional · installer desktop ·
mode web statis · cadangan data · QR affiliate.
Alamat web live terakhir: https://skyzendizzy-arch.github.io/ai-creative-ecosystem/
(v5.62.1; bisa dipasang seperti aplikasi/PWA dan dibuka offline;
fungsi AI dan pemrosesan media tetap lewat backend di perangkat
pengguna; layanan publik tinggal pakai belum live). v5.63.0 di bawah
ini masih lokal, belum diunggah/deploy.

## Paket perbaikan audit malam (v5.63.0 lokal, belum live)

Dari `docs/AUDIT_KESELURUHAN_2026-12-21-MALAM.md` dan bukti uji
mandiri Sky: Ollama `think:false`+`num_predict` (retry Ollama lama)
dan tanda menunggu waktu berjalan di Paket; preflight FFmpeg/ffprobe
Clipper sebelum unduh + panel kesiapan media id/en di Video &
Clipper; `pasang-media.bat` sekali klik resmi di root repo dan
`mulai.bat` menyembuhkan diri (tanpa caret literal, cek paket media
tiap jalan, backend lama port 8000 dinyalakan ulang, browser setelah
frontend siap); gerbang klaim Paket (hook diperiksa, harga tertulis
kata/testimoni tertangkap, disclosure kosong kritis, siap/posting
tertahan bila kritis). Verifikasi lokal: backend relevan 56 passed,
E2E Clipper+Paket 13 passed, build bersih, screenshot desktop/HP
360px overflow 0. Batas: batch Windows belum diuji klik-dua-kali di
mesin Sky; unggahan menunggu persetujuan Sky.

## Kartu Contoh hasil diluruskan (v5.62.1, live)

Atas pilihan Sky saat uji mandiri v5.62.0, rotasi 1 derajat pada
kartu Contoh hasil Paket Konten Produk (`.pc-phone`) dihapus supaya
tampil lurus. Tanpa fitur/tool/dependency baru. Verifikasi lokal:
build frontend bersih (peringatan chunk lama), 3 E2E Paket Konten
Produk lulus, screenshot desktop tema gelap kartu lurus
(`transform: none`), overflow horizontal 0. Diunggah atas
persetujuan Sky; aplikasi lokal yang diuji Sky saat itu v5.62.0.

## Perbaikan audit keseluruhan (v5.62.0, live)

Menindaklanjuti `docs/AUDIT_KESELURUHAN_2026-12-21.md` tanpa fitur baru:
suite E2E penuh yang merah dipulihkan (akar: helper navigasi rapuh,
11 tes usang, server/data E2E dipakai ulang; label "Buat video pendek"
dibedakan, state grup navigasi dan jalur cepat Tanya Dokumenku
diperbaiki) dan gerbang CI lokal disiapkan — workflow-nya belum
diunggah, jadi CI GitHub belum menjalankannya. Keamanan lokal bersama
diperketat: tindakan global khusus admin, isolasi pemilik saat akun
aktif, pemeriksaan Host/Origin/CSRF, konfirmasi sebelum kunci provider
tersimpan dipakai ulang ke tujuan baru, HTTPS wajib provider
non-loopback, Docker terikat localhost, registrasi lokal tertutup
setelah akun pertama kecuali `ACE_ALLOW_LOCAL_REGISTRATION`, data lama
tanpa pemilik (`owner NULL`) dialihkan ke admin pertama, dan info
provider/sistem diredaksi untuk non-admin. Pencemar validasi
diperbaiki: progres tahap analisis Clipper + waktu berjalan render, form URL Clipper di
layar pertama, satu CTA utama Beranda, teks sadar edisi. Ini bukan
sertifikasi keamanan dan bukan kesiapan publik: bukti manusia, beta
publik tertutup, worker media, dan biaya/monetisasi tetap terbuka.
Verifikasi v5.62.0 lokal: backend penuh 169 passed; E2E penuh 131 passed;
subset kritis terintegrasi 25 passed; build bersih (peringatan chunk lama
>500 kB); HP 360px overflow 0.

## Pembuat Video + Clipper dari URL (v5.61.0 lokal, belum live)

Menanggapi keyakinan Sky bahwa pengguna tools lengkap menginginkan
pembuat video milik aplikasi dan clipper berbasis URL, halaman Video &
Clipper kini mudah ditemukan dari jalur video Beranda, pencarian,
navigasi, dan halaman Clipper tanpa mengalahkan Paket Konten Produk.
Buat Video dijelaskan sebagai renderer kita sendiri dari ide/produk,
naskah, adegan, visual, caption, dan musik; video generatif AI dari
teks dinyatakan belum tersedia tanpa tombol palsu. Clipper dari URL
hanya menerima tautan file video langsung .mp4/.webm/.mov/.m4v yang
pengguna konfirmasi hak pakainya, dengan pagar SSRF/DNS/redirect/
content-type/ukuran 200 MB/durasi 2 jam/timeout, URL lengkap tidak
disimpan, file sementara terikat pemilik dan kedaluwarsa 24 jam.
Kandidat 15–60 detik memakai transkrip lokal, jeda, dan adegan dengan
rincian skor potensi aturan tetap; tanpa transkrip isi tidak dikarang.
Kartu hasil dapat dirender vertikal 9:16 dengan caption dan
dipratinjau. Tautan platform tidak di-scrape dan edisi publik tetap
fail-closed. Detail: `docs/VIDEO_DAN_CLIPPER_URL.md`; kit dan aturan validasi manusia di `docs/VALIDASI_VIDEO_CLIPPER.md`. Uji kering internal menemukan caption terlalu besar, pembuka fragmen, waktu analisis/render CPU lama, dan panel seri sebelum Langkah 1; perbaikan caption/skor/CTA masuk v5.61.0 lokal. Permintaan dan problem–solution fit masih harus divalidasi manusia.

## Search bar Pastel Kaca (v5.59.0, live)

Sky menilai UI v5.58.0 sudah pas dan menyebut search bar sebagai
sisa yang perlu diperbaiki. Search bar lama terlalu lebar dan
kosong di desktop sehingga bersaing dengan judul, placeholder
terpotong di HP, dan mengetik langsung melempar ke katalog tanpa
jalan pintas. Kini pill kaca ringkas (maks 480px desktop) dengan
ikon dalam lingkaran pastel, shortcut Ctrl K kecil, tombol hapus
saat ada teks, dan dropdown kaca membulat: jalur cepat saat
kosong, sampai 6 saran tool siap yang memahami bahasa awam
(klik/Enter langsung membuka tool), keadaan kosong yang memberi
langkah berikutnya, dan tombol lihat semua hasil. Edisi publik
tidak menyarankan media belum tersedia sebagai siap. HP 360px:
placeholder utuh, dropdown melebar aman tanpa overflow, CTA
utama tidak tergeser.

## UI pastel kaca dari referensi Sky (v5.58.0, live)

Lima gambar referensi Sky diterapkan sebagai prinsip desain,
bukan salinan aset/teks/merek/layout: panel kaca terang/pastel
melayang di atas live wallpaper lembut, sudut sangat membulat,
bayangan halus, ruang lega, tipografi hitam besar, navigasi
pill ringkas, kartu jalur pastel besar, CTA pill hitam, dan
pratinjau hasil visual besar. Pengguna baru membuka preset
**Pastel Kaca** terang; pilihan tema tersimpan lama tetap
dihormati, reset kembali ke Pastel Kaca, tema **Gelap Pastel**
tetap tersedia, dan foto latar sendiri tetap menang. Beranda,
halaman jalur, katalog, chat, dan Paket Konten Produk memakai
sistem yang sama; katalog 97 lokal / 73 siap publik + 24 media
belum tersedia, id/en, owner isolation/gateway, keadaan tanpa
model, dan pemeriksaan klaim dipertahankan. Screenshot
sebelum/sesudah viewport sama ada di folder screenshots goal
dengan awalan `v5.58-`. Penilaian Sky menentukan sebelum unggah;
problem–solution fit tetap belum terbukti.

## UI terarah hasil + live wallpaper (v5.57.0, live)

Menanggapi arahan Sky bahwa UI masih kurang berani, harus lebih
clean, tool lebih terarah, dan wallpaper default terasa hidup:
Beranda kini membuka dengan pertanyaan hasil “Mau menyelesaikan
apa hari ini?”, Paket Konten Produk sebagai jalur utama dengan
contoh hasil siap posting, lalu tujuh jalur pekerjaan (video
pendek, promosi/jualan, konten/caption, tulis/perbaiki, desain,
musik/audio, olah file/media). Katalog 97 tool lokal / 73 siap
publik menjadi lapisan kedua dan pencarian. Sidebar hanya
menampilkan lima pintu utama; jalur dan halaman lain berada di
satu kelompok yang bisa dibuka. Latar bawaan adalah live
wallpaper aurora CSS ringan yang bergerak sangat perlahan di
tema gelap dan terang, bisa dimatikan di Pengaturan, berhenti
pada `prefers-reduced-motion`, dan mengalah pada foto latar
sendiri. Chat Beranda, Paket Konten Produk, katalog publik/lokal,
id/en, dan fungsi lama dipertahankan. Screenshot sebelum/sesudah
dan dua frame gerak ada di folder screenshots goal dengan awalan
`v5.57-`. Penilaian Sky menentukan; problem–solution fit tetap
belum terbukti.

## Redesain fokus Paket Konten Produk (v5.56.0, live)

Menanggapi kritik Sky bahwa UI v5.55.0 kurang menarik dan kurang
to the point, alur kini menjadi wizard fokus tiga layar:
**Produk → Hook → Paket siap posting**. Sidebar dan pencarian
97 tools disembunyikan selama alur, dengan jalan kembali ke Beranda
yang jelas. Layar awal hanya menonjolkan janji hasil, contoh paket
siap posting yang dilabeli contoh tampilan, satu komposer
produk+fakta, dan satu CTA dominan; pengalaman, harga, tautan,
audiens, platform, gaya, data tersimpan, dan persetujuan pengukuran
masuk progressive disclosure. Hook tampil sebagai tiga kartu radio
besar tanpa input sudut/hook duplikat; sunting manual hanya dibuka
bila dibutuhkan. Hasil tampil sebagai pratinjau skrip dan caption
siap posting, bukan tumpukan textarea; sunting per adegan/caption
dibuka kontekstual, status klaim berada di atas hasil, dan hierarki
aksi utama adalah Salin paket, lalu Simpan/Sudah kuposting.
Fungsi, backend, isolasi pemilik, gateway, keadaan tanpa model,
pemeriksaan klaim, simpan/variasi/status posting, pengukuran opt-in,
dan Bahasa Indonesia+English dipertahankan. Screenshot
sebelum/sesudah desktop dan HP 360px ada di folder screenshots
goal dengan awalan `v5.56-`. Selera Sky tetap penentu berikutnya;
problem–solution fit tetap belum terbukti.

## Paket Konten Produk sebagai alur inti yang diuji (v5.55.0, live)

Sky menyetujui menguji satu problem–solution sebelum monetisasi:
affiliate/penjual kecil Indonesia mengubah fakta produk menjadi
konten siap posting. Beranda dan navigasi menonjolkan **Paket Konten
Produk** id/en, bukan tool katalog ke-98. Pengguna mengisi fakta,
pengalaman pribadi terpisah, harga/tautan opsional dari pengguna
dengan waktu harga dicatat, audiens, platform, dan gaya bicara;
memilih satu dari tepat tiga hook berbeda; lalu menyunting/menyalin
skrip 30–45 detik per adegan, teks layar, visual, caption, CTA,
hashtag, dan disclosure. Model memakai jalur lokal/gateway publik
yang sudah ada. Tanpa model tidak ada hasil karangan: prompt siap
salin dan kerangka manual tersedia. Pemeriksaan klaim aturan tetap
berlabel bukan AI menandai harga, angka, stok, diskon, spesifikasi,
dan manfaat yang tidak tertelusur ke masukan pengguna. Produk,
paket, variasi sudut lain, dan status sudah diposting tersimpan;
edisi publik terisolasi per pemilik. Pengukuran validasi opt-in
hanya mencatat mulai/selesai/durasi/salin/posting/variasi tanpa isi
pribadi atau telemetri eksternal. Kit wawancara/uji tugas/lembar
skor/ambang/pivot ada di `docs/VALIDASI_PAKET_KONTEN_PRODUK.md`.
**Problem–solution fit belum terbukti** sampai wawancara dan uji
pemakaian manusia selesai.

## Katalog publik jujur + 7 tool browser (v5.54.0, live)

Inventaris terprogram `docs/KESIAPAN_PUBLIK.md`: dari 97 tool,
**73 siap katalog publik** (66 AI terpusat lewat gateway/kuota +
7 browser) dan **24 media belum tersedia** menunggu worker media
beta. Beranda, katalog, pencarian, saran chat/kebutuhan, favorit,
terakhir dipakai, pola kebiasaan, workflow, dan halaman tool publik
tidak menawarkan media sebagai siap; kelompok media tampil terpisah
tanpa tombol jalankan palsu. Tujuh tool aturan tetap (hashtag,
palet warna, progresi akor, ringkasan ekstraktif, logo SVG, ikon
SVG, pola SVG) berjalan langsung di browser publik, berlabel bukan
AI, tanpa request API eksekusi dan tanpa memotong jatah AI.
Fixture bersama 16 kasus menjaga hasil TypeScript setara executor
Python edisi lokal. Backend menolak eksekusi/workflow media dan
pratinjau prompt internal di publik. Media Lab: 56 operasi konversi
terhitung langsung dari kode; kemampuan khusus/panel lain belum
diinventarisasi satu per satu dan tetap hanya lokal. Edisi lokal
tetap 97 tool. Layanan publik belum live/deploy.

## Fondasi aplikasi publik (v5.53.0, live sebagai kode; layanan publik belum live)

`ACE_EDITION=local|public` (default lokal). Mode publik fail-closed:
CORS HTTPS eksplisit, secret sesi/operator berbeda, operator
eksplisit, provider hanya environment server, batas unggah maks
25 MB, kuota AI harian + buku besar tanpa isi pribadi + pemutus
anggaran global. Pendaftar pertama bukan admin. Proyek, riwayat,
workflow, dan jadwal terpisah per pemilik; data lama tanpa pemilik
tidak bocor. Backup/restore global, ubah skill/provider, info
mesin, media sinkron, dan Tanya Dokumenku ditutup di mode publik.
UI menampilkan edisi publik dan sisa jatah id/en. Ini fondasi
internal, bukan layanan tinggal pakai yang sudah bisa dipakai
publik: PostgreSQL, object storage, email magic link/pemulihan/
hapus akun, sesi cookie aman, worker media, observability, backup
terjadwal + restore drill, domain, akun layanan, dan pagu biaya
belum ada.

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

## UI premium + chat Beranda + tema sendiri + pratinjau media (v5.52.0, live)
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
Audit 2026-12-21 menemukan backend penuh 161/161 lulus dan build lulus,
tetapi suite E2E penuh merah (sekitar 106/126 berjalan, 84 lulus,
22 gagal) — klaim E2E hijau lama (105 tes pada v5.52.0) sudah basi.
Pemulihan E2E + gerbang CI lokal adalah isi v5.62.0 lokal dan terverifikasi:
backend penuh 169 passed, E2E penuh 131 passed, subset kritis terintegrasi
25 passed, build bersih (peringatan chunk lama), HP 360px overflow 0.
Live v5.62.1; v5.63.0 lokal belum diunggah. Repo publik
github.com/skyzendizzy-arch/ai-creative-ecosystem.

## Yang sengaja tidak dikerjakan (pilihan pemilik)
AI stem separation, AI upscaler, generasi gambar, diarization neural,
GitHub Release/topics, marketplace komunitas, ekspor ICS, dan (CI E2E baru gerbang lokal v5.62.0, workflow belum diunggah)
pendalaman 5 tools (YouTube Description, Repurposing, Content Calendar,
Marketing Angle, Audience Persona).
