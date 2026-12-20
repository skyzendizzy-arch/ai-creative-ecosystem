# Video Pendek dan Seri

> Spec hidup perilaku saat ini (v5.46.0, ditulis v5.44.0). Bahasa
> Indonesia sederhana karena ini dokumen internal pengembang, bukan
> teks antarmuka (antarmuka tetap id/en).
> Tujuan: satu alur terpandu dari naskah + media milik pengguna sampai video jadi dan catatan seri.
> Bukti: `frontend/src/guided.tsx`, `backend/app/guided.py`, `POST /api/media/short-video`, catatan v5.12.0–v5.25.0 dan v5.46.0 di CHANGELOG.

## Requirements

### Requirement: Naskah milik pengguna, diperiksa sebelum render
Alur HARUS memakai naskah dan gambar/suara milik pengguna; tombol
buat video TIDAK BOLEH aktif sebelum daftar periksa (naskah, hak
atas gambar/suara, teks tampil persis naskah) dicentang. Pembagian
adegan adalah aturan tetap berlabel bukan AI.

#### Scenario: Belum mencentang daftar periksa
- WHEN pengguna sampai Langkah 3 tanpa mencentang pemeriksaan
- THEN tombol render tidak aktif dan alasannya terlihat

### Requirement: Tanpa unggah otomatis
Sistem TIDAK BOLEH mengunggah hasil ke platform mana pun; tanda
"sudah diposting" adalah catatan pengguna sendiri, bukan deteksi
otomatis, dan teks posting disediakan untuk salin manual.

#### Scenario: Episode selesai dirender
- WHEN render berhasil
- THEN pengguna mendapat pratinjau + unduh + teks posting siap salin, tanpa unggahan apa pun

### Requirement: Cadangan seri jujur soal isinya
Cadangan satu file HARUS menyatakan bahwa gambar, suara rekaman,
dan file video tidak ikut; preset bernama bentrok diberi penanda
"(impor)" tanpa menimpa, dan file yang salah ditolak tanpa mengubah
apa pun.

#### Scenario: Impor file yang salah
- WHEN pengguna mengimpor file yang bukan cadangan seri
- THEN impor ditolak dan data seri yang ada tidak berubah

### Requirement: Pengingat hanya di dalam aplikasi
Pengingat jadwal/cadangan seri hanya tampil di halaman Video
Pendek; sistem TIDAK BOLEH mengklaim notifikasi di luar aplikasi.

### Requirement: Gaya teks adegan bergerak, aturan tetap bukan AI
Pengguna HARUS bisa memilih gaya teks caption per video — Diam,
Muncul perlahan, Bergeser naik, atau Sorot kata per kata — dan
render lokal HARUS menerapkan gaya itu di setiap adegan. Gaya
adalah template/aturan tetap dan HARUS dilabeli bukan AI. Sistem
TIDAK BOLEH membutuhkan dependency baru berat (Chrome headless,
Node, layanan cloud) untuk gaya ini. Sorot kata per kata membagi
waktu adegan rata per kata; sistem TIDAK BOLEH mengklaimnya
sinkron dengan suara rekaman pengguna.

#### Scenario: Memilih Sorot kata per kata
- WHEN pengguna memilih gaya Sorot kata per kata lalu merender
- THEN tiap adegan menyorot kata secara berurutan selama adegan tampil, dan file hasil valid dengan dimensi/durasi sesuai pilihan

#### Scenario: Gaya tidak dikenal
- WHEN permintaan render membawa gaya teks di luar empat pilihan
- THEN render ditolak dengan pesan bahasa awam yang menyebut pilihan yang tersedia

### Requirement: Gaya tersimpan dan kompatibel mundur
Gaya teks HARUS ikut resep JSON, preset seri, dan pengaturan render
riwayat. Resep/preset lama tanpa gaya HARUS tetap terbuka sebagai
Diam, sama seperti tampilan aslinya.

#### Scenario: Membuka resep lama
- WHEN pengguna membuka resep dari sebelum gaya teks ada
- THEN resep terbuka normal dengan gaya Diam dan pengaturan lain tidak berubah

### Requirement: Riwayat render bisa diputar di aplikasi
Tiap Hasil Render Terakhir yang file-nya tersimpan HARUS punya
tombol Putar/Lihat yang membuka pemutar video inline dari blob
riwayat tanpa render ulang dan tanpa mengunduh dulu. Tombol Unduh
Lagi, Periksa Ulang, dan Hapus tetap ada; menutup pemutar atau
menghapus item membersihkan object URL. Pemutaran tidak boleh
autoplay bersuara.
