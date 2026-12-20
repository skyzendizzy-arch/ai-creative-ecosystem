# Proposal: Tanya Dokumenku — simpan opt-in di browser ini

> Dasar persetujuan: mandat berdiri Sky menyerahkan prioritas
> teknis/rutin ke Muse dan meminta penyempurnaan dilanjutkan
> tanpa menunggu perintah (terakhir "lanjut penyempurnaan
> berikutnya" 2026-12-20 10:07 WIB); unggahan/publikasi tetap
> keputusan Sky. Perubahan ini menyentuh data pengguna dan
> mengubah requirement "Dokumen tidak disimpan" di spec hidup,
> jadi delta ini wajib menurut `openspec/README.md` dan dicatat
> sebelum kode ditulis. Arahnya konservatif: bawaan tetap tidak
> disimpan, penyimpanan hanya atas klik eksplisit pengguna.

## Kenapa

Batas jujur v5.47.0–v5.48.0 yang paling terasa pemula: dokumen
tidak disimpan sama sekali, jadi pindah halaman atau muat ulang
berarti unggah ulang. Untuk dokumen yang ditanya berulang
(menu/harga, SOP, catatan), gesekan itu nyata. Pola penyimpanan
browser yang jujur sudah ada di proyek (riwayat render Video
Pendek di IndexedDB, Konteksku di localStorage).

## Apa yang berubah

- Setelah dokumen terbaca, pengguna BOLEH mengklik "Simpan di
  browser ini" untuk menyimpan potongan teks + metadata dokumen
  (nama, jenis, halaman, jumlah potongan, tanggal simpan) di
  IndexedDB browser perangkat ini. File aslinya tidak disimpan.
- Maksimal 3 dokumen tersimpan; menyimpan yang keempat ditolak
  dengan bahasa awam (hapus satu dulu), tidak ada penghapusan
  diam-diam. Dokumen yang sama tidak diduplikasi.
- Dokumen tersimpan tampil sebagai daftar di Langkah 1 dengan
  tombol Lanjutkan (memuat potongannya, siap ditanya tanpa
  unggah ulang) dan Hapus dengan konfirmasi; hapus benar-benar
  menghapus dari IndexedDB.
- Teks UI id/en menjelaskan apa adanya: bawaan tidak disimpan;
  yang disimpan hanya di browser ini, tidak diunggah ke
  internet/layanan luar; hilang bila data browser dibersihkan
  atau ganti browser/perangkat; di komputer bersama orang lain
  yang memakai browser yang sama bisa membukanya.
- Mesin aplikasi (backend) tetap tidak menyimpan dokumen ke
  disk/database; potongan tetap tidak dikirim ke provider
  eksternal. Spec tersentuh: `openspec/specs/tanya-dokumenku/`.

## Yang sengaja tidak dikerjakan

- Sinkron antar perangkat, simpan di server/cloud, enkripsi
  kata sandi, tanya banyak dokumen sekaligus, simpan file asli.
- Item yang dilewati Sky tidak disentuh.

## Risiko dan batas jujur

- Dokumen tersimpan bisa dibuka siapa pun yang memakai browser
  yang sama di perangkat itu; dinyatakan di UI, bukan disembunyikan.
- Penyimpanan browser bisa ditolak/dibersihkan browser (mode
  privat, kuota); kegagalan simpan dilaporkan bahasa awam,
  dokumen yang sedang terbuka tetap bisa ditanya.
- Yang tersimpan potongan teks hasil ekstraksi (maks 400
  potongan dari batas yang sudah ada), bukan file asli — gambar/
  tata letak dokumen tidak ikut.
