# Delta: Tool AI, AI Skill, dan Model Lokal

## MODIFIED Requirements

### Requirement: Katalog dan struktur output
Katalog menjadi 97 tool di 6 studio (66 model AI, 7 lokal,
24 media), tiap tool punya AI Skill sendiri. Skill baru kategori
extract/analyze/rate/improve/meta (Ambil Wawasan, Bedah Klaim,
Nilai Kontenku, Perbaiki Tulisanku, Perbaiki Promptku) dan 12
skill lama yang diperketat HARUS punya struktur output berbatas
maksimum tegas dan aturan "bahan kurang, bilang kurang" — bukan
minimum paksa, dan bukan mengarang pengisi.

#### Scenario: Bahan kurang
- WHEN pengguna menjalankan Bedah Klaim tanpa bahan yang cukup
- THEN hasil menyebut bahan yang kurang, bukan mengarang
  verifikasi fakta

#### Scenario: Nilai bukan jaminan
- WHEN pengguna menjalankan Nilai Kontenku
- THEN nilai dinyatakan sebagai penilaian model dengan alasan,
  tanpa janji viral/FYP

#### Scenario: Tanpa model tetap jujur
- WHEN tool baru dijalankan tanpa model tersedia
- THEN respons 503 berisi prompt panduan, bukan hasil karangan
