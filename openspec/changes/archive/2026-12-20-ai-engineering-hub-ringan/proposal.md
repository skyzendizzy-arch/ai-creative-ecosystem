# Proposal: AI Engineering Hub versi ringan — Tanya Dokumenku

> Disetujui Sky 2026-12-20 09:47 WIB ("Terapkan versi ringan AI
> Engineering Hub ke proyek kita") setelah laporan mempelajari
> patchy631/ai-engineering-hub (MIT, koleksi 93+ proyek tutorial).
> Implementasi tulisan sendiri; tidak ada kode/teks tutorial yang
> disalin. Catatan belajar: `docs/BELAJAR_DARI_PROYEK_SERUPA.md`
> bagian 13.

## Kenapa

Pengguna sering punya dokumen sendiri (PDF materi, catatan, dokumen
Word) dan ingin bertanya isinya tanpa membaca semuanya. Tutorial
"chat dengan dokumenmu" di AI Engineering Hub menunjukkan nilainya,
tetapi versi mereka memakai database vektor, library RAG, dan sering
API berbayar. Kita sudah punya ekstraksi PDF lokal dan model lokal
Ollama; versi ringan Rp0-nya bisa pencarian potongan teks dengan
aturan lokal sederhana.

## Apa yang berubah

- Halaman sendiri **Tanya Dokumenku** (menu Lainnya, id/en), alur
  3 langkah: unggah dokumen → tulis pertanyaan → jawaban + sumber.
  Bukan tool katalog baru (katalog tetap 97) karena alurnya unggah
  file + tanya-jawab, bukan brief sekali jalan seperti tool lain —
  pola yang sama dengan halaman Video Pendek.
- Format: PDF, DOCX, TXT, Markdown. Teks diekstrak lokal
  (pypdf/python-docx yang sudah ada), dipecah jadi potongan, dan
  potongan relevan dicari dengan skor kata kunci aturan tetap
  (dilabeli bukan AI), tanpa database vektor dan tanpa dependency
  baru.
- Jawaban disusun model lokal Ollama hanya dari potongan terpilih;
  sumbernya ditampilkan (nama dokumen + halaman bila PDF + kutipan
  potongan) supaya bisa diperiksa.
- Tanpa model: potongan paling relevan + prompt siap pakai +
  panduan Ollama (tidak mengarang jawaban). Jawaban tidak ada di
  dokumen: dikatakan terus terang tidak ditemukan.
- Kalimat bebas di Beranda ("tanya dokumenku", "chat sama pdfku",
  English setara) mengarahkan ke halaman ini; chip pintasan di
  Beranda juga.
- Kemampuan spec baru: `openspec/specs/tanya-dokumenku/`.

## Yang sengaja tidak dikerjakan

- Tutorial API berbayar/berkuota (Gemini, Cohere, AssemblyAI,
  Firecrawl, dll.), fine-tuning, RAG enterprise/MCP berat,
  database vektor, embedding, dan podcast dokumen (butuh TTS lokal
  yang belum ada).
- Menyimpan dokumen pengguna: dokumen hanya di memori sesi halaman;
  mesin aplikasi tidak menyimpannya ke disk/database. Pindah halaman
  atau muat ulang = unggah lagi (dinyatakan di UI).
- Mengirim potongan dokumen ke provider eksternal: jawaban hanya
  dari Ollama lokal, walaupun provider eksternal dikonfigurasi.

## Risiko dan batas jujur

- Pencarian kata kunci memahami kata, bukan makna: pertanyaan yang
  kata-katanya jauh dari isi dokumen bisa tidak menemukan potongan
  yang sebenarnya relevan. Dinyatakan di UI dengan saran memakai
  kata yang mirip isi dokumen.
- Kualitas jawaban bergantung model lokal pengguna; sumber selalu
  ditampilkan agar jawaban bisa diperiksa, bukan dipercaya buta.
- PDF hasil scan tanpa teks tertanam tidak bisa dibaca di sini
  (diarahkan ke OCR Media Lab), sama seperti PDF Assistant.
- Teks dokumen adalah data, bukan perintah: dipagari anti
  prompt-injection seperti pola skill yang ada.
