# Paham Bahasa Pengguna

> Spec hidup perilaku saat ini (v5.43.0, ditulis v5.44.0). Bahasa
> Indonesia sederhana karena ini dokumen internal pengembang, bukan
> teks antarmuka (antarmuka tetap id/en).
> Tujuan: tool menafsirkan tulisan pengguna apa adanya, bukan memaksa tulisan baku.
> Bukti: `docs/BAHASA_PENGGUNA.md`, `backend/app/skills.py`, `frontend/src/awam.ts`, `backend/tests/test_bahasa_pengguna.py`, E2E `frontend/e2e/app.spec.ts`.

## Requirements

### Requirement: Tulisan santai diterima
Sistem HARUS menerima singkatan, salah ketik ringan, dan campuran
Indonesia-Inggris di brief tool AI dan pencarian, lalu menafsirkan
maksudnya; sistem TIDAK BOLEH menolak hanya karena tulisan tidak baku.

#### Scenario: Pencarian kata awam
- WHEN pengguna mencari "bikin vidio pendek" atau "hasteg"
- THEN tool yang relevan tampil (Long Video to Short Video / AI Hashtag Generator)

#### Scenario: Brief samar dinyatakan
- WHEN brief tool AI maksudnya samar
- THEN model memulai hasil dengan satu baris "Saya pahami maksudmu: ..." lalu melanjutkan tafsiran terbaik

### Requirement: Pemahaman bukan izin mengarang
Sistem TIDAK BOLEH mengarang spesifikasi, harga, atau klaim produk;
fakta itu hanya boleh berasal dari tulisan pengguna sendiri. Tool
yang dilewati pemilik TIDAK BOLEH disarankan.

#### Scenario: Affiliate tanpa data produk
- WHEN pengguna tidak menulis spesifikasi/harga produk
- THEN hasil tidak memuat spesifikasi/harga karangan

### Requirement: Aturan tetap dilabeli bukan AI
Pemeriksa brief, pencarian kata awam, dan penafsiran tool lokal
(solmisasi akor, nama warna, kata pengisi hashtag) HARUS dilabeli
aturan tetap bukan AI dan TIDAK BOLEH mengubah tulisan pengguna.

#### Scenario: Periksa brief
- WHEN pengguna klik "Bantu periksa tulisanku"
- THEN aplikasi menyebut bagian brief yang belum terbaca tanpa mengubah tulisannya

### Requirement: Batas pemisahan kebutuhan dinyatakan
Pemisahan dua sampai tujuh kebutuhan dalam satu kalimat hanya boleh
terjadi bila tiap potongan kuat dan keluarganya jelas berbeda.

#### Scenario: Delapan kebutuhan
- WHEN kalimat memuat delapan kebutuhan atau kebutuhan lanjutan yang samar
- THEN saran tetap tampil sebagai gabungan, tidak hilang, dan batas ini dinyatakan di `docs/BAHASA_PENGGUNA.md`
