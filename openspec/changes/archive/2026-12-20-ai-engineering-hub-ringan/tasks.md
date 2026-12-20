# Tasks: AI Engineering Hub versi ringan — Tanya Dokumenku

- [x] 1. Backend `backend/app/docqa.py`: ekstraksi PDF/DOCX/TXT/MD,
      pemecahan potongan (halaman PDF ikut), pencarian skor kata
      kunci aturan tetap, prompt berpagar anti-injeksi
- [x] 2. Endpoint `POST /api/doc-qa/extract` + `POST /api/doc-qa/ask`
      (validasi tipe/ukuran, Ollama lokal saja, tanpa model →
      potongan + prompt, tidak ditemukan → jujur)
- [x] 3. Halaman Tanya Dokumenku (id/en) + menu + chip Beranda +
      kalimat bebas Beranda mengarahkan ke halaman ini
- [x] 4. Perbarui teks pengguna id/en dan label bukan AI
- [x] 5. Tes backend baru + E2E alur unggah–tanya–sumber; suite
      penuh backend + build + E2E
- [x] 6. Screenshot desktop + HP 360px, periksa sendiri
- [x] 7. Gabungkan delta ke spec hidup `tanya-dokumenku`, pindahkan
      folder ini ke `changes/archive/2026-12-20-ai-engineering-hub-ringan/`
- [x] 8. Catatan belajar bagian 13, CHANGELOG + versi v5.47.0,
      commit + tag + zip; laporan menyebut verifikasi persis dan
      batas jujurnya. Lokal saja, tidak diunggah.
