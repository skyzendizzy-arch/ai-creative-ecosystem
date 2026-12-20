# Delta: tanya-dokumenku — simpan opt-in di browser ini

## MODIFIED Requirements

### Requirement: Dokumen tidak disimpan kecuali pengguna memilih
Bawaannya dokumen dan potongannya TIDAK BOLEH disimpan di mana
pun: hanya hidup di memori sesi halaman, dan mesin aplikasi
TIDAK BOLEH menyimpannya ke disk/database. Pengguna BOLEH secara
eksplisit memilih menyimpan potongan teks + metadata dokumen
(bukan file asli) di penyimpanan browser perangkat ini saja
(IndexedDB), maksimal 3 dokumen, supaya bisa dilanjutkan tanpa
unggah ulang. UI HARUS menyatakan apa adanya: hanya di browser
ini, tidak diunggah ke internet/layanan luar, hilang bila data
browser dibersihkan/ganti browser/perangkat, dan bisa dibuka
orang lain yang memakai browser yang sama. Hapus HARUS
benar-benar menghapus dari penyimpanan browser, dengan
konfirmasi. Menyimpan melebihi batas TIDAK BOLEH menghapus
dokumen lama diam-diam. Teks dokumen HARUS diperlakukan sebagai
data (dipagari anti prompt-injection), bukan perintah untuk
model. Nama file hanya label tampil, tidak pernah jadi path.

#### Scenario: Bawaan tidak disimpan
- WHEN pengguna mengunggah dokumen lalu memuat ulang halaman
  tanpa pernah mengklik simpan
- THEN dokumen harus diunggah lagi, sesuai yang dinyatakan di UI

#### Scenario: Simpan lalu lanjutkan
- WHEN pengguna mengklik "Simpan di browser ini", lalu pindah
  halaman/muat ulang dan kembali
- THEN dokumen tampil di daftar tersimpan dan tombol Lanjutkan
  memuat potongannya siap ditanya tanpa unggah ulang

#### Scenario: Hapus benar-benar menghapus
- WHEN pengguna menghapus dokumen tersimpan dan mengonfirmasi
- THEN dokumen hilang dari daftar dan tidak muncul lagi setelah
  muat ulang

#### Scenario: Batas tiga dokumen
- WHEN sudah ada 3 dokumen tersimpan dan pengguna menyimpan
  dokumen keempat
- THEN aplikasi menolak dengan bahasa awam dan meminta menghapus
  satu dulu, tanpa menghapus apa pun diam-diam
