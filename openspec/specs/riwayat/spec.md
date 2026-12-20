# Riwayat

> Spec hidup perilaku saat ini (v5.43.0, ditulis v5.44.0). Bahasa
> Indonesia sederhana karena ini dokumen internal pengembang, bukan
> teks antarmuka (antarmuka tetap id/en).
> Tujuan: hasil pemakaian tool tercatat, bisa dicari/disaring/dihapus dengan angka sebenarnya.
> Bukti: Endpoint executions di `backend/app/main.py`, tes riwayat >1.000 di `backend/tests/test_api.py`, E2E Riwayat.

## Requirements

### Requirement: Hitungan dan saringan atas seluruh riwayat
Saringan per studio dan pencarian HARUS dikerjakan atas seluruh
riwayat, bukan hanya yang tampil; hitungan per studio HARUS angka
sebenarnya termasuk melebihi 1.000 entri.

#### Scenario: 1.010 riwayat
- WHEN riwayat berjumlah 1.010 dan pengguna menyaring studio Musik
- THEN jumlah yang cocok adalah jumlah sebenarnya dan daftar tampil bertahap 200 demi 200 sampai yang terlama

### Requirement: Studio tidak ditebak
Entri lama yang studionya tidak tercatat dan tool-nya tidak dikenal
lagi HARUS masuk kelompok "Studio tidak tercatat" dengan penjelasan
apa adanya.

### Requirement: Hapus selalu atas konfirmasi berjumlah
Hapus terpilih/semua/yang cocok HARUS didahului konfirmasi bahasa
awam yang menyebut jumlah sebenarnya dan bahwa hapus tidak bisa
dikembalikan; Batal TIDAK BOLEH menghapus apa pun.

#### Scenario: Batal menghapus
- WHEN pengguna klik Hapus semua lalu Batal
- THEN tidak ada riwayat yang terhapus
