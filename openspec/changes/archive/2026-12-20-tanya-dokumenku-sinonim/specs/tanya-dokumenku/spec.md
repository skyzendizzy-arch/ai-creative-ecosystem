# Delta: tanya-dokumenku — sinonim & kata awam id/en

## MODIFIED Requirements

### Requirement: Potongan relevan dicari aturan tetap, dilabeli bukan AI
Pencarian potongan yang relevan dengan pertanyaan HARUS memakai
skor kata kunci lokal (tanpa database vektor, embedding, atau API)
dan HARUS dilabeli aturan tetap, bukan AI, termasuk batasnya:
memahami kata dan sinonim/kata awam/singkatan umum id/en dua arah
(mis. duit↔harga↔price, tgl↔tanggal↔date), bukan makna. Kata
persis HARUS berbobot lebih tinggi daripada sinonim, dan gerbang
kejujuran TIDAK BOLEH dilonggarkan: satu kata umum yang kebetulan
sama (termasuk lewat sinonim) tidak cukup untuk mengklaim jawaban
ada di dokumen. Sumber HARUS menampilkan kata dokumen yang cocok
supaya pengguna melihat kenapa potongan itu dipilih.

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
