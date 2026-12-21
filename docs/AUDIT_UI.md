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

## Status audit 2026-12-21 (v5.57.0 lokal)
- Kritik Sky: UI keseluruhan masih kurang berani, harus lebih
  clean, fungsi tool lebih terarah, dan wallpaper default seperti
  live wallpaper. Diagnosis: Beranda lama berupa hero katalog +
  mosaik studio + statistik; pengguna dipaksa memahami studio dan
  97 tool sebelum memilih hasil; sidebar menampilkan terlalu
  banyak item setara; latar statis generik.
- Perbaikan: pertanyaan hasil besar, Paket Konten Produk sebagai
  jalur utama dengan contoh hasil, tujuh jalur pekerjaan, katalog
  sebagai lapisan kedua, lima pintu navigasi utama, halaman jalur
  berjudul hasil, dan live wallpaper aurora CSS tanpa video,
  canvas, atau dependency baru. Gerak hanya transform tiga blob
  cahaya 34–42 detik plus sheen 26 detik; bisa dimatikan,
  berhenti pada `prefers-reduced-motion`, dan foto pengguna tetap
  menjadi latar bila dipasang.
- Screenshot sebelum/sesudah viewport sama: Beranda desktop
  1440×1000, Beranda HP 360×800, Beranda terang desktop, jalur
  desktop/HP, Paket Konten Produk desktop/HP. Overflow sesudah
  terukur 0 pada semua tangkapan; overflow Beranda HP sebelum
  27px hilang. Dua frame berjarak 8 detik membuktikan transform
  blob berubah.
- Batas jujur: blur besar belum diuji pada HP kelas rendah nyata;
  kontras dinilai visual dan dari variabel tema lama, belum
  pengukuran piksel di semua posisi aurora. Penilaian Sky atas
  keberanian/clean/live wallpaper menentukan arah berikutnya.

## Status audit 2026-12-21 (v5.59.0 lokal, search bar)
- Masukan Sky: UI v5.58.0 sudah pas; sisanya search bar.
- Masalah lama: pill terlalu lebar/kosong di desktop dan bersaing
  dengan judul, ikon kecil, placeholder terpotong di HP 360px,
  tidak ada saran langsung sehingga pengguna selalu dilempar ke
  katalog penuh.
- Perbaikan: lebar maks 480px, ikon lingkaran pastel, fokus cincin
  hitam + halo pastel, Ctrl K kecil, tombol hapus, dropdown kaca
  membulat (jalur cepat saat kosong; maks 6 saran tool siap bahasa
  awam; klik/ArrowDown+Enter membuka tool; Escape menutup; kosong
  memberi contoh). HP: placeholder utuh, dropdown melebar dalam
  viewport, mode badge disembunyikan agar nama tool terbaca.
- Verifikasi: build bersih; E2E search-bar baru 4, katalog publik
  4, Ctrl+K/kosong/bahasa awam 4, outcome-home 5 — semua lulus;
  overflow 0 desktop/HP/gelap. Screenshot v5.59 sebelum/sesudah.
- Batas: blur dropdown belum diuji HP kelas rendah nyata.

## Status audit 2026-12-21 (v5.58.0 lokal)
- Referensi: lima gambar UI dari Sky. Prinsip yang diambil:
  panel kaca terang/pastel melayang di atas wallpaper lembut,
  sudut sangat membulat, bayangan halus, permukaan
  putih/transparan, ruang kosong lega, tipografi hitam bersih
  besar, teks pendukung abu lembut, navigasi pill/icon ringkas
  dengan item aktif jelas, kartu kategori/jalur pastel besar,
  CTA pill hitam, dan pratinjau hasil visual besar.
- Yang sengaja tidak disalin: aset gambar, teks, merek, nama
  produk/orang, ikon/logo pihak lain, konten contoh, dan layout
  persis referensi. Implementasi CSS/React ditulis sendiri di
  atas struktur Beranda/jalur/Paket Konten Produk yang sudah ada.
- Perbaikan: preset bawaan pengguna baru menjadi Pastel Kaca
  terang (pilihan tersimpan lama dihormati), shell sidebar/main
  melayang, navigasi pill hitam aktif, kartu tujuh jalur pastel,
  CTA hitam, panel jalur/Paket kaca, tema Gelap Pastel, live
  wallpaper pastel lembut yang bisa dimatikan dan berhenti pada
  reduced motion. Perbaikan HP 360px: judul/CTA Beranda tidak
  terpotong, sidebar tertutup tidak menyisakan bilah, kepala
  halaman jalur menumpuk rapi.
- Screenshot sebelum/sesudah viewport sama: Beranda desktop
  1440×1000, Beranda HP 360×800, jalur desktop/HP, Paket Konten
  Produk desktop/HP, plus Beranda tema gelap desktop. Overflow
  sesudah terukur 0 pada semua tangkapan.
- Batas jujur: blur/backdrop-filter besar belum diuji pada HP
  kelas rendah nyata; kontras dinilai visual dan dari variabel
  tema, belum pengukuran piksel di semua posisi wallpaper.
  Penilaian Sky menentukan apakah arah pastel kaca ini diterima
  sebelum unggah.


## Video & Clipper dari URL (v5.60.0 lokal)

Halaman Video & Clipper memakai panel kaca Pastel Kaca, dua kartu
pekerjaan yang membedakan renderer kita sendiri dari video generatif
yang belum tersedia, satu form URL dengan konfirmasi hak pakai, kartu
klip berperingkat, rincian skor, dan CTA pill hitam. Desktop, HP
360px, tema terang/gelap, English, fokus keyboard, dan reduced motion
diperiksa lewat E2E/screenshot v5.60. Blur HP kelas rendah nyata tetap
belum teruji.
