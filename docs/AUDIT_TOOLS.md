# Audit Final Tools — v5.33.0 (2026-12-19)

Audit penutup atas perintah Sky "selesaikan semua auditnya terlebih
dahulu": audit menyeluruh v5.23.0 dijalankan ulang pada keadaan v5.32.0,
dan semua batas jujur yang dulu tersisa ditutup sejauh bisa dibuktikan
nyata di mesin audit. Semua angka di bawah hasil pengujian nyata, bukan
perkiraan. Live saat audit ini ditulis: v5.31.0; v5.32.0 + v5.33.0 lokal.

## Cara mengulang audit ini

```bash
# Audit 92 tools + regresi bug audit lama (backend)
cd backend && .venv/bin/python -m pytest tests/test_audit_tools.py -q

# Audit final: tiruan API Ollama, 56 operasi konversi, file rusak,
# endpoint khusus, hapus latar, sisa English (backend)
.venv/bin/python -m pytest tests/test_audit_final.py -q

# Seluruh tes backend
.venv/bin/python -m pytest tests -q

# Build + seluruh E2E antarmuka (termasuk kunjungan 92 halaman tool)
cd ../frontend && npm run build && npx playwright test
```

## Cakupan yang diuji ulang (v5.32.0 → v5.33.0)

| Bagian | Diuji | Hasil |
|---|---|---|
| Tools katalog (6 studio) | 92/92 eksekusi API + 92/92 halaman dibuka satu per satu (E2E baru) | Lulus, 0 crash JS |
| Tool model AI (LLM) | 61 | Tanpa model: 503 jujur + prompt panduan; dengan model nyata: hasil nyata (lihat Ollama di bawah) |
| Tool lokal aturan tetap | 7 | Hasil nyata, berlabel bukan AI, id/en |
| Tool olahan media | 24 | Mengarahkan ke Media Lab, tidak mengarang timestamp/skor |
| Operasi Media Lab | 87 (56 konversi + 31 khusus) | 56/56 konversi menghasilkan file nyata ≥200 byte dari file contoh (sapuan permanen baru); endpoint khusus (label pembicara, usulan klip, pelacakan wajah) 200/503 jujur |
| File rusak | 13 endpoint | Tidak ada 500/traceback; ditolak bahasa awam atau 503 jujur |
| Halaman utama | 17 | Semua tampil, termasuk panel kalimat bebas Beranda/Media Lab/Video Pendek |
| Mode English | Pindai AST seluruh frontend + katalog + pesan backend | Sisa bocoran ditemukan dan diperbaiki (di bawah) |
| HP 360px | Halaman utama + panel baru | Tanpa geser menyamping |
| Alur Video Pendek | Preset/riwayat/cadangan/pengingat/panel kalimat bebas | Lulus E2E, tanpa regresi |

Per studio: Creator 16, Clipper 15, Affiliate 15, Music 16, Design 18,
Writing 12 — semuanya diuji satu per satu.

## Batas lama yang kini tertutup dengan bukti nyata

### Ollama terpasang: TERUJI NYATA ✅

- Ollama **0.40.24** resmi dipasang lokal di mesin audit; model nyata
  **qwen2.5:0.5b** (494 juta parameter, Q4_K_M, 397.821.319 byte).
- Lewat aplikasi sendiri (bukan hanya payload mentah): status model
  terbaca tersedia, eksekusi tool Hook Generator menghasilkan output
  nyata dari model (provider `ollama`, 48,5 detik di CPU mesin audit
  yang RAM-nya mepet), dan Tes Kecepatan English selesai 3,3 detik
  (23 kata, ±7 kata/detik). Kualitas tulisan model sekecil ini memang
  lemah — itu sifat modelnya, bukan aplikasinya; model lebih besar
  yang direkomendasikan aplikasi menulis jauh lebih baik.
- Catatan mesin audit: `ollama pull` bawaan macet menembus proxy mesin
  ini, jadi model diunduh langsung dari registry resmi Ollama dengan
  sha256 cocok manifest. Itu soal jaringan mesin audit, bukan aplikasi;
  di komputer pengguna biasa `ollama pull` berjalan normal.
- Selain uji nyata, jalur error dibuktikan permanen dengan **server
  tiruan API Ollama** di `backend/tests/test_audit_final.py` (dinyatakan
  apa adanya sebagai tiruan): model belum terunduh → 503 + perintah
  `ollama pull`; tidak ada model → 503 + prompt panduan; chat error 500
  → 503 jujur bukan 500; status lambat → timeout jujur tidak
  menggantung; server mati → 503 + prompt panduan.

### Hapus latar nyata: TERUJI NYATA ✅

- Fungsi aplikasi sendiri `remove_background()` dijalankan sungguhan:
  rembg 2.0.94 + model **u2net.onnx** 175.997.641 byte (~168 MiB,
  unduh sekali), onnxruntime 1.32.0.
- Gambar contoh 512×512 → PNG 512×512 **RGBA**; 4 piksel sudut latar
  alpha 0 (transparan penuh), subjek alpha 254 (tidak tembus pandang).
- Jalan kedua offline 6,85 detik — membuktikan klaim "unduh sekali,
  lalu offline" akurat.
- Batas jujur: subjek gambar sintesis sederhana, bukan foto orang asli;
  kualitas tepi pada foto nyata belum dinilai di uji ini.

### Mode English: sisa bocoran diperbaiki ✅

Pindaian AST atas seluruh frontend + katalog 92 tool + pesan backend:
900 titik `L()/Lf()` dan 92/92 deskripsi tool sudah ter-cover; yang
bocor ditemukan lalu diperbaiki semuanya:

1. Pesan error Media Lab (13 jalur unggahan) tampil mentah Bahasa
   Indonesia di mode English — kini lewat `L()`.
2. Panduan 24 tool media di hasil mode English campur Indonesia — kini
   ada versi English penuh (`MEDIA_TOOL_GUIDE_EN`).
3. Error "model belum ada" di halaman tool mentah — kini diterjemahkan.
4. Tombol "Daftar & masuk", label keterbacaan terberat, label "Dibuat
   model AI lokal", "Prompt disalin.", opsi Santai/Akademik/Bisnis/
   Klasik, hasil BPM + metode, alasan klip, label Pembicara 1/2,
   ringkasan PDF (kini ikut bahasa antarmuka), opsi musik latar Video
   Pendek, fragmen salin posting, tombol Jalankan/Berjalan + prompt
   jadwal, "Tersimpan otomatis" + format jam, "Tes Kecepatan", contoh
   benchmark (kini English), kelas model 32B+, langkah Panduan 1 & 3,
   pratinjau/unduh SVG, penanda (impor)/(diperbaiki), contoh kalimat
   Video Pendek English, koma desimal mengikuti bahasa.

Yang sengaja tetap Indonesia (bukan kebocoran): isi file Ringkasan/Cadangan
Seri (format impor), nama tool/studio, konten pengguna, nama bahasa
"Bahasa Indonesia", instruksi SKILL.md, dan isi kerangka template proyek.

## Bug baru ditemukan dan diperbaiki di audit final

1. **Proxy environment membuat Ollama lokal terlihat "tidak ada"** —
   permintaan ke Ollama lokal mewarisi proxy dari environment; di mesin
   berproxy, 127.0.0.1 tidak terjangkau dan aplikasi jujur tapi salah
   menyatakan model belum ada. Kini koneksi Ollama lokal tidak memakai
   proxy (`trust_env=False`). Ditemukan justru karena uji tiruan API.
2. **Label pembicara membocorkan detail error teknis** — kegagalan kini
   pesan bahasa awam tanpa detail mesin.
3. **Batas laju menghitung aset statis antarmuka** — memuat banyak
   halaman bisa menghabiskan jatah API; kini hanya permintaan `/api/`
   yang dihitung.
4. Seluruh kebocoran English di atas (3 jalur besar + belasan titik).

Setiap perbaikan punya tes regresi permanen di
`backend/tests/test_audit_final.py` dan `frontend/e2e/app.spec.ts`
(kunjungan 92 halaman tool + sisa English).

## Bug audit v5.23.0 (tetap berlaku, terverifikasi ulang)

22 bug v5.23.0 (tool media mengarang, akun mematikan Media Lab, mode web
salah alamat, gambar rusak 500, hapus latar 500, video tanpa suara,
jargon error, HP 360px meluber, "Failed to fetch", simpan proyek/English
diabaikan tool lokal, akor minor, palet, nama logo, validasi, PDF tidak
bisa dipilih, nama unduhan, daftar operasi, milidetik subtitle, file
0-byte, teks jargon, pesan brief kosong) — suite permanen
`backend/tests/test_audit_tools.py` lulus ulang seluruhnya di audit ini.

## Sisa batas yang benar-benar tersisa (jujur)

- Transkripsi diuji dengan model kecil (tiny) dan audio nada/sintesis,
  bukan ucapan manusia asli; akurasi kata pada rekaman nyata bergantung
  model yang dipasang pengguna.
- Kualitas tepi hapus latar pada foto orang asli belum dinilai (jalurnya
  terbukti bekerja; subjek uji gambar sintesis).
- Model AI yang diuji nyata adalah yang terkecil (0,5B) karena RAM mesin
  audit mepet; model rekomendasi aplikasi yang lebih besar belum diuji
  di mesin ini, walau jalur API-nya sama persis.
- Pemisahan instrumen penuh memang belum ada (dilewati Sky); tool-nya
  menyatakan itu apa adanya dan mengarahkan ke pengurangan vokal karaoke.
- Item checklist yang dilewati Sky tetap tidak dikerjakan
  (`docs/PRIORITAS_SKY.md`).
- Panel kalimat bebas belum ada di Proyek Saya/Riwayat/Workflow, dan
  lima kebutuhan sekaligus di Beranda masih bisa tampil gabungan —
  penyempurnaan berikutnya, bukan bug audit.
