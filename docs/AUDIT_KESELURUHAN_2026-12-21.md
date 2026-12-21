# Audit Keseluruhan AI Creative Ecosystem — 21 Desember 2026

Audit dilakukan atas arahan Sky sebelum memilih peserta validasi atau
pekerjaan berikutnya. Audit bersifat terutama read-only: tidak ada
fitur ditambah, tidak ada unggahan/deploy, tidak ada orang luar yang
dihubungi, dan tidak ada akun layanan, domain, provider, biaya, atau
kunci Sky yang dipakai.

Keadaan yang diaudit:

- **Live:** v5.59.0. Commit `main` GitHub yang terbaca saat audit
  adalah `1525e5b`, sama dengan commit unggahan v5.59.0 yang tercatat.
  Alamat web merespons dan menampilkan aplikasi/PWA; fungsi AI dan
  media penuh tetap membutuhkan mesin aplikasi lokal.
- **Lokal:** v5.61.0, commit `c4a0169`, working tree bersih sebelum
  laporan ini dibuat. v5.60.0 dan v5.61.0 belum diunggah sesuai
  keputusan Sky.
- **Layanan publik tinggal pakai:** belum live. Fondasi kode edisi
  publik ada, tetapi server publik, AI terpusat, domain, provider,
  database produksi, storage, email, worker media, dan operasional
  publik belum dipasang.

> **Status perbaikan 2026-12-21 (v5.62.0 lokal, belum live)** ditambahkan
> di akhir dokumen ini. Temuan asli di bawah tidak dihapus/diubah;
> bagian penutup menandai mana yang ditutup, dikurangi, atau masih
> terbuka. Skor kesiapan audit tidak dinaikkan tanpa bukti baru.

## Ringkasan eksekutif

AI Creative Ecosystem adalah **produk lokal yang nyata, luas, dan
relatif jujur**, tetapi belum merupakan produk yang terbukti
dibutuhkan pengguna luar dan belum merupakan aplikasi publik tinggal
pakai.

Kekuatan terbesarnya adalah kejujuran batas: katalog dihitung nyata,
tool tanpa model tidak mengarang hasil, utilitas aturan tetap
dilabeli bukan AI, media publik yang belum tersedia tidak diberi
tombol palsu, dan fondasi publik dibuat fail-closed.

Kelemahan terbesarnya bukan kekurangan tool. Ada tiga masalah yang
lebih mendasar:

1. **Belum ada bukti manusia** untuk Paket Konten Produk maupun
   Video & Clipper. Dua hipotesis wedge berjalan bersamaan sebelum
   salah satunya diuji ke pengguna nyata.
2. **Suite E2E penuh merah.** Backend lulus 161/161, tetapi dari
   sekitar 106 E2E yang sempat berjalan, 84 lulus dan 22 gagal;
   rerun serial membuktikan 5 dari 6 sampel kegagalan bersifat
   deterministik. Suite penuh terakhir hijau pada v5.52.0 dan CI
   tidak menjalankan E2E.
3. **Keamanan lokal bersama dan beta publik belum cukup.** Pengguna
   lokal non-admin berpotensi mengakses tindakan global, backend
   lokal belum punya pertahanan CSRF/DNS rebinding yang memadai,
   pendaftaran publik belum benar-benar tertutup, sesi/data browser
   belum terikat akun, dan batas resource/biaya nyata belum keras.

Kesimpulan keputusan: **bekukan fitur baru dan unggahan v5.60.0/
v5.61.0; perbaiki jaring regresi dan risiko keamanan yang dapat
mencemari validasi; lalu uji manusia.** Fondasi publik lanjutan dan
monetisasi sebaiknya menunggu bukti problem–solution.

## Skor kesiapan

Skor adalah penilaian audit berdasarkan bukti di bawah, bukan
sertifikasi dan bukan persentase penyelesaian seluruh visi.

| Bidang | Skor | Dasar |
|---|---:|---|
| Edisi lokal satu pengguna tepercaya | **72/100** | Fungsi luas dan backend kuat; dibatasi E2E merah, performa video, bundle, dan jalur pasang Windows. |
| Problem–solution | **30/100** | Hipotesis dan kit validasi baik, tetapi nol peserta luar, nol posting nyata, nol pemakaian ulang, nol bukti bayar. |
| UX/UI | **70/100** | Pastel Kaca koheren dan terarah hasil; CTA ganda, form Clipper di bawah layar pertama, blur/kontras perangkat nyata belum teruji. |
| Bahasa pengguna | **80/100** | Pemahaman tulisan santai/typo/samar id/en matang dan teruji; belum ada korpus pengguna nyata. |
| Fungsi backend | **90/100** | 161/161 tes backend lulus, termasuk sapuan tool/media dan fondasi publik. |
| Jaring regresi frontend | **55/100** | 126 E2E tersedia, tetapi run penuh merah dan tidak dijaga CI. |
| Keamanan lokal satu pengguna | **65/100** | Banyak pagar baik; CSRF/DNS rebinding, kunci plaintext, parser, dan resource limit membatasi. |
| Keamanan lokal bersama/LAN | **30/100** | Otorisasi global dan isolasi antar-akun lokal belum cukup. |
| Beta tertutup publik | **45/100** | Fail-closed, owner isolation, dan gateway ada; abuse, sesi, privasi, observability, dan operasional belum siap. |
| Publik umum tinggal pakai | **30/100** | Katalog jujur 73/97 dan fondasi ada; layanan dan infrastruktur publik belum ada. |
| Biaya/monetisasi | **25/100** | Kuota unit dan rumus ada; harga vendor, biaya satuan nyata, simulator, dan harga paket belum ada. |
| Kode/dokumentasi/operasional | **62/100** | Tes dan dokumentasi banyak; file raksasa, dokumen basi/bertentangan, reproduksibilitas dan CI belum keras. |

## Bukti pemeriksaan

### Status dan katalog

- Repo lokal bersih di `c4a0169` v5.61.0 sebelum laporan ini.
- GitHub `main` terbaca di `1525e5b`, commit unggahan v5.59.0.
  Deskripsi repo masih menyebut 92 tools/92 AI Skills, padahal
  katalog kini 97/97. README pada commit live juga masih menulis
  v5.59.0 “lokal, belum live”, sehingga dokumen live tertinggal dari
  keadaan unggahan sebenarnya.
- `shared/tools.json` terverifikasi berisi **97 tool**:
  66 LLM + 7 lokal/browser + 24 media, dalam 6 studio. Ada 97
  `skill_id` unik dan 97 folder skill.
- Katalog publik **73 siap + 24 media belum tersedia** cocok dengan
  hitungan 66 + 7 dan 24.
- Media Lab: **56 operasi konversi** terverifikasi dari kode
  (40 `OPERATIONS` + 16 `IMAGE_OPS`). Klaim 87 operasi lokal belum
  seluruhnya terinventarisasi satu per satu; dokumen kesiapan publik
  mengakui batas ini, tetapi README/STATUS masih memakai angka 87
  sebagai judul utama.
- Tidak ditemukan tombol palsu dalam pencarian frontend. Video
  generatif, media publik, dan transkrip kosong dinyatakan belum
  tersedia/tidak dikarang.
- Label “bukan AI” muncul sistematis. Namun nama beberapa tool masih
  melebih-lebihkan, misalnya tiga tool aturan tetap berawalan “AI”
  dan “Viral Moment Detector”, walaupun label penjelasnya jujur.

### Tes dan build

- Type-check frontend lulus.
- Build produksi lulus dalam 3,62 detik; JS 955,98 kB
  (gzip 269,44 kB), CSS 85,97 kB (gzip 16,99 kB), dengan
  peringatan chunk >500 kB.
- **Backend penuh: 161 passed, 0 failed, 0 skipped** dalam
  440,73 detik.
- **E2E penuh tidak hijau dan tidak selesai:** sekitar 106 dari 126
  tes sempat berjalan sebelum layanan audit restart; teramati
  **84 lulus dan 22 gagal**. Dua puluh tes terakhir tidak selesai
  dalam run tersebut.
- Rerun serial enam tes gagal: **1 lulus, 5 gagal**. Ini membuktikan
  sebagian besar kegagalan deterministik, bukan hanya kontensi CPU.
- Penyebab terkonfirmasi sebagian adalah navigasi v5.57 yang
  menyembunyikan Workflow/Riwayat dan halaman lain di grup tertutup,
  sementara tes lama mencari tombolnya langsung. Kasus lain mencari
  placeholder/teks seri yang tidak lagi tampil. Belum dipilah apakah
  setiap kasus murni tes usang atau regresi UX nyata.
- CI hanya menjalankan pytest dan build frontend, tidak E2E.
- 26 tes media memakai pola return bila FFmpeg tidak ada sehingga
  tercatat passed, bukan skipped, di mesin tanpa FFmpeg.
- Sapuan 56 operasi media terutama memeriksa status dan ukuran file;
  validitas decode, dimensi, durasi, dan codec belum diperiksa
  menyeluruh.
- Clipper URL teruji kuat pada pagar keamanan, tetapi E2E memock API
  dan tes job memock probe/transkripsi/render. Bukti file nyata
  terutama berasal dari uji kering manual v5.61.0.

## Temuan terprioritas

### Kritis

#### K1. Problem–solution belum mempunyai bukti manusia

Paket Konten Produk dan Video & Clipper sama-sama baru hipotesis.
OpenSpec Paket masih membuka wawancara, uji tugas, dan keputusan
pivot. OpenSpec Video/Clipper masih membuka validasi permintaan dan
pemakaian nyata.

Paket adalah wedge terkuat saat ini karena pengguna pertamanya
jelas, pekerjaannya berulang, dan diferensiasinya—klaim tertelusur ke
fakta, disclosure, dan bahasa input awam—sulit ditiru chatbot umum.
Buat Video dapat menjadi langkah lanjutan untuk kohort yang sama.
Clipper mempunyai pengguna, bahan, dan risiko ekspektasi URL yang
berbeda.

Menambah fitur sebelum kontak manusia akan memperbesar risiko
“solusi mencari masalah”, walaupun fiturnya nyata.

#### K2. Suite E2E penuh merah sejak perubahan UI besar

Backend hijau tidak cukup untuk menyatakan tidak ada regresi.
Perubahan navigasi dan halaman v5.57–v5.61 merusak belasan tes lama
tanpa terdeteksi karena hanya subset relevan yang dijalankan dan CI
tidak menjalankan E2E.

Sebelum unggahan batch berikutnya, 22 kegagalan harus dipilah menjadi
tes usang versus regresi UX nyata, suite dibuat hijau penuh, lalu
dijadikan gerbang unggah/CI.

#### K3. Otorisasi lokal bersama belum aman

Mode publik menutup route berbahaya, tetapi pada edisi lokal dengan
akun aktif, pemeriksaan admin yang ditemukan terutama hanya untuk
provider eksternal. Backup/restore database, ubah/impor skill global,
system/readiness/models/benchmark, dan data antar-akun lokal belum
terisolasi cukup.

Dampaknya, pengguna lokal non-admin berpotensi mengunduh atau
memulihkan seluruh database, mengubah skill global, dan membaca atau
mengubah data pengguna lain. Mode lokal multi-akun belum boleh
dipasarkan aman untuk tim, kelas, kantor, LAN, atau self-host
bersama.

#### K4. CSRF dan DNS rebinding backend lokal belum ditutup

CORS tidak mencegah request jahat terkirim ke localhost. Audit kode
tidak menemukan CSRF token, pemeriksaan Origin/Referer/Sec-Fetch-Site,
atau validasi Host yang memadai. Auth lokal juga mati sampai akun
pertama dibuat.

Ada hipotesis kuat—belum dibuktikan dinamis dalam audit read-only—
bahwa situs jahat dapat memicu mutasi lokal dan mungkin mengarahkan
tes provider memakai kunci tersimpan ke base URL lain. Risiko ini
wajib diuji dan ditutup sebelum promosi pemakaian lokal luas.
Docker juga mempublikasikan port ke semua interface host secara
default.

#### K5. Layanan publik tinggal pakai belum ada

Belum ada PostgreSQL, object storage, email magic link/pemulihan,
cookie sesi aman, hapus akun/data, rate limit persisten, worker media,
observability, backup terjadwal/restore teruji, domain, provider
terpusat, pagu biaya, atau deployment backend publik.

Fondasi yang ada memang fail-closed dan katalognya jujur, tetapi
target Sky—pengguna tidak memasang Ollama, zip, mesin lokal, atau
kunci API—belum terpenuhi oleh layanan yang dapat dibuka orang lain.

### Tinggi

#### T1. Beta publik belum benar-benar tertutup dan belum tahan abuse

Pendaftaran publik terbuka tanpa undangan/allowlist, verifikasi email,
pertahanan akun massal, atau rate limit khusus register/login/AI.
Rate limit hanya 240 request API/menit/IP dalam memori proses.
Setiap akun baru memperoleh kuota sendiri sehingga akun massal dapat
menghabiskan anggaran global dan membuat pengguna sah kehabisan
jatah.

Token sesi bearer berlaku 30 hari di `localStorage`, belum ada UI
logout yang ditemukan, rotasi sesi, daftar perangkat, atau cabut
semua sesi. Data browser seperti Konteksku, chat, dokumen opt-in,
riwayat render, preset, favorit, dan pola belajar belum terikat akun,
sehingga pengguna berikutnya pada browser yang sama dapat melihat
atau ikut mengirim data pengguna sebelumnya.

#### T2. Ekspektasi URL Clipper dan waktu proses dapat menggagalkan validasi

Clipper hanya menerima tautan file langsung MP4/WebM/MOV/M4V.
Tautan halaman YouTube/TikTok/Instagram ditolak secara jujur karena
hak/platform, tetapi pengguna awam kemungkinan besar pertama kali
menempel tautan platform. Sampai tes ekspektasi URL dijalankan, ini
risiko produk terbesar wedge Clipper.

Uji kering contoh JFK menghasilkan lima kandidat, tetapi pilihan
teratas belum cukup tajam dan momen paling ikonik terlewat. Analisis
sekitar 236 detik dan render caption sekitar 233 detik di CPU audit.
UI belum menunjukkan progres tahap yang cukup, sehingga peserta uji
dapat mengira aplikasi macet. Progres tahap adalah prasyarat
pengukuran validasi yang bersih.

#### T3. Buat Video belum membuktikan nilai di atas editor yang sudah dikenal

Renderer sendiri berhasil membuat video produk fiktif 26,28 detik
dalam render 51,01 detik. Namun hasil berisiko terasa slideshow teks:
judul, teks gambar, dan caption mengulang pesan; tanpa suara manusia
hanya musik dan caption; alur fakta produk → paket → video belum satu
konteks.

Ini belum berarti Buat Video tidak berguna. Artinya nilai tambahnya
harus dibuktikan ke pengguna yang sama dengan Paket Konten Produk,
bukan diasumsikan dari kelengkapan tool.

#### T4. Batas resource, penyimpanan, workflow, dan biaya nyata belum keras

Beberapa input publik belum dibatasi schema/body secara memadai;
proyek, workflow, jadwal, produk, paket, dan riwayat belum mempunyai
kuota jumlah/ukuran per pengguna dan pagination menyeluruh. Workflow
paralel/retry/jadwal belum dibatasi cukup dan scheduler masih
in-process.

Gateway adalah pemutus anggaran perkiraan, bukan pengendalian biaya
nyata: unit dihitung dari karakter, usage dan harga aktual provider
belum dibaca, belum ada budget uang harian/bulanan, batas konkurensi,
idempotency, circuit breaker, atau expiry reservasi. Panggilan gagal
tidak memotong kuota dan dapat menjadi jalur abuse biaya.

#### T5. Privasi, hak data, moderasi, dan klaim edisi publik belum siap

Belum ada kebijakan privasi/syarat publik lengkap, daftar
subprosesor, retensi, ekspor seluruh data per pengguna, hapus akun,
pemulihan akun, laporan penyalahgunaan/takedown, moderasi/banding,
dukungan, dan halaman status.

Sebagian teks UI belum sadar edisi. Contohnya halaman Proyek dan
Panduan masih dapat menyatakan data tersimpan di perangkat/tidak
dikirim ke internet atau semuanya berjalan lokal, padahal edisi
publik menyimpan proyek di server dan mengirim brief ke provider
terpusat. Ini risiko kepercayaan dan privasi.

#### T6. Media, DocQA, dan URL Clipper belum aman dibuka publik

Mode publik saat ini menutup media dan DocQA, jadi ini bukan
eksploitasi publik saat ini. Namun parser media/dokumen belum
disandbox, upload dibaca ke memori sebelum batas diperiksa di
beberapa jalur, batas durasi/resolusi/fps/bitrate/output/CPU/memori
belum menyeluruh, FFmpeg belum diberi protocol whitelist dan batas
resource, dan file orphan belum mempunyai sweeper umum.

URL Clipper mempunyai pertahanan SSRF yang relatif kuat, tetapi
belum ada kuota job/disk/bandwidth per pengguna, sweeper terjadwal,
penolakan downgrade HTTPS ke HTTP, catatan versi persetujuan hak,
atau proses takedown. Konfirmasi hak pakai bukan bukti hak cipta.

#### T7. Dokumen status dan prinsip saling bertentangan

Contoh yang ditemukan:

- Deskripsi GitHub masih 92 tools/92 skills.
- README commit live masih menyebut v5.59.0 lokal/belum live.
- STATUS dan CHANGELOG masih menyebut beberapa versi yang sudah
  live sebagai lokal/belum live pada judul bagiannya.
- `docs/SECURITY.md` masih menyatakan kunci hanya dari environment,
  auth sebagai fase berikutnya, dan versi didukung `0.x`.
- `docs/PRINSIP_PRODUK.md` dan pembuka README masih menekankan
  lokal-first/Rp0/file tidak meninggalkan perangkat tanpa membedakan
  edisi publik terpusat yang menjadi target final Sky.
- `GOAL.md` masih berhenti pada status v0.1.0/92 tools.
- Klaim Media Lab 87 belum selaras dengan 56 operasi terinventarisasi.
- Tag git berhenti di v5.52.0.

Dokumen adalah sumber jawaban “mana yang live dan apa batasnya”;
pertentangan ini dapat menyesatkan Sky, operator, peserta validasi,
dan kontributor.

#### T8. Performa awal dan video belum layak janji publik

Bundle satu chunk JS sekitar 956 kB/gzip 269 kB tanpa
code-splitting. Semua halaman dan katalog dibayar di muka walaupun
pengguna hanya membuka Paket Konten Produk. Pastel Kaca memakai
blur besar di atas live wallpaper; performa HP kelas rendah dan
kontras semua posisi wallpaper belum teruji.

Analisis/render video sinkron di request dan satu worker dapat
memblokir server. Worker media antrean tahan restart, progres,
batal, retry, sandbox, dan batas resource belum ada.

### Sedang

- Beranda mempunyai dua CTA hitam yang bersaing untuk tujuan Paket
  yang sama, badge “97 tools · gratis & lokal” yang tidak berlaku
  untuk edisi publik, dan statistik model lokal yang kurang bermakna
  bagi awam.
- Halaman Video & Clipper menaruh kartu Buat Video dan video
  generatif belum tersedia sebelum form URL; di HP form tidak terlihat
  pada layar pertama.
- Aksesibilitas dasar ada, tetapi hanya satu `aria-live` ditemukan
  untuk aplikasi penuh proses asinkron. Dropdown pencarian, kartu
  hook, status render/analisis, dan pembaca layar perlu audit khusus.
- Prompt injection fence pada skill/chat/Paket belum selalu
  di-escape. Model tidak mempunyai action langsung, tetapi dapat
  mengabaikan instruksi, mengarang klaim, menghilangkan disclosure,
  atau membocorkan instruksi.
- Pemeriksaan klaim affiliate dapat dilewati angka tertulis kata,
  sinonim manfaat, klaim tersirat, dan hook yang belum diperiksa.
  Disclosure dapat dikosongkan dan paket dapat ditandai siap/posting
  walaupun ada temuan kritis.
- Backup lokal tidak terenkripsi; restore belum membatasi hasil
  dekompresi dan validasi schema/integritas secara menyeluruh.
  Kunci provider lokal plaintext dan dapat dipakai ulang ke tujuan
  baru tanpa konfirmasi eksplisit.
- Frontend statis belum mempunyai CSP/header keamanan menyeluruh;
  guard publik berbasis denylist route rapuh terhadap route baru;
  dokumentasi OpenAPI publik perlu dianggap terbuka sampai dibuktikan
  sebaliknya.
- File raksasa dan utang teknis: `App.tsx` sekitar 3.859 baris,
  `guided.tsx` 2.844, `awam.ts` 2.364, `styles.css` 2.224,
  `main.py` 3.155 baris dengan sekitar 104 route, dan E2E utama
  sekitar 185 kB.
- PWA memakai nama cache tetap dan precache shell terbatas;
  pengguna offline lama dapat terjebak tampilan lama.
- Installer Windows masih jalur dev: membutuhkan Python/Node,
  menjalankan Vite dev server, menunggu backend dengan jeda tetap,
  dan belum menangani versi/port secara memadai. Binary belum
  ditandatangani.
- Docker belum siap publik: root, satu worker, body nginx 210 MB,
  tanpa healthcheck/TLS/secret management yang memadai.
- Reproduksibilitas lemah: beberapa workflow memakai `npm install`
  bukan `npm ci`; Python tidak mempunyai lockfile/hash dan batas
  atas dependency tidak memadai.
- Lisensi kode proyek MIT, tetapi inventaris lisensi Python/model/
  FFmpeg build/provider/hosting dan NOTICE distribusi belum lengkap.
  Seluruh aplikasi/output belum boleh diklaim bebas komersial.

### Rendah

- Katalog `shared/tools.json` masih berversi 1.0.0 sementara aplikasi
  v5.61.0.
- Nama studio/tool Indonesia masih banyak berbahasa Inggris walaupun
  deskripsi sudah dwibahasa.
- Dokumen audit lama mudah dibaca sebagai status kini dan perlu
  penanda arsip lebih tegas.
- Angka skill persona/metrik sukses belum mempunyai definisi hitung
  yang mudah diverifikasi ulang.
- README adalah dinding riwayat versi, bukan pintu masuk satu menit
  untuk pengguna/peserta baru.

## Hal yang sudah kuat

- Katalog 97 dan pembagian 66/7/24 nyata dan konsisten.
- Tidak ditemukan tombol palsu; keadaan belum tersedia dinyatakan
  jujur.
- Backend 161/161 lulus, termasuk tool tanpa model, mock
  Ollama/Gemini, media, DocQA, workflow/proyek/riwayat/auth/backup,
  fondasi publik, dan pagar URL Clipper.
- Mode publik fail-closed, pendaftar pertama bukan admin, username
  operator dilindungi, owner isolation data inti, route berbahaya
  ditutup, dan katalog publik tidak menawarkan media belum siap.
- AI gateway melakukan reservasi sebelum provider dipanggil dan buku
  besar tidak menyimpan prompt/output/kunci.
- Kunci provider lokal tidak masuk backup database dan tidak
  dikembalikan ke frontend; panel API terkunci saat mesin lokal mati.
- Skill deklaratif tanpa kode arbitrer dan permission allowlist.
- Paket Konten Produk memisahkan fakta/pengalaman/harga/tautan,
  melarang klaim karangan, mewajibkan disclosure, dan memberi jalur
  manual jujur tanpa model.
- DocQA mencari potongan secara lokal, menampilkan sumber, dan tidak
  mengirim potongan dokumen ke provider eksternal.
- Pertahanan SSRF URL Clipper relatif kuat: DNS global, koneksi ke
  IP tervalidasi, redirect divalidasi ulang, batas ukuran/durasi,
  konfirmasi hak, owner isolation, dan publik fail-closed.
- Bahasa pengguna sebagai pemahaman input adalah kekuatan produk:
  tulisan santai, singkatan, typo, campuran id/en, dan kalimat samar
  ditangani dengan aturan tetap berlabel bukan AI.
- Checklist yang dilewati Sky tidak dihidupkan diam-diam. Tidak ada
  AI stem/upscaler neural/generasi gambar/diarization neural/
  marketplace/ICS yang diselundupkan.
- Kit validasi Paket dan Video/Clipper berbasis perilaku masa lalu,
  mempunyai ambang keputusan dan aturan pivot yang jelas.

## Belum teruji

- Problem–solution fit, posting nyata, pemakaian ulang, retensi, dan
  kesediaan membayar untuk kedua wedge.
- Kualitas Paket dengan model yang kelak dipakai publik.
- Kualitas klip pada konten Indonesia nyata dan ekspektasi URL
  peserta pertama.
- Dua puluh E2E terakhir dalam run penuh audit ini.
- Model Ollama besar nyata dan Gemini asli dalam audit ini; kualitas
  output 66 tool LLM tidak dinilai satu per satu.
- Jalur pemula Windows bersih tanpa Python/Node/FFmpeg/Ollama.
- Akurasi transkripsi manusia asli, hapus latar foto asli, dan OCR
  dokumen nyata secara menyeluruh.
- CSRF/DNS rebinding secara dinamis, otorisasi non-admin lokal,
  akun massal, rate limit di belakang proxy, token dicuri, dan data
  browser antar-akun.
- Beban bersamaan, biaya provider nyata, timeout setelah generasi,
  crash saat reservasi gateway, dan workflow lintas proses.
- File media/PDF/DOCX/backup jahat dan resource exhaustion.
- Restore layanan publik, latihan insiden, rollback, dan migrasi DB.
- HP kelas rendah, jaringan lemah, kontras semua posisi wallpaper,
  browser selain Chromium, dan aksesibilitas pembaca layar penuh.
- Kerentanan serta lisensi dependency/model/provider/hosting terkini
  dari sumber resmi.

## Urutan kerja berikutnya yang direkomendasikan

### 1. Bekukan fitur dan unggahan

Jangan unggah v5.60.0/v5.61.0 dan jangan tambah tool/fitur besar
sebelum gerbang audit dan validasi manusia diputuskan. Audit ini
tidak mengubah kode produk.

### 2. Pulihkan jaring regresi

- Pilah 22 E2E gagal menjadi tes usang versus regresi UX nyata.
- Perbaiki sampai suite E2E penuh hijau.
- Jadikan E2E subset kritis gerbang CI/unggah dan suite penuh
  terjadwal atau gerbang batch.
- Bersihkan data/server E2E agar hasil dapat direproduksi.
- Ubah guard FFmpeg menjadi skip eksplisit dan perkuat asersi media.

### 3. Tutup risiko keamanan lokal

- Pemeriksaan admin untuk tindakan global lokal.
- Owner isolation lokal saat akun aktif.
- Validasi Host/Origin/Referer/Sec-Fetch-Site dan CSRF protection.
- Konfirmasi eksplisit sebelum kunci provider dikirim ke tujuan baru;
  HTTPS untuk provider non-loopback.
- Docker bind localhost secara default.
- Tes non-admin, CSRF origin jahat, dan DNS rebinding.

### 4. Samakan sumber kebenaran status

Perbarui deskripsi repo, README, STATUS, CHANGELOG, SECURITY,
PRINSIP_PRODUK, GOAL, dan klaim Media Lab agar membedakan live,
lokal, fondasi publik, dan target final. Ini pekerjaan dokumentasi,
bukan alasan bump versi aplikasi.

### 5. Perbaiki pencemar pengukuran validasi

Sebelum sesi manusia pertama, pertimbangkan perbaikan kecil:

- progres tahap analisis/render Clipper;
- satu CTA utama Beranda;
- form URL Clipper naik ke layar pertama;
- teks publik sadar edisi.

Perubahan ini harus menunggu arahan Sky setelah audit, karena audit
ini sendiri tidak menambah fitur.

### 6. Jalankan validasi manusia satu kohort utama

Rekrut affiliate/penjual kecil untuk Paket Konten Produk. Dalam sesi
yang sama, sisipkan pertanyaan perilaku video/clipper dan tes
ekspektasi URL untuk menguji keyakinan Sky tanpa membangun fitur
baru.

Ukur penyelesaian tanpa bantuan, waktu, edit, posting ≤48 jam,
pemakaian ulang ≤14 hari, klaim karangan, dan jenis URL pertama yang
ditempel peserta. Jangan menyimpulkan kesediaan membayar dari kata
“mungkin mau”.

### 7. Putuskan wedge dari bukti

- Bila Paket lulus ambang, perdalam alur Paket → Buat Video satu
  konteks sebelum katalog lain.
- Bila peserta terutama menempel tautan platform dan batal, ubah
  janji Clipper menjadi unggah file/URL file langsung sebagai pintu
  utama; jangan scraping platform.
- Bila kedua wedge gagal ambang, pivot berdasarkan perilaku nyata,
  bukan menambah tool.

### 8. Baru bangun beta publik yang benar-benar tertutup

Setelah bukti awal:

- undangan/allowlist, anti-abuse, verifikasi/pemulihan akun;
- cookie sesi aman, data browser per akun, hapus/ekspor data;
- batas body/storage/workflow dan pagination;
- usage/biaya provider nyata, budget uang, konkurensi, idempotency;
- privasi/syarat/subprosesor/retensi/moderasi/takedown;
- PostgreSQL, object storage, observability, backup/restore teruji;
- simulator biaya dan keputusan pagu/provider/domain oleh Sky.

### 9. Worker media dan publik umum terakhir

Buka media/DocQA/Clipper publik hanya setelah worker antrean,
sandbox, kuota resource, progres/batal/retry, sweeper, dan takedown
siap. Freemium/monetisasi hanya setelah retensi dan biaya satuan
terbukti.

## Keputusan yang tetap membutuhkan Sky

1. Peserta pertama dan izin menghubungi orang/komunitas tertentu.
2. Apakah perbaikan E2E/keamanan/dokumen dikerjakan sebelum sesi
   manusia pertama.
3. Kapan v5.60.0/v5.61.0 boleh diunggah.
4. Pagu biaya uji, pemilik akun layanan/domain/provider, dan model
   pembiayaan setelah validasi.
5. Cara masuk publik, retensi data, dan apakah potongan
   Tanya Dokumenku kelak boleh memakai AI terpusat.

## Kesimpulan

Proyek ini tidak kekurangan kemampuan. Ia kekurangan **bukti
permintaan, jaring regresi frontend yang hijau, keamanan lokal
bersama, dan infrastruktur layanan publik**.

Urutan paling bernilai sekarang adalah:

**perbaiki E2E + keamanan lokal + kebenaran status → validasi manusia
Paket dengan tes ekspektasi clipper → putuskan wedge → beta tertutup
yang benar-benar aman → worker media → publik umum/freemium.**

## Status perbaikan 2026-12-21 — v5.62.0 lokal (belum live)

Bagian ini ditambahkan setelah audit, saat perbaikan dikerjakan secara
lokal sebagai v5.62.0 (belum diunggah/deploy; live tetap v5.59.0).
Temuan asli di atas dipertahankan apa adanya. Verifikasi v5.62.0 lokal: backend penuh 169 passed; E2E penuh 131 passed;
subset kritis terintegrasi 25 passed; build bersih (peringatan chunk lama);
HP 360px overflow 0. Tidak ada
klaim siap publik; skor kesiapan tidak diubah tanpa bukti baru.

### Ditutup / dikerjakan di v5.62.0 lokal

- **K2 (E2E merah)** — dipulihkan: akar masalah helper navigasi rapuh,
  11 tes usang, dan server/data E2E dipakai ulang; label "Buat video
  pendek" dibedakan, state grup navigasi dan jalur cepat Tanya
  Dokumenku diperbaiki. Gerbang CI lokal disiapkan, tetapi workflow
  belum diunggah sehingga CI GitHub belum menjalankannya — gerbang
  unggah baru nyata setelah workflow ikut terunggah dan terbukti jalan.
- **K3 (otorisasi lokal bersama)** — tindakan global khusus admin,
  isolasi pemilik saat akun aktif, registrasi lokal tertutup setelah
  akun pertama kecuali `ACE_ALLOW_LOCAL_REGISTRATION`, data lama tanpa
  pemilik (`owner NULL`) dialihkan ke admin pertama, info
  provider/sistem diredaksi untuk non-admin.
- **K4 (CSRF/DNS rebinding)** — pemeriksaan Host/Origin/CSRF,
  konfirmasi eksplisit sebelum kunci provider tersimpan dipakai ulang
  ke tujuan baru, HTTPS wajib provider non-loopback, Docker terikat
  localhost.
- **T7 (dokumen bertentangan)** — README, STATUS, CHANGELOG, SECURITY,
  PRINSIP_PRODUK, dan GOAL disamakan: live v5.59.0 vs lokal
  v5.60.0–v5.62.0, 97 = 66 + 7 + 24, Media Lab 56 operasi konversi
  terverifikasi (klaim lama 87 dikoreksi), edisi lokal vs fondasi
  publik vs target final dibedakan. Deskripsi GitHub eksternal dan tag
  git **tidak** diubah dalam fase ini (butuh unggahan/keputusan Sky).
- **Pencemar validasi (sebagian T2/T5 + temuan Sedang)** — progres
  tahap analisis Clipper + waktu berjalan render, form URL Clipper di layar pertama,
  satu CTA utama Beranda, teks sadar edisi.

### Dikurangi, belum tuntas

- Keamanan lokal bersama membaik tetapi **belum sertifikasi**: kunci
  provider Pengaturan tetap plaintext di folder data lokal, parser
  media/dokumen belum disandbox, batas resource belum menyeluruh.
- T2/T3: progres dan form membantu pengukuran, tetapi ekspektasi URL
  platform, kecepatan analisis/render CPU, dan nilai Buat Video di
  atas editor dikenal belum terbukti ke manusia.

### Masih terbuka

- **K1 bukti manusia** — nol peserta luar, nol posting nyata, nol
  pemakaian ulang, nol bukti bayar. Problem–solution belum terbukti.
- **K5/T1 beta dan layanan publik** — belum live dan belum benar-benar
  tertutup/tahan abuse; PostgreSQL, object storage, email, cookie
  sesi aman, hapus akun, rate limit persisten, observability, domain,
  provider, dan pagu biaya belum ada.
- **T6 worker media publik** — media/DocQA/Clipper publik tetap
  tertutup sampai worker antrean, sandbox, kuota resource, dan
  takedown siap.
- **T4/T8 biaya dan performa** — biaya satuan nyata, simulator,
  harga paket, code-splitting, dan uji HP kelas rendah belum ada.
- Keputusan Sky yang tetap dibutuhkan: peserta/izin kontak, kapan
  v5.60.0–v5.62.0 boleh diunggah (termasuk workflow CI dan deskripsi
  repo), pagu biaya dan akun layanan.
