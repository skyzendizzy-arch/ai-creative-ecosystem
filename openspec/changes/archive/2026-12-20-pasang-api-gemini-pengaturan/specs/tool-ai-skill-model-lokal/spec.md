# Delta: Pasang API Gemini dari halaman Pengaturan

## ADDED Requirements

### Requirement: Provider internet opsional bisa dipasang dari Pengaturan
Pengguna HARUS bisa memasang provider AI internet yang kompatibel
OpenAI dari halaman Pengaturan tanpa environment variable, dengan
pilihan siap pakai Gemini (alamat terisi otomatis, tinggal tempel
kunci + nama model yang bisa diganti) dan pilihan layanan lain
manual. Provider ini TIDAK BOLEH menjadi syarat memakai aplikasi;
Ollama lokal dan tool tanpa model tetap jalan tanpanya.

#### Scenario: Pasang Gemini
- WHEN pengguna memilih Gemini, menempel kunci API, lalu menyimpan
- THEN status menunjukkan Gemini + model terpasang dengan kunci
  tersamar (••••), dan tool AI bisa memakai provider itu

#### Scenario: Urutan pakai eksplisit
- WHEN pengguna memilih "layanan internet dulu"
- THEN tool AI memakai provider internet sebelum Ollama; bawaan
  otomatis tetap Ollama lokal dulu

### Requirement: Kunci API tidak pernah bocor ke halaman web atau cadangan
Kunci yang dipasang dari Pengaturan HARUS disimpan hanya di mesin
lokal di luar database (tidak ikut cadangan ZIP), TIDAK BOLEH
dikembalikan ke frontend, tampil di status/log/riwayat/ekspor,
atau muncul di pesan error. Status hanya boleh menyebut layanan,
model, dan bahwa kunci sudah terpasang. Kunci HARUS bisa dihapus
dengan konfirmasi, dan bila akun multi-pengguna aktif hanya admin
yang boleh mengubah/menghapus/menguji.

#### Scenario: Status sesudah simpan
- WHEN pengguna membuka lagi Pengaturan sesudah menyimpan kunci
- THEN kunci tidak ditampilkan; hanya "sudah terpasang ••••"

#### Scenario: Cadangan data
- WHEN pengguna mengunduh cadangan ZIP
- THEN file cadangan tidak memuat kunci API

### Requirement: Environment lama mengalahkan simpanan Pengaturan
Bila `ACE_EXTERNAL_BASE_URL` + `ACE_EXTERNAL_MODEL` terisi di
environment mesin aplikasi, konfigurasi environment HARUS yang
dipakai dan prioritas itu HARUS dinyatakan di UI, supaya simpanan
halaman Pengaturan tidak diam-diam tidak berpengaruh.

#### Scenario: Environment terisi
- WHEN environment provider terisi dan pengguna membuka Pengaturan
- THEN UI menyatakan pengaturan mesin (environment) yang sedang
  dipakai mengalahkan simpanan halaman ini

### Requirement: Tes koneksi nyata dan jujur
Tombol tes koneksi HARUS benar-benar memanggil penyedia sekali dan
melaporkan hasil bahasa awam yang membedakan berhasil, kunci
salah, kuota habis, model tidak ditemukan, dan tidak ada
internet sejauh respons penyedia memungkinkan, tanpa membocorkan
kunci dan tanpa mengarang keberhasilan.

#### Scenario: Kunci salah
- WHEN penyedia menolak kunci (401/403)
- THEN hasil tes menyatakan kunci ditolak, bukan "berhasil"

### Requirement: Tanya Dokumenku tetap lokal
Potongan dokumen Tanya Dokumenku TIDAK BOLEH dikirim ke provider
internet walaupun provider itu terpasang dan dipilih lebih dulu;
jawabannya tetap hanya dari Ollama lokal atau potongan + prompt.

#### Scenario: Gemini terpasang, tanya dokumen
- WHEN provider internet terpasang dan pengguna bertanya di
  Tanya Dokumenku tanpa Ollama
- THEN yang tampil potongan relevan + prompt, bukan jawaban dari
  provider internet
