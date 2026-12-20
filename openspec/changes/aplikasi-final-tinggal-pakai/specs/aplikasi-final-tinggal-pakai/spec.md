# Delta Spec: Aplikasi final tinggal pakai

> Usulan perilaku baru. Belum menjadi spec hidup dan belum diterapkan.
> Rencana lengkap: `docs/RENCANA_APLIKASI_FINAL.md`.

## ADDED Requirements

### Requirement: Pengguna publik tidak memasang mesin atau kunci API
Edisi Publik Tinggal Pakai HARUS dapat dibuka dari satu alamat web/PWA
di HP dan komputer. Pengguna TIDAK BOLEH diwajibkan memasang Ollama,
menjalankan zip/mesin lokal, membuka terminal, atau memasukkan kunci
API sendiri untuk memakai kemampuan publik yang dinyatakan siap.

#### Scenario: Pengguna baru di HP
- WHEN pengguna awam membuka alamat publik dan memilih tool yang siap
- THEN pengguna dapat mencapai hasil nyata tanpa pemasangan teknis
  atau kunci API pribadi

### Requirement: Edisi dan batas kemampuan dinyatakan jujur
Sistem HARUS membedakan edisi Publik Tinggal Pakai, Lokal Privat, dan
Self-host. Setiap tool/kemampuan yang ditampilkan HARUS mempunyai
tingkat kesiapan nyata: siap, beta terbatas, hanya lokal, atau belum
tersedia. Sistem TIDAK BOLEH menampilkan kemampuan seolah setara bila
kuota, antrean, ukuran file, durasi, atau modelnya berbeda secara
material.

#### Scenario: Media berat belum siap publik
- WHEN kemampuan render berat belum lulus gerbang worker publik
- THEN kemampuan itu disembunyikan, dilabeli beta terbatas dengan
  batasnya, atau diarahkan ke mode lokal, bukan ditampilkan sebagai
  siap tanpa batas

### Requirement: Data pengguna terisolasi
Semua data server milik pengguna HARUS mempunyai pemilik dan hanya
dapat dibaca, diubah, dihapus, diekspor, atau dijalankan oleh pemilik
itu atau operator berwenang yang tindakannya tercatat. ID dari klien
TIDAK BOLEH cukup untuk mengakses data pengguna lain.

#### Scenario: Pengguna mencoba data pengguna lain
- WHEN pengguna A memakai ID proyek, riwayat, file, workflow, jadwal,
  atau pekerjaan milik pengguna B
- THEN server menolak akses tanpa membocorkan isi data B

### Requirement: Admin tidak lahir dari pendaftar pertama
Akun admin layanan publik TIDAK BOLEH ditentukan oleh siapa yang
pertama mendaftar. Admin HARUS dibuat melalui proses operator terpisah,
memakai MFA/passkey, dan tindakan admin HARUS tercatat dalam audit log.

#### Scenario: Pendaftaran publik pertama
- WHEN pengguna publik pertama membuat akun
- THEN akun itu berperan pengguna biasa, bukan admin

### Requirement: Tindakan global dibatasi peran operator
Backup/restore seluruh database, perubahan skill bawaan, pengaturan
provider terpusat, dan info sistem sensitif TIDAK BOLEH tersedia bagi
pengguna biasa. Pengguna hanya boleh mengekspor dan menghapus data
miliknya sendiri.

#### Scenario: Pengguna biasa meminta backup global
- WHEN pengguna biasa memanggil tindakan backup seluruh database
- THEN server menolak tindakan itu

### Requirement: AI terpusat mempunyai kuota dan rem biaya
Setiap panggilan AI publik HARUS melewati AI gateway yang memeriksa
akun/tamu, kuota, batas token masukan/keluaran, timeout, dan pagu
anggaran layanan. Pemakaian HARUS tercatat dalam satuan yang dapat
dijelaskan kepada pengguna dan biaya yang dapat diaudit operator.
Sistem TIDAK BOLEH memakai kunci API gratis pribadi pemilik proyek
untuk melayani publik.

#### Scenario: Kuota pengguna habis
- WHEN pengguna menjalankan tool AI setelah jatahnya habis
- THEN sistem menolak sebelum memanggil model dan menjelaskan sisa
  jatah serta pilihan berikutnya dalam bahasa awam

#### Scenario: Pagu anggaran layanan tercapai
- WHEN biaya AI harian/bulanan mencapai pagu yang disetujui
- THEN pekerjaan AI berbayar baru dihentikan atau diantrekan secara
  jujur sebelum tagihan melewati pagu

### Requirement: Media berat berjalan sebagai pekerjaan antrean
Pemrosesan media berat publik HARUS berjalan di worker melalui antrean
tahan restart, bukan menahan permintaan API. Pengguna HARUS dapat
melihat status menunggu, berjalan, selesai, gagal, atau dibatalkan,
dan pekerjaan TIDAK BOLEH hilang hanya karena halaman ditutup.

#### Scenario: Halaman ditutup saat render
- WHEN pengguna menutup halaman setelah render diterima antrean
- THEN pekerjaan tetap tercatat dan status/hasilnya dapat dilihat
  saat pengguna kembali, selama masa simpan belum berakhir

### Requirement: File publik dibatasi dan dihapus sesuai retensi
Unggahan publik HARUS divalidasi menurut ukuran, jumlah, isi, codec,
durasi, dan resolusi yang relevan. File mentah, hasil, dan tautan unduh
HARUS mempunyai masa simpan yang dinyatakan dan dihapus otomatis.
Worker HARUS berjalan dengan batas CPU, memori, dan waktu.

#### Scenario: File terlalu besar atau berbahaya
- WHEN pengguna mengunggah file yang melewati batas atau tidak lulus
  pemeriksaan isi
- THEN sistem menolak dengan pesan awam tanpa menjalankan worker dan
  tanpa mengganggu pengguna lain

### Requirement: Privasi mode publik dinyatakan sebelum pemakaian
Sebelum teks atau file dikirim ke server/model terpusat, sistem HARUS
menyatakan dalam bahasa awam data apa yang dikirim, untuk apa, berapa
lama disimpan, dan cara menghapusnya. Janji privasi mode lokal TIDAK
BOLEH disalin ke mode publik bila alur datanya berbeda.

#### Scenario: Tool AI publik pertama kali dipakai
- WHEN pengguna pertama kali menjalankan tool AI terpusat
- THEN pengguna melihat penjelasan singkat bahwa teksnya diproses
  server/penyedia model dan dapat membatalkan sebelum pengiriman

### Requirement: Tanya Dokumenku tidak berubah diam-diam
Potongan dokumen Tanya Dokumenku TIDAK BOLEH dikirim ke model/provider
terpusat kecuali Sky menyetujui perubahan privasi itu dan pengguna
memberi persetujuan eksplisit untuk dokumen/sesi tersebut. Tanpa
persetujuan itu, sistem hanya boleh menampilkan potongan relevan,
prompt, atau jawaban dari jalur lokal yang dinyatakan.

#### Scenario: Pengguna tidak menyetujui pengiriman dokumen
- WHEN pengguna bertanya tentang dokumen tanpa menyetujui pengiriman
  potongan ke AI terpusat
- THEN sistem tidak mengirim potongan itu dan menjelaskan pilihan
  yang tersedia secara jujur

### Requirement: Kegagalan tidak mengarang hasil atau memotong kuota diam-diam
Bila model, worker, penyimpanan, atau antrean gagal, sistem TIDAK BOLEH
mengarang hasil. Sistem HARUS menjelaskan kegagalan dalam bahasa awam
dan menyatakan apakah kuota terpakai, dikembalikan, atau tidak
terpotong.

#### Scenario: Penyedia AI gagal
- WHEN penyedia AI terpusat tidak menjawab
- THEN pengguna menerima pesan gagal yang jujur, bukan hasil karangan,
  dan status kuotanya jelas

### Requirement: Layanan dapat dipantau, dicadangkan, dan dipulihkan
Layanan publik HARUS mempunyai log terstruktur tanpa isi pribadi secara
bawaan, metrik kesehatan/antrean/biaya, alert, audit admin, backup
terjadwal terenkripsi, dan latihan restore berkala sebelum disebut
final.

#### Scenario: Latihan pemulihan
- WHEN operator menjalankan latihan restore dari backup layanan
- THEN data uji dapat dipulihkan dan hasilnya dicatat tanpa memakai
  data pengguna sebagai bahan percobaan yang tidak aman

### Requirement: Kriteria final terukur sebelum klaim final
Produk TIDAK BOLEH disebut final tinggal pakai sebelum pengguna awam
dapat mencapai hasil pertama dari HP/komputer tanpa bantuan teknis,
tes isolasi dan penghapusan data lulus, rem biaya terbukti, pekerjaan
media tahan tutup halaman, dan target keandalan yang ditetapkan
terpenuhi selama masa uji yang disepakati.

#### Scenario: MVP masih terbatas
- WHEN sebagian tool/media masih beta atau hanya lokal
- THEN produk disebut MVP/publik terbatas dengan batasnya, bukan final
  setara untuk semua kemampuan
