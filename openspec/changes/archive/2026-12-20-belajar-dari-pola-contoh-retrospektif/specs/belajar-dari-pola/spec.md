# Delta Spec: belajar-dari-pola (contoh retrospektif v5.43.0)

## ADDED Requirements

### Requirement: Hanya nama tool dan urutannya yang dibaca
Endpoint pola HARUS hanya membaca kolom ringan riwayat
(`tool_id`, `status`, `provider`, `created_at`); isi tulisan
pengguna TIDAK BOLEH dibaca.

#### Scenario: Pola terbukti berulang
- WHEN transisi tool A→B terjadi ≥3 kali di ≥2 hari kalender berbeda
- THEN kartu langkah berikutnya tampil dengan angkanya, berlabel aturan tetap bukan AI

### Requirement: Tidak ada yang berjalan atau tersimpan sendiri
Saran hanya boleh membuka tool atau menyimpan workflow atas klik
pengguna; pengguna HARUS bisa melupakan pola dan mematikan saran.
