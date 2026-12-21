# Design: Pembuat Video dan Clipper dari URL

## Keputusan utama

1. **Satu pintu hasil, dua pekerjaan jelas.** Buat Video mengarah ke
   Paket Konten Produk/Video Pendek renderer kita; Clipper dari URL
   mengolah video yang sudah ada.
2. **Media langsung saja.** Hanya http/https menuju file
   .mp4/.webm/.mov/.m4v. Halaman platform ditolak bahasa awam dan
   pengguna ditawari unggah file yang berhak ia gunakan.
3. **SSRF fail-closed.** Kredensial URL, localhost/internal, port
   nonstandar, dan alamat non-publik ditolak. Semua hasil DNS harus
   publik; koneksi dibuka ke IP tervalidasi dengan SNI/sertifikat host
   asli. Redirect maksimal tiga dan divalidasi ulang.
4. **Batas keras.** Maksimal 200 MB, 2 jam, timeout unduhan, content-type
   video, nama file acak aman, dan file sementara 24 jam.
5. **Privasi dan pemilik.** URL lengkap tidak disimpan; hanya host, nama
   file aman, metadata, transkrip segmen, dan usulan. Pekerjaan terikat
   `owner_id` bila akun aktif; pengguna lain menerima 404.
6. **Skor transparan.** Hook 20, kelengkapan 15, energi kata 10,
   kejelasan 20, ritme 10, durasi 15, konteks mandiri 10. Labelnya skor
   potensi aturan tetap, bukan jaminan viral.
7. **Tanpa transkrip tetap jujur.** Kandidat hanya dari jeda/adegan/
   durasi, judul rentang waktu, transkrip kosong, dan faktor isi bernilai
   nol karena belum dinilai.
8. **Publik tertutup.** Endpoint berada di bawah `/api/media/` sehingga
   guard publik memblokirnya, dan modul mengulangi pemeriksaan
   fail-closed.

## Alur

Tempel URL → konfirmasi hak pakai → unduh aman → ffprobe → jeda/adegan →
transkripsi lokal bila tersedia → kandidat berperingkat → pilih kartu →
render 9:16 → pratinjau/unduh → hapus manual atau kedaluwarsa 24 jam.

## Alternatif yang ditolak

- **yt-dlp platform:** risiko ToS/hak cipta dan permukaan keamanan besar.
- **Mengunduh lewat FFmpeg dari URL mentah:** validasi SSRF/redirect/
  ukuran lebih sulit dikendalikan.
- **Skor AI tanpa label:** tidak jujur; penilaian semantik model hanya
  boleh menjadi pengaya berlabel dan berkuota di masa depan.
- **Membuka publik sinkron:** risiko biaya, penyalahgunaan, dan beban
  server sebelum worker antrean siap.
