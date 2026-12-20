# Proposal (contoh retrospektif): Belajar dari Caramu

> **Label jujur:** contoh ini ditulis *sesudah* fiturnya rilis di
> v5.43.0, sebagai contoh bentuk delta untuk perubahan besar. Ini
> bukan proposal yang mendahului kode — persetujuan Sky dan
> pengerjaannya terjadi lebih dulu (2026-12-20, pola Hermes Agent).
> Isinya merangkum keputusan yang benar-benar diambil saat itu.

## Kenapa

Aplikasi sudah memahami kalimat yang ditulis pengguna, tetapi belum
memakai cara pengguna benar-benar bekerja. Bila urutan tool yang
sama berulang terbukti, menyarankan langkah berikutnya menghemat
klik dan membantu pemula menemukan alur kerjanya sendiri.

## Apa yang berubah

- Panel "🔁 Belajar dari caramu" di Beranda (id/en): kartu langkah
  berikutnya + maks. satu kartu rutinitas tersering, lengkap dengan
  angka buktinya, berlabel aturan tetap bukan AI.
- Endpoint `GET /api/executions/patterns` yang hanya membaca nama
  tool dan urutannya dari riwayat.
- Kemampuan spec baru: `openspec/specs/belajar-dari-pola/`.

## Yang sengaja tidak dikerjakan

- Gateway pesan, subagent, dan cron agen otonom ala Hermes Agent.
- Membaca isi tulisan pengguna; menjalankan/menyimpan apa pun tanpa
  klik pengguna.

## Risiko dan batas jujur

- Pola bisa berasal dari langkah workflow; riwayat tidak dipisah per
  pengguna (mesin bersama = pola tercampur). Keduanya dinyatakan di
  kaki panel.
