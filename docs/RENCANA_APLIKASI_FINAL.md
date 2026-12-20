# Rencana Aplikasi Final Tinggal Pakai — AI Creative Ecosystem

> Status: **Paket Konten Produk sebagai alur inti yang diuji
> diterapkan lokal di v5.55.0 dan didesain ulang fokus di v5.56.0, belum live**. Problem–solution fit
> belum terbukti; validasi manusia mengikuti
> `docs/VALIDASI_PAKET_KONTEN_PRODUK.md` sebelum monetisasi. Dokumen ini disusun dari audit lokal v5.52.0 pada
> 21 Desember 2026; Sky menyetujui mulai fondasi aplikasi publik.
> Tidak ada layanan eksternal yang dihubungi, tidak ada akun yang
> dibuat, dan tidak ada biaya yang dikeluarkan.
>
> Arahan produk baru dari Sky: aplikasi nantinya dipakai banyak orang
> dan hasil finalnya harus **tinggal pakai**. Pengguna tidak boleh
> direpotkan memasang Ollama, menjalankan zip/mesin lokal, atau
> mengurus kunci API sendiri. Mode HP yang bergantung pada komputer
> pengguna yang menyala belum memenuhi tujuan itu.

## 1. Kesimpulan yang harus diterima dulu

AI Creative Ecosystem v5.52.0 sudah merupakan aplikasi lokal yang kaya
fitur, tetapi **belum merupakan produk publik tinggal pakai**.
Mengunggah backend yang sekarang apa adanya ke internet tidak aman dan
tidak cukup. Alasannya bukan tampilannya, melainkan fondasi layanannya:

- proyek, riwayat, workflow, jadwal, pengaturan skill, dan data lain
  belum dipisahkan menurut pemilik akun;
- akun pertama yang mendaftar otomatis menjadi admin, pola yang
  berbahaya bila pendaftaran dibuka untuk publik;
- pengguna yang sudah masuk belum dibatasi cukup ketat untuk tindakan
  global seperti cadangan/pulihkan seluruh database dan mengubah atau
  mengimpor skill;
- belum ada kuota AI, pencatatan biaya, antrean pekerjaan media yang
  tahan restart, penyimpanan file terpusat, pemulihan akun, atau
  pemantauan layanan;
- pemrosesan media berjalan sinkron di proses API dan dapat menahan
  permintaan lain;
- belum ada kebijakan retensi, penghapusan data per pengguna, dukungan,
  penanganan penyalahgunaan, dan pemulihan bencana yang layak untuk
  layanan publik.

Ada kebenaran biaya yang juga tidak boleh disembunyikan:

> **Pengguna bisa dibuat tidak membayar dan tidak mengurus kunci API,
> tetapi komputasi AI, server, penyimpanan, dan bandwidth tetap
> dibayar seseorang.** “Rp0 untuk pengguna” dapat dicapai dengan
> kuota gratis yang dibiayai operator, sponsor, atau pelanggan
> berbayar. “Rp0 tanpa batas untuk semua orang” tidak realistis.

Karena itu arah yang direkomendasikan bukan menghapus edisi lokal,
melainkan menambah **edisi publik terpusat** di sampingnya:

1. **Publik Tinggal Pakai** — satu alamat web/PWA untuk HP dan
   komputer; AI dan media berat berjalan di server operator; pengguna
   cukup membuka alamat, masuk bila perlu, lalu memakai tool.
2. **Lokal Privat** — mode yang sekarang: data dan model tetap di
   perangkat pengguna, cocok untuk privasi dan pemakaian offline
   sebagian, tetapi memang membutuhkan pemasangan.
3. **Self-host** — orang atau komunitas menjalankan servernya sendiri
   dari kode open-source. Ini menjaga kemerdekaan proyek, tetapi bukan
   pengalaman tinggal pakai untuk pengguna awam.

Kode tetap open-source. Layanan publik adalah produk operasional di
atas kode itu: server, akun, kuota, dukungan, keamanan, dan biaya
model adalah tanggung jawab operator layanan.

## 2. Istilah sederhana

- **Frontend**: tampilan yang dilihat pengguna di browser/HP.
- **PWA**: situs web yang dapat dipasang seperti aplikasi di layar
  utama HP, tanpa harus melalui toko aplikasi.
- **Backend/API**: program di server yang menerima permintaan dari
  tampilan, memeriksa akun dan kuota, lalu mengatur pekerjaan.
- **Worker**: program pekerja di server yang mengerjakan tugas berat,
  misalnya render video atau transkripsi, tanpa menahan API.
- **Antrean pekerjaan**: daftar tugas yang menunggu dikerjakan worker;
  pengguna dapat melihat status menunggu, berjalan, selesai, gagal,
  atau dibatalkan.
- **AI gateway**: pintu tunggal ke penyedia/model AI terpusat. Di
  sinilah batas token, pilihan model, pencatatan biaya, dan pemutus
  darurat biaya dipasang.
- **Multi-tenant / isolasi data**: banyak pengguna memakai layanan yang
  sama, tetapi data tiap pengguna hanya dapat diakses pemiliknya.
- **Object storage**: penyimpanan file besar seperti video dan hasil
  render, terpisah dari database.
- **Observability**: kemampuan operator melihat kesehatan layanan,
  error, antrean, biaya, dan penyalahgunaan tanpa membaca isi pribadi
  pengguna.
- **Kuota/kredit**: jatah pemakaian yang jelas, misalnya jumlah hasil
  AI atau menit render per hari/bulan.

## 3. Cara audit dan hitungan kemampuan

Audit membaca dokumen produk, katalog, kode frontend/backend, skema
database, autentikasi, provider, media, PWA, installer, dan tes yang
ada. Hitungan tool tidak ditebak dari teks pemasaran:

- `shared/tools.json` dihitung menurut field `execution_mode`:
  **97 tool = 66 `llm` + 7 `local` + 24 `media`**.
- Tujuh tool `local` cocok dengan tujuh executor di
  `backend/app/local_tools.py`.
- Media Lab disebut mempunyai 87 operasi di `docs/STATUS.md` dan spec
  Media Lab: 56 konversi + 31 kemampuan khusus/panel. Dari kode,
  56 konversi itu dapat diverifikasi sebagai 40 entri
  `media.OPERATIONS` + 16 entri `media.IMAGE_OPS`. Sisa kemampuan
  khusus tidak boleh dianggap 31 pekerjaan worker yang setara; tiap
  panel/endpoint harus diinventarisasi lagi sebelum diberi tingkat
  kesiapan publik.
- Backend mempunyai 87 route API menurut dekorator route di
  `backend/app/main.py`. Jumlah route bukan ukuran kesiapan publik;
  banyak route saat ini mengasumsikan satu mesin dan satu pemilik.

## 4. Pembagian kemampuan menurut tempat berjalan

### 4.1 Realistis hanya di browser

Kemampuan ini sebaiknya tetap atau dipindahkan ke browser agar gratis,
cepat, dan lebih privat. “Di browser” berarti file/teks tidak perlu
dikirim ke server untuk pekerjaan itu.

| Kemampuan | Keadaan sekarang | Rencana publik |
| --- | --- | --- |
| Katalog, pencarian, saran dari kalimat awam | Aturan bahasa sudah banyak di frontend; katalog masih dapat diambil dari API | Sertakan katalog berversi di bundle/PWA; pencarian dan saran dasar tetap jalan saat server sibuk |
| Tema, foto latar, favorit, terakhir dipakai | Sudah tersimpan di browser | Tetap lokal; sinkronisasi akun hanya bila pengguna memilih |
| Konteksku | Tersimpan lokal dan dikirim transparan saat tool AI dipakai | Bawaan tetap lokal; tampilkan persis konteks yang akan dikirim ke server/model |
| 7 tool lokal: hashtag, palet warna, akor, ringkasan ekstraktif, logo SVG, ikon SVG, pola SVG | Sudah diport ke TypeScript/browser di v5.54.0 lokal; executor Python tetap untuk edisi lokal | Fixture bersama 16 kasus menjaga hasil browser setara backend; label “aturan tetap, bukan AI”, tanpa API eksekusi/jatah AI |
| Edit Gambar Cepat dan sebagian operasi gambar | Sebagian sudah canvas browser; operasi gambar lain masih Pillow backend | Pindahkan konversi/kompres/resize/putar/cermin/filter sederhana ke canvas bila kualitas dan formatnya terbukti setara |
| Geser waktu subtitle, ekspor teks/Markdown/JSON | Sebagian backend, sebagian frontend | Jalankan di browser; tidak perlu unggah file |
| QR dari teks/tautan | Backend memakai `segno` | Tambahkan generator QR browser yang lisensinya diperiksa, atau server ringan |
| Pencarian potongan Tanya Dokumenku | Ekstraksi dan pencarian masih backend; dokumen opt-in tersimpan di browser | Targetkan ekstraksi PDF/DOCX/TXT/MD dan pencarian kata/sinonim di browser; jawaban AI tetap keputusan privasi terpisah |
| Pratinjau foto/audio/video hasil | Sudah di browser | Pertahankan; hasil server diunduh/di-stream dengan tautan berumur pendek |

Batas browser tetap harus jujur: HP lama dapat lambat, memori tab
terbatas, format video tertentu tidak didukung, dan data browser dapat
hilang. Browser bukan tempat yang realistis untuk render video panjang,
transkripsi besar, atau model AI umum yang setara layanan terpusat.

### 4.2 Butuh server ringan

Server ringan menangani koordinasi dan data kecil, bukan render berat:

- pendaftaran/masuk, sesi, pemulihan akun, peran admin;
- profil, proyek, riwayat, workflow, jadwal, favorit tersinkron;
- pemeriksaan kepemilikan setiap data;
- kuota, kredit, batas laju, dan catatan pemakaian;
- penyimpanan metadata file dan tautan unduh berumur pendek;
- rendering prompt skill dan validasi masukan/keluaran;
- ekspor DOCX/PDF dan dokumen kecil;
- ekstraksi teks PDF/DOCX bila belum dapat dilakukan aman di browser;
- notifikasi status pekerjaan dan halaman status layanan;
- audit keamanan dan panel operator yang tidak menampilkan isi pribadi
  secara bawaan.

FastAPI yang sekarang dapat berevolusi menjadi API ini, tetapi harus
dipecah dari satu file besar dan diberi lapisan kepemilikan, kuota,
serta kontrak API berversi.

### 4.3 Butuh worker media

Pekerjaan berikut tidak boleh lagi berjalan sinkron di permintaan API:

- hampir semua operasi FFmpeg video/audio;
- Video Pendek/render, slideshow, PiP, gabung, potong, watermark,
  bakar caption, audiogram, frame, split, dan perbaikan hasil;
- transkripsi Whisper dan analisis klip;
- hapus latar rembg/U2Net;
- OCR;
- deteksi wajah/smart crop/face tracking;
- label pembicara dan analisis audio yang berat;
- antrean banyak file;
- musik prosedural bila hasil/parameternya besar, walaupun sintesisnya
  sendiri dapat tetap di server ringan atau browser setelah diukur.

Worker menerima pekerjaan dari antrean tahan restart, mengambil file
dari object storage, menjalankan proses dalam sandbox dengan batas CPU,
memori, durasi, resolusi, dan ukuran keluaran, lalu menyimpan hasil
dengan masa simpan yang jelas. Pengguna dapat menutup halaman dan
kembali melihat statusnya.

24 tool katalog bermode `media` pada dasarnya adalah pintu masuk ke
kelompok ini. Beberapa pengecualian dapat diturunkan kelasnya setelah
dibuktikan: konverter/kompresor gambar ke browser, PDF Assistant ke
browser/server ringan, dan upscale Lanczos ke browser/server ringan
dengan label bukan AI. Sisanya tetap worker.

### 4.4 Butuh model AI terpusat

- **66 tool bermode `llm`**;
- kolom percakapan Beranda bila menjawab sebagai AI, bukan sekadar
  saran aturan tetap;
- jawaban Tanya Dokumenku bila pengguna menyetujui potongan dokumen
  dikirim ke model terpusat;
- langkah workflow yang memakai tool LLM;
- kemungkinan transkripsi/hapus latar/OCR dari penyedia model, bila
  dipilih, walaupun rencana utama menaruhnya di worker agar biaya dan
  privasi lebih terkendali.

Model terpusat tidak otomatis membuat semua 66 tool sama siapnya.
Tool yang membutuhkan fakta terbaru, riset produk, harga, atau
spesifikasi affiliate tidak boleh mengarang hanya karena model tersedia.
Tool semacam itu membutuhkan bahan dari pengguna, sumber yang dapat
diperiksa, atau label batas yang tegas. Setiap skill perlu evaluasi
kualitas, biaya token, keamanan prompt, dan contoh hasil sebelum
dinyatakan siap publik.

## 5. Audit kesenjangan v5.52.0 menuju produk publik

Tingkat dampak: **P0** berarti memblokir peluncuran publik;
**P1** berarti harus selesai sebelum publik umum; **P2** berarti
penyempurnaan setelah layanan aman dan berguna.

| Area | Keadaan v5.52.0 | Kesenjangan | Dampak |
| --- | --- | --- | --- |
| Frontend/PWA | React/Vite, manifest, service worker network-first, UI HP sudah diperiksa | Ikon manifest hanya SVG; belum ada alur pembaruan PWA yang jelas, deep link per tool/proyek, halaman offline yang membedakan fitur browser/server, atau antrean sinkronisasi | P1 |
| Alamat API | Frontend dapat diarahkan pengguna ke backend sendiri dan token disimpan di `localStorage` | Untuk publik, alamat API harus tetap dan tepercaya; token jangka panjang di `localStorage` rentan bila ada XSS | P0 |
| Backend | FastAPI modular sebagian, tetapi `main.py` sekitar 2.394 baris dan 87 route | Route global belum mengenal pemilik data; pekerjaan berat dan jadwal hidup di proses API | P0 |
| Database | SQLite, skema sederhana, migrasi aditif manual | Belum ada `owner_id`, foreign key kepemilikan, migrasi berversi, transaksi/indeks untuk beban publik, atau pemulihan point-in-time | P0 |
| Autentikasi | Username/password opsional, PBKDF2, token sesi ter-hash 30 hari | Pengguna pertama menjadi admin; belum ada verifikasi email, lupa password, passkey/MFA, pembatasan percobaan masuk khusus, penghapusan akun, atau peninjauan sesi perangkat | P0 |
| Otorisasi | Middleware hanya memastikan token valid; provider eksternal khusus admin | Backup/restore seluruh DB, impor/edit/toggle skill, info sistem, proyek, riwayat, workflow, dan jadwal belum dibatasi per pemilik/peran secara memadai | P0 |
| Isolasi data | Data server global; data browser per browser | Pengguna A berpotensi melihat/mengubah data pengguna B bila backend sekarang dibuka publik | P0 |
| AI terpusat | Ollama lokal atau satu provider eksternal global pilihan pemilik mesin | Belum ada gateway multi-pengguna, batas token per tool, kuota/kredit, buku besar biaya, pemutus anggaran, antrean/prioritas, streaming, pembatalan, atau evaluasi model | P0 |
| Media | FFmpeg/Pillow dan model opsional nyata; file sementara dibersihkan pada banyak jalur | Sinkron, unggahan dibaca penuh ke memori, batas bawaan 200 MB, timeout sampai 1.800 detik, belum ada antrean tahan restart/progres/batal/kuota menit render | P0 |
| Storage | SQLite dan folder `uploads` lokal; hasil media umumnya langsung diunduh | Belum ada object storage, unggahan resumable, pemindaian file, masa simpan, kuota penyimpanan, atau tautan unduh bertanda tangan | P0 |
| Keamanan file | Allowlist ekstensi, nama UUID, argumen subprocess bukan shell | Validasi isi/codec/resolusi/durasi belum cukup; risiko file jahat, decompression bomb, dan eksploitasi parser/FFmpeg membutuhkan sandbox | P0 |
| Penyalahgunaan | Rate limit 240 permintaan API/menit/IP di memori proses | Tidak mengenal akun, biaya AI, menit media, bot, pembuatan akun massal, IP bersama, atau serangan terdistribusi | P0 |
| Privasi | Kuat untuk mode lokal; Tanya Dokumenku tidak mengirim potongan ke provider eksternal | Mode publik mengubah janji privasi: teks/file masuk server dan mungkin penyedia AI. Perlu persetujuan, retensi, penghapusan, daftar subprosesor, dan kebijakan yang jelas | P0 |
| Observability | `/api/health`, readiness, dan info sistem | Belum ada log terstruktur tanpa isi pribadi, metrik, tracing, alert, dashboard biaya/antrean, audit admin, atau halaman status | P1 |
| Backup | ZIP seluruh SQLite dan restore manual; data browser punya cadangan sebagian | Bukan backup layanan: belum terjadwal, terenkripsi, di luar lokasi utama, teruji restore, atau dapat memulihkan satu pengguna | P0 |
| Update | Zip, installer desktop belum ditandatangani, GitHub Pages statis | Belum ada rilis bertahap, rollback, feature flag, migrasi database aman, atau pemberitahuan pembaruan PWA | P1 |
| Distribusi | Web statis + zip + installer | Belum ada domain produk, halaman unduh/pasang PWA yang final, dukungan HP lama, atau keputusan toko aplikasi | P1 |
| Dukungan/operasional | Dokumentasi dan pesan awam baik | Belum ada pemulihan akun, laporan penyalahgunaan, insiden, status, syarat layanan, kebijakan privasi, moderasi, atau SLA yang jujur | P1 |
| Kualitas tool | 97 skill, audit lokal, label bukan AI, prompt jujur tanpa model | Belum ada skor kesiapan publik per tool, batas biaya, uji beban, uji isolasi, dan evaluasi keluaran model terpusat | P1 |

Kesimpulan audit: fondasi produk dan pengalaman pengguna sudah jauh,
tetapi fondasi **layanan multi-pengguna** baru sebagian kecil. Pekerjaan
terbesar bukan membuat tombol baru, melainkan kepemilikan data,
keamanan, kuota, antrean, penyimpanan, dan operasional.

## 6. Arsitektur target yang direkomendasikan

### 6.1 Prinsip

1. **Satu alamat, tanpa pemasangan wajib.** PWA menjadi pintu utama di
   HP dan komputer. Aplikasi native hanya dipertimbangkan bila batas
   PWA terbukti menghalangi kebutuhan nyata.
2. **Browser dulu untuk pekerjaan ringan.** Semakin banyak yang aman
   di browser, semakin kecil biaya dan semakin baik privasi.
3. **Server tidak dipercaya membabi buta.** Setiap permintaan memeriksa
   akun, kepemilikan, kuota, ukuran, dan hak tindakan.
4. **Pekerjaan berat selalu antre.** API tidak menunggu render selesai.
5. **Biaya mempunyai rem.** Setiap panggilan AI dan menit worker
   tercatat, dibatasi per pengguna dan per layanan, serta dapat
   dihentikan otomatis sebelum tagihan lepas kendali.
6. **Data diminimalkan.** File mentah dan hasil mempunyai masa simpan;
   isi pengguna tidak masuk log; penghapusan benar-benar menghapus.
7. **Mode lokal tetap hidup.** Pengguna yang membutuhkan privasi penuh
   tetap dapat memakai edisi lokal/self-host, dengan batasnya
   dinyatakan apa adanya.
8. **Tidak ada fitur palsu.** Tool yang belum siap publik disembunyikan,
   diberi label beta terbatas, atau diarahkan ke mode lokal—bukan
   ditampilkan seolah setara.

### 6.2 Komponen

```text
HP / komputer
    |
    | HTTPS
    v
PWA (tampilan, tool browser, cache aman)
    |
    v
API publik ---- database PostgreSQL (akun, proyek, kuota, metadata)
    |  \
    |   \------ object storage (unggahan dan hasil, masa simpan terbatas)
    |
    +---------- AI gateway ---- model/penyedia AI terpusat
    |
    +---------- antrean pekerjaan ---- worker media/model lokal server
    |
    +---------- observability (log aman, metrik, alert, biaya, audit)
```

Komponen minimum:

- **PWA** dengan katalog berversi, deep link, pembaruan terkendali,
  ikon PNG/maskable, halaman offline jujur, dan aksesibilitas HP.
- **API modular** hasil evolusi FastAPI: auth, pengguna, proyek,
  riwayat, skill, AI, media jobs, kuota, admin, dan ekspor/hapus data.
- **PostgreSQL terkelola** untuk data relasional multi-pengguna.
  SQLite tetap untuk mode lokal, bukan database publik utama.
- **Object storage kompatibel S3** untuk unggahan/hasil, dengan
  unggahan langsung bertanda tangan, batas ukuran, lifecycle expiry,
  dan unduhan berumur pendek.
- **Antrean tahan restart** dan worker terpisah. Teknologi antrean
  dipilih setelah uji beban; syaratnya idempoten, dapat retry terbatas,
  batal, timeout, dead-letter, dan terlihat statusnya.
- **AI gateway** dengan satu atau lebih model terpusat, batas token
  masukan/keluaran per tool, timeout, retry yang tidak menggandakan
  biaya diam-diam, pencatatan token/biaya, dan pemutus anggaran.
- **Secret manager** untuk kunci penyedia. Kunci tidak ada di frontend,
  database aplikasi biasa, log, backup pengguna, atau repo.
- **Observability dan backup** sejak alpha, bukan setelah insiden.

### 6.3 Identitas dan sesi

Pengguna awam tidak boleh dipaksa memahami username teknis. Pilihan
yang layak:

- tautan masuk lewat email (magic link) sebagai jalur utama;
- passkey sebagai pilihan yang lebih aman;
- masuk dengan akun pihak ketiga hanya bila privasi dan ketergantungan
  vendor diterima;
- mode tamu terbatas untuk mencoba tool browser dan contoh AI yang
  sangat dibatasi, tanpa menyimpan data jangka panjang.

Sesi web sebaiknya memakai cookie `HttpOnly`, `Secure`, dan
`SameSite` yang tepat, perlindungan CSRF, masa hidup yang masuk akal,
serta kemampuan keluar dari semua perangkat. Token bearer jangka
panjang di `localStorage` tidak dipertahankan untuk layanan publik.

Admin pertama tidak boleh ditentukan oleh siapa yang pertama mendaftar.
Admin dibuat melalui proses operator yang terpisah, dengan MFA/passkey
dan audit log.

### 6.4 Isolasi dan model data

Semua tabel milik pengguna wajib mempunyai pemilik, misalnya
`owner_id`, dan setiap query harus menyaringnya di server. Ini berlaku
untuk proyek, riwayat, workflow, jadwal, file, pekerjaan media,
pengaturan pribadi, Konteksku tersinkron, dan catatan pemakaian.
Skill bawaan adalah data sistem; skill ubahan pengguna, bila kelak
diizinkan, harus menjadi salinan milik pengguna dan tidak mengubah
pengalaman orang lain.

Tes isolasi adalah gerbang rilis: pengguna A tidak boleh membaca,
mengubah, menghapus, mengekspor, atau menebak data pengguna B melalui
ID, tautan file, antrean, riwayat, pencarian, maupun backup.

### 6.5 Kuota yang dapat dipahami pengguna

Kuota teknis seperti token tidak ramah untuk pengguna awam. Gunakan
**kredit** atau jatah hasil yang diterjemahkan dari biaya sebenarnya:

- hasil AI teks ringan memakai kredit kecil;
- hasil AI panjang/model lebih kuat memakai kredit lebih besar;
- transkripsi dihitung dari menit audio;
- render dihitung dari menit keluaran dan resolusi;
- penyimpanan dihitung dari ukuran dan lama simpan.

Pengguna melihat sisa jatah sebelum menjalankan pekerjaan mahal dan
mendapat pesan jujur bila habis. Operator melihat biaya uangnya.
Batas per pengguna saja tidak cukup; perlu batas global harian/bulanan,
batas per IP/perangkat untuk tamu, deteksi akun massal, dan pemutus
darurat.

### 6.6 Privasi mode publik

Mode publik tidak boleh memakai janji mode lokal secara membabi buta.
Pengguna harus tahu, dalam bahasa sederhana:

- teks yang dikirim ke tool AI diproses server dan penyedia model;
- file media diunggah ke server untuk diproses worker;
- berapa lama file mentah, hasil, riwayat, dan log disimpan;
- apakah data dipakai melatih model—targetnya **tidak**, dan itu harus
  dipastikan dalam perjanjian/pengaturan penyedia;
- cara mengunduh dan menghapus data;
- bagian yang tetap hanya di browser.

Tanya Dokumenku membutuhkan keputusan khusus. Janji sekarang adalah
potongan dokumen tidak pergi ke provider eksternal. Untuk mode publik,
pilihan yang jujur adalah:

1. ekstraksi/pencarian di browser, jawaban AI terpusat hanya setelah
   persetujuan eksplisit per dokumen/sesi; atau
2. model dokumen berjalan di server operator sendiri; atau
3. fitur jawaban tetap mode lokal, sedangkan mode publik hanya
   menampilkan potongan relevan dan prompt.

Pilihan pertama paling realistis untuk MVP, tetapi perubahan janji
privasi harus disetujui Sky dan dinyatakan sebelum pengguna mengunggah.

## 7. Pilihan biaya yang jujur

Tidak ada harga vendor yang diklaim dalam dokumen ini karena harga,
kuota gratis, dan syarat layanan berubah dan belum diverifikasi untuk
keputusan pembelian. Rumus biaya bulanannya adalah:

```text
biaya tetap server/database/storage/domain/email/pemantauan
+ jumlah permintaan AI × token rata-rata × harga token
+ menit worker media × biaya komputasi per menit
+ penyimpanan dan bandwidth keluar
+ biaya pembayaran, pajak, dukungan, dan cadangan insiden
```

### 7.1 Pilihan A — benar-benar Rp0 untuk uji terbatas

Isi yang realistis:

- PWA statis dan semua kemampuan browser;
- 7 tool lokal setelah dipindah ke browser;
- katalog, pencarian, tema, Edit Gambar Cepat, subtitle, QR;
- backend/AI/media hanya untuk kelompok uji undangan sangat kecil
  bila ada free tier yang syaratnya memang mengizinkan;
- kuota sangat kecil, antrean lambat, masa simpan pendek, dan layanan
  dapat tidur/berhenti saat kuota habis.

Yang tidak boleh dijanjikan: publik tanpa batas, selalu menyala,
render berat untuk semua orang, atau AI tanpa batas. Free tier adalah
subsidi vendor dengan batas dan syarat yang dapat berubah, bukan
sumber daya tak berhingga. Komputer Sky yang menyala terus juga bukan
Rp0 secara operasional dan tidak layak menjadi fondasi publik.

Pilihan A cocok untuk membuktikan tampilan dan alur, bukan menyebut
produk final.

### 7.2 Pilihan B — biaya operasional kecil untuk publik terbatas

Ini jalur yang direkomendasikan untuk MVP publik:

- satu domain dan PWA;
- API kecil, PostgreSQL terkelola, object storage;
- satu atau sedikit worker media yang dapat dimatikan/diskalakan
  menurut antrean;
- model AI terpusat dengan anggaran bulanan keras dan kuota pengguna;
- pendaftaran terbuka bertahap atau daftar tunggu;
- paket gratis yang berguna tetapi terbatas;
- pemantauan, backup, dan dukungan dasar.

Biaya dikendalikan dengan memindahkan pekerjaan ringan ke browser,
memakai model kecil untuk tool sederhana, membatasi token/keluaran,
membatasi durasi/resolusi media, menghapus file lama, dan menolak
pekerjaan baru secara jujur saat anggaran/antrean penuh.

“Biaya kecil” tetap berarti ada tagihan berkala. Besarnya harus
ditetapkan sebagai pagu oleh Sky sebelum akun layanan dibuat, lalu
dibuktikan dengan pengukuran biaya per pengguna aktif dan per hasil.

### 7.3 Pilihan C — berkelanjutan/freemium

Setelah nilai produk terbukti:

- gratis: tool browser, jatah AI/media terbatas, penyimpanan pendek;
- berbayar: kredit lebih besar, antrean prioritas, file lebih besar,
  masa simpan lebih lama, model lebih kuat, dan dukungan lebih baik;
- sponsor/komunitas dapat membiayai kuota gratis tanpa iklan yang
  mengganggu;
- edisi lokal/self-host tetap tersedia dari kode open-source.

Freemium menambah kewajiban pembayaran, pajak, pengembalian dana,
penipuan pembayaran, syarat layanan, dan dukungan. Jangan menjual
paket sebelum kuota, penghapusan data, dan keandalan dasar terbukti.

### 7.4 Mengapa kunci API gratis pribadi tidak bisa dipakai diam-diam

Kunci pribadi Sky tidak boleh menjadi mesin tersembunyi untuk semua
pengguna karena:

- kuota gratisnya dirancang untuk akun/pemakaian tertentu dan akan
  cepat habis atau dibatasi;
- syarat penyedia dapat melarang berbagi kunci, penggunaan komersial,
  atau layanan untuk pihak ketiga pada tingkat gratis;
- seluruh penyalahgunaan pengguna lain akan tercatat atas akun Sky;
- akun dapat dibatasi/ditutup dan layanan publik ikut mati;
- tidak ada pemisahan biaya, audit, atau pemulihan yang layak;
- isi pengguna lain masuk ke hubungan data antara Sky dan penyedia;
- kunci yang bocor memberi akses atas nama Sky;
- tidak ada jaminan ketersediaan untuk produk publik.

Yang benar adalah akun/proyek penyedia khusus layanan, kunci server
side di secret manager, batas anggaran, pencatatan pemakaian, dan
syarat penggunaan yang memang mengizinkan layanan tersebut. Kunci
pribadi Sky yang pernah terekspos juga tidak boleh dipakai untuk ini.

## 8. Jalur utama yang direkomendasikan

**PWA publik bertahap + API multi-pengguna + AI gateway berkuota +
worker media terpisah**, dimulai sebagai publik terbatas berbiaya
kecil. Edisi lokal tetap dipertahankan.

Alasan:

- pengguna HP dan komputer memakai satu alamat yang sama;
- tidak perlu menunggu toko aplikasi atau membuat APK;
- tool teks yang merupakan mayoritas katalog dapat tinggal pakai
  lebih dulu;
- media berat dapat ditambah bertahap tanpa memblokir API;
- biaya dapat direm per pengguna dan secara global;
- kode open-source dan mode lokal menjaga pilihan privasi.

Yang sengaja tidak direkomendasikan sebagai jalur utama:

- membuka backend lokal sekarang ke internet;
- mengandalkan komputer Sky/Wi-Fi rumah;
- memakai kunci API gratis pribadi untuk publik;
- menjanjikan semua 97 tool dan 87 operasi media setara pada hari
  pertama;
- membuat aplikasi native sebelum PWA terbukti tidak cukup;
- menghapus mode lokal demi cloud.

## 9. Fase implementasi yang dapat diverifikasi

### Fase 0 — Keputusan dan pagar pengaman

Tujuan: tidak menulis kode publik sebelum arah dan risikonya jelas.

- Sky menyetujui proposal OpenSpec ini atau mengubahnya.
- Tetapkan pagu biaya uji bulanan dan siapa pemilik akun layanan.
- Pilih model masuk: tamu terbatas + email magic link sebagai usulan.
- Tetapkan retensi awal file, hasil, riwayat, dan log.
- Tetapkan apakah jawaban Tanya Dokumenku boleh memakai AI terpusat
  dengan persetujuan eksplisit.
- Buat inventaris kesiapan 97 tool dan kemampuan Media Lab satu per
  satu: browser, server ringan, worker, AI terpusat, atau tunda.
- Tulis model ancaman, kebijakan privasi draf, syarat layanan draf,
  dan rencana insiden.

Gerbang selesai: keputusan tertulis, pagu biaya ada, dan tidak ada
klaim “gratis tanpa batas”.

### Fase 1 — Fondasi layanan internal

Tujuan: membuktikan keamanan multi-pengguna sebelum fitur publik.

- Pisahkan konfigurasi mode lokal dan mode publik secara eksplisit.
- Tambahkan kepemilikan data, PostgreSQL, migrasi berversi, dan
  object storage untuk mode publik.
- Ganti auth publik: magic link/passkey, sesi cookie aman, admin
  operator terpisah, pemulihan akun, hapus akun.
- Batasi semua route menurut pemilik/peran; matikan backup/restore
  global dan ubah skill global untuk pengguna biasa.
- Buat kuota/kredit, buku besar pemakaian, batas laju per akun/IP,
  dan pemutus anggaran AI.
- Buat AI gateway dengan batas token, timeout, pencatatan biaya, dan
  model yang dipilih lewat evaluasi.
- Pindahkan 7 tool lokal dan kemampuan ringan terpilih ke browser.
- Tambahkan log terstruktur tanpa isi pribadi, metrik, alert, audit
  admin, backup terjadwal, dan latihan restore.

Gerbang selesai: tes isolasi A/B lulus, admin tidak lahir dari
pendaftaran pertama, biaya AI dapat dihentikan otomatis, dan restore
backup terbukti di lingkungan uji.

### Fase 2 — MVP publik terbatas yang benar-benar tinggal pakai

Tujuan: pengguna awam membuka satu alamat di HP/komputer dan langsung
mendapat hasil nyata tanpa Ollama, zip, atau kunci API.

Cakupan usulan:

- Beranda percakapan dan pencarian kebutuhan;
- tool AI teks yang lulus evaluasi kualitas/biaya/keamanan, dengan
  target membuka 66 tool `llm` secara bertahap, bukan semuanya
  dipaksakan pada hari pertama;
- 7 tool lokal browser;
- proyek dan riwayat tersinkron per akun;
- ekspor hasil dan hapus data;
- Edit Gambar Cepat serta operasi gambar ringan browser;
- geser subtitle, QR, dan ekspor dokumen kecil;
- Tanya Dokumenku versi pencarian potongan, dengan jawaban AI hanya
  sesuai keputusan privasi Fase 0;
- kuota gratis yang terlihat jelas dan pesan habis kuota yang awam;
- PWA yang dapat dipasang, deep link, pembaruan terkendali, dan
  halaman status.

Media video/audio berat belum dijanjikan setara. Bila ditampilkan,
labelnya harus “beta terbatas” dengan batas file/durasi dan antrean
yang nyata.

Gerbang selesai: pengguna uji awam dapat mencapai hasil pertama dari
HP tanpa bantuan teknis; tidak ada data antar pengguna yang bocor;
biaya per hasil terukur; layanan tetap terkendali saat kuota habis.

### Fase 3 — Worker media beta

Tujuan: media tinggal pakai tanpa menahan API.

- Unggahan langsung ke object storage dengan batas dan pemeriksaan isi.
- Antrean tahan restart, progres, batal, retry terbatas, dan hasil
  berumur pendek.
- Mulai dari operasi bernilai tinggi dan terukur: info file, kompres,
  vertikal 9:16, ekstrak audio, thumbnail, potong, gabung, dan
  normalisasi volume.
- Tambahkan Video Pendek terbatas: jumlah gambar, durasi, resolusi,
  dan ukuran keluaran dibatasi.
- Tambahkan transkripsi, OCR, hapus latar, dan smart crop satu per
  satu setelah biaya CPU, lisensi model, dan kualitasnya diukur.
- Sandbox worker, batas CPU/memori/waktu, pemindaian file, dan
  penghapusan otomatis.

Gerbang selesai: menutup halaman tidak menghilangkan pekerjaan;
pekerjaan gagal tidak menelan kuota diam-diam; satu file jahat/besar
tidak menjatuhkan API atau pengguna lain.

### Fase 4 — Publik umum

Tujuan: layanan siap dipakai orang yang tidak dikenal operator.

- Uji beban, uji keamanan, peninjauan dependensi, dan latihan insiden.
- Kebijakan privasi, syarat layanan, laporan penyalahgunaan, dukungan,
  halaman status, dan proses penghapusan data yang operasional.
- Rilis bertahap, feature flag, rollback, migrasi database aman, dan
  pemberitahuan pembaruan PWA.
- Perluas tool/media berdasarkan data keberhasilan, biaya, dan
  kebutuhan pengguna—bukan sekadar mengejar angka katalog.
- Putuskan freemium hanya setelah biaya satuan dan retensi pengguna
  diketahui.

Gerbang selesai: kriteria final pada bagian 10 terpenuhi selama masa
uji publik yang disepakati, bukan hanya dalam demo.

### Fase 5 — Perluasan berkelanjutan

- Model yang lebih kuat untuk paket tertentu;
- kolaborasi tim bila ada kebutuhan nyata;
- aplikasi native hanya bila PWA terbukti kurang;
- integrasi pembayaran bila freemium dipilih;
- peningkatan mode lokal/self-host agar tetap setara secara prinsip,
  walaupun kemampuan terpusat dan lokal dapat berbeda secara jujur.

## 10. Kriteria “final” yang terukur dari sisi pengguna awam

Produk boleh disebut final tinggal pakai hanya bila semua kriteria
inti berikut terbukti pada layanan yang benar-benar dipakai pengguna:

### Kemudahan

- Pengguna membuka satu alamat di HP atau komputer tanpa memasang
  Ollama, menjalankan zip, membuka terminal, atau memasukkan kunci API.
- Pengguna baru dapat mencapai hasil nyata pertama dalam target
  **maksimal 3 menit** pada koneksi wajar, termasuk masuk akun bila
  diperlukan.
- Alur tool inti maksimal tiga langkah: ceritakan/pilih kebutuhan →
  isi bahan seperlunya → hasil.
- Semua pesan kuota, antrean, gagal, dan privasi memakai Bahasa
  Indonesia awam dan English yang setara.
- Tampilan lulus pemeriksaan HP 360px, keyboard, fokus, kontras, dan
  reduced motion.

### Keandalan

- Target ketersediaan dan waktu respons ditetapkan sebelum publik;
  sebagai titik awal evaluasi, API non-AI/non-media mempunyai p95 di
  bawah 2 detik pada beban uji yang disepakati.
- Pekerjaan media mempunyai status yang benar setelah halaman ditutup
  dan dibuka lagi.
- Kegagalan penyedia AI/antrean tidak menghasilkan hasil karangan dan
  tidak memotong kuota tanpa penjelasan.
- Backup dapat dipulihkan dalam latihan berkala; target kehilangan
  data dan waktu pulih ditetapkan tertulis.

### Keamanan dan privasi

- Tes isolasi membuktikan pengguna tidak dapat mengakses data, file,
  riwayat, proyek, workflow, jadwal, atau pekerjaan pengguna lain.
- Admin hanya dibuat operator, memakai MFA/passkey, dan tindakannya
  tercatat.
- Kunci penyedia tidak muncul di frontend, log, backup pengguna,
  riwayat, ekspor, atau pesan error.
- Pengguna dapat mengunduh dan menghapus datanya; penghapusan file dan
  metadata selesai dalam batas waktu yang dinyatakan.
- Retensi file mentah/hasil/log dipatuhi otomatis dan dapat diaudit.

### Biaya dan penyalahgunaan

- Setiap hasil AI/media mempunyai catatan biaya atau satuan kuota.
- Pagu harian/bulanan menghentikan pekerjaan berbayar baru sebelum
  tagihan melewati batas yang disetujui.
- Akun massal, bot, dan satu pengguna berat tidak dapat menghabiskan
  seluruh layanan.
- Pengguna melihat sisa jatah sebelum pekerjaan mahal dan tidak
  terkejut oleh batas tersembunyi.

### Kejujuran kemampuan

- Setiap tool yang ditampilkan mempunyai tingkat kesiapan nyata:
  siap, beta terbatas, hanya lokal, atau belum tersedia.
- Tool aturan tetap dilabeli bukan AI.
- Tool affiliate tidak mengarang spesifikasi, harga, stok, atau klaim.
- Batas model, antrean, ukuran file, durasi, dan masa simpan dinyatakan
  sebelum pengguna memulai.

## 11. Keputusan yang benar-benar membutuhkan Sky

Keputusan teknis rutin dapat dikerjakan tanpa mengganggu Sky.
Keputusan berikut menyentuh uang, akun, privasi, atau janji produk:

1. **Pagu biaya uji** per bulan dan apakah Sky bersedia menjadi pemilik
   akun layanan/domain/penyedia AI.
2. **Model gratis**: kuota gratis dibiayai operator/sponsor, atau
   langsung freemium setelah MVP.
3. **Cara masuk**: usulan tamu terbatas + email magic link, dengan
   passkey sebagai pilihan.
4. **Privasi dokumen**: apakah potongan Tanya Dokumenku boleh dikirim
   ke AI terpusat setelah persetujuan eksplisit, atau tetap lokal.
5. **Retensi awal**: berapa lama file mentah, hasil, riwayat, dan log
   disimpan.
6. **Peluncuran awal**: undangan terbatas lebih dulu atau langsung
   daftar tunggu publik.
7. **Nama/domain layanan publik** dan apakah layanan publik memakai
   nama yang sama dengan proyek open-source.

Rekomendasi awal bila Sky ingin jalan tanpa banyak memilih: publik
terbatas undangan, tamu sangat terbatas, email magic link, kuota
gratis kecil, file mentah dihapus cepat setelah pekerjaan selesai,
hasil disimpan singkat, dan Tanya Dokumenku tidak mengirim potongan
ke AI terpusat sampai Sky menyetujui perubahan privasi itu.

## 12. Yang tidak berubah

- Kode proyek tetap open-source.
- Mode lokal/self-host tetap pilihan privasi.
- Tidak ada hasil AI karangan.
- Utilitas aturan tetap dilabeli bukan AI.
- Affiliate tidak mengarang fakta produk.
- Item yang pernah dilewati Sky tidak dihidupkan kembali diam-diam.
- Antarmuka tetap Bahasa Indonesia dan English.
- Pengguna tidak diminta mengirim kunci API pribadi untuk memakai
  layanan publik.

Yang berubah adalah janji operasionalnya: dari “semua lokal dan Rp0
karena memakai perangkat pengguna” menjadi “pengguna tinggal pakai;
operator menyediakan server/model dengan kuota dan biaya yang
dinyatakan jujur, sementara mode lokal tetap tersedia”.
