# Audit UI — lantai kualitas

Terinspirasi Hallmark (Nutlope/hallmark, MIT; dipelajari 2026-12-18,
konten ditulis ulang oleh Muse, bukan salinan).

## Lantai (tidak boleh dilanggar)
- Kontras teks cukup di tema gelap & terang
- Fokus keyboard selalu terlihat (:focus-visible)
- Hormati prefers-reduced-motion
- Tidak mengarang fakta/angka di tampilan
- Tata letak HP tidak rusak; menu bisa ditutup (Escape)
- Tidak ada tombol mati / fitur palsu

## Refleks yang dihindari (ciri "AI slop")
- Label kapital ber-tracking di atas setiap judul
- Satu kata berwarna di judul besar sebagai satu-satunya aksen
- Halaman penuh bingkai kosong / hanya foto
- Formulir yang bilang terima kasih tanpa mengirim apa pun
- Pesan teknis membingungkan (mis. "jalankan uvicorn")

## Status audit 2026-12-18
- Fokus keyboard: ada. Reduced motion: ditambahkan v4.8.0.
- Pesan mesin: bahasa awam sejak v4.7.0.
- Kontras teks redup terukur: tema terang 5,45:1 (latar) dan 5,83:1
  (putih); tema gelap 7,88:1 dan 6,88:1 — semua lolos WCAG AA (>=4,5:1).
- Lebar HP 360px diperiksa via tangkapan layar: tata letak utuh,
  bilah pencarian tidak lagi mendorong tombol tema keluar layar.

## Status audit 2026-12-20 malam (v5.52.0 lokal)
- Arah visual: prinsip umum Krea + Linear + hero premium Framer,
  implementasi sendiri; tidak ada aset/kode/teks referensi disalin.
- Screenshot sebelum/sesudah desktop 1440px dan HP 360px untuk
  Beranda chat kosong/percakapan, katalog, tool, Pengaturan tema,
  foto latar sendiri, pemutar video, dan pratinjau foto; overflow
  horizontal terukur 0 pada semua tangkapan sesudah.
- Kontras preset terukur dari variabel CSS: teks utama terhadap
  latar 12,63:1–18,73:1; teks redup terhadap permukaan
  6,24:1–9,69:1 — semua lolos WCAG AA untuk teks normal.
- Chat, tema, dan pratinjau media memakai fokus keyboard yang
  terlihat, label aria pada pemutar/pratinjau, reduced motion, dan
  tidak ada autoplay bersuara.
- Batas jujur: foto latar pengguna bisa sangat terang/ramai;
  overlay bawaan 76% + blur membantu, tetapi pengguna tetap bisa
  menaikkan penutup sampai 94% bila fotonya mengganggu teks.

## Status audit 2026-12-21 (v5.56.0 lokal)
- Kritik Sky: UI Paket Konten Produk v5.55.0 kurang menarik dan
  kurang to the point. Diagnosis: formulir/admin, terlalu banyak
  elemen setara, navigasi/pencarian mengganggu, isian sebelum nilai
  hasil, langkah tidak progresif, hook terduplikasi sebagai input,
  aksi sekunder/destruktif bersaing, dan judul panjang di HP.
- Perbaikan: wizard fokus Produk → Hook → Paket siap posting;
  sidebar/pencarian disembunyikan selama alur; contoh hasil sejak
  awal; satu komposer dan CTA dominan; detail opsional progressive
  disclosure; kartu radio hook besar; pratinjau hasil dengan sunting
  kontekstual; hierarki aksi tegas.
- Screenshot sebelum/sesudah viewport sama: desktop 1440×1000
  tahap awal/hook/paket, HP 360×800 tahap awal/paket, plus desktop
  tema terang. Overflow HP terukur 0 dalam E2E/screenshot.
- Batas jujur: ini perbaikan hierarki dan fokus, bukan bukti
  problem–solution fit; penilaian selera Sky berikutnya menentukan
  apakah arah visual ini diterima.
