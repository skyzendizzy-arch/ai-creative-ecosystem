# Workflow dan Jadwal

> Spec hidup perilaku saat ini (v5.43.0, ditulis v5.44.0). Bahasa
> Indonesia sederhana karena ini dokumen internal pengembang, bukan
> teks antarmuka (antarmuka tetap id/en).
> Tujuan: alur multi-tool bisa disimpan, dijalankan manual/otomatis, dan dijadwalkan tanpa mentok.
> Bukti: Endpoint workflows/schedules di `backend/app/main.py` (`_run_due_schedules`), E2E jadwal v5.39.0.

## Requirements

### Requirement: Jadwal bisa dibuat dari contoh, pembuat, dan alur tersimpan
Tombol Jadwalkan HARUS ada di contoh alur siap pakai, pembuat alur
("Simpan & Jadwalkan…"), dan alur tersimpan; alur dari
contoh/pembuat disimpan dalam langkah konfirmasi yang sama dan
tidak ada yang berjalan sebelum pengguna klik "Ya, jadwalkan".

#### Scenario: Batal menjadwalkan
- WHEN pengguna membuka form jadwal lalu Batal
- THEN tidak ada alur tersimpan baru dan tidak ada jadwal yang dibuat

### Requirement: Form jadwal bahasa awam
Pilihan jadwal HARUS berbahasa awam (Tiap jam/6 jam/12 jam/hari/
minggu, atau atur sendiri 5–10080 menit), bahan langkah pertama
wajib diisi dengan alasan dinyatakan bila kosong.

### Requirement: Jadwal hanya berjalan saat mesin menyala
Aplikasi HARUS menyatakan jujur bahwa jadwal hanya berjalan saat
mesin aplikasi menyala di komputer pengguna; bila mati, jadwal
menunggu dan berjalan sekali saat mesin menyala lagi. Sistem TIDAK
BOLEH mengklaim jadwal berjalan di awan/24 jam.

#### Scenario: Mesin mati saat jadwal jatuh tempo
- WHEN mesin aplikasi mati melewati waktu jadwal
- THEN jadwal berjalan sekali saat mesin menyala lagi, bukan berkali-kali mengejar ketertinggalan
