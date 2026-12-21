# Kebijakan Keamanan dan Privasi — AI Creative Ecosystem

Dokumen ini menjelaskan model keamanan proyek, cara melaporkan
kerentanan, dan tanggung jawab pengguna. Arsitektur lengkap ada di
[`ARCHITECTURE.md`](ARCHITECTURE.md) dan [`PLANNING.md`](PLANNING.md).

## 1. Prinsip

1. **Dua edisi, dibedakan jujur.** Edisi lokal (yang berjalan hari ini,
   live v5.62.1; v5.63.0 lokal belum diunggah) bersifat local-first:
   aplikasi di komputer pengguna, inferensi model lokal (Ollama) atau
   API pilihan pengguna sendiri, data di SQLite lokal, dan proyek tidak
   mengoperasikan server yang menerima konten pengguna. Edisi publik
   tinggal pakai adalah target final — fondasi kodenya fail-closed,
   tetapi layanannya **belum live**; kelak data tersimpan di server dan
   brief dikirim ke provider terpusat berkuota, dan teks aplikasi wajib
   menyatakan itu apa adanya.
2. **Tidak ada API berbayar wajib di edisi lokal.** Provider eksternal
   (mis. Gemini dari Pengaturan) opsional dan hanya aktif bila pengguna
   memasangnya sendiri; brief terkirim ke penyedia saat dipakai dan
   kuota gratisnya terbatas. Di fondasi publik, provider hanya dari
   environment/secret server operator, bukan kunci pengguna.
3. **Least privilege.** Skill dan agent hanya menerima permission yang
   dinyatakan dan disetujui.
4. **Gagal secara aman dan jujur.** Kegagalan validasi atau ketersediaan
   model menghasilkan error yang jelas, bukan jalan pintas yang melewati
   pemeriksaan.

## 2. Melaporkan Kerentanan

- **Jangan** membuka issue publik untuk kerentanan yang belum diperbaiki.
- Laporkan secara privat kepada maintainer melalui kanal keamanan
  repositori GitHub (Security Advisories / private vulnerability
  reporting) bila tersedia; bila belum tersedia, hubungi maintainer
  melalui kontak yang tercantum di repositori dan minta kanal privat.
- Sertakan: deskripsi kerentanan, langkah reproduksi, dampak yang
  diperkirakan, dan versi yang terdampak.
- Beri waktu yang wajar untuk perbaikan sebelum pengungkapan publik.
  Maintainer akan mengonfirmasi penerimaan laporan dan mengomunikasikan
  rencana perbaikan.
- Laporan yang bertanggung jawab dihargai; proyek ini tidak menjanjikan
  imbalan finansial (anggaran Rp0).

## 3. Model Ancaman dan Mitigasi

### 3.1 Skill Pihak Ketiga

Ancaman utama ekosistem plugin adalah kode berbahaya. Mitigasi proyek ini
bersifat struktural:

- **Skill bersifat deklaratif** (`skill.yaml` + `SKILL.md`) dan **tidak
  menjalankan kode arbitrer**. Tidak ada jalur eksekusi kode dari folder
  skill.
- Impor skill selalu melewati validasi yang sama dengan skill bawaan:
  struktur metadata, schema, konsistensi ID, dan permission.
- Paket impor diperiksa terhadap **path traversal** (berkas tidak boleh
  ditulis di luar direktori skill) dan berkas tak terduga ditolak.
- Permission skill dibatasi daftar yang diakui (mis. `model:execute`,
  `project:read/write`, `file:read/write`, `media:probe`,
  `network:external`) dan ditampilkan kepada pengguna sebelum skill
  diaktifkan, terutama untuk skill impor.
- Pembaruan skill yang memperluas permission harus terlihat dan
  disetujui; tidak ada perluasan izin diam-diam.
- Meskipun demikian, instruksi prompt skill pihak ketiga dapat
  menghasilkan output yang menyesatkan. Tinjau `SKILL.md` sebelum
  mengaktifkan skill dari sumber yang tidak dikenal.

### 3.2 Prompt Injection

Konten yang diproses (teks pengguna, dokumen, transkrip) dapat mengandung
instruksi yang mencoba membelokkan perilaku model.

- Instruksi sistem skill dipisahkan secara struktural dari input pengguna
  saat prompt dirender.
- Skill diinstruksikan memperlakukan konten yang diproses sebagai data,
  bukan perintah.
- Mitigasi ini mengurangi risiko, tidak menghilangkannya. Output AI wajib
  ditinjau pengguna sebelum dipublikasikan atau ditindaklanjuti,
  terutama untuk konten afiliasi dan klaim produk.

### 3.3 API Key dan Rahasia

- Kunci provider edisi lokal bisa dipasang dari halaman Pengaturan dan
  tersimpan sebagai **plaintext di file folder data mesin lokal**, di
  luar database, cadangan ZIP, riwayat, dan log — tidak dienkripsi
  tambahan, jadi keamanan folder data itu tanggung jawab perangkat.
  Environment `ACE_EXTERNAL_*` lama tetap mengalahkan simpanan
  Pengaturan. Di fondasi publik kunci hanya dari environment/secret
  server operator.
- Kunci tidak pernah disimpan di frontend/browser, repositori, atau
  berkas yang ikut ter-commit; panel Pengaturan terkunci saat mesin
  lokal mati agar kunci tidak terkirim ke hosting web statis.
- Endpoint API tidak pernah mengembalikan nilai kunci (status hanya
  "sudah terpasang"), dan info provider/sistem diredaksi untuk
  non-admin (v5.62.0, live).
- Memakai ulang kunci tersimpan ke tujuan/base URL baru butuh
  konfirmasi eksplisit, dan provider non-loopback wajib HTTPS
  (v5.62.0, live).
- Jika API key terlanjur terekspos (mis. ter-commit), segera cabut dan
  ganti key tersebut di penyedia; menghapusnya dari riwayat Git saja tidak
  cukup.

### 3.4 Validasi Input dan Berkas

- Seluruh input API divalidasi dengan Pydantic; input skill divalidasi
  terhadap `input_schema` skill.
- Berkas media yang diunggah/dipilih divalidasi tipe dan ukurannya
  sebelum diproses; probe metadata (ffprobe) dilakukan sebelum
  pemrosesan lebih lanjut.
- Nama berkas dan path dari pengguna tidak dipercaya begitu saja;
  penulisan berkas dibatasi pada direktori data/ekspor yang ditentukan.
- Error tidak membocorkan path absolut, stack trace, atau rahasia ke
  pengguna akhir; detail teknis dicatat di log lokal.

### 3.5 Jaringan dan Deployment

- **Edisi lokal** adalah bawaan: backend melayani mesin pengguna
  sendiri. Autentikasi multi-pengguna opsional sudah ada; v5.62.0 (live)
  memperketat pemakaian bersama (tindakan global khusus admin, isolasi
  pemilik saat akun aktif, pemeriksaan Host/Origin/CSRF, registrasi
  lokal tertutup setelah akun pertama kecuali
  `ACE_ALLOW_LOCAL_REGISTRATION`, data lama tanpa pemilik dialihkan ke
  admin pertama, Docker terikat localhost). Itu perbaikan, **bukan
  sertifikasi**: tetap **jangan** mengekspos backend lokal ke internet
  publik.
- **Alamat web statis** (GitHub Pages) hanya tampilan/PWA dan tidak
  memegang rahasia atau menjalankan model; AI/media penuh butuh mesin
  lokal.
- **Fondasi publik** (`ACE_EDITION=public`) fail-closed dengan kuota AI
  dan isolasi pemilik, tetapi belum layanan live: beta tertutup,
  anti-abuse, sesi cookie aman, worker media, observability, dan
  operasional publik belum siap. Jangan deploy sebagai layanan publik
  umum.

### 3.6 Dependensi dan Rantai Pasok

- Dependensi dipilih yang open-source, aktif dipelihara, dan lisensinya
  diperiksa (lihat `PLANNING.md` Bagian 4.3).
- Audit dependensi dilakukan berkala (Phase 8 dan seterusnya);
  kerentanan pada dependensi ditangani dengan pembaruan versi.
- Model AI yang diunduh pengguna (mis. melalui Ollama) berasal dari
  penyedia model tersebut; periksa sumber dan lisensi model sebelum
  mengunduh. Proyek ini tidak mendistribusikan bobot model.
- Lisensi setiap model, library, dataset, dan aset pihak ketiga mengikuti
  lisensinya masing-masing; tidak semua komponen bebas untuk penggunaan
  komersial.

### 3.7 Data Pengguna

- Di edisi lokal, proyek, riwayat eksekusi, dan konfigurasi non-rahasia
  tersimpan di SQLite lokal pengguna; sebagian data (Konteksku, chat,
  dokumen opt-in, preset) hanya di browser perangkat itu dan bisa
  terlihat pemakai browser yang sama. Di fondasi publik data inti
  terpisah per pemilik di server.
- Tidak ada telemetri eksternal yang mengirim konten pengguna;
  pengukuran validasi bersifat opt-in dan hanya mencatat kejadian
  tanpa isi pribadi.
- Pengguna dapat mengekspor dan menghapus datanya; menghapus berkas
  database lokal menghapus data aplikasi (buat cadangan terlebih dahulu
  bila masih dibutuhkan).
- Berkas media asli tetap di filesystem pengguna; aplikasi tidak
  mengunggahnya ke mana pun dalam Mode A.

## 4. Tanggung Jawab Pengguna

1. Jaga keamanan perangkat dan akun Anda; aplikasi lokal mewarisi keamanan
   mesin tempat ia berjalan.
2. Tinjau output AI sebelum publikasi — termasuk akurasi fakta, klaim
   produk afiliasi, dan kepatuhan hak cipta serta kebijakan platform
   tujuan.
3. Periksa lisensi model dan skill pihak ketiga sebelum penggunaan,
   terutama penggunaan komersial.
4. Jangan mengekspos backend lokal ke internet publik; autentikasi ada
   dan lokal bersama diperketat di v5.62.0, tetapi belum tersertifikasi
   dan layanan publik tinggal pakai belum live.
5. Cadangkan data proyek secara berkala melalui ekspor atau salinan
   berkas database.

## 5. Versi yang Didukung

Perbaikan keamanan diberikan untuk rilis terbaru: **v5.63.0 lokal**
(belum diunggah) dan **v5.62.1 yang live**. Versi lama tidak didukung;
perbarui ke rilis terbaru sebelum melaporkan kerentanan yang mungkin
sudah diperbaiki.

## 6. Pengungkapan

Perbaikan keamanan dicatat di `CHANGELOG.md`. Kerentanan yang telah
diperbaiki dapat diungkapkan secara publik setelah perbaikan tersedia,
dengan kredit kepada pelapor bila pelapor menyetujuinya.


## Clipper dari URL (v5.60.0 lokal)

Hanya tautan file video langsung http/https port standar yang
pengguna konfirmasi hak pakainya. Kredensial URL, localhost/internal,
alamat DNS non-publik, redirect tidak aman, content-type non-video,
file di atas 200 MB, dan durasi di atas 2 jam ditolak. Koneksi dibuka
ke IP hasil DNS yang sudah divalidasi dengan SNI/sertifikat host asli.
URL lengkap tidak disimpan; file sementara terikat pemilik dan
kedaluwarsa 24 jam. Platform sosial tidak di-scrape dan edisi publik
menolak endpoint media ini sampai worker publik aman.
