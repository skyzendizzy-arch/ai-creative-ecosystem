# Pembuat Video dan Clipper dari URL

Status: **v5.61.0 lokal, belum live.** Live tetap v5.59.0. Fitur ini
adalah fondasi lokal untuk menguji hipotesis Sky bahwa pengguna tools
lengkap menginginkan pembuat video milik aplikasi dan clipper berbasis
URL. Permintaan itu belum terbukti problem–solution fit.

## Yang sudah ada sebelum v5.60.0

- **Video Pendek** adalah renderer milik AI Creative Ecosystem:
  naskah dibagi menjadi adegan, digabung dengan gambar/suara pengguna,
  caption, musik prosedural lokal, lalu dirender FFmpeg menjadi video.
  Ini bukan model generatif text-to-video.
- **Auto-clipper unggahan** sudah membaca video panjang lokal,
  mentranskripsi dengan Whisper bila terpasang, mendeteksi jeda/adegan,
  mengusulkan klip berperingkat, membuat subtitle, dan memotong 9:16.
- Katalog Clipper berisi tool media lokal; di edisi publik tool media
  tetap belum tersedia sampai worker media aman.

## Yang baru di v5.60.0 lokal

Halaman **Video & Clipper** menyatukan dua pekerjaan:

1. **Buat Video dari ide atau produk** — pintu ke Paket Konten Produk
   dan Buat Video dari naskah & gambar memakai renderer kita sendiri.
2. **Clipper dari URL** — tempel tautan file video langsung, konfirmasi
   hak pakai, analisis, pilih kartu klip, lalu pratinjau/render 9:16.

Video generatif AI dari teks dinyatakan belum tersedia karena
membutuhkan model GPU atau penyedia khusus. Tidak ada tombol palsu.

## URL yang didukung dan tidak didukung

Didukung:

- tautan publik langsung berakhiran `.mp4`, `.webm`, `.mov`, `.m4v`;
- http/https port standar;
- redirect maksimal tiga kali ke tautan file langsung lain yang lolos
  validasi yang sama;
- file maksimal 200 MB dan durasi maksimal 2 jam.

Tidak didukung:

- halaman YouTube, TikTok, Instagram, Facebook, X/Twitter, Twitch,
  Vimeo, Dailymotion, dan platform sejenis;
- tautan berkredensial, localhost/jaringan internal, alamat
  private/link-local/metadata, dan port khusus;
- login, paywall, DRM, atau pembatasan platform;
- yt-dlp/scraping platform tanpa dasar izin dan ketentuan layanan yang
  jelas.

Untuk video platform atau file yang tidak mempunyai tautan langsung,
pengguna diarahkan mengunggah file yang ia berhak gunakan.

## Cara skor potensi dihitung

Skor 0–100 adalah **perkiraan aturan tetap**, bukan AI dan bukan
jaminan viral:

| Faktor | Bobot | Sinyal |
|---|---:|---|
| Hook pembuka | 20 | kata pemicu rasa ingin tahu, pertanyaan, angka |
| Kelengkapan gagasan | 15 | akhir kalimat dan jumlah kalimat utuh |
| Energi kata | 10 | kata emosi/penekanan, tanda seru/tanya |
| Kejelasan | 20 | kepadatan ucapan dan sedikit jeda hening |
| Ritme | 10 | kestabilan segmen dan jeda antarucapan |
| Durasi | 15 | dekat target sekitar 40 detik |
| Bisa berdiri sendiri | 10 | pembuka tidak bergantung konteks, batas adegan |

Judul diambil dari ucapan pembuka nyata. Transkrip berasal dari
transkripsi lokal. Bila transkripsi belum terpasang/gagal, kandidat
hanya dinilai dari jeda, adegan, dan durasi; hook/kelengkapan/energi
bernilai nol, judul hanya rentang waktu, dan transkrip kosong.

Skor tidak memahami tren, humor visual, ekspresi wajah, kualitas
rekaman, audiens, waktu posting, atau algoritma platform. Pengguna
tetap harus menonton dan menilai klipnya.

## Keamanan, hak cipta, dan privasi

- Pengguna wajib mengonfirmasi video miliknya atau ia punya izin.
  Aplikasi tidak dapat membuktikan kepemilikan hak cipta.
- Semua alamat DNS harus publik. Koneksi dibuka ke IP tervalidasi
  dengan verifikasi sertifikat host asli untuk mengurangi DNS
  rebinding. Redirect, content-type, ukuran, dan timeout diperiksa.
- URL lengkap tidak disimpan di database. Host, nama file aman,
  metadata, segmen transkrip, dan usulan disimpan sementara.
- File sumber berada di folder data lokal, terikat pemilik akun bila
  autentikasi aktif, dapat dihapus manual, dan kedaluwarsa 24 jam.
- Edisi publik menolak endpoint ini sampai worker media antrean,
  object storage, kuota render, moderasi, dan anti-penyalahgunaan siap.

## Validasi berikutnya

Uji dengan kreator/clipper yang benar-benar mempunyai video panjang
dan hak pakai: apakah mereka selesai tanpa dibantu, memilih klip yang
diusulkan, benar-benar memposting, kembali memakai, dan bersedia
membayar. Bandingkan dengan cara manual/editor lain. Jangan membuka
platform atau generatif video hanya karena fiturnya terlihat menarik.
