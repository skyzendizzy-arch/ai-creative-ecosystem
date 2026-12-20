# Belajar dari Caramu

> Spec hidup perilaku saat ini (v5.50.0, ditulis v5.44.0). Bahasa
> Indonesia sederhana karena ini dokumen internal pengembang, bukan
> teks antarmuka (antarmuka tetap id/en).
> Tujuan: saran langkah berikutnya dari pola urutan tool pengguna sendiri, transparan dan bisa dilupakan.
> Bukti: `GET /api/executions/patterns` di `backend/app/main.py`, panel Beranda, tes pola di `backend/tests/test_api.py` + 3 E2E v5.43.0.

## Requirements

### Requirement: Hanya nama tool dan urutannya yang dibaca
Endpoint pola HARUS hanya membaca kolom ringan riwayat
(`tool_id`, `status`, `provider`, `created_at`); isi tulisan
pengguna (`inputs`/`output`) TIDAK BOLEH dibaca. Hanya eksekusi
`completed`, maks. 200 terakhir dalam 90 hari; entri `no-model`,
olahan Media Lab, tool di luar katalog, dan lima tool yang dilewati
pemilik TIDAK BOLEH dihitung/disarankan.

#### Scenario: Pola terbukti berulang
- WHEN transisi tool A→B terjadi ≥3 kali di ≥2 hari kalender berbeda (dihitung sekali per hari)
- THEN kartu langkah berikutnya tampil dengan angkanya ("sudah N kali di M hari berbeda"), berlabel aturan tetap bukan AI

#### Scenario: Di bawah ambang
- WHEN pola belum mencapai ambang atau pengguna baru tanpa riwayat
- THEN panel tidak tampil sama sekali, bukan panel kosong

### Requirement: Tidak ada yang berjalan atau tersimpan sendiri
Saran hanya boleh membuka tool atau menyimpan workflow atas klik
pengguna ("Jadikan workflow" menyimpan "Cara kerjaku: X → Y" tanpa
menjalankan apa pun dan tanpa membuat ganda). Pengguna HARUS bisa
"Lupakan pola ini" (muncul lagi sendiri hanya bila hitungan
bertambah ≥2), menampilkan lagi pola yang dilupakan atas kliknya
sendiri (termasuk bila semua pola dilupakan), mematikan saran,
dan menyalakan lagi saran yang dimatikan dari Beranda tanpa
membersihkan data browser (v5.50.0).

### Requirement: Batas pola dinyatakan
Kaki panel HARUS menyatakan: pola bisa berasal dari langkah
workflow (tidak bisa dibedakan dari pemakaian manual), riwayat
tidak dipisah per pengguna sehingga di mesin bersama pola semua
pengguna tercampur sedangkan penolakan tersimpan per-browser, dan
menghapus riwayat menghapus polanya juga.
