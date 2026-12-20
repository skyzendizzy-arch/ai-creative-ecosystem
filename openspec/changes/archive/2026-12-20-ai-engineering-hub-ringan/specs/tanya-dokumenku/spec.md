# Delta Spec: tanya-dokumenku

## ADDED Requirements

### Requirement: Unggah dokumen sendiri, diekstrak lokal
Pengguna HARUS bisa mengunggah dokumen PDF, DOCX, TXT, atau
Markdown miliknya; teksnya HARUS diekstrak di mesin aplikasi
sendiri dan dipecah jadi potongan. File format lain, file rusak,
dan PDF tanpa teks tertanam HARUS ditolak/dilaporkan dengan bahasa
awam yang menyebut langkah berikutnya, bukan error mentah.

#### Scenario: PDF terbaca
- WHEN pengguna mengunggah PDF berisi teks
- THEN halaman menyatakan dokumen siap ditanya beserta jumlah
  potongannya, dan pertanyaan bisa diajukan

#### Scenario: File salah
- WHEN pengguna mengunggah file .exe atau PDF hasil scan
- THEN aplikasi menolak dengan bahasa awam dan menyebut format
  yang didukung / arahan OCR, tanpa mengarang isi dokumen

### Requirement: Potongan relevan dicari aturan tetap, dilabeli bukan AI
Pencarian potongan yang relevan dengan pertanyaan HARUS memakai
skor kata kunci lokal (tanpa database vektor, tanpa API) dan
HARUS dilabeli aturan tetap, bukan AI, termasuk batasnya:
memahami kata, bukan makna.

#### Scenario: Pertanyaan cocok dengan isi
- WHEN pengguna bertanya memakai kata yang ada di dokumen
- THEN potongan paling relevan terpilih dan ditampilkan sebagai
  sumber beserta nama dokumen dan halamannya bila ada

### Requirement: Jawaban hanya dari dokumen, sumber selalu tampil
Jawaban HARUS disusun model lokal Ollama hanya berdasarkan
potongan terpilih, dan sumber potongannya HARUS selalu ditampilkan
di samping jawaban supaya pengguna bisa memeriksa. Potongan
dokumen TIDAK BOLEH dikirim ke provider eksternal.

#### Scenario: Model lokal tersedia
- WHEN pengguna bertanya dan Ollama punya model
- THEN jawaban tampil bersama kutipan sumbernya

### Requirement: Tanpa model dan tidak ditemukan tetap jujur
Bila tidak ada model lokal, sistem TIDAK BOLEH mengarang jawaban:
yang tampil potongan paling relevan + prompt siap pakai + panduan
memasang Ollama. Bila tidak ada potongan yang cukup relevan,
sistem HARUS menyatakan jawaban tidak ditemukan di dokumen.

#### Scenario: Belum ada model
- WHEN pengguna bertanya tanpa Ollama/model
- THEN potongan relevan dan prompt siap pakai tampil, tanpa
  jawaban karangan

#### Scenario: Di luar isi dokumen
- WHEN pertanyaan tidak berhubungan dengan isi dokumen
- THEN aplikasi menyatakan tidak ditemukan di dokumen ini dan
  menyarankan kata yang mirip isi dokumen

### Requirement: Dokumen tidak disimpan
Dokumen dan potongannya TIDAK BOLEH disimpan mesin aplikasi ke
disk/database; potongan hanya hidup di memori sesi halaman dan
batas itu HARUS dinyatakan di UI. Teks dokumen HARUS diperlakukan
sebagai data (dipagari), bukan perintah untuk model.

#### Scenario: Muat ulang halaman
- WHEN pengguna memuat ulang atau pindah halaman lalu kembali
- THEN dokumen harus diunggah lagi, sesuai yang dinyatakan di UI
