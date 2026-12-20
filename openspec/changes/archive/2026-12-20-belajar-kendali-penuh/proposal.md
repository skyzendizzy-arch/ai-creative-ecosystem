# Proposal: Belajar dari caramu — kendali penuh pengguna

> Dasar persetujuan: mandat berdiri Sky menyerahkan prioritas
> teknis/rutin ke Muse dan meminta penyempurnaan dilanjutkan
> tanpa menunggu perintah (terakhir "Unggah v5.48.0 sekarang,
> lalu lanjut penyempurnaan berikutnya" 2026-12-20 17:10 WIB);
> unggahan/publikasi tetap keputusan Sky. Delta singkat ini
> ditulis sebelum kode karena mengubah perilaku yang tertulis
> di spec hidup `belajar-dari-pola` (matikan/lupakan).

## Kenapa

Batas jujur sejak v5.43.0: tombol menyalakan lagi saran belum
ada. Sekali pengguna mengklik "Matikan saran ini", panel hilang
selamanya di browser itu — satu-satunya jalan kembali adalah
membersihkan data browser, yang juga menghapus simpanan lain.
Pola yang dilupakan juga tidak bisa ditampilkan lagi atas
keinginan pengguna; ia hanya muncul sendiri bila hitungannya
bertambah. Untuk pemula ini jebakan satu arah.

## Apa yang berubah

- Bila saran dimatikan, Beranda menampilkan satu baris kecil
  apa adanya ("Saran ... sedang mati di browser ini") dengan
  tombol "Nyalakan lagi saran ini". Kliknya menghapus tanda
  mati di browser ini dan panel kembali seperti biasa.
- Pola yang sedang dilupakan bisa ditampilkan lagi atas klik
  pengguna ("Tampilkan lagi pola yang dilupakan (N)"), termasuk
  bila semua pola sedang dilupakan (panel kecil tetap tampil
  dengan jalan kembali itu, bukan hilang tanpa jejak).
- Perilaku lama tetap: pola dilupakan muncul sendiri hanya
  bila hitungan bertambah ≥2; tidak ada yang berjalan/tersimpan
  sendiri; isi tulisan tetap tidak dibaca. Teks id/en.

## Yang sengaja tidak dikerjakan

- Memisahkan pola per pengguna, membedakan pola workflow dari
  manual (batas lama tetap dinyatakan), sinkron antar browser.
- Item yang dilewati Sky tidak disentuh.
