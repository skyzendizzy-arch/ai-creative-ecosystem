# Tanya Dokumenku

> Spec hidup perilaku saat ini (v5.49.0). Bahasa Indonesia sederhana
> karena ini dokumen internal pengembang, bukan teks antarmuka
> (antarmuka tetap id/en).
> Tujuan: pengguna bertanya isi dokumennya sendiri dan mendapat
> jawaban model lokal yang sumbernya bisa diperiksa, tanpa jawaban
> karangan; dokumen bawaan tidak disimpan, kecuali pengguna sendiri
> memilih menyimpannya di browser perangkatnya (v5.49.0).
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
memahami kata dan sinonim/kata awam/singkatan umum id/en dua arah
(mis. duit↔harga↔price, tgl↔tanggal↔date, sejak v5.48.0), bukan
makna. Kata persis HARUS berbobot lebih tinggi daripada sinonim,
dan satu kata umum yang kebetulan sama (termasuk lewat sinonim)
TIDAK BOLEH cukup untuk mengklaim jawaban ada di dokumen. Sumber
HARUS menampilkan kata dokumen yang cocok dengan pertanyaan.

#### Scenario: Pertanyaan cocok dengan isi
- WHEN pengguna bertanya memakai kata yang ada di dokumen
- THEN potongan paling relevan terpilih dan ditampilkan sebagai
  sumber beserta nama dokumen dan halamannya bila ada

#### Scenario: Bertanya dengan kata awam / bahasa lain
- WHEN pengguna bertanya "berapa duit kopi susu gula aren?" atau
  "what is the price of the coffee?" pada dokumen berkata
  "seharga … kopi …"
- THEN potongan menu terpilih sebagai sumber, kata cocoknya
  ditampilkan, dan jawaban/prompt hanya berasal dari potongan itu

#### Scenario: Sinonim tidak mengarang keberadaan jawaban
- WHEN pertanyaan memakai kata bersinonim tetapi isinya di luar
  dokumen (mis. "berapa harga roket ke bulan?")
- THEN aplikasi tetap menyatakan tidak ditemukan di dokumen ini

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

### Requirement: Dokumen tidak disimpan kecuali pengguna memilih
Bawaannya dokumen dan potongannya TIDAK BOLEH disimpan di mana
pun: hanya hidup di memori sesi halaman, dan mesin aplikasi
TIDAK BOLEH menyimpannya ke disk/database. Pengguna BOLEH secara
eksplisit memilih menyimpan potongan teks + metadata dokumen
(bukan file asli) di penyimpanan browser perangkat ini saja
(IndexedDB, sejak v5.49.0), maksimal 3 dokumen, supaya bisa
dilanjutkan tanpa unggah ulang. UI HARUS menyatakan apa adanya:
hanya di browser ini, tidak diunggah ke internet/layanan luar,
hilang bila data browser dibersihkan/ganti browser/perangkat,
dan bisa dibuka orang lain yang memakai browser yang sama.
Hapus HARUS benar-benar menghapus dari penyimpanan browser,
dengan konfirmasi. Menyimpan melebihi batas TIDAK BOLEH
menghapus dokumen lama diam-diam. Teks dokumen HARUS
diperlakukan sebagai data (dipagari anti prompt-injection),
bukan perintah untuk model. Nama file hanya label tampil, tidak
pernah jadi path.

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

### Requirement: Mudah ditemukan pemula
Halaman Tanya Dokumenku HARUS terjangkau dari menu, chip Beranda,
dan kalimat bebas Beranda ("tanya dokumenku", "chat sama pdfku",
English setara) dengan alur unggah → tanya → jawaban + sumber
dalam 3 langkah, id/en, dan tidak meluber di HP 360px. Ini halaman
khusus, bukan tool katalog (katalog tetap 97).
