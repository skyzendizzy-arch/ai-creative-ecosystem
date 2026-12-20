# Delta: Panel Kalimat Bebas

## ADDED Requirements

### Requirement: Kata awam kategori tool baru dikenali
Panel Beranda dan pencarian HARUS mengenali kata awam untuk tool
baru — mis. "ambil intisari artikel ini" → Ambil Wawasan,
"nilai captionku" → Nilai Kontenku, "rapikan promptku" →
Perbaiki Promptku, "cek klaim ini bener ga" → Bedah Klaim,
"rapikan tulisanku" → Perbaiki Tulisanku — dengan aturan tetap
berlabel bukan AI, dan panel tetap hanya mengarahkan.

#### Scenario: Kalimat awam tool baru
- WHEN pengguna menulis "nilai captionku dong" di Beranda
- THEN saran Nilai Kontenku tampil dan bisa diklik membuka tool-nya
