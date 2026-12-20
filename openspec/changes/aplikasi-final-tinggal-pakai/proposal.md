# Proposal: Aplikasi final tinggal pakai

> Status: **menunggu persetujuan Sky**. Proposal ini hanya persiapan
> arsitektur. Kode aplikasi belum diubah, layanan eksternal belum
> dihubungi, akun belum dibuat, dan biaya belum dikeluarkan.
>
> Rencana lengkap dan audit kesenjangan ada di
> `docs/RENCANA_APLIKASI_FINAL.md`.

## Kenapa

Sky menegaskan pada 21 Desember 2026 bahwa AI Creative Ecosystem
nantinya dipakai banyak orang dan hasil finalnya harus tinggal pakai.
Pengguna tidak boleh direpotkan memasang Ollama, menjalankan zip atau
mesin lokal, mengurus kunci API, atau bergantung pada komputernya yang
menyala agar HP dapat memakai aplikasi.

Versi v5.52.0 belum memenuhi tujuan itu. Alamat web/PWA saat ini baru
menjadi tampilan dan katalog; AI serta media berat tetap bergantung
pada backend lokal pengguna. Backend yang ada juga belum aman dibuka
untuk publik karena data belum terpisah per pemilik, otorisasi tindakan
global belum cukup, belum ada kuota/biaya AI, antrean media tahan
restart, penyimpanan file terpusat, pemulihan akun, dan operasional
layanan.

## Apa yang berubah

- Menambah **edisi Publik Tinggal Pakai** sebagai PWA satu alamat untuk
  HP dan komputer, di samping edisi Lokal Privat dan Self-host.
- Pengguna publik tidak memasang Ollama, tidak menjalankan zip/mesin
  lokal, dan tidak memasukkan kunci API sendiri.
- Kemampuan ringan diprioritaskan berjalan di browser; data akun dan
  koordinasi berjalan di server ringan; media berat berjalan di worker
  antrean; 66 tool LLM dan chat AI memakai model terpusat melalui AI
  gateway berkuota.
- Data server dipisahkan per pemilik, admin tidak lagi lahir dari
  pendaftar pertama, dan tindakan global dibatasi peran operator.
- Kuota gratis dinyatakan terbatas dan dibiayai operator/sponsor atau
  pelanggan berbayar. Tidak ada klaim AI/media gratis tanpa batas.
- Peluncuran bertahap: fondasi internal, MVP publik terbatas, worker
  media beta, lalu publik umum setelah kriteria final terukur lulus.
- Kemampuan spec yang tersentuh: kemampuan baru
  `aplikasi-final-tinggal-pakai`, serta perilaku yang sudah ada di
  `tool-ai-skill-model-lokal`, `media-lab`, `riwayat`,
  `workflow-terjadwal`, `tanya-dokumenku`, `konteksku`, dan
  `percakapan-beranda`.

## Yang sengaja tidak dikerjakan

- Tidak membuka backend v5.52.0 apa adanya ke internet.
- Tidak memakai kunci API gratis pribadi Sky untuk semua pengguna.
- Tidak mengklaim semua 97 tool dan seluruh kemampuan Media Lab setara
  pada MVP.
- Tidak menghapus mode lokal/self-host.
- Tidak membuat APK/aplikasi native sebelum batas PWA terbukti.
- Tidak menghidupkan kembali item yang pernah dilewati Sky.
- Tidak membuat akun layanan, domain, pembayaran, atau deployment
  sebelum Sky menyetujui arah, pagu biaya, dan pemilik akun.

## Risiko dan batas jujur

- Layanan publik membutuhkan biaya berkala untuk server, database,
  storage, bandwidth, model AI, email, pemantauan, backup, dan
  dukungan. Pengguna dapat gratis dalam kuota, tetapi operator tetap
  membayar.
- Free tier hanya layak untuk uji terbatas; kuota, tidur layanan,
  syarat, dan ketersediaannya dapat berubah.
- Teks/file mode publik masuk server operator dan mungkin penyedia AI.
  Janji privasi mode lokal tidak boleh disalin tanpa perubahan yang
  dinyatakan jelas.
- Tanya Dokumenku saat ini berjanji potongan dokumen tidak dikirim ke
  provider eksternal. Mengubahnya membutuhkan persetujuan Sky dan
  persetujuan eksplisit pengguna.
- Media berat dapat antre dan dibatasi durasi/resolusi/ukuran agar
  biaya dan penyalahgunaan terkendali.
- Model terpusat tetap dapat salah; tool fakta/affiliate tidak boleh
  mengarang spesifikasi, harga, stok, atau klaim produk.
