# Proposal: Pasang API Gemini dari halaman Pengaturan

> Disetujui Sky 2026-12-20 19:22 WIB ("Buatkan cara mudah pasang
> API Gemini dari halaman Pengaturan"), setelah penjelasan bahwa
> jalur provider eksternal OpenAI-compatible sudah ada tetapi
> memasangnya lewat environment variable terlalu teknis untuk
> pemula. Kode ditulis sesudah persetujuan itu.

## Kenapa

Sky mau mencoba menambahkan API Gemini dan mengoperasikan setiap
tool dengannya. Jalur teknisnya sudah ada
(`ACE_EXTERNAL_BASE_URL`/`ACE_EXTERNAL_MODEL`/`ACE_EXTERNAL_API_KEY`),
tetapi mengisi environment variable di Windows bukan cara yang
mudah untuk pemula. Pengguna perlu cara tempel-kunci-lalu-tes dari
halaman Pengaturan, tanpa mengorbankan prinsip: tidak wajib, Rp0
tetap bisa, Ollama lokal tetap pilihan privat, kunci tidak bocor.

## Apa yang berubah

- Bagian baru di Pengaturan (id/en): "Model AI dari internet
  (opsional)" — pilihan siap pakai Gemini (alamat layanan terisi
  otomatis dari endpoint OpenAI-compatible resmi Google, pengguna
  tinggal tempel kunci API dan boleh mengganti nama model) plus
  "Layanan lain yang kompatibel" (alamat + model + kunci manual).
  Ada tautan ambil kunci gratis di Google AI Studio dan penjelasan
  jujur soal kuota, brief yang terkirim ke penyedia, dan Ollama
  lokal sebagai pilihan privat.
- Kunci disimpan hanya di mesin lokal (file terpisah di folder data
  backend, bukan database, jadi tidak ikut cadangan ZIP), tidak
  pernah dikembalikan ke halaman web (status hanya "sudah terpasang
  ••••" + layanan/model), tidak masuk log/riwayat/ekspor, bisa
  dihapus dengan konfirmasi. Bila akun multi-pengguna aktif, hanya
  admin yang boleh mengubah/menghapus/menguji.
- Pengaturan environment lama tetap dihormati dan mengalahkan
  simpanan halaman Pengaturan; prioritas itu dinyatakan di UI.
- Tombol "Tes koneksi" benar-benar memanggil penyedia sekali dan
  melaporkan hasil bahasa awam (berhasil, kunci salah, kuota
  habis, model tidak ditemukan, tidak ada internet) tanpa
  membocorkan kunci di pesan error.
- Pilihan urutan pakai yang eksplisit: otomatis (Ollama lokal
  dulu, perilaku lama) atau layanan internet dulu (untuk mencoba
  tool dengan Gemini). Bawaan tetap otomatis/local-first.
- Kalimat bebas Beranda ("pasang api gemini", "pakai gemini",
  English setara) mengarahkan ke Pengaturan bagian ini; panel
  hanya mengarahkan, tidak memasang apa pun sendiri.
- Kemampuan spec yang tersentuh:
  `openspec/specs/tool-ai-skill-model-lokal/`.

## Yang sengaja tidak dikerjakan

- Tidak ada kunci API bawaan/disediakan proyek, tidak ada akun
  Google dibuatkan, tidak ada biaya/langganan yang dijanjikan
  gratis selamanya (kuota penyedia bisa berubah).
- Tanya Dokumenku tetap tidak mengirim potongan dokumen ke
  provider eksternal — pagar yang sudah ada dipertahankan dan
  diuji.
- Tidak mengubah daftar tool/katalog (tetap 97 tools), tidak
  mengunggah rilis (keputusan unggah tetap di Sky).

## Risiko dan batas jujur

- Kunci tersimpan di folder data mesin lokal tanpa enkripsi
  tambahan (tidak ada dependency baru); siapa pun yang bisa
  mengakses folder data itu bisa membacanya. Dinyatakan apa
  adanya di UI dan dokumen. File dibuat dengan izin seketat yang
  didukung sistem operasi (0600 di Linux/macOS).
- Brief tool AI terkirim ke penyedia saat layanan internet
  dipakai; itu dinyatakan sebelum pengguna memasang kunci.
- Nama model Gemini bisa berubah/dipensiunkan Google; kolom model
  bisa diganti pengguna dan tes koneksi membedakan model tidak
  ditemukan dari kunci salah sejauh respons penyedia.
- Alamat layanan manual bisa menunjuk server mana pun yang
  kompatibel; hanya admin/pemilik mesin yang bisa mengubahnya,
  dan alamat harus http/https tanpa kredensial tertanam.
