# GitHub Launch Checklist

Persiapan publikasi repo publik AI Creative Ecosystem.

## Identitas repo (usulan)

- **Nama repo:** `ai-creative-ecosystem`
- **Deskripsi:** Open-source, local-first AI creative platform — 92 tools, 92 AI Skills,
  Ollama + FFmpeg, no paid API required. (Bahasa Inggris agar mudah ditemukan komunitas global;
  dokumentasi utama berbahasa Indonesia.)
- **Website:** kosong untuk saat ini (Mode B menyusul).
- **Topics:** `ai`, `open-source`, `local-first`, `ollama`, `ffmpeg`, `content-creator`,
  `video-clipper`, `affiliate-marketing`, `music-production`, `graphic-design`,
  `ai-agents`, `fastapi`, `react`, `typescript`, `self-hosted`, `privacy`
- **Visibilitas:** Public
- **Lisensi:** MIT (terdeteksi otomatis dari `LICENSE`)

## Sudah siap di repo

- [x] README dengan cara menjalankan, prinsip, dan status jujur per phase
- [x] LICENSE (MIT), CONTRIBUTING, CODE_OF_CONDUCT, CHANGELOG
- [x] `docs/SECURITY.md` (terdeteksi GitHub sebagai security policy)
- [x] Template issue (bug, fitur, usulan skill) dan pull request
- [x] CI GitHub Actions: pytest backend + build frontend, tanpa API berbayar
- [x] `.gitignore` melindungi data pengguna, `.env`, dan artefak build
- [x] Pemindaian rahasia: tidak ada API key/password/token hardcoded, tidak ada file data ter-commit
- [x] Branch `main` dengan commit awal; file terbesar 180 KB (katalog tools)

## Status publikasi (2026-12-17)

- [x] Repo publik dibuat: https://github.com/skyzendizzy-arch/ai-creative-ecosystem
- [x] 227 file terunggah ke `main` (commit `5f5547d`)
- [ ] `.github/workflows/ci.yml` belum terunggah: GitHub App tidak punya izin
      `workflows`. Tambahkan manual lewat web GitHub (Add file → Create new file →
      `.github/workflows/ci.yml`, salin isi dari repo lokal) agar CI aktif.
- [ ] Topics, Discussions, branch protection, dan rilis `v0.1.0` diatur manual
      di web GitHub (catatan rilis ada di bawah).

## Langkah publikasi

1. Hubungkan akun GitHub pemilik repo (OAuth) dan beri akses repo ke Muse GitHub App,
   **atau** buat repo kosong `ai-creative-ecosystem` secara manual di github.com
   (tanpa README/LICENSE awal agar tidak konflik), lalu:
   ```bash
   git remote add origin https://github.com/<username>/ai-creative-ecosystem.git
   git push -u origin main
   ```
2. Atur deskripsi + topics di atas pada halaman repo (About → ⚙).
3. Aktifkan **Issues** dan **Discussions** (Settings → Features) untuk komunitas.
4. Aktifkan branch protection ringan untuk `main` (Settings → Branches):
   wajibkan CI hijau sebelum merge. Review wajib bersifat opsional untuk maintainer tunggal.
5. Buat rilis pertama dari tag `v0.1.0` dengan catatan di bawah.

## Catatan rilis v0.1.0 (draf)

> ## AI Creative Ecosystem v0.1.0 — Phase 1 Foundation
>
> Rilis publik pertama. Platform AI kreatif open-source dan local-first:
> **92 tools, 6 studio, 92 AI Skills khusus**, tanpa API berbayar wajib.
>
> ### Yang sudah bekerja
> - Katalog 92 tools dengan halaman kerja per tool (Creator, Clipper, Affiliate,
>   Music, Design, Writing & Productivity)
> - Skill Engine deklaratif: validasi, enable/disable, impor/ekspor, pratinjau prompt
> - Integrasi model lokal Ollama + rekomendasi model per RAM perangkat
> - 7 utilitas lokal tanpa model (hashtag, palet warna, progresi akor, summarizer,
>   logo/ikon/pola SVG) — dilabeli rule-based, bukan AI
> - Media Lab FFmpeg: probe, konversi 9:16/1:1/16:9, ekstrak audio, thumbnail, kompres
> - Workflow multi-agent berurutan, My Projects, History, ekspor MD/TXT/JSON
> - Dark/light mode, pencarian global, Docker Compose, CI
>
> ### Yang belum (jujur)
> - Tools berbasis model butuh Ollama terpasang; tanpa model, aplikasi menampilkan
>   prompt yang dirender + panduan, bukan hasil palsu
> - Pipeline media berat (subtitle/ASR, stem separation, background remover,
>   face tracking) adalah Phase 4
>
> ### Mulai
> Lihat README. Prasyarat: Python 3.11+, Node 20+, FFmpeg, Ollama (opsional).
>
> Lisensi MIT. Kontribusi disambut — lihat CONTRIBUTING.md.

## Setelah publik

- [ ] Perbarui README dengan URL repo dan badge CI
- [ ] Sematkan (pin) issue roadmap berisi phase berikutnya
- [ ] Tambahkan label issue: `good first issue`, `skill-proposal`, `phase-4`, `help wanted`
