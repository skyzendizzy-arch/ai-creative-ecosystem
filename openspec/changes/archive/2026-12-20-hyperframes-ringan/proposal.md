# Proposal: HyperFrames versi ringan — gaya teks adegan bergerak

> Disetujui Sky 2026-12-20 08:48 WIB ("terapkan") setelah laporan
> mempelajari heygen-com/hyperframes (Apache 2.0). Implementasi
> tulisan sendiri; tidak ada kode/teks HyperFrames yang disalin.

## Kenapa

Video Pendek kita teks captionnya diam. Video pendek yang enak
ditonton biasanya teksnya bergerak: muncul perlahan, bergeser naik,
atau kata yang sedang dibaca disorot satu per satu (caption
kinetik). HyperFrames menunjukkan nilai "video sebagai dokumen yang
bisa diedit per frame", tetapi cara mereka (HTML + Chrome headless +
Node) terlalu berat untuk perangkat sederhana pengguna kita.

## Apa yang berubah

- Pilihan **Gaya teks caption** di Langkah 1 Video Pendek (id/en):
  Diam (seperti sekarang), Muncul perlahan, Bergeser naik, dan
  Sorot kata per kata.
- Render tetap lokal dengan FFmpeg + Pillow yang sudah ada: teks
  digambar sebagai lapisan transparan lalu dianimasikan per adegan.
  Tanpa dependency baru, tanpa Chrome headless, tanpa Node.
- Pratinjau caption mencerminkan gaya terpilih.
- Gaya ikut tersimpan di resep JSON, preset seri, dan pengaturan
  render di riwayat; resep/preset lama tanpa gaya terbuka sebagai
  Diam (kompatibel mundur).
- Kemampuan spec yang tersentuh:
  `openspec/specs/video-pendek-seri/`.

## Yang sengaja tidak dikerjakan

- Kredit/model premium HeyGen, render cloud/AWS, akun HeyGen.
- Ketergantungan Node 22 + Chrome headless penuh, editor HTML bebas,
  katalog blok HyperFrames, remake video orang lain.
- Animasi bebas per frame di luar tiga gaya tetap ini.

## Risiko dan batas jujur

- Ini template/aturan tetap, **bukan AI** — dilabeli begitu di UI.
- Sorot kata per kata membagi waktu adegan rata per kata dari
  perkiraan durasi jumlah kata; bukan sinkronisasi ke suara asli
  (untuk itu ada transkripsi di Media Lab).
- Render gaya bergerak lebih lama daripada Diam karena tiap adegan
  dirender sebagai potongan video; dinyatakan apa adanya bila perlu.
