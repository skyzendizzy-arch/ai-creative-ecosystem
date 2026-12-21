# Changelog

Seluruh perubahan penting pada proyek ini dicatat di berkas ini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/),
dan proyek ini menggunakan [Semantic Versioning](https://semver.org/lang/id/).

## [5.63.0] - 2026-12-21

### Fixed
- **Paket perbaikan audit malam (lokal, belum live)**: menindaklanjuti
  `docs/AUDIT_KESELURUHAN_2026-12-21-MALAM.md` dari bukti uji mandiri
  Sky, tanpa tool/fitur baru. Ollama kini dikirimi `think:false` +
  `num_predict` (retry sekali tanpa `think` untuk Ollama lama) dan
  Paket menampilkan tanda menunggu waktu berjalan jujur. Clipper dari
  URL memeriksa FFmpeg/ffprobe sebelum mengunduh dan halaman Video &
  Clipper menampilkan panel kesiapan media bahasa awam id/en
  (Analisis nonaktif bila FFmpeg belum siap; transkripsi belum siap
  tetap boleh analisis tanpa transkrip). `pasang-media.bat` sekali
  klik resmi di root repo (FFmpeg winget + paket media penuh ke venv,
  relatif folder aplikasi) menggantikan instruksi pip/ffmpeg.org;
  `mulai.bat` tanpa caret literal, memeriksa ffmpeg+ffprobe dan
  kelengkapan paket media tiap jalan, menyalakan ulang backend lama
  aplikasi ini di port 8000 agar FFmpeg baru terbaca, dan membuka
  browser setelah frontend siap. Gerbang klaim Paket: hook ikut
  diperiksa, harga tertulis kata id/en dan testimoni/manfaat kuat
  karangan tertangkap, disclosure kosong kritis, dan status
  siap/posting ditolak backend+UI bila temuan kritis belum beres
  (draft tetap boleh). Dokumen status disamakan ke v5.62.1 live +
  v5.63.0 lokal. Verifikasi: backend relevan 56 passed, E2E
  Clipper+Paket 13 passed, build bersih (peringatan chunk lama),
  screenshot desktop/HP 360px overflow 0. Batas: batch Windows belum
  diuji klik-dua-kali di mesin Sky; unggahan menunggu persetujuan Sky.

## [5.62.1] - 2026-12-21

### Changed
- **Kartu Contoh hasil diluruskan (live v5.62.1)**: atas pilihan
  Sky saat uji mandiri v5.62.0, rotasi 1 derajat pada kartu contoh
  hasil Paket Konten Produk (`.pc-phone`) dihapus supaya tampil lurus
  dan rapi. Tidak ada fitur/tool/dependency baru. Verifikasi lokal:
  build frontend bersih (peringatan chunk lama), 3 E2E Paket Konten
  Produk lulus, screenshot desktop tema gelap menunjukkan kartu lurus
  (`transform: none`) dengan overflow horizontal 0. Diunggah atas
  persetujuan Sky (batch 7 file, deploy Pages terverifikasi).

## [5.62.0] - 2026-12-21

### Fixed
- **Perbaikan audit keseluruhan (lokal, belum live)**: menindaklanjuti
  `docs/AUDIT_KESELURUHAN_2026-12-21.md` tanpa fitur/tool baru dan tanpa
  klaim siap publik. Suite E2E penuh yang merah dipulihkan — akar
  masalahnya helper navigasi yang rapuh, 11 tes usang, dan server/data
  E2E yang dipakai ulang; label "Buat video pendek" dibedakan, state
  grup navigasi dan jalur cepat Tanya Dokumenku diperbaiki — dan
  gerbang CI lokal disiapkan (workflow belum diunggah). Keamanan lokal
  bersama diperketat: tindakan global khusus admin, isolasi pemilik
  saat akun aktif, pemeriksaan Host/Origin/CSRF, konfirmasi sebelum
  kunci provider tersimpan dipakai ulang ke tujuan baru, HTTPS wajib
  untuk provider non-loopback, Docker terikat localhost, registrasi
  lokal tertutup setelah akun pertama kecuali
  `ACE_ALLOW_LOCAL_REGISTRATION`, data lama tanpa pemilik dialihkan ke
  admin pertama, dan info provider/sistem diredaksi untuk non-admin.
  Pencemar validasi diperbaiki: progres tahap Clipper, form URL
  Clipper di layar pertama, satu CTA utama Beranda, teks sadar edisi.
  Dokumen disamakan: live v5.59.0, v5.60.0–v5.62.0 lokal; 97 tool =
  66 AI + 7 aturan tetap browser bukan AI + 24 media; Media Lab 56
  operasi konversi terverifikasi (klaim lama 87 dikoreksi). Verifikasi lokal: backend penuh 169 passed, E2E penuh 131 passed,
  subset kritis terintegrasi 25 passed, build bersih (peringatan chunk
  lama), HP 360px overflow 0. Bukti manusia, beta publik,
  worker media, dan biaya tetap terbuka.

## [5.61.0] - 2026-12-21

### Changed
- **Validasi internal Video & Clipper (lokal, belum live)**: uji kering
  video contoh domain publik dan produk fiktif menemukan caption klip
  menutupi frame, pembuka fragmen dinilai terlalu tinggi, dan panel
  seri menghalangi Langkah 1 Buat Video. Caption kini dipecah menjadi
  frasa pendek dari timestamp kata, font clipper diperkecil, hook hanya
  dari awal kalimat, pembuka fragmen dihukum, frasa penekanan berulang
  menjadi sinyal energi transparan, pemotongan memakai input seeking,
  dan halaman Buat Video mempunyai CTA langsung ke Langkah 1. Kit
  rekrutmen/sesi/pelacakan/keputusan ada di
  `docs/VALIDASI_VIDEO_CLIPPER.md`. Ini belum bukti permintaan pengguna.

## [5.60.0] - 2026-12-21

### Added
- **Pembuat Video + Clipper dari URL (lokal, belum live)**: halaman
  Video & Clipper menyatukan Buat Video dari ide/produk memakai renderer
  aplikasi sendiri (bukan video generatif AI dari teks, yang dinyatakan
  belum tersedia) dan clipper untuk tautan file video langsung
  .mp4/.webm/.mov/.m4v yang pengguna konfirmasi hak pakainya.
  Pengunduhan memakai pagar SSRF/DNS/redirect/content-type/ukuran/
  durasi/timeout, URL lengkap tidak disimpan, file sementara terikat
  pemilik dan kedaluwarsa 24 jam. Kartu klip 15–60 detik menampilkan
  rincian skor potensi aturan tetap (hook, kelengkapan, energi,
  kejelasan, ritme, durasi, konteks), alasan, judul/transkrip nyata,
  pratinjau, dan render vertikal 9:16 dengan caption bila tersedia.
  Tanpa transkripsi, isi tidak dikarang. Tautan platform tidak
  di-scrape; edisi publik tetap fail-closed.

## [5.59.0] - 2026-12-21

### Changed
- **Search bar Pastel Kaca (live)**: pill kaca ringkas
  yang tidak lagi bersaing dengan judul/CTA, ikon pastel, shortcut
  Ctrl K tidak mendominasi, tombol hapus pencarian, dropdown saran
  kaca membulat berisi jalur cepat (saat kosong) atau sampai 6 tool
  siap yang cocok dengan bahasa awam pengguna — klik atau
  ArrowDown+Enter langsung membuka tool, Escape menutup, keadaan
  kosong memberi contoh kata berikutnya. Placeholder HP tidak lagi
  terpotong dan dropdown HP tidak meluber. Edisi publik tetap tidak
  menyarankan tool media belum tersedia sebagai siap.

## [5.58.0] - 2026-12-21

### Changed
- **UI pastel kaca dari referensi Sky (live)**:
  prinsip lima gambar referensi diterapkan dengan implementasi
  sendiri tanpa menyalin aset, teks, merek, atau layout persis.
  Pengguna baru kini membuka preset terang **Pastel Kaca**;
  pilihan tema tersimpan lama tetap dihormati dan reset kembali
  ke Pastel Kaca. Sidebar dan area utama menjadi panel kaca
  melayang sangat membulat di atas live wallpaper pastel lembut,
  navigasi menjadi pill ringkas dengan item aktif hitam, judul
  hitam besar, tujuh jalur hasil menjadi kartu pastel besar,
  CTA utama pill hitam, serta halaman jalur dan Paket Konten
  Produk memakai panel/pratinjau kaca yang sama. Tema gelap
  berganti nama **Gelap Pastel** dan tetap elegan; foto latar
  sendiri, gerak bisa dimatikan, reduced motion, katalog
  97 lokal/73 siap publik, id/en, dan fungsi lama dipertahankan
  tanpa tool/dependency baru.

## [5.57.0] - 2026-12-21

### Changed
- **UI terarah hasil + live wallpaper bawaan (live)**:
  Beranda membuka dengan “Mau menyelesaikan apa hari ini?”,
  Paket Konten Produk sebagai jalur utama berisi contoh hasil,
  dan tujuh jalur berdasarkan pekerjaan/hasil. Katalog menjadi
  lapisan kedua/pencarian, bukan wajah utama. Sidebar dipersempit
  menjadi lima pintu utama plus satu kelompok jalur/halaman lain.
  Latar bawaan berupa aurora CSS ringan yang bergerak sangat
  perlahan pada tema gelap/terang dan preset warna, dapat
  dimatikan di Pengaturan, berhenti pada reduced motion, dan
  tidak menimpa foto latar pengguna. Halaman jalur memakai judul
  hasil dan CTA relevan; Paket Konten Produk memakai permukaan
  kaca yang sama. Chat, katalog 97 lokal/73 siap publik, id/en,
  dan fungsi lama dipertahankan tanpa tool/dependency baru.

## [5.56.0] - 2026-12-21

### Changed
- **Redesain fokus Paket Konten Produk (live)**:
  menanggapi kritik Sky bahwa UI v5.55.0 kurang menarik dan kurang
  to the point. Alur menjadi wizard tiga layar Produk → Hook →
  Paket siap posting; sidebar/pencarian global disembunyikan selama
  alur dengan jalan kembali jelas. Layar awal menampilkan janji
  hasil, contoh paket siap posting berlabel contoh tampilan, satu
  komposer produk+fakta, dan satu CTA dominan. Detail opsional,
  data tersimpan, dan persetujuan pengukuran memakai progressive
  disclosure. Tiga hook menjadi kartu radio besar tanpa input
  duplikat. Hasil menjadi pratinjau skrip/caption siap posting
  dengan sunting kontekstual, status klaim di atas hasil, dan
  hierarki Salin paket > Simpan/Sudah kuposting. Seluruh fungsi,
  backend, isolasi pemilik, gateway, jalur manual tanpa model,
  pemeriksaan klaim, variasi/status posting, pengukuran opt-in,
  dan id/en dipertahankan.

## [5.55.0] - 2026-12-21

### Added
- **Paket Konten Produk sebagai alur inti yang diuji (live)**: Beranda dan navigasi menonjolkan alur id/en untuk
  affiliate/penjual kecil, bukan tool katalog ke-98. Fakta produk,
  pengalaman pribadi terpisah, harga/tautan opsional dari pengguna
  dengan waktu harga dicatat, audiens, platform, dan gaya bicara
  tersimpan untuk pemakaian ulang. Model lokal/gateway publik
  menghasilkan tepat tiga hook berbeda lalu paket skrip 30–45 detik
  per adegan, teks layar, visual, caption, CTA, hashtag, dan
  disclosure yang dapat disunting/disalin per bagian/seluruhnya.
  Tanpa model tidak ada hasil karangan: prompt siap salin dan
  kerangka manual tersedia. Pemeriksaan klaim aturan tetap berlabel
  bukan AI menandai harga, angka, stok, diskon, spesifikasi, dan
  manfaat yang tidak tertelusur ke masukan pengguna. Paket, variasi
  sudut lain, dan status sudah diposting tersimpan; data edisi
  publik terisolasi per pemilik. Pengukuran validasi opt-in hanya
  mencatat kejadian/durasi tanpa isi pribadi/telemetri eksternal.
  Kit validasi manusia ada di `docs/VALIDASI_PAKET_KONTEN_PRODUK.md`;
  problem–solution fit belum terbukti.

## [5.54.0] - 2026-12-21

### Added
- **Katalog publik jujur + 7 tool browser (live)**:
  inventaris terprogram 97 tool di `docs/KESIAPAN_PUBLIK.md`
  menyatakan 73 siap katalog publik (66 AI terpusat lewat
  gateway/kuota + 7 browser) dan 24 media belum tersedia menunggu
  worker media beta. Beranda, katalog, pencarian, saran
  chat/kebutuhan, favorit, terakhir dipakai, pola kebiasaan,
  workflow, dan halaman tool publik tidak menawarkan media sebagai
  siap; media dikelompokkan terpisah tanpa tombol jalankan palsu.
  Hashtag, palet warna, progresi akor, ringkasan ekstraktif, logo
  SVG, ikon SVG, dan pola SVG diport ke TypeScript/browser dengan
  label aturan tetap bukan AI, tanpa API eksekusi/jatah AI, dan
  fixture bersama 16 kasus setara executor Python lokal. Backend
  menganotasi kesiapan katalog serta menolak eksekusi/workflow
  media dan pratinjau prompt internal di publik. Media Lab khusus
  belum diinventarisasi satu per satu (56 konversi terhitung dari
  kode) dan tetap hanya lokal; edisi lokal tetap 97 tool.

## [5.53.0] - 2026-12-21

### Added
- **Fondasi edisi publik tinggal pakai (live)**:
  `ACE_EDITION=local|public` dengan default lokal dan validasi
  fail-closed untuk mode publik (CORS HTTPS eksplisit, secret
  sesi/operator, operator eksplisit, provider hanya environment
  server, batas unggah dan kuota). Pendaftar pertama publik bukan
  admin. Proyek, riwayat, workflow, dan jadwal mempunyai
  `owner_id`; route inti menyaring pemilik dari sesi dan data lama
  tanpa pemilik tidak terlihat pengguna publik. Route global
  berbahaya (backup/restore, skill global, provider/kunci, info
  mesin, media sinkron, Tanya Dokumenku) ditutup di mode publik.
  Chat Beranda, tool LLM, dan langkah workflow LLM melewati AI
  gateway dengan kuota harian, batas masukan/keluaran, buku besar
  metadata tanpa brief/kunci, dan pemutus anggaran global; pesan
  kuota bahasa awam Indonesia/English. UI menampilkan edisi publik
  dan sisa jatah. Belum termasuk PostgreSQL, object storage, email
  magic link, worker media, observability, deploy, atau akun
  layanan; tidak ada janji gratis tanpa batas.

## [5.52.0] - 2026-12-20

### Added
- **Kolom percakapan Beranda** (permintaan Sky: yang paling kurang
  adalah kolom kirim pesan seperti UI Muse): bubble
  pengguna/asisten, composer besar Enter kirim / Shift+Enter baris
  baru, keadaan menyiapkan balasan, contoh pertanyaan bisa diklik,
  percakapan baru/hapus berkonfirmasi, dan riwayat hanya di
  browser ini (maks 40 pesan; batas browser bersama/data
  dibersihkan dinyatakan). Pemahaman kalimat bebas lama kini tampil
  sebagai balasan chat: saran tool per kelompok kebutuhan (sampai
  tujuh kebutuhan), pertanyaan penjelas bisa diklik, arahan Tanya
  Dokumenku dan pasang Gemini sebagai tombol nyata. Bila Ollama
  lokal atau provider eksternal yang sengaja dipasang pengguna
  (termasuk Gemini) siap, `POST /api/chat` menjawab lewat backend
  lokal dengan konteks maks 12 pesan, instruksi sistem aman
  (tidak mengarang fakta/harga/spesifikasi, tidak mengaku
  menjalankan tool, tidak membocorkan instruksi/kunci, transkrip
  sebagai data, affiliate disclosure), dan label layanan/model
  apa adanya — termasuk pernyataan pesan dikirim ke layanan
  internet bila provider eksternal dipakai. Bila mesin/model
  belum siap, tidak ada balasan AI karangan: balasan aturan tetap
  berlabel bukan AI + kartu tool/panduan. Kunci API tetap hanya di
  backend lokal; potongan Tanya Dokumenku tidak ikut chat umum.
- **Tema ditentukan pengguna + foto latar sendiri** di
  Pengaturan (id/en): lima preset Gelap Premium, Samudra, Senja,
  Terang Bersih, Mint Segar; foto/gambar sendiri maks 15 MB
  diperkecil di browser (maks sisi 1920px, WebP, target simpan
  2,5 MB) dan disimpan hanya di IndexedDB browser ini — tidak
  diunggah, tidak masuk riwayat/cadangan. Ada pratinjau, slider
  penutup agar teks terbaca (35–94%) dan blur (0–18px), ganti/
  hapus foto, kembali ke bawaan, pesan awam untuk file bukan
  gambar/terlalu besar/gagal dibaca, dan batas refresh/browser
  bersama dinyatakan. Pilihan bertahan setelah refresh browser
  yang sama.
- **Pratinjau hasil media di aplikasi** (pertanyaan Sky: hasil
  render/foto sudah bisa diputar/dilihat?): hasil operasi utama
  Media Lab (konversi, klip, smart crop, musik latar, slideshow,
  kolase, PiP, meme, sebelum/sesudah, kartu kutipan, audiogram,
  gabung, potong, watermark, bakar caption, hapus latar, ZIP
  frame/potongan) kini tampil di panel Hasil Media Terakhir di
  samping unduhan otomatis alur lama — video/audio dengan pemutar
  controls tanpa autoplay, foto pratinjau besar + Lihat ukuran
  penuh, tombol Unduh hasil dan Tutup pratinjau (object URL
  dibersihkan). Antrean Banyak File punya Putar/Lihat atau Lihat
  hasil per file selesai; hasil perbaikan Periksa Hasil tampil
  sebagai pemutar; QR tampil sebagai pratinjau foto; Edit Gambar
  Cepat bisa dibuka ukuran penuh. **Hasil Render Terakhir Video
  Pendek** punya tombol Putar/Lihat yang membuka pemutar inline
  dari blob riwayat tanpa render ulang/unduh dulu, di samping
  Unduh Lagi/Periksa Ulang/Hapus. Format yang browser tidak bisa
  putar/tampilkan dijelaskan bahasa awam dan unduhan tetap ada.

### Changed
- **Penyempurnaan UI terasa nyata** (arah gabungan prinsip Krea +
  Linear + hero premium Framer yang disetujui Sky; implementasi
  sendiri, tanpa aset/kode/teks referensi): sidebar lebih tenang
  dengan ikon tile dan status mesin berbentuk pill, pencarian
  topbar besar dengan petunjuk Ctrl K, hero Beranda premium
  dengan mosaik enam studio yang bisa diklik + statistik
  berdivider, katalog dengan kepala halaman/filter panel/kartu
  tool konsisten berpanah, panel dan tombol lebih besar untuk
  pemula, halaman tool dengan hasil sticky di desktop. Fungsi,
  routing, katalog 97 tools, favorit/terakhir dipakai, Konteksku,
  dan Belajar dari caramu dipertahankan; id/en, tema terang/
  gelap, fokus keyboard, reduced motion, dan HP 360px tanpa
  overflow dijaga. Panel kebutuhan lama digantikan chat Beranda
  (kemampuan saran/pertanyaan penjelasnya pindah ke chat).

### Fixed
- **Panel API terkunci saat mesin lokal mati** (bug nyata dari
  screenshot pengguna di alamat web GitHub Pages): bagian
  "Model AI dari internet (opsional)" kini terkunci penuh sampai
  status mesin aplikasi lokal terbukti termuat — layanan, alamat
  layanan, nama model, kunci API, urutan pakai, Simpan, Tes
  koneksi, dan hapus tidak bisa dipakai untuk mengirim kunci ke
  origin hosting web. Pesan bahasa awam (id/en) menyatakan bagian
  ini hanya bisa dipakai setelah aplikasi lokal menyala dan kunci
  hanya dikirim ke mesin lokal; error mentah "Permintaan gagal
  (405)" tidak lagi tampil untuk keadaan ini. Mesin yang mati di
  tengah jalan (simpan/tes/hapus dijawab 404/405 atau tidak
  terjangkau) juga mengunci panel dan membuang kunci yang belum
  terkirim dari kolom. Perilaku normal saat mesin lokal menyala
  tidak berubah; arsitektur kunci tetap sama (hanya ke mesin
  lokal, tidak disimpan di browser/hosting).
- **Peluncur Windows `mulai.bat`** tidak lagi berhenti dengan
  "? was unexpected at this time.": tanda kurung pada prompt
  fitur media AI lokal kini ter-escape sehingga tidak menutup
  blok IF lebih awal. Langkah upgrade pip lewat `pip.exe` yang
  gagal di Windows ("ERROR: To modify pip...") dihapus; kebutuhan
  aplikasi/media dipasang lewat `python -m pip`. Penyiapan bisa
  dilanjutkan setelah gagal sebagian: yang diperiksa penanda
  nyata `backend\.venv\Scripts\uvicorn.exe` dan
  `frontend\node_modules\.bin\vite.cmd`, bukan sekadar foldernya
  ada, jadi requirements yang belum terpasang tetap dipasang pada
  jalan berikutnya. Enter kosong pada prompt fitur media
  berarti tidak dan langsung lanjut (tidak keliru dianggap
  gagal). Setiap langkah penyiapan (venv, kebutuhan
  aplikasi/media, npm install) dan `npm run dev` yang
  berhenti karena error kini menampilkan pesan jelas + `pause`
  agar jendela tidak langsung tertutup; jendela backend memakai
  `cmd /k` agar errornya tetap terbaca. Catatan FFmpeg belum
  terpasang dinyatakan bukan error — tool AI/Gemini tetap bisa
  dipakai tanpanya. `npm install` tidak lagi memakai `--silent`,
  jadi pesan penyebab kegagalan frontend tetap terlihat dan bisa
  di-screenshot pengguna. Dependency
  `@vitejs/plugin-react` diperbaiki dari `^5.3.0` yang tidak
  pernah ada (penyebab `npm error ETARGET` di komputer pengguna;
  bump versi aplikasi v5.3.0 dulu ikut mengganti rentangnya)
  menjadi `^4.7.0` yang cocok Vite 6, dan `package-lock.json`
  disinkronkan (root dependency + versi paket).

- **Kunci Gemini jenis baru** (bug nyata saat tes koneksi pertama
  pengguna): Gemini kini dipanggil lewat endpoint native
  `generateContent` dengan header `x-goog-api-key`, bukan lapisan
  OpenAI-compatible yang menolak kunci otorisasi AI Studio jenis
  baru. Layanan kompatibel lain tetap memakai chat completions +
  Bearer. Error Google `API_KEY_INVALID` (HTTP 400) kini dibaca
  sebagai "kunci ditolak", bukan error generik. Tes koneksi
  membuktikan URL native, payload, dan header yang benar serta
  tidak ada header Authorization untuk Gemini (kunci contoh
  palsu saja). Batas output tes koneksi dinaikkan ke 2048 token
  karena model berpikir Gemini memakai anggaran output untuk
  reasoning tersembunyi dan batas 64 token bisa berakhir tanpa
  teks terlihat; error layanan tak dikenal kini menyertakan label
  aman HTTP/status/reason (tanpa pesan mentah/kunci) agar
  screenshot pengguna bisa didiagnosis. Model bawaan Gemini
  diganti ke `gemini-3.5-flash-lite` setelah tes nyata Sky:
  `gemini-3.8-flash` resmi tetapi tidak tersedia untuk akunnya,
  sedangkan Flash-Lite berhasil; pengguna tetap bisa mengganti
  nama model di Pengaturan.
- **Tes koneksi berhasil sebelum disimpan tidak lagi terdengar
  seperti sudah aktif** (kebingungan nyata pengguna: tes model
  Lite berhasil, tetapi tool masih bilang belum ada model karena
  isian belum disimpan): panel Pengaturan kini memberi peringatan
  bahasa awam id/en selama ada isian yang belum disimpan (kunci
  baru, atau layanan/alamat/model/urutan yang diubah), dan pesan
  sukses tes atas isian itu menyatakan apa adanya "ini baru tes —
  belum tersimpan, jadi tool AI belum bisa memakainya. Klik
  Simpan sekarang". Barulah tes atas konfigurasi yang sudah
  tersimpan dinyatakan siap dipakai tool. Bila environment
  mengalahkan simpanan halaman, pesannya menyatakan tool tetap
  memakai pengaturan mesin. Langkah panduan panel diubah menjadi
  urutan nyata yang aman: tempel kunci -> Tes koneksi -> Simpan.
### Verified
- 141 tes backend (10 baru endpoint chat Beranda: tanpa model jujur,
  label layanan eksternal/lokal, error aman tanpa kunci bocor,
  validasi peran/konteks/bahasa; 5 regresi teks/sintaks `mulai.bat`:
  prompt tanpa tanda kurung mentah, langkah penyiapan + dev
  berhenti dengan pesan/pause, tanpa upgrade pip lewat pip.exe,
  penanda penyiapan bisa dilanjutkan, Enter kosong pada prompt
  media bukan kegagalan, dependency frontend nyata/sinkron
  lock) + build frontend bersih + 105 E2E
  Playwright (104 lulus dalam satu jalan penuh; 1 tes proyek yang
  gagal karena mesin lokal sesaat tak terjangkau di jalan penuh
  lulus saat dijalankan ulang terpisah. 5 baru UI/chat/tema/media:
  chat tanpa model menyarankan tool, bertahan setelah refresh,
  Enter/Shift+Enter, hapus percakapan; label model eksternal;
  tema + foto latar sendiri bertahan/hapus/reset/file tidak valid;
  pratinjau gambar/audio Media Lab + batch di samping unduhan;
  chat/tema/pratinjau muat HP 360px. 3 sebelumnya: tes berhasil sebelum simpan dinyatakan
  baru tes + peringatan belum disimpan id/en dan hilang sesudah
  Simpan; status 405 ala hosting statis -> form
  terkunci, klik paksa tidak mengirim request simpan/tes/hapus,
  tanpa teks 405, HP 360px, English; mesin mati di tengah jalan
  -> alamat/hapus ikut terkunci dan kolom kunci dikosongkan).
  Tes hanya memakai kunci contoh palsu dan route mock lokal.

## [5.51.0] - 2026-12-20

### Added
- **Pasang API Gemini dari halaman Pengaturan** (delta OpenSpec
  wajib `pasang-api-gemini-pengaturan`, disetujui Sky sebelum
  kode): bagian baru "Model AI dari internet (opsional)" (id/en)
  dengan pilihan siap pakai Gemini (endpoint OpenAI-compatible
  resmi Google terisi otomatis, tinggal tempel kunci gratis dari
  Google AI Studio, nama model bisa diganti, bawaan
  gemini-3.8-flash) dan "Layanan lain yang kompatibel" manual.
  Tombol Tes koneksi benar-benar memanggil penyedia sekali dan
  membedakan berhasil / kunci salah / kuota habis / model tidak
  ditemukan / tidak ada internet dalam bahasa awam, tanpa
  membocorkan kunci. Pilihan urutan pakai eksplisit: bawaan
  otomatis Ollama lokal dulu, atau "layanan internet ini dulu"
  untuk mencoba Gemini di tool AI. Kalimat bebas Beranda
  "pasang api gemini" / "pakai gemini" (id/en) mengarahkan ke
  bagian ini; halaman Model AI menampilkan status penyedia aktif
  dan tombol menuju Pengaturan.
- Keamanan kunci: tersimpan hanya di file folder data mesin lokal
  di luar database (tidak ikut cadangan ZIP), tidak pernah
  dikembalikan/ditampilkan lagi di halaman web (status hanya
  "sudah terpasang ••••" + layanan/model), tidak masuk
  log/riwayat/ekspor, hapus berkonfirmasi, hanya admin bila akun
  multi-pengguna aktif. Environment `ACE_EXTERNAL_*` lama tetap
  dihormati dan mengalahkan simpanan Pengaturan, dinyatakan di
  UI. Batas jujur di UI/dokumen: kuota gratis terbatas, brief
  terkirim ke penyedia saat layanan dipakai, simpanan kunci
  tidak dienkripsi tambahan (siapa pun yang bisa membuka folder
  data bisa membacanya), Tanya Dokumenku tetap tidak mengirim
  potongan dokumen ke layanan internet. Katalog tetap 97 tools.

### Verified
- 126 tes backend (7 baru: simpan/status tersamar/cadangan tanpa
  kunci, validasi bahasa awam, prioritas environment, tes
  koneksi mock sukses/kunci salah/kuota/model/tidak ada
  internet, urutan pakai eksplisit, Tanya Dokumenku tetap lokal,
  non-admin ditolak) + build frontend bersih + 97 E2E Playwright
  (baru: kalimat bebas Beranda -> Pengaturan, tempel kunci
  contoh palsu -> simpan -> status tersamar tanpa kunci tampil
  -> muat ulang -> HP 360px -> hapus berkonfirmasi -> English).
  Tes tidak memakai kunci asli dan tidak memanggil Gemini
  sungguhan (mock lokal).

## [5.50.0] - 2026-12-20

### Added
- **Belajar dari caramu: kendali penuh pengguna** (delta OpenSpec
  singkat `belajar-kendali-penuh`, dasar mandat lanjut Sky):
  saran yang dimatikan kini bisa dinyalakan lagi dari Beranda —
  baris kecil apa adanya "Saran ... sedang mati di browser ini"
  + tombol "Nyalakan lagi saran ini", tanpa membersihkan data
  browser (batas jujur sejak v5.43.0 tertutup). Pola yang
  dilupakan bisa ditampilkan lagi atas klik pengguna
  ("Tampilkan lagi pola yang dilupakan (N)"), termasuk bila
  semua pola sedang dilupakan (panel kecil tetap tampil dengan
  jalan kembali, bukan hilang tanpa jejak). Perilaku lama
  tetap: pola dilupakan muncul sendiri hanya bila hitungannya
  bertambah ≥2, tidak ada yang berjalan/tersimpan sendiri, isi
  tulisan tidak dibaca, aturan tetap berlabel bukan AI (id/en).

### Verified
- 119 tes backend + build frontend bersih + 96 E2E Playwright
  (baru: lupakan sebagian/semua -> tampilkan lagi; matikan ->
  baris mati awet reload -> nyalakan lagi; HP 360px tidak
  meluber; English baris mati + tombol nyalakan lagi).

## [5.49.0] - 2026-12-20

### Added
- **Tanya Dokumenku: simpan opt-in di browser ini** (delta
  OpenSpec wajib `tanya-dokumenku-simpan-browser` karena mengubah
  requirement privasi, dasar mandat berdiri Sky; bawaan tetap
  tidak disimpan): setelah dokumen terbaca, pengguna boleh
  mengklik "Simpan di browser ini" untuk menyimpan potongan
  teks + metadata (bukan file asli) di IndexedDB browser
  perangkat ini, maks 3 dokumen, supaya bisa dilanjutkan tanpa
  unggah ulang setelah pindah halaman/muat ulang. Daftar
  tersimpan di Langkah 1 punya tombol Lanjutkan dan Hapus
  berkonfirmasi yang benar-benar menghapus. UI id/en menyatakan
  apa adanya: hanya di browser ini, tidak diunggah ke
  internet/layanan luar, hilang bila data browser
  dibersihkan/ganti browser/perangkat, dan di komputer bersama
  orang lain yang memakai browser yang sama bisa membukanya.
  Menyimpan dokumen keempat ditolak bahasa awam (hapus satu
  dulu), dokumen yang sama tidak diduplikasi, kegagalan simpan
  (penyimpanan penuh/mode privat) dilaporkan jujur. Mesin
  aplikasi tetap tidak menyimpan dokumen ke disk/database.
- Perbaikan kecil: label jenis dokumen "Teks" kini diterjemahkan
  "Text" di mode English; badge dokumen panjang tidak lagi
  meluber di HP 360px.

### Verified
- 119 tes backend + build frontend bersih + 95 E2E Playwright
  (baru: bawaan tidak tersimpan setelah muat ulang; simpan →
  muat ulang → lanjutkan → tanya berhasil; batas 3 ditolak
  jujur; hapus berkonfirmasi → muat ulang → hilang; HP 360px
  dengan daftar tersimpan tampil).

## [5.48.0] - 2026-12-20

### Added
- **Tanya Dokumenku paham sinonim & kata awam id/en** (lanjutan
  arah "tool paham bahasa pengguna"; delta OpenSpec singkat
  `tanya-dokumenku-sinonim`, dasar mandat Sky "lanjut
  penyempurnaan berikutnya" 2026-12-20 10:07 WIB): pencarian
  potongan memperluas kata pertanyaan dengan 418 kelompok
  sinonim/kata awam/singkatan umum Indonesia/English dua arah
  tulisan sendiri (duit↔harga↔price, tgl↔tanggal↔date,
  tempat↔alamat↔address, cuti↔leave, gaji↔salary, dst.),
  aturan tetap berlabel bukan AI, tanpa database vektor/
  embedding/dependency baru. Kata persis berbobot penuh, sinonim
  0,75; dua kata sekelompok dihitung satu konsep. Sumber kini
  menampilkan kata dokumen yang cocok dengan pertanyaan.
  Petunjuk di halaman mengajak bertanya dengan bahasa sendiri
  (id/en).
- Perbaikan bug laten v5.45.0: 5 deskripsi skill Fabric di
  halaman Instruksi Tool mode English masih Bahasa Indonesia
  (tes E2E sebelumnya lolos karena daftar skill belum termuat
  saat diperiksa); terjemahannya dilengkapi dan tesnya dibuat
  menunggu daftar termuat penuh.
- Batas jujur diperbarui di UI: mengenali kata + sinonim umum
  Indonesia/English, bukan makna — kata di luar kamus tetap
  harus mirip isi dokumen.

### Verified
- 119 tes backend (2 baru: kata awam + lintas bahasa dua arah +
  singkatan tgl + umpan sinonim tetap tidak ditemukan) + build
  frontend bersih + 94 E2E Playwright (alur Tanya Dokumenku
  diperluas: tanya "duit", tanya English, umpan sinonim jujur,
  kata cocok tampil, HP 360px).

## [5.47.0] - 2026-12-20

### Added
- **AI Engineering Hub versi ringan** (pola
  patchy631/ai-engineering-hub, lisensi MIT; konsep saja, semua isi
  tulisan sendiri — catatan di
  `docs/BELAJAR_DARI_PROYEK_SERUPA.md` bagian 13, atas persetujuan
  Sky 2026-12-20 09:47 WIB, ditulis dulu sebagai delta OpenSpec
  `ai-engineering-hub-ringan`): halaman **Tanya Dokumenku** (menu
  Lainnya + chip Beranda + kalimat bebas "tanya dokumenku"/"chat
  sama pdfku", id/en) — unggah dokumen sendiri (PDF, Word .docx,
  teks .txt, Markdown .md, maks 25 MB), teks diekstrak lokal dan
  dipecah jadi potongan, lalu tanyakan isinya dalam alur 3 langkah.
  Potongan relevan dicari skor kata kunci aturan tetap berlabel
  bukan AI (tanpa database vektor/embedding/API baru); jawaban
  disusun Ollama lokal hanya dari potongan itu dan sumbernya
  (nama dokumen + halaman PDF + kutipan) selalu ditampilkan.
  Tanpa model: potongan paling relevan + prompt siap pakai +
  panduan Ollama, tanpa jawaban karangan. Jawaban tidak ada di
  dokumen dinyatakan terus terang tidak ditemukan. Dokumen tidak
  disimpan di mana pun (potongan hanya di memori sesi halaman;
  pindah halaman/muat ulang = unggah lagi, dinyatakan di UI) dan
  potongannya tidak pernah dikirim ke provider eksternal. Ini
  halaman khusus, bukan tool katalog — katalog tetap 97 tools.
  Batas jujur: pencarian mengenali kata, bukan makna; kualitas
  jawaban bergantung model lokal; PDF hasil scan diarahkan ke OCR
  Media Lab. Yang sengaja tidak diambil: tutorial API
  berbayar/berkuota, fine-tuning, RAG enterprise/MCP berat,
  database vektor, podcast dokumen (butuh TTS lokal).
- Delta `ai-engineering-hub-ringan` di-archive dan spec hidup baru
  `tanya-dokumenku` ditambah sesuai aturan OpenSpec ringan.

### Verified
- 117 tes backend + build frontend bersih + 94 E2E Playwright
  (termasuk ekstraksi PDF/DOCX/TXT/MD, pencarian potongan relevan,
  tanpa model → potongan + prompt, tidak ditemukan jujur, file
  salah ditolak bahasa awam, alur unggah–tanya–sumber di UI,
  kalimat bebas Beranda, HP 360px).

## [5.46.0] - 2026-12-20

### Added
- **HyperFrames versi ringan** (pola heygen-com/hyperframes,
  lisensi Apache 2.0; konsep saja, semua isi tulisan sendiri —
  catatan di `docs/BELAJAR_DARI_PROYEK_SERUPA.md` bagian 12, atas
  persetujuan Sky 2026-12-20 08:48 WIB, ditulis dulu sebagai delta
  OpenSpec `hyperframes-ringan`): **gaya teks adegan bergerak** di
  halaman Video Pendek (Langkah 1, id/en) — Diam (seperti biasa),
  Muncul perlahan, Bergeser naik, dan Sorot kata per kata.
  Template gerakan tetap berlabel bukan AI, dirender lokal dengan
  FFmpeg + lapisan teks Pillow yang sudah ada: tanpa Chrome
  headless, tanpa Node, tanpa kredit/akun/cloud, tanpa dependency
  baru. Pratinjau caption mencerminkan gaya terpilih (sorotan kata
  benar-benar berpindah di pratinjau), kalimat bebas "captionnya
  pengen kata per kata" mengarahkan ke Langkah 1, dan gaya ikut
  tersimpan di resep JSON, preset seri, dan pengaturan render
  riwayat — resep/preset lama tanpa gaya terbuka sebagai Diam,
  persis tampilan aslinya. Batas jujur dinyatakan di UI: sorot
  kata membagi waktu tiap adegan rata ke kata-katanya, bukan
  mengikuti suara rekaman (sinkron suara asli lewat transkripsi
  Media Lab). Yang sengaja tidak diambil: kredit/model premium
  HeyGen, render cloud/AWS, akun HeyGen, editor HTML bebas,
  katalog blok, dan remake video orang lain.
- Delta `hyperframes-ringan` di-archive dan spec hidup
  `video-pendek-seri` diperbarui sesuai aturan OpenSpec ringan.

### Verified
- 110 tes backend + build frontend bersih + 93 E2E Playwright
  (termasuk render tiga gaya bergerak dengan dimensi/durasi benar
  dan sorotan kata yang terbukti berpindah antar-frame, pilihan
  gaya + pratinjau + resep lama/baru di UI).

## [5.45.0] - 2026-12-20

### Added
- **Fabric versi ringan** (pola danielmiessler/Fabric, lisensi MIT;
  konsep saja, semua isi tulisan sendiri — catatan di
  `docs/BELAJAR_DARI_PROYEK_SERUPA.md` bagian 11, atas persetujuan
  Sky 2026-12-20 08:39 WIB, ditulis dulu sebagai delta OpenSpec
  `fabric-ringan`). Tiga hal:
  - **Konteksku** di Beranda: simpan latar sekali (nama, gaya
    brand, audiens, produk, catatan), pilih satu yang aktif, lalu
    latar itu otomatis ikut ke tool model AI — terlihat di halaman
    tool (centang + isi persisnya), bisa dimatikan untuk sekali
    pakai tanpa menghapus, bisa diedit/dihapus dengan konfirmasi
    (id/en). Tersimpan hanya di browser perangkat ini; konteks
    yang ikut tercatat apa adanya di Riwayat pemakaian itu, dan
    brief pengguna menang bila bertentangan dengan latar.
  - **5 tool baru** kategori yang selama ini kosong, katalog
    92 → **97 tools** (66 model AI, 7 lokal, 24 media): Ambil
    Wawasan (extract, Writing), Bedah Klaim (analyze, Writing —
    status klaim hanya dari bahan pengguna, sisanya "belum
    terverifikasi", tanpa vonis karangan), Nilai Kontenku (rate,
    Creator — nilai 1–5 per aspek sebagai penilaian model, bukan
    jaminan viral/FYP), Perbaiki Tulisanku (improve, Writing),
    Perbaiki Promptku (meta, Writing). Lengkap skill persona +
    metrik sukses + anti-patterns, deskripsi id/en, dan kata
    awamnya dikenali pencarian + panel kalimat bebas Beranda
    ("ambil intisari artikel ini", "cek klaim ini bener ga",
    "nilai captionku dong", "rapikan tulisanku", "rapikan
    promptku"; aturan tetap, bukan AI). Tanpa model: prompt
    panduan jujur seperti tool AI lain.
  - **Struktur output diperketat pada tepat 17 skill** (5 baru +
    12 lama yang hasilnya paling sering melebar: Content Idea,
    Script Writer, Blog Writer, Content Planner, Content
    Analyzer, Campaign Planner, Affiliate Copywriting, Brand
    Identity, Visual Content Planner, Songwriter, Document
    Writer, Research Assistant): batas maksimum tegas per tool +
    "bahan kurang, bilang kurang" — bukan minimum paksa.
- Spec hidup bertambah satu kemampuan (`konteksku`, total 9) dan
  delta `fabric-ringan` di-archive sesuai aturan OpenSpec ringan.
- Angka katalog 92 → 97 diperbarui di UI, tes, dan dokumen hidup;
  catatan sejarah (CHANGELOG lama, checklist prioritas, laporan
  audit lama) sengaja tetap menyebut 92 apa adanya.

### Verified
- 109 tes backend + build frontend bersih + 92 E2E Playwright
  (termasuk audit 97 halaman tool dan Konteksku ujung-ke-ujung).

## [5.44.0] - 2026-12-20

### Added
- **OpenSpec versi ringan** (pola Fission-AI/OpenSpec, lisensi MIT;
  konsep saja, tulisan sendiri, tanpa memasang CLI — catatan di
  `docs/BELAJAR_DARI_PROYEK_SERUPA.md` bagian 10, atas persetujuan
  Sky 2026-12-20). Perilaku aplikasi yang sudah nyata kini tertulis
  ringkas sebagai **spec hidup** 8 kemampuan inti di
  `openspec/specs/` — paham-bahasa-pengguna, panel-kalimat-bebas,
  tool-ai-skill-model-lokal, media-lab, video-pendek-seri, riwayat,
  workflow-terjadwal, belajar-dari-pola — format Requirement
  (HARUS/TIDAK BOLEH) + Scenario (WHEN/THEN), Bahasa Indonesia
  sederhana karena dokumen internal (antarmuka tetap id/en), tiap
  requirement menunjuk fitur/tes nyata dan batas jujur ditulis
  sebagai requirement (panel hanya mengarahkan, delapan kebutuhan
  masih gabungan, pola global satu mesin, tanpa model tampil prompt
  + panduan, jadwal hanya saat mesin menyala, antrean Media Lab
  tidak lanjut bila halaman ditutup, tanpa unggah otomatis).
- `openspec/README.md`: cara pakai versi ringan — delta
  `openspec/changes/<nama>/` (proposal + delta spec + tasks, design
  opsional) hanya wajib untuk perubahan besar/berisiko, gerbang
  setuju Sky sebelum kode untuk perubahan besar, archive = gabung
  delta ke spec hidup; rilis mikro tidak wajib delta. Template siap
  salin di `openspec/changes/_template/` dan satu contoh delta
  retrospektif yang dilabeli jujur (belajar dari pola v5.43.0,
  ditulis sesudahnya sebagai contoh) di `openspec/changes/archive/`.
- Dokumen internal saja: tidak ada fitur, tampilan, atau perilaku
  aplikasi yang berubah.

## [5.43.0] - 2026-12-20

### Added
- **"🔁 Belajar dari caramu"** di Beranda (di bawah panel kalimat
  bebas): aplikasi belajar dari cara pengguna benar-benar bekerja
  — pola urutan tool dari riwayatnya sendiri, pola *learning loop*
  + gerbang persetujuan dari Hermes Agent (NousResearch/hermes-agent,
  MIT dengan pengecualian kredensial pihak ketiga; konsep saja,
  tulisan sendiri — catatan lengkap di
  `docs/BELAJAR_DARI_PROYEK_SERUPA.md` bagian 9). Bila tool
  terakhir selesai adalah awal pola yang terbukti berulang, kartu
  langkah berikutnya tampil: "Terakhir kamu pakai X. Biasanya
  setelah itu kamu lanjut ke Y — sudah N kali di M hari berbeda."
  (id/en), plus maks. satu kartu rutinitas tersering. Tombol Buka
  Y, Jadikan workflow (menyimpan "Cara kerjaku: X → Y" lewat
  endpoint workflow yang sudah ada, tanpa menjalankan apa pun;
  setelah tersimpan tombol menjadi Buka Workflow dan tidak membuat
  ganda), Lupakan pola ini (muncul lagi hanya bila hitungan
  bertambah ≥2), dan Matikan saran ini. Panel hanya tampil bila
  ada bukti pola — pengguna baru tidak melihat panel kosong, mesin
  aplikasi mati berarti panel tidak tampil tanpa error baru.
- Endpoint baru `GET /api/executions/patterns`: menghitung
  transisi tool A→B dengan aturan tetap berlabel bukan AI, hanya
  dari kolom ringan riwayat (`tool_id`, `status`, `provider`,
  `created_at`) — isi tulisan pengguna tidak pernah dibaca. Hanya
  eksekusi `completed`, maks. 200 terakhir dalam 90 hari; entri
  tanpa model dan olahan Media Lab tidak dihitung, tool di luar
  katalog dilewati, lima tool yang dilewati pemilik tidak pernah
  disarankan, transisi dihitung sekali per hari kalender, ambang
  tampil ≥3 kali di ≥2 hari berbeda. Kaki panel menyatakan batas
  jujurnya: pola bisa berasal dari langkah workflow, riwayat
  tidak dipisah per pengguna (mesin bersama = pola tercampur,
  penolakan per-browser), saran hanya membuka/menyimpan atas
  klik, dan menghapus riwayat menghapus polanya juga.
- Tes: +1 backend agregasi pola (mentah 4 transisi/3 hari
  terhitung 3/3, bawah ambang tidak tampil, pengecualian
  no-model/Media Lab/tool asing/tool dilewati, hari sama sekali,
  hapus riwayat menghapus pola) dan +3 E2E (panel id + angka +
  label bukan AI + buka tool + lupakan persisten; jadikan
  workflow tanpa run otomatis/ganda; English bersih + pola
  kosong/mesin mati panel tidak tampil).

## [5.42.0] - 2026-12-20

### Added
- Kalimat sangat samar yang hanya meminta bantuan tanpa
  menyebut kebutuhan apa pun kini juga ditanya pilihannya,
  bukan hanya diberi contoh kalimat: tulis "bantuin dong",
  "tolong dong", "bingung nih mau mulai dari mana",
  "ga tau mau apa", atau "gimana ya" (English "help me
  please", "i need help", "where do i start") di Beranda
  maupun panel kalimat bebas Media Lab, Video Pendek,
  Proyek Saya, Riwayat, dan Workflow Otomatis, lalu aplikasi
  bertanya "Biar sarannya pas, kamu mau yang mana?" (id/en)
  dengan pilihan yang bisa diklik — pilihan umum di Beranda
  (Jualan/promosi, Video pendek, Caption & hashtag,
  Lagu/musik, Logo & desain, Tulisan/email) dan pilihan
  kontekstual di panel halaman lain. Klik pilihan
  menggabungkan kata pengguna apa adanya dengan kata pilihan
  itu (kotak kalimat ikut terisi, transparan dan bisa diedit)
  lalu saran dicarikan untuk gabungannya. Petunjuk panel
  Beranda kini menyebut cara ini ("Belum tahu mau apa? Tulis
  \"bantuin dong\" saja"). Kalimat minta bantuan yang
  kebutuhannya sudah jelas ("bantuin bikin caption ig") tidak
  diganggu pertanyaan, kalimat yang sama sekali belum terbaca
  ("asdf qwer zxcv") tetap diberi contoh yang bisa diklik,
  dan panel tetap hanya mengarahkan. Aturan tetap berlabel
  bukan AI.
- Tes: +2 E2E (kalimat sangat samar id di Beranda + kelima
  panel sampai klik pilihan dan target terfokus, kalimat
  jelas tanpa pertanyaan; English Beranda + Media Lab +
  Workflow).

## [5.41.0] - 2026-12-20

### Added
- Pertanyaan penjelas kalimat samar (v5.40.0 di Beranda) kini
  juga ada di panel kalimat bebas Media Lab, Video Pendek,
  Proyek Saya, Riwayat, dan Workflow Otomatis: kalimat yang
  maksudnya terbaca sebagian tetapi bentuk kebutuhannya belum
  jelas — "fileku mau diapakan ya", "videoku gimana ya",
  "proyekku gimana ya", "riwayatku gimana", "alurku gimana ya",
  English "my file please" / "my workflow please" — memunculkan
  pertanyaan "Biar sarannya pas, kamu mau yang mana?" (id/en)
  dengan pilihan kontekstual halaman itu yang bisa diklik
  (mis. Media Lab: Kecilkan ukuran file-nya, Bikin tegak buat
  story/reels, Hilangkan latar foto, Rekaman jadi tulisan,
  Bersihkan suara yang berisik, Cek dulu sebelum posting).
  Klik pilihan menggabungkan kata pengguna apa adanya dengan
  kata pilihan itu (kotak kalimat ikut terisi, transparan dan
  bisa diedit) lalu saran dicarikan untuk gabungannya; saran
  awal yang lemah tetap ditampilkan di bawah pertanyaan.
  Kalimat yang sudah jelas langsung disarankan seperti
  sebelumnya tanpa diganggu pertanyaan, dan kalimat yang sama
  sekali belum terbaca tetap diberi contoh yang bisa diklik.
  Panel tetap hanya mengarahkan — tidak menghapus, mengekspor,
  atau menjadwalkan sendiri. Aturan tetap berlabel bukan AI.
- Tes: +2 E2E (kalimat samar id di kelima panel sampai klik
  pilihan dan target terfokus, kalimat jelas tanpa pertanyaan,
  kalimat tak terbaca tetap contoh; English Media Lab +
  Workflow).

## [5.40.0] - 2026-12-20

### Added
- Kalimat kebutuhan yang masih samar di Beranda tidak lagi jadi
  jalan buntu atau saran lemah tanpa panduan: "mau bikin
  konten", "bantuin dong buat sosmed", "pengen promosi", "buat
  usaha kecilku", "mau jualan" (tanpa platform/produk jelas),
  "pengen ngonten", typo ringan, dan English "help me promote
  my business" / "i want to make content" kini memunculkan
  pertanyaan penjelas singkat "Biar sarannya pas, kamu mau
  yang mana?" (id/en) dengan enam pilihan yang bisa diklik —
  Jualan/promosi produk, Konten video pendek, Caption &
  hashtag, Lagu/musik, Logo & desain, Tulisan/email — yang
  paling nyambung dengan kata pengguna didahulukan. Klik
  pilihan menggabungkan kata yang sudah ditulis pengguna lalu
  mencarikan tool-nya (mis. "pengen promosi" + Konten video
  pendek -> saran video promosi); saran awal yang lemah tetap
  ditampilkan di bawah pertanyaan. Kalimat yang sudah jelas
  langsung disarankan seperti sebelumnya tanpa diganggu
  pertanyaan (pengaman anti salah-pecah tetap), dan kalimat
  yang sama sekali belum terbaca tetap diberi contoh yang
  bisa diklik. Aturan tetap berlabel bukan AI.
- Kamus saran tool diperluas: "konten viral"/"video viral"/
  "biar fyp" -> AI Hook Generator dengan alasan jujur tidak
  ada tool yang bisa menjanjikan viral/FYP, "jualan di
  wa/whatsapp" (termasuk typo "watsap"), "jualan
  online/olshop", "promosiin produk", "deskripsi produk",
  "ngonten", "branding usaha", "video pendek"/"video
  promosi", dan kata "musik/music". Skor saran diperbaiki:
  satu kata pengguna hanya dihitung sekali per kelompok niat
  supaya typo tidak menggelembungkan skor.
- Tes otomatis: 3 E2E baru di `frontend/e2e/app.spec.ts`
  (kalimat samar id -> pertanyaan + klik pilihan -> saran
  tool, kalimat samar English, kalimat jelas tanpa pertanyaan
  + kalimat tak terbaca tetap contoh bisa diklik). Total
  terverifikasi: 104 tes backend + build frontend bersih +
  82 E2E Playwright.

## [5.39.0] - 2026-12-20

### Added
- Jadwal workflow lebih mudah (menuntaskan batas jujur "jadwal
  workflow butuh alur tersimpan dulu"): pengguna yang belum punya
  alur tersimpan tidak lagi mentok — tombol Jadwalkan kini ada di
  tiap contoh alur siap pakai dan tombol "Simpan & Jadwalkan…" di
  pembuat alur; alurnya disimpan dulu dalam langkah konfirmasi
  yang sama dan tidak ada yang berjalan sebelum pengguna klik
  "Ya, jadwalkan" (Batal tidak menyimpan/menjadwalkan apa pun).
  Form jadwal bahasa awam menggantikan prompt menit mentah:
  Tiap jam/6 jam/12 jam/hari/minggu atau atur sendiri 5–10080
  menit, bahan langkah pertama wajib diisi (tombol konfirmasi
  mati + alasannya dinyatakan bila kosong), dan aplikasi
  menyatakan jujur jadwal hanya berjalan saat mesin aplikasi
  menyala di komputermu — bila mati, jadwal menunggu dan berjalan
  sekali saat mesin menyala lagi (id/en). Antrean terjadwal kini
  menampilkan "tiap hari" dst., bukan "tiap 1440 menit". Saran
  kalimat bebas Workflow diperbarui mengikuti jalan baru ini;
  panel tetap hanya mengarahkan, tidak menjadwalkan sendiri.
- Tes otomatis: 2 E2E baru di `frontend/e2e/app.spec.ts`
  (jadwal dari contoh + pembuat alur id sampai Batal/konfirmasi/
  antrean/bersih-bersih, jadwal dari contoh English).

## [5.38.0] - 2026-12-20

### Added
- Daftar Riwayat tampil bertahap (menuntaskan batas jujur v5.37.0
  "daftar maks. 1.000 baris tampil"): yang tampil 200 terbaru yang
  cocok saringan/pencarian dulu, tombol "Muat {n} riwayat
  berikutnya (sisa {m})" di bawah daftar memuat 200 lagi yang
  lebih lama sampai semua yang cocok terjangkau — termasuk
  melebihi 1.000 (id/en). Backend `/api/executions` menerima
  `offset` dan melaporkan `has_more`; hitungan per studio, jumlah
  yang cocok, dan hapus semua yang cocok tetap memakai angka
  sebenarnya dari seluruh riwayat. Jawaban muat-berikutnya yang
  datang setelah saringan/pencarian berubah tidak mencampuri
  daftar baru; kegagalan memuat dinyatakan bahasa awam.
- Tujuh kebutuhan dalam satu kalimat di Beranda kini dipisah per
  kelompok (lanjutan pola dua–enam kebutuhan): "jualan tiktok lagu
  ultah caption ig logo toko email kantor artikel blog palet
  warna" → tujuh kelompok, campuran satu penghubung + enam
  kebutuhan tanpa penghubung juga bisa, English "sell on tiktok
  birthday song make a logo write an email hashtag ig color
  palette blog article" → tujuh kelompok (frasa penanda "blog
  article" ditambah). Pengaman anti salah-pecah yang sama tetap
  berlaku ("jualan di tiktok buat ultah pacar" dan "bikin caption
  jualan di tiktok" tetap satu kelompok — diuji E2E). Teks panel
  diperbarui "Dua sampai tujuh kebutuhan" (id/en). Aturan tetap,
  dilabeli bukan AI.
- Tes otomatis: tes backend riwayat >1.000 diperluas (offset,
  tanpa tumpang tindih, kelompok terakhir, offset negatif) +
  4 E2E baru di `frontend/e2e/app.spec.ts` (tujuh kebutuhan
  id/en + pengaman, muat bertahap 1.010 riwayat sampai terlama,
  muat berikutnya English).

## [5.37.0] - 2026-12-20

### Added
- Enam kebutuhan dalam satu kalimat di Beranda kini dipisah per
  kelompok (lanjutan pola dua–lima kebutuhan): "jualan tiktok lagu
  ultah caption ig logo toko email kantor artikel blog" → enam
  kelompok, campuran satu penghubung + lima kebutuhan tanpa
  penghubung juga bisa, English "sell on tiktok birthday song make
  a logo write an email hashtag ig color palette" → enam kelompok.
  Pengaman anti salah-pecah yang sama tetap berlaku: semua
  potongan skor teratasnya ≥ 20, keluarga kebutuhan berbeda semua,
  keluarga terkait hanya menghalangi potongan bersebelahan kecuali
  kata kerja pembuat diulang, batas kata tujuan dijaga ("jualan
  di tiktok buat ultah pacar" dan "bikin caption jualan di tiktok"
  tetap satu kelompok — diuji E2E). Teks panel diperbarui "Dua
  sampai enam kebutuhan" (id/en; sebelumnya teksnya tertinggal di
  "empat"). Aturan tetap, dilabeli bukan AI.
- Hitungan per studio di Riwayat akurat melebihi 1.000 riwayat
  terbaru: backend kini menghitung agregat nyata dari seluruh
  riwayat (studio tercatat → studio tool yang masih dikenal →
  "Studio tidak tercatat", tidak ditebak), saringan studio dan
  pencarian dikerjakan server atas seluruh riwayat (yang tampil
  maks. 1.000 terbaru yang cocok, dan aplikasi mengatakannya bila
  yang cocok lebih banyak), dan tombol "Hapus semua yang cocok
  (n)" menghapus semua yang cocok saringan/pencarian dengan
  jumlah konfirmasi = jumlah sebenarnya — bukan hanya baris yang
  tampil. Hapus semua riwayat tetap memakai total sebenarnya.
- Tes: +1 tes backend (1.010 riwayat: hitungan studio, saringan
  dan pencarian menjangkau di luar 1.000 terbaru, hapus yang cocok
  menghapus 1.005, mode hapus campur ditolak) + 3 E2E (enam
  kebutuhan id/en + pengaman, hitungan studio 1.010/1.005 dari
  server dan hapus yang cocok dengan Batal/konfirmasi).

## [5.36.0] - 2026-12-20

### Added
- Proyek bisa diunduh langsung dari daftar Proyek Saya, tanpa
  harus membuka proyeknya dulu (menuntaskan batas jujur v5.34.0):
  tiap baris proyek kini punya tombol Unduh yang membuka pilihan
  format yang sama persis dengan ekspor di panel editor
  (.md/.txt/.json/.docx/.pdf, endpoint yang sama, id/en). Panel
  kalimat bebas Proyek Saya diperbarui: "mau unduh proyekku jadi
  pdf" (juga English "download my project as pdf") kini
  mengarahkan ke tombol Unduh proyek pertama yang tampil di
  daftar, memfokuskannya, dan membuka pilihan formatnya — format
  tetap dipilih sendiri oleh pengguna, panel tidak mengunduh
  sendiri. Teks halaman diperbarui apa adanya (klik Unduh di
  daftar, tidak perlu dibuka dulu). Aturan tetap, dilabeli bukan
  AI.
- Tes: +2 E2E (unduh .pdf langsung dari daftar tanpa proyek
  dibuka, kelima format menunjuk endpoint ekspor proyek yang
  benar, menu bisa ditutup lagi; versi English mengunduh .md dan
  kalimat bebasnya memfokuskan tombol Download); E2E panel
  Proyek Saya id/en diperbarui ke tombol Unduh di daftar.

## [5.35.0] - 2026-12-20

### Added
- Riwayat bisa disaring per studio dan dihapus terpilih/semua
  (menuntaskan batas jujur v5.34.0): tombol saringan Semua +
  Creator, Clipper, Affiliate, Musik, Desain, dan Writing &
  Productivity lengkap dengan jumlah riwayat tiap studio (id/en),
  mengikuti studio yang benar-benar tercatat pada tiap riwayat
  (studio kini ikut dicatat saat tool dijalankan; entri lama yang
  tool-nya masih dikenal katalog mengikuti studio tool itu, dan
  entri lama yang studionya tidak tercatat serta tool-nya tidak
  dikenal lagi masuk kelompok "Studio tidak tercatat" dengan
  penjelasan apa adanya — tidak ditebak). Tiap baris riwayat bisa
  dicentang, ada tombol Pilih semua yang tampil, Hapus yang
  dipilih (n), dan Hapus semua riwayat (n) — atau Hapus semua yang
  tampil (n) bila saringan/pencarian sedang aktif. Sebelum
  terhapus aplikasi meminta konfirmasi berbahasa awam yang
  menyebut jumlahnya dan bahwa riwayat yang dihapus tidak bisa
  dikembalikan (Proyek Saya dan file unduhan tidak ikut terhapus);
  Batal tidak menghapus apa pun. Panel kalimat bebas Riwayat
  diperbarui: "riwayat musik aja" (dan studio lain, juga English
  "music history only") langsung memasang saringan studionya,
  "riwayatku mau dibersihin" / "hapus semua riwayat" / "clear my
  history" mengarahkan ke tombol hapus yang nyata. Panel tetap
  hanya mengarahkan/menyaring, tidak menghapus sendiri. Aturan
  tetap, dilabeli bukan AI.
- Lima kebutuhan sekaligus di Beranda dipisah per kelompok
  (lanjutan pola empat kebutuhan v5.31.0): "jualan tiktok lagu
  ultah caption ig logo toko email kantor" → lima kelompok,
  campuran satu penghubung + empat kebutuhan tanpa penghubung
  juga lima kelompok, English "sell on tiktok birthday song make
  a logo write an email hashtag ig" → lima kelompok. Pengaman
  anti salah-pecah yang sama tetap berlaku dan diuji: semua
  potongan harus kuat, keluarga kebutuhan berbeda, batas kata
  tujuan dijaga ("jualan di tiktok buat ultah pacar" dan "bikin
  caption jualan di tiktok" tetap satu kelompok). Kamus niat
  ditambah frasa "email kantor"/"email kerja".
- Tes: +1 tes backend (studio tercatat pada riwayat, hapus
  terpilih hanya menghapus yang dipilih, hapus semua melaporkan
  jumlah yang benar, permintaan kosong/campur ditolak) dan +4 E2E
  (saringan studio + kelompok tidak tercatat + hapus terpilih/
  semua dengan konfirmasi dan Batal id, saringan + hapus semua
  English, lima kebutuhan id dengan pengaman, lima kebutuhan
  English); E2E panel Riwayat diperbarui ke tombol hapus nyata
  dan saringan studio dari kalimat bebas.

## [5.34.0] - 2026-12-19

### Added
- Tool paham bahasa pengguna, tahap kedelapan — panel kalimat
  bebas yang sama seperti Video Pendek kini ada di Proyek Saya,
  Riwayat, dan Workflow Otomatis: pengguna menceritakan
  keinginannya apa adanya dan aplikasi menyarankan bagian/aksi
  nyata di halaman itu, bisa diklik untuk menggeser, menyorot,
  dan memfokuskannya (id/en). Contoh yang teruji: Proyek Saya —
  "proyek lamaku mana ya" → kotak cari proyek, "mau unduh
  proyekku jadi pdf" → tombol ekspor di panel editor (panel
  editornya bila proyek belum dibuka), "mulai proyek baru dari
  contoh" → contoh proyek, "edit judul proyekku" → panel editor,
  "hapus proyek yang lama" → daftar proyek; Riwayat — "hasil
  kemarin mana ya" / "cari riwayat caption" → kotak cari riwayat,
  "buka lagi toolnya" → daftar riwayat (tombol Buka Tool),
  "hapus riwayat lama" → daftar riwayat dengan penjelasan jujur
  hapus satu per satu (tidak ada hapus semua sekaligus);
  Workflow Otomatis — "mau alurku jalan otomatis tiap hari" →
  tombol Jadwalkan pada alur tersimpan, "contoh alur siap pakai
  dong" → contoh alur, "bikin workflow sendiri" → pembuat alur,
  "jalankan alurku" → bagian Jalankan alur, "lihat antrean
  terjadwal" → Antrean terjadwal, "pengen setujui tiap langkah
  dulu" → cara menjalankan Manual. Kalimat yang belum terbaca
  diberi contoh kalimat yang bisa diklik, bukan jalan buntu.
  Panel hanya mengarahkan, tidak menjalankan aksi sendiri.
  Aturan tetap, dilabeli bukan AI.
- Tes: +5 E2E (ketiga panel id sampai klik memfokuskan
  targetnya termasuk ekspor setelah proyek dibuka, kalimat tak
  terbaca → contoh bisa diklik di ketiga halaman, English di
  ketiga halaman).

## [5.33.0] - 2026-12-19

### Fixed
- Audit final atas perintah Sky ("selesaikan semua auditnya terlebih
  dahulu"): audit menyeluruh dijalankan ulang pada v5.32.0 dan batas
  jujur lama ditutup dengan bukti nyata — Ollama 0.40.24 + model nyata
  qwen2.5:0.5b teruji ujung-ke-ujung lewat aplikasi (eksekusi tool +
  tes kecepatan English), hapus latar U2Net nyata menghasilkan PNG
  transparan dan jalan offline, sapuan permanen 56/56 operasi konversi
  Media Lab, file rusak ke 13 endpoint tanpa error 500, dan kunjungan
  E2E 92/92 halaman tool. Laporan lengkap `docs/AUDIT_TOOLS.md`.
- Bug baru diperbaiki: proxy environment membuat Ollama lokal terlihat
  "tidak ada" (koneksi lokal kini tanpa proxy); label pembicara
  membocorkan detail error teknis; batas laju menghitung aset statis
  antarmuka; dan seluruh sisa teks Indonesia di mode English (pesan
  error Media Lab, panduan 24 tool media, error model belum ada,
  belasan titik per halaman) kini English penuh.
- Tes: suite audit final permanen `backend/tests/test_audit_final.py`
  (termasuk server tiruan API Ollama untuk jalur error, dinyatakan apa
  adanya sebagai tiruan) + 2 E2E audit final.

## [5.32.0] - 2026-12-19

### Added
- Tool paham bahasa pengguna, tahap ketujuh — panel kalimat
  bebas yang sama kini ada di halaman Video Pendek: pengguna
  menceritakan keinginannya apa adanya dan aplikasi menyarankan
  bagian halaman yang benar, bisa diklik untuk menggeser,
  menyorot, dan memfokuskannya (id/en). Contoh yang teruji:
  "mau bikin seri tiktok tiap hari" → Preset Seri;
  "captionnya pengen di atas" → Langkah 1 (judul, naskah,
  caption, posisi/ukuran caption); "musik latar yg santai" →
  Langkah 2 (gambar, suara, musik latar); "cadangin data
  seriku" → Cadangan Seri; "episode kemarin udah kuposting" →
  Hasil Render Terakhir (unduh/periksa ulang, salin teks
  posting, tandai sudah diposting); juga ringkasan seri dan
  Langkah 3. Kalimat yang belum terbaca diberi contoh kalimat
  yang bisa diklik, bukan jalan buntu. Aturan tetap, dilabeli
  bukan AI.
- Tes: +3 E2E (bagian Video Pendek id sampai klik memfokuskan
  targetnya, kalimat tak terbaca → contoh bisa diklik, English).

## [5.31.0] - 2026-12-19

### Added
- Tool paham bahasa pengguna, tahap keenam — menutup daftar
  batas jujur v5.30.0 di docs/BAHASA_PENGGUNA.md. Pertama:
  bagian Media Lab tersisa kini disarankan dari kalimat bebas
  dan difokuskan saat diklik (id/en) — antrean banyak file
  ("file banyak mau diproses sekaligus"), periksa hasil sebelum
  posting ("cek vidio sebelum posting dong"), PiP ("vidio kecil
  di pojok buat reaction"), ekstrak frame, sebelum/sesudah,
  audiogram ("podcast jadi vidio buat youtube"), label
  pembicara ("siapa yang ngomong di rekaman ini", dinyatakan
  estimasi pitch bukan diarization AI), geser waktu subtitle
  ("subtitle telat setengah detik"), potong per 60 detik,
  musik latar campur/ganti ("tambah musik latar buat vidio
  ini"), dan cek info file (Probe Media). Operasi daftar yang
  belum punya niat juga dilengkapi: contact sheet, spektrogram,
  fade audio, balik gambar vertikal. Dengan ini seluruh bagian
  Media Lab yang nyata ada terjangkau dari kalimat bebas.
- Kedua: empat kebutuhan dalam satu kalimat dipisah per
  kelompok di Beranda bila penandanya jelas — tanpa penghubung
  ("jualan tiktok lagu ultah caption ig logo toko" → empat
  kelompok; English "sell on tiktok birthday song make a logo
  write an email") maupun campuran satu penghubung + tiga
  kebutuhan tanpa penghubung. Pengaman anti salah-pecah yang
  sama: semua potongan sama-sama kuat, keluarga kebutuhan
  berbeda, batas kata tujuan dijaga ("jualan di tiktok buat
  ultah pacar" tetap satu kelompok — diuji E2E). Aturan tetap,
  dilabeli bukan AI.
- Tes: +4 E2E (empat kebutuhan id/en + pengaman, bagian Media
  Lab tersisa sampai klik memfokuskan targetnya, English).

## [5.30.0] - 2026-12-19

### Added
- Tool paham bahasa pengguna, tahap kelima — menutup batas jujur
  v5.29.0. Pertama: saran Media Lab dari kalimat bebas kini
  mencakup panel khusus lain — PDF Assistant ("pdf ku mau
  diringkas"), OCR ("screenshot ini tulisannya mau diambil jadi
  teks"), meme ("bikin meme dari foto ini"), slideshow/kolase
  ("foto-foto jadi slideshow dong"), kartu kutipan, gabung video
  ("gabungin dua vidio jadi satu"), potong segmen ("potong vidio
  dari detik 5 sampai 20"), auto-clipper ("cariin klip terbaik
  dari vidio panjangku"), smart crop wajah, generator musik
  ("buatin musik bebas lisensi buat vidio"), bakar caption, dan
  BPM. Klik saran menggeser halaman, menyorot, dan memfokuskan
  panel/bagian yang benar (id/en). Aturan tetap, dilabeli bukan
  AI; batas tiap fitur dinyatakan apa adanya di saran.
- Kedua: tiga kebutuhan dalam satu kalimat dipisah per kelompok
  di Beranda bila penandanya jelas — tanpa penghubung ("jualan
  tiktok lagu ultah caption ig" → tiga kelompok; English "sell
  on tiktok birthday song make a logo") maupun campuran satu
  penghubung + dua kebutuhan tanpa penghubung ("jualan tiktok
  sekalian lagu ultah caption ig"). Pengaman anti salah-pecah:
  ketiga potongan harus sama-sama kuat, keluarga kebutuhannya
  berbeda semua, dan kalimat satu kebutuhan tetap satu kelompok
  ("jualan di tiktok buat ultah pacar" — diuji E2E).
- Tes otomatis: +4 E2E di `frontend/e2e/app.spec.ts`.

## [5.29.0] - 2026-12-19

### Added
- Tool paham bahasa pengguna, tahap keempat — menutup dua batas
  jujur v5.28.0. Pertama: dua kebutuhan TANPA kata penghubung kini
  dipisah per kelompok di Beranda ("jualan tiktok lagu ultah" →
  kelompok jualan + kelompok lagu ultah; "bikin caption jualan
  bikin lagu ultah" → kelompok caption + kelompok lagu; English
  "sell on tiktok birthday song" juga terpisah), masing-masing
  berlabel potongan kalimat pengguna. Aturannya aman: hanya pecah
  bila kedua sisi punya kata kepala kebutuhan kuat dari keluarga
  berbeda; kalimat satu kebutuhan tidak salah pecah ("jualan di
  tiktok buat ultah pacar" dan "bikin caption jualan di tiktok"
  tetap satu kelompok — diuji E2E sebagai kasus negatif).
- Kedua: saran operasi Media Lab dari kalimat bebas kini mencakup
  operasi berpanel sendiri — transkripsi ("rekaman rapatku mau
  jadi tulisan"), hapus latar ("foto produkku latarnya mau
  dihilangin"), dan watermark ("kasih tanda air di videoku",
  English juga). Klik saran benar-benar membuka panelnya: halaman
  bergeser ke panel yang benar, panel disorot dan difokuskan
  (watermark langsung memfokuskan kolom teksnya). Watermark yang
  ada adalah teks nama/@username, dinyatakan apa adanya di saran
  (bukan gambar logo). Aturan tetap, dilabeli bukan AI.
- Tes otomatis: +4 E2E (dua kebutuhan tanpa penghubung id +
  kasus negatif, English tanpa penghubung, klik saran membuka
  panel transkripsi/hapus latar/watermark, panel English) di
  `frontend/e2e/app.spec.ts`.

## [5.28.0] - 2026-12-19

### Added
- Tool paham bahasa pengguna, tahap ketiga — menutup batas jujur
  v5.27.0. Kalimat berisi dua kebutuhan di panel saran Beranda kini
  dipisah per kebutuhan: kalimat dipecah pada kata penghubung yang
  jelas (sekalian, sekaligus, terus, lalu, dan juga, plus, and
  also, ...), tiap potongan disarankan sendiri dengan label
  potongan kalimat pengguna ("Untuk kebutuhan: \"mau jualan di
  tiktok\"" dan "\"bikin lagu ultah\""), tool yang sama tidak
  diulang antar kelompok, dan bila pecahan tidak terbaca kalimat
  utuh tetap dipakai. Contoh English juga jalan ("I want to sell
  on TikTok and also make a birthday song").
- Saran operasi Media Lab dari kalimat bebas: panel "🧭 Ceritakan
  file-mu mau diapakan" — pengguna menulis apa adanya ("vidio ku
  kegedean mau dikecilin" → kompres video, "suara rekamanku
  berisik banget" → kurangi noise, "foto ini mau dibikin tegak
  buat story" → vertikal 9:16 / story, "my video is too big,
  shrink it" → compress) dan saran bisa diklik untuk langsung
  memilih operasinya. Aturan tetap di `frontend/src/awam.ts`
  (`suggestMediaOps`, 30+ kelompok niat operasi), dilabeli bukan
  AI; kalimat belum terbaca diberi contoh, bukan jalan buntu.
- Kamus sinonim pencarian diperluas dengan kata sehari-hari
  file/media: kegedean, dikecilin, berisik, kresek, sensor,
  privasi, kebalik, kekecilan, burik, jadul, karaoke, gema,
  persegi/kotak, melebar, dan lainnya.
- Tes otomatis: +3 E2E (dua kebutuhan berkelompok, saran operasi
  Media Lab + klik memilih operasi + kalimat belum terbaca, saran
  operasi English) di `frontend/e2e/app.spec.ts`.

## [5.27.0] - 2026-12-19

### Added
- Tool paham bahasa pengguna, tahap kedua. Di Beranda ada panel
  "🧭 Ceritakan kebutuhanmu, kami carikan tool-nya": pengguna
  menulis kalimat kebutuhan bebas apa adanya — santai, singkatan,
  salah ketik ringan, campuran Indonesia-Inggris, atau English
  ("aku mau jualan di tiktok", "pengen bikin lagu buat ultah
  pacar", "vidio panjangku mau dipotong jadi klip", "cut my long
  video into clips") — lalu aplikasi menyarankan tool yang relevan
  dengan alasan singkat bahasa awam (id/en) yang bisa diklik menuju
  tool-nya. Saran berasal dari aturan tetap di
  `frontend/src/awam.ts` dan dilabeli jujur bukan AI; kalimat yang
  belum terbaca diberi contoh kalimat yang bisa diklik, bukan jalan
  buntu. Tool yang dilewati pemilik tidak disarankan.
- Penafsiran masukan tool lokal yang lebih dalam
  (`backend/app/local_tools.py`), tetap aturan tetap berlabel bukan
  AI dan menyatakan "Saya pahami maksudmu: ..." / "I understand you
  mean: ...": Chord Progression Assistant paham solmisasi
  Indonesia dan variasi nama kunci ("la minor", "do mayor", "fis
  minor", "bes mayor", "a minor", "Am", "kunci G") dan suasana
  santai ("galau" mendahulukan progresi melankolis, "santai
  akustik", "romantis"); Color Palette Generator paham nama warna
  dan suasana ("biru pastel", "dongker", "hangat dan ceria",
  "elegan") sambil tetap mempertahankan warna HEX eksplisit
  pengguna; Hashtag Generator mengabaikan kata pengisi santai
  ("bikinin hasteg buat ... yg lucu2 dong" menghasilkan hashtag
  dari topiknya); ikon SVG paham kata sehari-hari (daun, petir,
  keranjang belanja, dll.); Summarizer paham permintaan panjang
  ("ringkas singkat saja" vs "detail/lengkap").
- Kamus sinonim pencarian tool/operasi diperluas dengan contoh
  tulisan awam nyata ("rangkumin artikel" → AI Summarizer, "lagu
  ultah" → AI Songwriter, "jualan olshop", "terjemahin" → AI
  Translator, "akor gitar", "warna pastel"). Tes baru: 6 tes
  backend di `backend/tests/test_bahasa_pengguna.py` + 5 E2E
  (saran tool id/en, kalimat tak terbaca, tool lokal awam, sinonim
  pencarian). Detail dan sisa jujur di `docs/BAHASA_PENGGUNA.md`.

## [5.26.0] - 2026-12-19

### Added
- Tool paham bahasa pengguna, tahap pertama (koreksi makna "bahasa
  awam" dari Sky: penggunanya yang harus dipahami, bukan hanya teks
  antarmuka yang disederhanakan). Skill Engine kini mengajarkan
  model menafsirkan brief santai, singkatan, salah ketik ringan,
  campuran Indonesia-Inggris, dan brief samar — menyatakan
  "Saya pahami maksudmu: ..." bila samar, tanpa pernah mengarang
  spesifikasi/harga/klaim produk. Pencarian 92 tools dan operasi
  Media Lab memahami kata awam dan typo ringan (mis. "bikin vidio
  pendek", "hilangin background", "caption ig", "hasteg",
  "bikin vidio tegak") lewat aturan tetap di `frontend/src/awam.ts`.
  Tombol "🧭 Bantu periksa tulisanku" di halaman tool mengenali
  apakah brief sudah menyebut untuk siapa, gaya, tujuan, platform,
  dan panjang/durasi, lalu menyarankan yang belum terbaca — aturan
  tetap berlabel bukan AI, tulisan pengguna tidak diubah, tidak ada
  isi yang dikarang. Prinsip, contoh yang diuji, dan tahap
  berikutnya di `docs/BAHASA_PENGGUNA.md`; tes baru
  `backend/tests/test_bahasa_pengguna.py` + 2 E2E.

## [5.25.0] - 2026-12-19

### Added
- Pengingat cadangan seri di panel Cadangan Seri halaman Video
  Pendek: saat cadangan satu file diunduh atau diimpor, halaman
  mencatat waktu dan ringkasan isinya (jumlah preset, catatan
  episode, tanda posting) di browser ini. Bila data seri berubah
  sejak itu — atau belum pernah dicadangkan — halaman menampilkan
  pengingat bahasa awam (Bahasa Indonesia dan English) berisi
  jumlah data yang hanya tersimpan di browser ini, lengkap dengan
  tombol "Unduh Cadangan Sekarang". Bila isinya masih sama, halaman
  menyatakan cadangan terakhir masih berlaku; bila belum ada data
  seri sama sekali, pengingat tidak tampil. Ini pengingat di dalam
  halaman, bukan notifikasi di luar aplikasi, dan dinyatakan
  apa adanya di teksnya.

## [5.24.0] - 2026-12-19

### Added
- Mode English dituntaskan untuk seluruh halaman utama: Beranda,
  Semua Tools, halaman studio, halaman tool, Media Lab (termasuk
  antrean banyak file dan Periksa Hasil), Video Pendek (preset seri,
  ringkasan, cadangan, daftar periksa Siap Posting, riwayat render),
  Workflow Otomatis, Instruksi Tool, Proyek Saya, Riwayat, Model AI,
  Pengaturan, dan Panduan — termasuk teks dinamis dan pesan
  (catatan preset/riwayat, kesiapan perangkat, hasil pemeriksaan,
  nama/deskripsi contoh alur dan contoh proyek, serta pesan error
  umum dari mesin aplikasi). Mekanismenya: `L()`/`Lf()` di
  `frontend/src/i18n.ts` dengan kamus `frontend/src/i18n-en.ts`
  berkunci teks Indonesia persis, jadi mode Bahasa Indonesia tampil
  sama persis seperti sebelumnya dan tidak ada bahasa ketiga.
- Deskripsi dan "yang kamu dapat" (deliverable) English untuk
  seluruh 92 tools di katalog (`description_en`/`deliverable_en` di
  `shared/tools.json`), dipakai di kartu tool, halaman tool, dan
  pencarian; label/placeholder/pilihan kolom tool juga English.
  Deskripsi skill di Instruksi Tool ikut English karena isinya sama
  dengan deskripsi katalog.
- Bahasa output bawaan mengikuti bahasa antarmuka: mode English
  mengirim "English" ke tool/workflow (sebelumnya selalu Bahasa
  Indonesia), dan tanggal tampil mengikuti bahasa antarmuka.
- E2E mode English: mengunjungi seluruh halaman utama, memastikan
  teks kunci English tampil dan memindai sisa kata Bahasa Indonesia
  di teks halaman + placeholder.

### Catatan jujur
- Isi file ringkasan seri Video Pendek (`ringkasan-seri.txt`) tetap
  berformat Bahasa Indonesia di kedua bahasa, karena file itu dibaca
  kembali oleh fitur impor ringkasan; antarmuka di sekitarnya English.
- Konten buatan pengguna (proyek, riwayat hasil, preset bernama
  sendiri) tampil apa adanya dalam bahasa saat dibuat.
- Pesan validasi manifest skill yang sangat teknis dari mesin
  aplikasi masih bisa tampil Bahasa Indonesia; pesan error umum
  sudah English.
- Instruksi skill (SKILL.md) tetap Bahasa Indonesia — itu instruksi
  untuk model, bukan teks antarmuka; bahasa output tetap mengikuti
  pilihan pengguna.

## [5.23.0] - 2026-12-19

### Fixed
- Audit menyeluruh 92 tools + 87 operasi Media Lab + 92 halaman tool
  (laporan: `docs/AUDIT_TOOLS.md`). 22 bug diperbaiki, antara lain:
  24 tool media kini mengarahkan ke Media Lab alih-alih meminta model
  teks mengarang timestamp/skor; unggahan Media Lab mengirim token
  akun (tidak lagi 401); 11 operasi mode web memakai alamat mesin yang
  benar; gambar rusak ditolak sopan (bukan 500); hapus latar tanpa
  paket tambahan jujur 503; video tanpa suara ditangani benar di
  operasi kecepatan/gabung/musik dan ditolak spesifik di operasi yang
  butuh suara; halaman tool tidak lagi meluber di HP 360px; mesin
  mati menampilkan pesan bahasa awam, bukan "Failed to fetch";
  simpan-ke-proyek dan pilihan English bekerja di tool lokal; akor
  kunci minor, warna dasar palet, dan nama logo diperbaiki; PDF bisa
  dipilih di Media Lab; nama unduhan berekstensi benar; halaman
  Panduan ditulis ulang sebagai panduan pengguna.

### Added
- Suite uji audit permanen `backend/tests/test_audit_tools.py`
  (92 tools satu per satu + regresi bug audit) dan 3 E2E audit
  (HP 360px, pesan brief kosong, arahan Media Lab).

## [5.22.0] - 2026-12-19

### Added
- Cadangan satu file untuk seluruh data seri Video Pendek: tombol
  "Unduh Cadangan Seri (Satu File)" membungkus semua preset seri,
  resep yang sedang tampil, dan catatan episode (judul, seri,
  tanda posting, teks posting) ke dalam satu file; tombol "Impor
  Cadangan Seri" memulihkan semuanya sekaligus di perangkat atau
  browser lain. Gambar, suara rekaman, dan file video hasil
  render tidak ikut cadangan — dinyatakan di UI dan di dalam
  file. File yang salah/rusak ditolak dengan penjelasan bahasa
  awam dan tidak mengubah apa pun; preset yang namanya sudah ada
  diberi penanda "(impor)" tanpa menimpa, episode yang sudah ada
  di riwayat dilewati, dan hasil impor diringkas ke pengguna.
  File preset, resep, dan ringkasan lama tetap bisa diimpor lewat
  jalurnya masing-masing.

## [5.21.0] - 2026-12-19

### Added
- Impor kembali file ringkasan seri di halaman Video Pendek: file
  teks ringkasan yang sebelumnya diunduh bisa dimuat lagi untuk
  memulihkan catatan episode dan tanda posting setelah data
  browser dibersihkan, tanpa render ulang. Yang pulih hanya
  catatan teksnya (judul, seri, tanda posting, teks posting bila
  ada) — bukan file videonya — dan itu dinyatakan di UI; episode
  hasil impor tidak menawarkan unduh/periksa ulang video. File
  ringkasan unduhan kini membawa penanda terstruktur yang tetap
  terbaca manusia; file format lama v5.20.0 tetap bisa diimpor.
  File yang salah/rusak ditolak dengan penjelasan bahasa awam dan
  tidak mengubah apa pun. Episode yang sudah ada di riwayat tidak
  diduplikasi; tanda posting dari file hanya melengkapi yang
  belum ada.

## [5.20.0] - 2026-12-19

### Added
- Riwayat render Video Pendek bisa disaring per seri/preset:
  pilihan saringan (semua seri / tiap preset yang tercatat di
  riwayat / tanpa preset seri) di panel Hasil Render Terakhir, dan
  Ringkasan Seri mengikuti saringan itu. Preset aktif saat render
  kini ikut tercatat di riwayat; render lama yang presetnya belum
  tercatat masuk kelompok "Tanpa preset seri", bukan ditebak.
  Saringan yang kosong menampilkan langkah berikutnya.
- Ringkasan seri bisa diunduh sebagai file teks siap simpan
  (nama seri, sudah/belum diposting, episode berikutnya, pengingat
  jadwal, daftar episode dengan status postingnya), dihitung dari
  riwayat browser ini dengan catatan batasnya di dalam file —
  supaya catatan seri tidak hilang saat data browser dibersihkan.

## [5.19.0] - 2026-12-19

### Removed
- Semua bahasa selain Bahasa Indonesia dan English dihapus atas
  keputusan pemilik: antarmuka dan pemilih bahasa, label Media Lab,
  tagline studio, chip dan pintasan Beranda, bahasa output AI di
  92 tools, dan pilihan bahasa transkripsi/subtitle. Kamus 15 bahasa
  lain dibuang dari kode. Pilihan bahasa lama yang tersimpan di
  browser otomatis kembali ke Bahasa Indonesia.

## [5.18.0] - 2026-12-19

### Added
- Ringkasan seri satu layar di halaman Video Pendek: berapa episode
  sudah diposting, berapa yang belum, episode berikutnya nomor
  berapa (bila penanda episode aktif), dan pengingat jadwal preset
  aktif. Angka dihitung dari riwayat render + tanda posting pengguna
  sendiri di browser ini; bila preset aktif, hanya render seri itu
  yang dihitung. Riwayat kosong menampilkan langkah berikutnya,
  bukan angka karangan, dan batas riwayat (render terakhir saja)
  dinyatakan apa adanya.

## [5.17.0] - 2026-12-19

### Added
- Teks posting tiap episode (judul final + caption adegan) kini ikut
  tersimpan bersama riwayat render di halaman Video Pendek, jadi
  tombol "Salin Caption + Judul" tersedia juga dari panel Hasil
  Render Terakhir untuk episode lama tanpa render lagi. Render lama
  yang teksnya belum tersimpan dinyatakan apa adanya.
- Penanda "sudah diposting" per episode di riwayat render: pengguna
  menandai sendiri episode yang sudah tayang (bisa dibatalkan),
  tersimpan di browser bersama riwayat. Ini catatan pengguna, bukan
  deteksi otomatis ke platform mana pun; tanpa unggah/posting
  otomatis.

## [5.16.0] - 2026-12-19

### Added
- Daftar periksa "Siap Posting" per episode di halaman Video
  Pendek setelah render: judul final (termasuk nomor episode bila
  aktif), caption tiap adegan, status Periksa Hasil terakhir
  ("belum diperiksa" ditandai apa adanya, bukan dicentang palsu),
  dan pengingat jadwal episode berikutnya dari preset aktif.
- Tombol "Salin Caption + Judul": menyalin judul final dan caption
  adegan berurutan, siap tempel ke aplikasi posting. Bila browser
  menolak salin otomatis, teksnya ditampilkan untuk disalin
  manual. Tidak ada unggahan/posting otomatis ke platform mana pun.

## [5.15.0] - 2026-12-19

### Added
- Unduh/impor preset seri Video Pendek sebagai file kecil tersendiri
  (JSON, tanpa naskah/gambar/suara) untuk pindah perangkat. File
  diperiksa sebelum diterapkan; file yang salah dijelaskan dengan
  bahasa awam dan tidak mengubah apa pun. Nama preset yang bentrok
  diberi penanda "(impor)" — preset lama tidak ditimpa diam-diam.
- Pengingat jadwal seri tersimpan bersama preset (mis. "tiap hari,
  besok pagi") dan tampil saat preset diterapkan, termasuk kapan
  episode terakhir dari seri itu dibuat menurut riwayat render.
  Ini catatan di dalam halaman, bukan notifikasi di luar aplikasi.
  Preset dan resep lama tetap bisa dibuka.

## [5.14.0] - 2026-12-19

### Added
- "Pakai Pengaturan Render Ini" di panel Hasil Render Terakhir:
  ukuran video, posisi/ukuran caption, dan musik latar dari render
  terpilih dipakai lagi. Pengaturan mulai tercatat sejak rilis ini;
  render lama dinyatakan jujur belum tersimpan pengaturannya.

## [5.13.0] - 2026-12-19

### Added
- Preset seri bernama di halaman Video Pendek: simpan pengaturan
  seri (ukuran video, suasana/tempo/volume/variasi musik latar,
  posisi/ukuran caption, pola judul, nomor episode berikutnya)
  dengan nama pilihanmu, misalnya "Seri Tips Harian"; preset bisa
  diterapkan kembali kapan pun, diganti namanya, dan dihapus.
  Preset tersimpan di browser perangkat ini dan juga ikut file
  resep (JSON), jadi bisa dipulihkan setelah data browser
  dibersihkan. Gambar dan suara rekamanmu tidak ikut preset —
  dinyatakan apa adanya di UI. Resep lama tetap bisa dibuka.
- Penanda nomor episode otomatis pada judul (hanya bila kamu
  menyalakannya): judul tampil sebagai "Judul — Episode N", nomor
  naik sendiri setelah video berhasil dibuat, dan bisa diatur ulang
  manual. Judulmu tidak diubah tanpa pola ini kamu setujui.
- 20 tes E2E lulus.

## [5.12.0] - 2026-12-19

### Added
- Halaman Video Pendek: tombol "Buat Video Berikutnya dengan
  Pengaturan Sama" setelah render — gambar, suara/musik latar,
  posisi/ukuran caption, ukuran video, dan judul dipertahankan;
  hanya naskah dan caption turunannya yang dikosongkan, dan tiga
  pemeriksaan dicentang ulang untuk naskah baru.
- Panel "Hasil Render Terakhir": sepuluh render terakhir (termasuk
  hasil perbaikan satu klik) tercatat dengan judul, waktu, ukuran
  video, dan ukuran file; tersimpan di browser perangkat ini
  (IndexedDB) sehingga tetap ada setelah halaman dimuat ulang, dan
  tiap hasil bisa diunduh lagi, diperiksa ulang, atau dihapus tanpa
  render lagi. Batasnya dinyatakan apa adanya di UI.
- 19 tes E2E lulus.

## [5.11.0] - 2026-12-19

### Added
- Perbandingan sebelum/sesudah yang terukur setelah perbaikan satu
  klik dari Periksa Hasil (halaman Video Pendek dan Media Lab): file
  hasil perbaikan langsung diukur ulang dan ditampilkan bahasa awam,
  misalnya "Suara: sangat pelan (-44 dB) -> wajar (-17 dB)" atau
  durasi sebelum/sesudah hening ujung dipotong. Angkanya dari
  pengukuran file sebelum dan sesudah, bukan janji; bila pengukuran
  sesudah gagal, itu dinyatakan apa adanya. Hasil pemeriksaan baru
  juga langsung tampil tanpa klik lagi.
- Pratinjau penempatan caption langsung di Langkah 1 Video Pendek
  sebelum render: bingkai contoh tegak dengan pita caption sesuai
  pilihan posisi (atas/tengah/bawah) dan ukuran (kecil/sedang/besar),
  memakai caption adegan pertamamu, berubah seketika saat pilihan
  diganti. Dilabeli jujur sebagai sketsa penempatan — video hasil
  tetap memakai gambarmu sendiri.

## [5.10.0] - 2026-12-19

### Added
- Perbaikan satu klik dari hasil Periksa Hasil, langsung di halaman
  Video Pendek dan panel Periksa Hasil Media Lab: suara yang terukur
  terlalu pelan atau nyaris pecah bisa dirapikan volumenya ke level
  standar platform (normalisasi loudness yang sama dengan Media Lab),
  dan hening panjang di awal/akhir bisa dipotong ujungnya saja.
  Semuanya dikerjakan lokal dengan aturan tetap (bukan AI), file asli
  tidak diubah, dan hasil perbaikan bisa diunduh serta diperiksa ulang
  di tempat yang sama.
- Pilihan posisi teks caption Video Pendek (atas/tengah/bawah) dan
  ukuran teksnya (kecil/sedang/besar), terbukti tergambar sesuai
  pilihan di video hasil. Resep JSON kini menyimpan pilihan ini;
  resep lama tetap terbuka dengan tampilan bawaan yang sama
  (bawah + sedang).

## [5.9.0] - 2026-12-19

### Added
- Teks caption tiap adegan di alur Video Pendek kini bisa diubah
  sebelum render: teks ubahan itulah yang tampil di video hasil,
  tanpa mengubah naskah dan durasi adegan. Caption yang dikosongkan
  berarti adegan itu tampil tanpa teks. Ada tombol mengembalikan
  caption seperti naskah, dan resep JSON kini menyimpan caption;
  resep lama tanpa caption tetap bisa dibuka apa adanya.
- Tombol "Periksa Hasilnya" langsung di halaman Video Pendek setelah
  render selesai, memakai pemeriksaan yang sama dengan Media Lab
  (durasi, ukuran gambar, level suara, jeda hening, bagian hitam +
  saran perbaikan; aturan tetap, dilabeli bukan AI) — tidak perlu
  pindah halaman sebelum posting.

## [5.8.0] - 2026-12-19

### Added
- Alur Video Pendek kini selesai dalam satu tempat: hasil nyata tool
  naskah (Video Script Generator, Script Writer, Promotional Script
  Generator) punya tombol "Kirim ke Video Pendek" yang mengisi Langkah 1
  langsung tanpa salin-tempel. Tanda format dibersihkan dengan aturan
  tetap (judul, tabel narasi, arahan visual dibuang; kata-kata tidak
  diubah). Bila model AI belum ada dan yang tampil baru prompt panduan,
  tombol tidak ditampilkan dan alasannya dijelaskan — tidak ada naskah
  karangan.
- Musik latar untuk Video Pendek dari generator musik lokal yang sudah
  ada (sintesis prosedural aturan teori musik, dilabeli bukan AI):
  pilihan suasana (pop ceria, lo-fi santai, sinematik, enerjik), tempo
  pelan/sedang/cepat, volume 0-80% yang otomatis lebih pelan lagi saat
  suara utama terdengar (ducking), pratinjau contoh musik, dan ganti
  variasi. Musik ikut ter-render, menyesuaikan durasi video, dan
  memudar halus di akhir. Resep JSON kini menyimpan pilihan musik;
  resep lama tanpa musik tetap bisa dibuka apa adanya.

### Fixed
- File suara pengguna tidak lagi ikut terhitung sebagai gambar saat
  membuat Video Pendek (sebelumnya render bisa gagal bila adegan lebih
  banyak dari gambar), gambar yang tidak terbaca memberi pesan bahasa
  awam, dan kotak centang daftar periksa Langkah 3 tampil normal.

## [5.7.0] - 2026-12-19

### Added
- Belajar dari proyek GitHub serupa (atas permintaan Sky): konsep unggul
  AI Content Studio, Local-AI-Studio, OptimAI Creative Agents, WorkCraft,
  MoneyPrinterTurbo, OpenShorts, OpenMontage, Open WebUI/Dify/ComfyUI
  dipelajari dan yang cocok diterapkan sebagai tulisan sendiri — tanpa
  menyalin kode/teks, tanpa API berbayar. Catatan lengkap per proyek
  (diadopsi / sengaja tidak diadopsi + alasan lisensi/prinsip):
  docs/BELAJAR_DARI_PROYEK_SERUPA.md.
- Alur terpandu "Video Pendek dari Naskah & Gambarmu": naskah dibagi per
  adegan (aturan tetap, dilabeli bukan AI) + perkiraan durasi, gambar &
  suara milik pengguna, daftar periksa persetujuan sebelum render,
  resep JSON tervalidasi, simpan naskah ke Proyek Saya.
- Panel "Kesiapan perangkatmu" di Beranda: 8 bagian diperiksa langsung
  di perangkat dengan bahasa awam + langkah berikutnya.
- Antrean Banyak File di Media Lab: proses berurutan satu antrean,
  status per file, unduhan per hasil, batalkan sisa.
- Edit Gambar Cepat langsung di browser (canvas): ukuran, warna, teks —
  tanpa mesin aplikasi, dilabeli bukan AI.
- Periksa Hasil Sebelum Posting: durasi, ukuran, level suara, jeda
  hening, bagian hitam diukur dari file asli + saran perbaikan.

### Changed
- Halaman kosong kini memberi langkah berikutnya, bukan jalan buntu:
  Proyek Saya, Riwayat, pencarian/saringan tanpa hasil, studio/tool
  tidak ditemukan, serta daftar workflow & jadwal kosong — masing-masing
  dengan penjelasan awam dan tombol menuju langkah yang masuk akal.

## [5.6.0] - 2026-12-19

### Changed
- Audit bahasa awam lanjutan: sisa jargon "backend/server/API" di
  halaman Model AI, Media Lab, Pengaturan, dan Panduan diganti
  penjelasan awam + langkah berikutnya. 9 tes E2E lulus.

## [5.5.0] - 2026-12-19

### Changed
- Sisa jargon "backend" di Pengaturan diganti "mesin aplikasi".

## [5.4.0] - 2026-12-18

### Changed
- Sentuhan hidup UI: halaman muncul dengan gerak naik halus, tombol terangkat
  saat disentuh kursor dan tertekan saat diklik, kolom isian dan pencarian
  bercincin aksen saat fokus, bilah gulir seaksen. Semua gerak tetap
  menghormati pengaturan "kurangi gerakan" perangkat.

## [5.3.0] - 2026-12-18

### Changed
- Gulir halus + warna sorotan teks seaksen. Status dokumen v5.3.0.

## [5.2.0] - 2026-12-18

### Changed
- Penyegaran visual lebih berani (masukan Sky): cahaya gradien
  latar, kartu kaca, judul lebih besar, angka statistik gradien,
  menu aktif beraksen, tombol & chip lebih lega.

## [5.1.0] - 2026-12-18

### Changed
- UI lebih modern, elegan, aesthetic (permintaan Sky): palet
  lebih lembut, sudut lebih membulat, ruang napas lebih lega,
  bilah atas kaca buram, teks lebih halus.

## [5.0.0] - 2026-12-18

### Milestone
- Rilis besar kelima: lantai kualitas UI (Hallmark-inspired),
  pesan bahasa awam, tool favorit & terakhir dipakai, Ctrl+K,
  Escape, perbaikan HP. 64 tes backend + 9 tes E2E lulus.

## [4.9.0] - 2026-12-18

### Fixed
- Bilah pencarian di layar HP sempit tidak lagi mendorong tombol
  tema keluar layar. Kontras terukur lolos WCAG AA (docs/AUDIT_UI.md).

## [4.8.0] - 2026-12-18

### Added
- Lantai kualitas UI terinspirasi Hallmark (MIT, ditulis ulang):
  docs/AUDIT_UI.md + hormati prefers-reduced-motion.

## [4.7.0] - 2026-12-18

### Changed
- Pesan "Backend offline — jalankan uvicorn" diganti bahasa awam
  "Mesin aplikasi belum menyala" (17 bahasa) + panduan menyalakan
  lewat file mulai. Masukan langsung dari Sky.

## [4.6.0] - 2026-12-18

### Added
- Tombol Escape menutup menu samping.

## [4.5.0] - 2026-12-18

### Added
- Pintasan keyboard Ctrl+K untuk fokus pencarian. 9 tes E2E lulus.

## [4.4.0] - 2026-12-18

### Added
- Tool favorit: tombol bintang di halaman tool + bagian
  "Tool favoritku" di Beranda (17 bahasa, tersimpan lokal).
  8 tes E2E lulus.

## [4.3.0] - 2026-12-18

### Added
- "Tool terakhir dipakai" di Beranda: 6 tool terakhir yang dibuka
  tampil sebagai pintasan satu klik (tersimpan lokal di perangkat,
  judul mengikuti 17 bahasa antarmuka), plus tes E2E-nya (total 7).

## [4.2.0] - 2026-12-18

### Added
- Tes E2E Media Lab (total 6 tes E2E, semua lulus).

## [4.1.0] - 2026-12-18

### Added
- Tes E2E ganti bahasa (total 5 tes E2E, semua lulus).

## [4.0.0] - 2026-12-18

### Milestone
- Rilis besar keempat: 17 bahasa, alamat web + PWA offline, persona &
  metrik 87 skill, runbook tim, roster kreatif. 64 tes backend +
  4 tes E2E lulus.

## [3.9.0] - 2026-12-18

### Fixed
- Tes E2E dikunci ke id-ID (deteksi bahasa browser); 4/4 lulus.

## [3.8.0] - 2026-12-18

### Added
- Judul semua halaman mengikuti bahasa antarmuka (17 bahasa).

## [3.7.0] - 2026-12-18

### Added
- docs/ROSTER.md: daftar 92 AI Skill per studio.

## [3.6.0] - 2026-12-18

### Added
- Persona & gaya komunikasi + metrik sukses di 87 AI Skill (struktur
  terinspirasi agency-agents oleh msitarzewski, MIT; isi ditulis sendiri).
  5 tool yang dilewati pemilik tidak disentuh.
- 4 runbook tim di Workflow Otomatis: Jualan Produk Baru, Video Pendek
  dari Topik, Luncurkan Lagu, Artikel Jadi Konten Sosial (total 9 template).

## [3.5.0] - 2026-12-18

### Added
- Banner pengguna baru dalam 16 bahasa.

## [3.4.0] - 2026-12-18

### Added
- Pintasan "paling sering dibutuhkan" dalam 16 bahasa.

## [3.3.0] - 2026-12-18

### Added
- Chip kebutuhan Beranda dalam 16 bahasa.

## [3.2.0] - 2026-12-18

### Added
- Tagline 6 studio kini 16 bahasa (baru: Español, Tiếng Việt, 한국어,
  Melayu, हिन्दी, العربية, اردو, বাংলা, မြန်မာ, ខ្មែរ, ລາວ) — semua bahasa
  antarmuka kecuali Indonesia sebagai bawaan.

## [3.1.0] - 2026-12-18

### Added
- Label Media Lab: हिन्दी, العربية, Español, اردو, বাংলা, မြန်မာ, ខ្មែរ,
  ລາວ — kini 16 bahasa (semua kecuali Indonesia sebagai bawaan).

## [3.0.0] - 2026-12-18

### Added
- Mode offline untuk versi web (service worker; API tidak di-cache).
- Label Media Lab: Tiếng Việt, 한국어, Melayu (kini 8 bahasa).

## [2.9.0] - 2026-12-18

### Added
- PWA: aplikasi web bisa dipasang seperti aplikasi (manifest + ikon).

## [2.8.0] - 2026-12-18

### Added
- Alamat web resmi via GitHub Pages (branch gh-pages).

## [2.7.0] - 2026-12-18

### Added
- Tagline 6 studio dalam English, 日本語, 中文, Filipino, ไทย.

## [2.6.0] - 2026-12-18

### Added
- Bahasa antarmuka mengikuti bahasa browser pada kunjungan pertama.

## [2.5.0] - 2026-12-18

### Changed
- README multibahasa: daftar 17 bahasa + ringkasan English.

## [2.4.0] - 2026-12-18

### Added
- Pilihan bahasa transkripsi/subtitle 17 bahasa (Whisper).

## [2.3.0] - 2026-12-18

### Added
- Pilihan bahasa output 17 bahasa di semua tool AI.

## [2.2.0] - 2026-12-18

### Added
- Label operasi Media Lab dalam English, 日本語, 中文, Filipino, ไทย
  (pencarian ikut bahasa).

## [2.1.0] - 2026-12-18

### Added
- 6 bahasa Asia tambahan: العربية, اردو, বাংলা, မြန်မာ, ខ្មែរ, ລາວ
  (total 17 bahasa; dukungan RTL untuk Arab/Urdu).

## [2.0.0] - 2026-12-18

### Added
- Antarmuka multibahasa 11 bahasa: Indonesia, English, Español,
  日本語, 中文, Filipino, ไทย, Tiếng Việt, 한국어, Melayu, हिन्दी
  (pemilih bahasa di sidebar; kerangka i18n siap bahasa berikutnya).
- Panduan pengguna baru di Beranda bila otak AI belum terpasang.

## [1.9.0] - 2026-12-18

### Added
- Pintasan "Paling sering dibutuhkan" di Beranda (hook, caption,
  hashtag, subtitle, logo, palet warna).

## [1.8.0] - 2026-12-18

### Added
- Tombol "Isi contoh, tinggal ubah" di halaman tool (contoh per studio).
- Beranda menampilkan "Lanjutkan pekerjaanmu" (3 proyek terakhir).

## [1.7.0] - 2026-12-18

### Changed
- Halaman Workflow Otomatis, Proyek Saya, Pengaturan, dan Panduan
  bahasa awam; status fase diperbarui.

## [1.6.0] - 2026-12-18

### Changed
- Media Lab lebih mudah: panduan 3 langkah bahasa awam, pencarian
  operasi kata kunci, pengelompokan Video/Audio/Gambar.
- Dokumen prinsip produk (docs/PRINSIP_PRODUK.md).
- Halaman tool bahasa awam: "Buat Hasilnya", panduan mengisi brief,
  penjelasan hasil dan tombol yang lebih jelas.
- Dashboard mulai dari kebutuhan ("Mau buat apa hari ini?") dengan
  pintasan per tujuan; halaman Explore berbahasa awam.
- Navigasi & judul halaman bahasa Indonesia awam (Beranda, Semua Tools,
  Workflow Otomatis, Instruksi Tool, Proyek Saya, Riwayat, Model AI,
  Pengaturan, Panduan).
- Halaman Model AI bahasa awam: penjelasan "otak" lokal, status siap/
  belum siap, panduan 3 langkah, satu rekomendasi sesuai RAM perangkat
  dengan tombol salin perintah, pilihan ukuran model berlabel sederhana
  (Ringan/Seimbang/Lebih pintar/Sangat pintar), dan detail teknis
  provider eksternal dipindah ke bagian pengguna lanjut.
- Halaman Model AI bahasa awam ("otak AI"), panduan pasang langkah
  demi langkah, rekomendasi model Bahasa Indonesia (Qwen).

## [1.5.0] - 2026-12-18

### Added
- Flip horizontal/vertikal dan putar gambar 90° searah jarum jam di Media Lab.
- Kartu kutipan 1080×1080 (tema gelap/terang/sunset).
- Gambar perbandingan sebelum/sesudah berlabel.

## [1.4.0] - 2026-12-18

### Added
- Teks meme atas/bawah pada gambar.
- Kolase grid dari 2–9 gambar.

## [1.3.0] - 2026-12-18

### Added
- Potong video per 60 detik menjadi ZIP (status/story).
- Ekstrak frame video menjadi ZIP JPG (1 fps, maks 60 frame).

## [1.2.0] - 2026-12-18

### Added
- Geser nada audio ±3 semitone dan reverb vokal.
- Pertajam, blur, dan reverse video di Media Lab.

## [1.1.0] - 2026-12-18

### Added
- Resize gambar ukuran sosmed: 1080×1080, 1080×1920, 1280×720.
- Penghapus metadata/EXIF (video, audio, gambar) untuk privasi sebelum berbagi.

## [1.0.0] - 2026-12-18

Rilis stabil pertama: 92 tools / 6 studio / 92 AI Skills, Skill Engine
berversi, Model Engine lokal, workflow + antrean terjadwal, Media Lab
40+ operasi lokal, autentikasi opsional, installer desktop, mode web,
cadangan data. 53 tes backend + 4 tes E2E + smoke test lulus.

## [0.9.0] - 2026-12-18

### Added
- Picture-in-picture (video kecil di pojok, gaya reaction/facecam).
- Preset color grade video: vivid, warm, cool, hitam-putih, vintage.

## [0.8.0] - 2026-12-17

### Added
- Loop klip 3× dan efek boomerang di Media Lab.
- Pengurang noise FFT klasik (audio & video) dan penjernih suara bicara.

## [0.7.0] - 2026-12-17

### Added
- Musik latar video: campur pelan di bawah audio asli atau ganti total.
- Slideshow video dari 2-20 gambar (zoom Ken Burns + crossfade).
- Audiogram: audio + gambar sampul → MP4 persegi dengan waveform animasi.

## [0.6.0] - 2026-12-17

### Added
- Waveform & spektrogram audio → PNG di Media Lab.
- Geser waktu subtitle SRT (±detik) + konversi ke WebVTT di Media Lab.
- QR code lokal untuk link affiliate (dari Utilitas Cepat, via segno).
- Filter gambar: hitam-putih, sepia, vivid, persegi latar blur.

## [0.5.0] - 2026-12-17

### Added
- Gabung dua video (dinormalisasi 720p) di Media Lab.
- Media Lab: fade in/out audio, putar video 90°/270°, cermin horizontal.
- Potong segmen audio/video per detik di Media Lab.
- Watermark teks pada video (5 posisi, opasitas) di Media Lab.
- Cadangan & pemulihan data lokal (ZIP database) dari Settings, dengan
  validasi manifest/SQLite dan salinan .bak sebelum pemulihan.
- Normalisasi loudness Media Lab: audio → MP3 dan video → MP4 dinormalisasi
  ke target -14 LUFS (EBU R128 loudnorm FFmpeg, true peak -1,5 dB) — standar
  volume platform video pendek/musik, 100% lokal, dilabeli jujur bukan AI
  mastering. Video disalin tanpa re-encode gambar.

## [3.1.0] - 2026-12-18

### Added
- Label Media Lab: हिन्दी, العربية, Español, اردو, বাংলা, မြန်မာ, ខ្មែរ,
  ລາວ — kini 16 bahasa (semua kecuali Indonesia sebagai bawaan).

## [3.0.0] - 2026-12-18

### Added
- Mode offline untuk versi web (service worker; API tidak di-cache).
- Label Media Lab: Tiếng Việt, 한국어, Melayu (kini 8 bahasa).

## [2.9.0] - 2026-12-18

### Added
- PWA: aplikasi web bisa dipasang seperti aplikasi (manifest + ikon).

## [2.8.0] - 2026-12-18

### Added
- Alamat web resmi via GitHub Pages (branch gh-pages).

## [2.7.0] - 2026-12-18

### Added
- Tagline 6 studio dalam English, 日本語, 中文, Filipino, ไทย.

## [2.6.0] - 2026-12-18

### Added
- Bahasa antarmuka mengikuti bahasa browser pada kunjungan pertama.

## [2.5.0] - 2026-12-18

### Changed
- README multibahasa: daftar 17 bahasa + ringkasan English.

## [2.4.0] - 2026-12-18

### Added
- Pilihan bahasa transkripsi/subtitle 17 bahasa (Whisper).

## [2.3.0] - 2026-12-18

### Added
- Pilihan bahasa output 17 bahasa di semua tool AI.

## [2.2.0] - 2026-12-18

### Added
- Label operasi Media Lab dalam English, 日本語, 中文, Filipino, ไทย
  (pencarian ikut bahasa).

## [2.1.0] - 2026-12-18

### Added
- 6 bahasa Asia tambahan: العربية, اردو, বাংলা, မြန်မာ, ខ្មែរ, ລາວ
  (total 17 bahasa; dukungan RTL untuk Arab/Urdu).

## [2.0.0] - 2026-12-18

### Added
- Panduan pengguna baru di Beranda bila otak AI belum terpasang.

## [1.9.0] - 2026-12-18

### Added
- Tombol "Isi contoh, tinggal ubah" di halaman tool (contoh per studio).
- Beranda menampilkan "Lanjutkan pekerjaanmu" (3 proyek terakhir).

## [1.7.0] - 2026-12-18

### Changed
- Halaman Workflow Otomatis, Proyek Saya, Pengaturan, dan Panduan
  bahasa awam; status fase diperbarui.

## [1.6.0] - 2026-12-18

### Added
- Gambar perbandingan sebelum/sesudah berlabel.

## [1.4.0] - 2026-12-18

### Added
- Kolase grid dari 2–9 gambar.

## [1.3.0] - 2026-12-18

### Added
- Ekstrak frame video menjadi ZIP JPG (1 fps, maks 60 frame).

## [1.2.0] - 2026-12-18

### Added
- Pertajam, blur, dan reverse video di Media Lab.

## [1.1.0] - 2026-12-18

### Added
- Penghapus metadata/EXIF (video, audio, gambar) untuk privasi sebelum berbagi.

## [1.0.0] - 2026-12-18

Rilis stabil pertama: 92 tools / 6 studio / 92 AI Skills, Skill Engine
berversi, Model Engine lokal, workflow + antrean terjadwal, Media Lab
40+ operasi lokal, autentikasi opsional, installer desktop, mode web,
cadangan data. 53 tes backend + 4 tes E2E + smoke test lulus.

## [0.9.0] - 2026-12-18

### Added
- Preset color grade video: vivid, warm, cool, hitam-putih, vintage.

## [0.8.0] - 2026-12-17

### Added
- Pengurang noise FFT klasik (audio & video) dan penjernih suara bicara.

## [0.7.0] - 2026-12-17

### Added
- Audiogram: audio + gambar sampul → MP4 persegi dengan waveform animasi.

## [0.6.0] - 2026-12-17

### Added
- Filter gambar: hitam-putih, sepia, vivid, persegi latar blur.

## [0.5.0] - 2026-12-17

### Added
- Media Lab: video→GIF animasi, contact sheet 12 frame, ubah kecepatan
  2x/0.5x (pitch audio tetap).

## [0.4.0] - 2026-12-17

### Added
- Mode web resmi: konfigurasi Netlify/Vercel/GitHub Pages, alamat backend
  bisa diatur dari Settings tanpa build ulang.
- Uji E2E Playwright (4 tes: dashboard, explore, tool lokal, settings).
- Antrean terjadwal workflow: jadwalkan workflow tiap N menit (min 5),
  loop latar memeriksa tiap 30 detik, jeda/aktifkan/hapus dari Agent Center.
- Autentikasi multi-pengguna opsional: akun lokal (PBKDF2), sesi token
  30 hari, pengguna pertama jadi admin; API terkunci setelah akun pertama
  dibuat. Layar masuk/daftar di frontend.
- Installer desktop PyInstaller (satu folder): backend menyajikan frontend,
  data di `~/.ai-creative-ecosystem`, skrip build Windows/macOS/Linux,
  workflow rilis CI tiga OS, panduan `docs/INSTALLER.md`. Binary Linux
  terverifikasi jalan (health, frontend, 92 tools).
- Generator musik lokal di Media Lab: backing track WAV (pop/lo-fi/
  sinematik/enerjik) disintesis prosedural dari aturan teori musik —
  progresi akor, bass, arpeggio, melodi pentatonik ber-seed, drum —
  100% di perangkat, tanpa unduhan/biaya, dilabeli jujur bukan model AI.
  Seed yang sama menghasilkan trek yang sama.

## [0.3.0] - 2026-12-17

### Added
- Prioritas Sky dari checklist 106 item dicatat di `docs/PRIORITAS_SKY.md`
  (94 dikerjakan, 12 dilewati).
- Instruksi 87 skill diperdalam: fokus studio, quality checklist, dan
  anti-patterns (5 tool yang dilewati Sky tidak diubah).
- Prioritas Sky dari checklist 106 item dicatat di `docs/PRIORITAS_SKY.md`
  (94 dikerjakan, 12 dilewati).
- Instruksi 87 skill diperdalam: fokus studio, quality checklist, dan
  anti-patterns (5 tool yang dilewati Sky tidak diubah).
- Utilitas cepat lokal di Dashboard: analisis kata/keterbacaan/estimasi
  durasi bicara, pembuat URL UTM affiliate, dan disclosure affiliate siap salin.
- Pengerasan keamanan: field kode bersarang di manifest skill ditolak,
  batas ukuran input/proyek/PDF, header CSP, tes regresi keamanan.
- 5 template proyek siap pakai (skrip, review affiliate jujur, kalender
  konten, lirik, brand brief).
- Uji kecepatan model lokal di Model Manager (kata/detik nyata).
- `docs/PANDUAN_PENGGUNA.md`: panduan pemula Bahasa Indonesia.
- Halaman Dokumentasi di aplikasi diperbarui sesuai status phase nyata.
- Riwayat versi instruksi skill: setiap edit mengarsipkan versi lama,
  bisa dipulihkan dari Skill Marketplace.
- `docs/MODEL_EVALUATION.md`: keputusan jujur stem separation, generasi
  media, diarization, dan upscaler (beban, lisensi, syarat klaim AI).
- Tag proyek untuk pengelompokan (edit, filter, pencarian) dengan migrasi
  database aditif untuk instalasi lama.
- `scripts/smoke_test.py`: uji end-to-end terhadap backend berjalan.
- Mode workflow manual: setujui/edit output tiap langkah sebelum lanjut,
  dengan opsi ulangi langkah atau berhenti.
- Pencarian proyek dan riwayat eksekusi.
- Peluncur satu klik `mulai.bat` (Windows) dan `mulai.sh` (macOS/Linux):
  menyiapkan backend/frontend sekali, lalu membuka aplikasi di browser.
- Editor instruksi skill di Skill Marketplace (manifest & izin tetap,
  skill tetap deklaratif dan tervalidasi).

## [0.2.0] - 2026-12-17

### Added
- Smart crop vertikal mengikuti wajah (OpenCV Haar, opsional) dengan fallback
  tengah frame yang dilaporkan.
- Label pembicara dari estimasi pitch (heuristik jujur, bukan diarization AI).
- Pemisahan vokal/instrumental stereo klasik mid/side (dilabeli bukan AI stem).
- Ekspor proyek ke DOCX dan PDF dengan struktur Markdown.
- 5 template workflow multi-agent siap pakai di Agent Center.
- OCR gambar lokal (RapidOCR/ONNX, opsional) untuk screenshot/dokumen scan.
- Autosave editor proyek (debounce 1,5 detik) dengan indikator status simpan.
- BPM analyzer lokal (autokorelasi onset, tanpa dependency baru; terverifikasi
  119,4 BPM pada click track 120 BPM).
- Caption burn-in: bakar subtitle SRT ke video via libass/FFmpeg.
- PDF Assistant lokal: ekstrak teks per halaman (pypdf) + ringkasan ekstraktif;
  PDF scan tanpa teks tertanam dilaporkan jujur.
- Perbesar gambar 2×/4× Lanczos (dilabeli bukan AI super-resolution).
- Hapus latar gambar lokal (rembg/U2Net, opsional) → PNG transparan.
- Workflow mode paralel (semua agent dari brief yang sama) + retry terbatas
  untuk kegagalan transien.
- Transkripsi & subtitle lokal via faster-whisper (opsional,
  `requirements-media.txt`): output JSON/SRT/VTT/teks/timing kata-per-kata,
  model `ACE_WHISPER_MODEL` (default `base`), audio tidak meninggalkan perangkat.
- Analisis media lokal: deteksi segmen hening dan pergantian adegan (FFmpeg),
  fondasi keputusan auto-clipping.
- Operasi Media Lab baru: hapus jeda hening audio.
- Auto-clipper lokal: usulan klip 15–60 detik dari transkrip + analisis
  hening/adegan dengan skor rule-based transparan beserta alasannya
  (bukan prediksi viral AI), judul ekstraktif dari baris pembuka, unduh
  klip vertikal 9:16/1:1/16:9/asli + subtitle .srt per klip
  (`POST /api/media/clip-suggestions`, `POST /api/media/clip`).


### Direncanakan

- Phase 2 — Pendalaman Skill Engine: versioning matang, chaining
  deklaratif, editor skill di UI.
- Phase 3 — AI Model Engine: Model Manager penuh dan rekomendasi
  berdasarkan hardware.
- Phase 4 — Pendalaman tools per studio, termasuk fitur media berat
  setelah dependensi dan lisensinya diverifikasi.
- Phase 5 — Agent Orchestration: Workflow Builder visual, eksekusi
  paralel, antrean, retry, persetujuan manual.
- Phase 6 — Project Management: autosave, template, ekspor PDF/DOCX.
- Phase 7 — Skill Marketplace komunitas dengan proses review keamanan.
- Phase 8 — Pengujian dan optimasi menyeluruh.
- Phase 9 — Rilis: dokumentasi lengkap, installer, deployment Mode B
  resmi.

### Belum Tersedia (Penandaan Jujur)

Fitur berikut **belum tersedia** dan tidak boleh diklaim berfungsi sebelum
phase-nya selesai: AI stem separation (yang ada baru pemisahan stereo
klasik), generasi audio/gambar dengan model, diarization neural (yang ada
baru estimasi pitch), AI image upscaler (yang ada baru Lanczos),
marketplace publik, autentikasi multi-pengguna, dan installer resmi.
Detail ada di `docs/PLANNING.md`.

## [0.1.0] - 2026-12-17

Rilis fondasi **Phase 1 — Foundation**. Versi `0.x` berarti API dan format
skill masih dapat berubah; perubahan yang merusak dicatat di sini.

### Ditambahkan

- **Arsitektur & perencanaan**: dokumen perencanaan lengkap
  (`docs/PLANNING.md`), arsitektur teknis (`docs/ARCHITECTURE.md`), dan
  kebijakan keamanan & privasi (`docs/SECURITY.md`), termasuk roadmap
  9 phase, analisis kelayakan Rp0, tier hardware, dan strategi zero-cost.
- **Backend**: Python 3.11+ dengan FastAPI, Pydantic, dan Uvicorn;
  database SQLite via stdlib `sqlite3` (PostgreSQL sebagai opsi deployment
  nanti).
- **Skill Engine dasar**: discovery dan registrasi skill deklaratif
  (`skills/<skill-id>/skill.yaml` + `SKILL.md`), validasi metadata/schema/
  permission, enable/disable, serta import/export paket skill dengan
  validasi keamanan. Skill tidak menjalankan kode arbitrer.
- **92 skill khusus** untuk 6 studio: Content Creator (16), Clipper (15),
  Affiliate (15), Music (16), Design (18), dan Writing & Productivity
  (12). Setiap tool memiliki instruksi, schema, dan permission tersendiri.
- **Model Layer**: Ollama lokal (`http://localhost:11434`) sebagai provider
  utama; provider OpenAI-compatible opsional via environment variable
  server-side; tanpa API berbayar wajib.
- **Fallback yang jujur**: bila tidak ada model tersedia, eksekusi skill
  mengembalikan error yang jelas beserta prompt yang sudah dirender —
  bukan hasil palsu.
- **Utilitas rule-based lokal** (mis. palet warna, ekstraksi kata kunci
  hashtag, progresi akor) yang dilabeli rule-based, bukan AI.
- **Frontend**: React + TypeScript + Vite, design-system CSS berbasis
  variabel, state routing internal tanpa react-router, navigasi 16 area,
  dark/light mode, dan pencarian global tools.
- **Proyek & riwayat dasar**: penyimpanan proyek dan riwayat eksekusi di
  SQLite lokal, ekspor hasil teks (TXT/Markdown/JSON/CSV).
- **Probe media**: pembacaan metadata berkas media melalui ffprobe.
  Pemrosesan media berat adalah phase berikutnya.
- **Workflow sekuensial dasar**: perangkaian beberapa skill secara
  berurutan dengan riwayat eksekusi.
- **Governance open-source**: lisensi MIT untuk kode proyek
  (`LICENSE`), panduan kontribusi (`CONTRIBUTING.md`), kode etik adaptasi
  Contributor Covenant (`CODE_OF_CONDUCT.md`), template issue (bug report,
  feature request, skill proposal), template pull request, dan CI GitHub
  Actions (pytest backend + build frontend).

### Catatan

- Mode A (Local) adalah mode utama dan satu-satunya yang menjamin privasi
  penuh serta biaya Rp0. Mode B (frontend statis di hosting gratis +
  backend lokal/self-hosted) belum didukung resmi; hosting gratis tidak
  menjalankan model berat dan batas free tier penyedia berlaku serta dapat
  berubah. Proyek ini tidak menjanjikan gratis tanpa batas atas nama
  penyedia mana pun.
- Lisensi MIT berlaku untuk kode proyek ini. Model, library, dan aset
  pihak ketiga mengikuti lisensinya masing-masing dan wajib diperiksa
  sebelum digunakan, terutama untuk penggunaan komersial.
