# Panduan Kontribusi — AI Creative Ecosystem

Terima kasih atas minat Anda berkontribusi. Proyek ini adalah ekosistem AI
kreatif open-source dengan anggaran Rp0: tanpa API berbayar wajib,
local-first, dan jujur soal batas fitur. Panduan ini membantu kontribusi
Anda diterima dengan lancar.

Dokumen terkait: [`docs/PLANNING.md`](docs/PLANNING.md) (keputusan
arsitektur & roadmap), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md),
[`docs/SECURITY.md`](docs/SECURITY.md),
[`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## 1. Cara Berkontribusi

- **Laporan bug** — gunakan template *Bug Report*.
- **Usulan fitur** — gunakan template *Feature Request*. Jelaskan masalah
  yang ingin diselesaikan, bukan hanya solusi yang dibayangkan.
- **Usulan skill baru / perbaikan skill** — gunakan template *Skill
  Proposal*. Setiap tool memiliki skill khusus; skill generik untuk banyak
  tool tidak diterima.
- **Kode** — backend (Python/FastAPI), frontend (React/TypeScript),
  utilitas rule-based, pengujian, dan dokumentasi.
- **Dokumentasi & terjemahan** — perbaikan kejelasan selalu diterima.

Untuk perubahan besar (arsitektur, dependensi baru, perubahan format
skill), buka issue diskusi terlebih dahulu sebelum menulis kode. Perubahan
arsitektur utama wajib menjelaskan konsekuensinya.

## 2. Prinsip yang Tidak Dapat Ditawar

Kontribusi yang melanggar prinsip berikut akan diminta untuk diubah atau
ditolak, sebaik apa pun implementasinya:

1. **Open-source first, Rp0.** Tidak ada dependensi inti berbayar, tidak
   ada API berbayar yang wajib, tidak ada fitur inti di balik langganan.
2. **Local-first & privacy-first.** Fitur baru tidak boleh mengirim konten
   pengguna ke layanan eksternal secara bawaan. Provider eksternal hanya
   opsional dan dikonfigurasi pengguna.
3. **Kejujuran fitur.** Tidak ada tombol simulasi, data contoh yang
   menyamar sebagai hasil nyata, atau hasil karangan saat model tidak
   tersedia. Fitur belum selesai ditandai belum tersedia beserta phase
   dan dependensinya.
4. **Label yang benar.** Utilitas deterministik dilabeli *rule-based*,
   bukan AI.
5. **Tidak mengarang.** Jangan menulis benchmark, angka performa, batas
   free tier spesifik, atau klaim lisensi yang belum diverifikasi. Untuk
   batas layanan pihak ketiga, arahkan pembaca memverifikasi ke sumber
   resmi.
6. **Skill deklaratif.** Skill hanya berisi `skill.yaml` + `SKILL.md`,
   tanpa kode arbitrer. Kemampuan berkode adalah modul inti yang teruji.
7. **Lisensi diperiksa.** Setiap model, library, dataset, dan aset baru
   wajib diperiksa lisensinya sebelum ditambahkan/direkomendasikan. Tidak
   semua komponen bebas untuk penggunaan komersial — nyatakan batasannya
   secara eksplisit bila ada.
8. **Konten afiliasi yang bertanggung jawab.** Skill affiliate tidak boleh
   mengarang spesifikasi, harga, atau klaim produk; fakta dipisahkan dari
   hasil generasi.

## 3. Menyiapkan Lingkungan Pengembangan

Prasyarat umum:

- Git
- Python 3.11+
- Node.js versi LTS yang masih didukung (untuk frontend)
- Ollama (opsional untuk pengembangan UI/dokumentasi; diperlukan untuk
  menguji eksekusi skill dengan model nyata) — `http://localhost:11434`
- FFmpeg/ffprobe (untuk fitur probe media)

Langkah umum (sesuaikan dengan README untuk perintah persis versi
terkini):

```bash
# Backend
cd backend
python -m venv .venv
# aktifkan virtual environment sesuai sistem operasi Anda
pip install -r requirements.txt
uvicorn app.main:app --reload

# Frontend (terminal terpisah)
cd frontend
npm install
npm run dev
```

Jangan pernah menaruh API key di frontend atau meng-commit berkas `.env`.
Konfigurasi provider opsional hanya melalui environment variable proses
backend.

## 4. Alur Kerja Git

1. Fork repositori dan buat branch dari branch utama:
   `feat/<nama-singkat>`, `fix/<nama-singkat>`, `docs/<nama-singkat>`,
   atau `skill/<skill-id>`.
2. Buat perubahan yang fokus: satu pull request untuk satu maksud.
3. Jalankan pengujian dan build secara lokal sebelum membuka PR
   (Bagian 6).
4. Buka pull request dengan template yang tersedia; jelaskan apa, mengapa,
   dan bagaimana Anda mengujinya.
5. Tanggapi review dengan sopan; perubahan diminta bukan penolakan pribadi.

Gunakan pesan commit yang jelas, misalnya:

```text
feat(skill-engine): validasi permission saat impor skill
fix(frontend): perbaiki kontras dark mode pada halaman tool
docs(planning): perjelas tier hardware RAM 8GB
skill(content-hook-generator): perbaiki contoh output
```

## 5. Standar Kode

### Backend (Python)

- Python 3.11+, type hint pada fungsi publik, validasi dengan Pydantic di
  batas API.
- Modular: router tipis, logika di services/skill_engine/providers.
  Hindari file raksasa; satu modul satu tanggung jawab.
- Error yang jelas dan dapat ditindaklanjuti; jangan menelan exception
  secara diam-diam; jangan membocorkan rahasia/stack trace ke pengguna.
- Dependensi baru mengikuti kriteria `docs/PLANNING.md` Bagian 4.3 dan
  harus disebutkan alasannya di PR.

### Frontend (React + TypeScript)

- TypeScript strict; hindari `any` tanpa alasan tertulis.
- Gunakan design-system variabel CSS yang ada; dukung dark dan light mode;
  jaga aksesibilitas (label, fokus keyboard, kontras).
- State routing internal yang sudah ada; jangan menambah react-router atau
  Tailwind tanpa diskusi arsitektur terlebih dahulu.
- Setiap tombol harus menjalankan fungsi nyata atau ditandai belum
  tersedia.

### Skill

- Satu folder `skills/<skill-id>/` berisi `skill.yaml` dan `SKILL.md`.
- `id` unik, kebab-case, sama dengan nama folder.
- Instruksi khusus untuk tool tersebut: konteks, audiens, gaya bahasa,
  platform, larangan, dan format output. Prompt generik ditolak.
- `input_schema` dan `output_schema` lengkap; contoh input/output
  realistis; permission seminimal mungkin.
- Naikkan `version` semantik sesuai perubahan (mayor untuk perubahan yang
  merusak kompatibilitas schema).
- Skill harus lolos validasi registry dan pengujian skill.

### Dokumentasi

- Bahasa Indonesia yang profesional; istilah teknis dipertahankan.
- Perbarui dokumentasi modul yang Anda ubah pada PR yang sama.
- Tandai fitur belum tersedia beserta phase-nya; jangan menjanjikan
  gratis tanpa batas atas nama penyedia mana pun.

## 6. Pengujian

Sebelum membuka PR, jalankan minimal:

```bash
# Backend
cd backend
python -m pytest

# Frontend
cd frontend
npm run build
```

- Fitur baru wajib disertai pengujian yang relevan (unit, API, validasi
  skill, atau workflow).
- Perbaikan bug sebaiknya disertai test regresi.
- CI GitHub Actions menjalankan pengujian backend dan build frontend pada
  setiap PR; PR dengan CI merah tidak digabungkan.

## 7. Keamanan

- Kerentanan dilaporkan secara privat sesuai `docs/SECURITY.md`, bukan
  melalui issue publik.
- Jangan meng-commit rahasia, token, atau data pribadi.
- Perubahan pada validasi skill, permission, penanganan berkas, atau
  provider membutuhkan perhatian review ekstra; jelaskan dampak
  keamanannya di PR.

## 8. Lisensi Kontribusi

Kode proyek ini berlisensi MIT (lihat `LICENSE`). Dengan mengirimkan
kontribusi, Anda setuju kontribusi tersebut dilisensikan di bawah lisensi
yang sama, dan Anda memiliki hak untuk melisensikannya. Materi pihak
ketiga yang Anda sertakan tetap mengikuti lisensinya masing-masing dan
wajib Anda nyatakan sumber serta lisensinya di PR.

## 9. Kode Etik

Seluruh peserta wajib mematuhi [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
Bersikaplah ramah terhadap pemula — proyek ini memang dibuat untuk mereka.
