# Tanya Dokumenku

> Spec hidup perilaku saat ini (v5.47.0). Bahasa Indonesia sederhana
> karena ini dokumen internal pengembang, bukan teks antarmuka
> (antarmuka tetap id/en).
> Tujuan: pengguna bertanya isi dokumennya sendiri dan mendapat
> jawaban model lokal yang sumbernya bisa diperiksa, tanpa dokumen
> disimpan dan tanpa jawaban karangan.
> Bukti: `backend/app/docqa.py`, endpoint `/api/doc-qa/*` di
> `backend/app/main.py`, `frontend/src/docqa.tsx`, kalimat bebas
> `wantsDocQa` di `frontend/src/awam.ts`,
> `backend/tests/test_doc_qa.py`, E2E Tanya Dokumenku.
> Pelajaran ringan patchy631/ai-engineering-hub (MIT), tulisan
> sendiri; catatan di `docs/BELAJAR_DARI_PROYEK_SERUPA.md` bagian 13.

## Requirements

### Requirement: Unggah dokumen sendiri, diekstrak lokal
Pengguna HARUS bisa mengunggah dokumen PDF, DOCX, TXT, atau
Markdown miliknya (maks 25 MB, PDF maks 500 halaman); teksnya
HARUS diekstrak di mesin aplikasi sendiri dan dipecah jadi
potongan (halaman PDF ikut tercatat). File format lain, file
rusak, dan PDF tanpa teks tertanam HARUS ditolak/dilaporkan dengan
bahasa awam yang menyebut langkah berikutnya (format didukung /
arahan OCR), bukan error mentah.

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
skor kata kunci lokal (tanpa database vektor, embedding, atau API)
dan HARUS dilabeli aturan tetap, bukan AI, termasuk batasnya:
memahami kata, bukan makna. Satu kata umum yang kebetulan sama
TIDAK BOLEH cukup untuk mengklaim jawaban ada di dokumen.

#### Scenario: Pertanyaan cocok dengan isi
- WHEN pengguna bertanya memakai kata yang ada di dokumen
- THEN potongan paling relevan terpilih dan ditampilkan sebagai
  sumber beserta nama dokumen dan halamannya bila ada

### Requirement: Jawaban hanya dari dokumen, sumber selalu tampil
Jawaban HARUS disusun model lokal Ollama hanya berdasarkan
potongan terpilih, dan sumber potongannya HARUS selalu ditampilkan
di samping jawaban supaya pengguna bisa memeriksa. Potongan
dokumen TIDAK BOLEH dikirim ke provider eksternal walaupun
provider itu dikonfigurasi pengguna.

#### Scenario: Model lokal tersedia
- WHEN pengguna bertanya dan Ollama punya model
- THEN jawaban tampil bersama kutipan sumbernya

### Requirement: Tanpa model dan tidak ditemukan tetap jujur
Bila tidak ada model lokal, sistem TIDAK BOLEH mengarang jawaban:
yang tampil potongan paling relevan + prompt siap pakai + panduan
memasang Ollama. Bila tidak ada potongan yang cukup relevan,
sistem HARUS menyatakan jawaban tidak ditemukan di dokumen dan
menyarankan kata yang mirip isi dokumen.

#### Scenario: Belum ada model
- WHEN pengguna bertanya tanpa Ollama/model
- THEN potongan relevan dan prompt siap pakai tampil, tanpa
  jawaban karangan

#### Scenario: Di luar isi dokumen
- WHEN pertanyaan tidak berhubungan dengan isi dokumen
- THEN aplikasi menyatakan tidak ditemukan di dokumen ini

### Requirement: Dokumen tidak disimpan
Dokumen dan potongannya TIDAK BOLEH disimpan mesin aplikasi ke
disk/database; potongan hanya hidup di memori sesi halaman dan
batas itu HARUS dinyatakan di UI. Teks dokumen HARUS diperlakukan
sebagai data (dipagari anti prompt-injection), bukan perintah
untuk model. Nama file hanya label tampil, tidak pernah jadi path.

#### Scenario: Muat ulang halaman
- WHEN pengguna memuat ulang atau pindah halaman lalu kembali
- THEN dokumen harus diunggah lagi, sesuai yang dinyatakan di UI

### Requirement: Mudah ditemukan pemula
Halaman Tanya Dokumenku HARUS terjangkau dari menu, chip Beranda,
dan kalimat bebas Beranda ("tanya dokumenku", "chat sama pdfku",
English setara) dengan alur unggah → tanya → jawaban + sumber
dalam 3 langkah, id/en, dan tidak meluber di HP 360px. Ini halaman
khusus, bukan tool katalog (katalog tetap 97).
