# Proposal: Pembuat Video dan Clipper dari URL

> Status: diterapkan lokal di v5.60.0, belum live. Sky menyetujui arah
> pengembangan fondasi ini pada 21 Desember 2026; unggahan, deploy,
> akun layanan, provider, dan biaya tetap membutuhkan persetujuan terpisah.

## Kenapa

Sky menilai pengguna yang mencari tools lengkap sangat menginginkan
pembuat video milik aplikasi sendiri dan clipper yang cukup memakai URL,
lalu aplikasi membaca video dan menentukan bagian berpotensi viral.
Keyakinan itu adalah hipotesis permintaan yang penting, tetapi belum
bukti problem–solution fit.

Audit kemampuan nyata:

- Video Pendek sudah merupakan renderer milik aplikasi dari naskah dan
  aset pengguna, bukan model generatif text-to-video.
- Auto-clipper unggahan sudah ada: transkripsi Whisper lokal, jeda,
  adegan, skor aturan tetap, subtitle, dan render 9:16.
- Belum ada pintu masuk URL yang aman dan terarah.

## Apa yang berubah

- Satu halaman Video & Clipper yang mudah ditemukan dari jalur video,
  pencarian, navigasi, dan halaman Clipper tanpa mengalahkan Paket
  Konten Produk sebagai jalur utama.
- Penjelasan jujur perbedaan renderer Buat Video kita sendiri dan video
  generatif AI dari teks yang belum tersedia.
- Clipper dari URL lokal untuk tautan file video langsung
  .mp4/.webm/.mov/.m4v yang pengguna konfirmasi hak pakainya.
- Perlindungan SSRF, batas ukuran/durasi/waktu/content-type, redirect
  tervalidasi, file sementara 24 jam, dan isolasi pemilik.
- Kartu klip berperingkat 15–60 detik dengan rincian skor potensi,
  alasan, judul dari isi nyata, transkrip, pratinjau hasil render, dan
  render vertikal 9:16 dengan caption bila transkrip tersedia.
- Edisi publik tetap fail-closed sampai worker media publik aman.

## Yang sengaja tidak dikerjakan

- Tidak memakai yt-dlp/scraping YouTube, TikTok, Instagram, atau
  platform lain tanpa dasar izin/ToS yang jelas.
- Tidak melewati DRM, login, paywall, atau pembatasan platform.
- Tidak mengklaim skor sebagai jaminan viral atau prediksi AI.
- Tidak menambahkan model generatif video, dependency berat, provider
  berbayar, atau tombol palsu.
- Tidak membuka fitur ini di edisi publik sebelum worker media,
  penyimpanan, kuota, moderasi, dan penanganan penyalahgunaan siap.

## Risiko dan batas jujur

- Konfirmasi hak pakai tidak membuktikan kepemilikan hak cipta.
- Skor aturan tetap dapat salah menilai humor, visual, tren, konteks
  budaya, dan kualitas rekaman.
- Tanpa transkripsi lokal, isi ucapan tidak dinilai dan tidak dikarang.
- Permintaan pengguna, penyelesaian alur, posting nyata, pemakaian
  ulang, dan kesediaan membayar masih harus divalidasi.
