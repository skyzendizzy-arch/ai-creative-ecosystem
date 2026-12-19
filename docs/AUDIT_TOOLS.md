# Audit Menyeluruh Tools — v5.23.0 (2026-12-19)

Audit atas perintah Sky: uji setiap tool, pastikan berfungsi benar dan
tidak ada bug yang mengganggu. Semua angka di bawah hasil pengujian nyata
otomatis, bukan perkiraan.

## Cara mengulang audit ini

```bash
# Audit 92 tools + regresi bug audit (backend)
cd backend && .venv/bin/python -m pytest tests/test_audit_tools.py -q

# Seluruh tes backend
.venv/bin/python -m pytest tests -q

# Build + seluruh E2E antarmuka
cd ../frontend && npm run build && npx playwright test
```

## Cakupan yang diuji

| Bagian | Diuji | Hasil |
|---|---|---|
| Tools katalog (6 studio) | 92/92 halaman + eksekusi API | Lulus setelah perbaikan di bawah |
| Tool model AI (LLM) | 61 | Tanpa model: 503 jujur + prompt panduan, tanpa hasil karangan |
| Tool lokal aturan tetap | 7 | Hasil nyata, berlabel bukan AI, id/en |
| Tool olahan media | 24 | Mengarahkan ke Media Lab, tidak mengarang timestamp/skor |
| Operasi Media Lab | 87 (56 konversi + 31 khusus) | 56/56 konversi fungsional; khusus teruji per endpoint |
| Halaman utama | 17 | Semua tampil, 0 crash JS |
| Brief kosong | 92/92 | Ditolak sopan bahasa awam |

Per studio: Creator 16, Clipper 15, Affiliate 15, Music 16, Design 18,
Writing 12 — semuanya diuji satu per satu.

## Bug ditemukan dan diperbaiki di v5.23.0

1. **24 tool media mengarang lewat model teks** — eksekusi tool media kini
   mengarahkan ke fitur Media Lab yang benar-benar mengolah file; instruksi
   "buat asumsi" dihapus dari 24 skill media.
2. **Akun aktif mematikan sebagian Media Lab (401)** — semua unggahan kini
   mengirim token masuk.
3. **Mode web: 11 operasi salah alamat** — semua permintaan memakai alamat
   mesin aplikasi yang benar, termasuk QR dan cadangan.
4. **Gambar rusak → error 500** — kini ditolak 422 bahasa awam di semua
   jalur gambar (konversi, meme, kolase, banding, OCR, hapus latar).
5. **Hapus latar tanpa paket tambahan → 500** — kini 503 jujur + cara pasang.
6. **Video tanpa suara** — operasi kecepatan/gabung/musik latar tetap
   bekerja; operasi yang butuh suara menolak dengan pesan spesifik,
   tidak lagi sukses diam-diam.
7. **Pesan error membocorkan jargon teknis** — semua pesan kini bahasa awam.
8. **Halaman tool meluber di HP 360px** — tombol membungkus, judul mengecil,
   tidak ada lagi geser menyamping.
9. **Mesin mati menampilkan "Failed to fetch"** — kini pesan awam
   "Mesin aplikasi belum menyala…" di semua tempat.
10. **Simpan ke Proyek diabaikan tool lokal** — kini benar-benar tersimpan.
11. **Pilihan English diabaikan tool lokal** — ketujuh tool lokal kini
    menjawab dalam English bila dipilih.
12. **Akor kunci minor salah** (Am terbaca A mayor) — kini progresi minor benar.
13. **Palet tidak mempertahankan warna pengguna** — warna masukan jadi Primer persis.
14. **Nama logo terpotong di tengah kata** — kini potong di batas kata.
15. **Validasi longgar** — bahasa/platform/mesin tak dikenal ditolak sopan;
    bahasa transkripsi hanya otomatis/id/en; format hasil divalidasi.
16. **PDF tidak bisa dipilih** di pemilih file Media Lab — kini bisa.
17. **Nama unduhan salah ekstensi** (.mpeg/.x-wav) — kini mengikuti nama
    dari server (.mp3/.wav yang benar).
18. **Daftar operasi API tidak lengkap** (43/56) — kini lengkap 56.
19. **Geser subtitle bisa menghasilkan milidetik 1000** — kini valid.
20. **Sisa file 0-byte** setelah konversi gagal — kini dibersihkan.
21. **Teks usang/jargon di layar** — "Pipeline media" → "Olahan media",
    "Backend lokal terhubung" → "Mesin aplikasi menyala", "Skill
    Marketplace" → "Instruksi Tool", label hasil lokal bahasa awam, dan
    halaman Panduan ditulis ulang sebagai panduan pengguna.
22. **Pesan brief kosong** — kini pesan dalam aplikasi yang sama untuk
    kedua tombol, bukan gelembung browser berbahasa Inggris.

## Catatan jujur yang tersisa

- **Jalur model AI terpasang tidak teruji di mesin audit** (Ollama tidak
  terpasang di sana). Yang teruji penuh: jalur jujur tanpa model di 61 tool.
- **Hapus latar nyata tidak dijalankan ujung-ke-ujung** di audit (model
  ±170 MB belum terunduh di mesin audit); jalur "belum terpasang" teruji jujur.
- **Mode English belum tuntas**: navigasi, judul, label operasi, hasil tool
  lokal, dan petunjuk tool media sudah English; sebagian isi halaman dalam
  (termasuk Video Pendek dan panel Media Lab) masih Bahasa Indonesia.
- Transkripsi diuji dengan model kecil dan audio nada, bukan ucapan manusia.
- Pemisahan instrumen penuh memang belum ada; tool-nya menyatakan itu apa
  adanya dan mengarahkan ke pengurangan vokal karaoke.
