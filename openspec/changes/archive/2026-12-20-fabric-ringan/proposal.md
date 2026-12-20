# Proposal: Fabric versi ringan (v5.45.0)

> Status: **disetujui Sky 2026-12-20 08:39 WIB** — Sky memilih
> "Terapkan versi ringan Fabric ke proyek kita" setelah laporan
> pembelajaran Fabric (danielmiessler/Fabric, lisensi MIT) dan
> penjelasan tiga hal menariknya. Persetujuan itu sekaligus
> persetujuan cakupan delta ini; kode ditulis sesudahnya.
> Semua isi tool/skill adalah tulisan sendiri — tidak ada isi
> pattern Fabric yang disalin.

## Kenapa

Tool kita kuat memahami bahasa pengguna, tetapi tiga hal masih
kurang: (1) hasil tool AI kadang melebar tanpa batas bentuk yang
tegas; (2) kategori "ambil wawasan / bedah klaim / nilai konten /
perbaiki tulisan & prompt" belum ada tool-nya, padahal itu
kebutuhan pemula yang nyata; (3) pengguna harus menulis ulang
gaya brand, audiens, dan produknya di setiap tool.

## Apa yang berubah

- **Konteksku** (kemampuan baru, `specs/konteksku/`): pengguna
  menyimpan latar sekali (nama, gaya brand, audiens, produk,
  catatan), memilih satu yang aktif di Beranda, lalu latar itu
  otomatis ikut ke tool AI — terlihat di halaman tool, bisa
  dimatikan per pemakaian, bisa diedit/dihapus (konfirmasi).
  Data hanya di browser perangkat ini (id/en).
- **5 tool baru tulisan sendiri** (katalog 92 → 97):
  Ambil Wawasan (extract, Writing), Bedah Klaim (analyze,
  Writing), Nilai Kontenku (rate, Creator), Perbaiki Tulisanku
  (improve, Writing), Perbaiki Promptku (meta, Writing).
  Lengkap skill persona + metrik sukses + anti-patterns,
  deskripsi id/en, dan kata awamnya dikenali pencarian +
  panel kalimat bebas Beranda ("ambil intisari artikel ini",
  "nilai captionku", "rapikan promptku", dst.).
- **Struktur output diperketat** pada 5 skill baru + 12 skill lama
  yang hasilnya paling sering melebar: batas maksimum yang tegas
  dan aturan "bahan kurang, bilang kurang" — bukan minimum paksa
  ala Fabric.
- Spec hidup terdampak: tool-ai-skill-model-lokal,
  panel-kalimat-bebas, plus spec hidup baru konteksku.

## Yang sengaja tidak dikerjakan

- Menyalin isi pattern Fabric, piping antar-tool ala Fabric,
  strategies, dan 240+ pattern-nya (katalog kita tetap kurasi).
- Menghidupkan tool yang dilewati Sky (YouTube Description,
  Content Repurposing, Content Calendar, Marketing Angle,
  Audience Persona) — tool baru tidak menabrak daftar itu.
- Konteksku tidak ikut workflow terjadwal/otomatis dan tidak
  disinkronkan ke mana pun; hanya halaman tool yang dipilih
  pengguna sendiri.

## Risiko dan batas jujur

- Nilai Kontenku dan Bedah Klaim adalah penilaian model lokal,
  bukan jaminan viral/FYP dan bukan pemeriksaan fakta ke sumber
  luar; itu dinyatakan di tool dan skill-nya. Klaim yang tidak
  bisa dicek dari bahan pengguna ditandai "belum terverifikasi",
  tidak dikarang benar/salah.
- Tanpa model, tool baru berperilaku sama seperti tool AI lain:
  prompt panduan jujur, bukan hasil karangan.
- Kualitas hasil tetap bergantung model lokal pengguna.
- Konteksku tersimpan per browser; membersihkan data browser
  menghapusnya, dan konteks yang ikut tercatat apa adanya di
  Riwayat pemakaian itu (transparan, bisa dihapus dari Riwayat).
