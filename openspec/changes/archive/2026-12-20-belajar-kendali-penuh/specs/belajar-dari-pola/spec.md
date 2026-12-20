# Delta: belajar-dari-pola

## MODIFIED Requirements

### Requirement: Tidak ada yang berjalan atau tersimpan sendiri
Saran hanya boleh membuka tool atau menyimpan workflow atas klik
pengguna. Pengguna HARUS bisa "Lupakan pola ini" (muncul lagi
sendiri hanya bila hitungan bertambah ≥2), menampilkan lagi pola
yang dilupakan atas kliknya sendiri, mematikan saran, dan
menyalakan lagi saran yang dimatikan dari Beranda tanpa harus
membersihkan data browser.

#### Scenario: Saran dimatikan lalu dinyalakan lagi
- WHEN pengguna mengklik "Matikan saran ini"
- THEN Beranda menampilkan baris kecil bahwa saran sedang mati
  di browser ini, dengan tombol "Nyalakan lagi saran ini" yang
  mengembalikan panel seperti biasa

#### Scenario: Semua pola dilupakan
- WHEN semua pola terbukti sedang dilupakan
- THEN panel kecil tetap tampil dengan tombol menampilkan lagi
  pola yang dilupakan, bukan hilang tanpa jalan kembali
