# Perencanaan — AI Creative Ecosystem

> Dokumen perencanaan resmi proyek. Dokumen ini adalah sumber kebenaran untuk
> keputusan arsitektur, roadmap, dan batasan realistis proyek. Jika implementasi
> menyimpang dari dokumen ini, penyimpangan tersebut harus didokumentasikan
> beserta alasan teknis dan konsekuensinya sebelum digabungkan.

| Item | Keterangan |
| --- | --- |
| Nama proyek (sementara) | AI Creative Ecosystem |
| Versi dokumen | 1.0 |
| Status | Phase 1 — Foundation (berlangsung) |
| Lisensi kode proyek | MIT (lihat `LICENSE`) |
| Anggaran pengembangan | Rp0 — open-source first, tanpa API berbayar wajib |
| Bahasa antarmuka & dokumentasi | Bahasa Indonesia (istilah teknis dipertahankan) |

---

## Daftar Isi

1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [Analisis Kebutuhan](#2-analisis-kebutuhan)
3. [Kelayakan Rp0: Realistis vs Tidak Realistis](#3-kelayakan-rp0-realistis-vs-tidak-realistis)
4. [Pilihan Teknologi, Alasan, dan Alternatif yang Ditolak](#4-pilihan-teknologi-alasan-dan-alternatif-yang-ditolak)
5. [Arsitektur Sistem](#5-arsitektur-sistem)
6. [Struktur Direktori](#6-struktur-direktori)
7. [Roadmap 9 Phase](#7-roadmap-9-phase)
8. [Daftar Modul dan Dependensinya](#8-daftar-modul-dan-dependensinya)
9. [Skill Architecture](#9-skill-architecture)
10. [Agent Orchestration](#10-agent-orchestration)
11. [Model Management dan Tier Hardware](#11-model-management-dan-tier-hardware)
12. [Risiko Teknis dan Mitigasi](#12-risiko-teknis-dan-mitigasi)
13. [Keterbatasan Hardware](#13-keterbatasan-hardware)
14. [Strategi Zero-Cost dan Evaluasi Hosting Gratis](#14-strategi-zero-cost-dan-evaluasi-hosting-gratis)
15. [Rencana Implementasi Bertahap](#15-rencana-implementasi-bertahap)
16. [Status Phase 1](#16-status-phase-1)
17. [Prinsip Kejujuran Produk](#17-prinsip-kejujuran-produk)

---

## 1. Ringkasan Eksekutif

AI Creative Ecosystem adalah platform open-source yang menyatukan puluhan
tools kreatif berbasis AI ke dalam satu antarmuka terpadu, terbagi dalam
enam studio:

| Studio | Jumlah Tools | Fokus |
| --- | ---: | --- |
| Content Creator Studio | 16 | Ide, script, hook, caption, kalender konten |
| Clipper Studio | 15 | Pemotongan video, subtitle, transkripsi |
| Affiliate Studio | 15 | Copywriting afiliasi, review, campaign |
| Music Studio | 16 | Songwriting, lirik, teori musik, audio |
| Design Studio | 18 | Logo, palet warna, poster, SVG, gambar |
| Writing & Productivity Studio | 12 | Dokumen, ringkasan, terjemahan, riset |
| **Total** | **92** | |

Setiap tool memiliki **AI Skill khusus** — bukan satu prompt generik untuk
semua tools. Skill adalah unit deklaratif (metadata + instruksi + schema)
yang dieksekusi oleh Skill Engine melalui provider model yang dipilih
pengguna.

Prinsip yang tidak dapat ditawar:

1. **Open-source first** — setiap dependensi inti harus open-source dan
   gratis digunakan.
2. **No mandatory paid API** — tidak ada fitur inti yang mensyaratkan API
   berbayar atau langganan.
3. **Local-first** — pemrosesan utama berjalan di komputer pengguna
   (Mode A). Mode B (web) adalah pelengkap, bukan pengganti.
4. **Privacy-first** — data pengguna tidak meninggalkan perangkat kecuali
   pengguna secara eksplisit mengonfigurasi provider eksternal.
5. **Kejujuran fitur** — fitur yang belum berfungsi ditandai sebagai belum
   tersedia. Tidak ada tombol simulasi, tidak ada hasil palsu, tidak ada
   janji "gratis tanpa batas" yang tidak dapat dibuktikan.

Proyek dibangun bertahap dalam 9 phase (lihat [Bagian 7](#7-roadmap-9-phase)).
Phase 1 membangun fondasi: backend, frontend, Skill Engine dasar, registry
92 skill, dan dokumentasi. Fitur berat (pemrosesan video/audio penuh,
generasi gambar/audio, marketplace publik) secara eksplisit dijadwalkan pada
phase berikutnya dan **belum tersedia** pada Phase 1.

---

## 2. Analisis Kebutuhan

### 2.1 Pengguna Sasaran

| Persona | Kebutuhan Utama | Studio Relevan |
| --- | --- | --- |
| Content Creator | Ide, script, hook, caption, jadwal posting | Content Creator |
| Video Clipper | Potong video panjang menjadi klip vertikal + subtitle | Clipper |
| Affiliate Marketer | Copy produk, review, CTA, kalender campaign | Affiliate |
| Music Composer / Songwriter | Lirik, struktur lagu, progresi akor, prompt musik | Music |
| Graphic Designer / Digital Artist | Konsep logo, palet, tipografi, SVG, thumbnail | Design |
| Copywriter | Artikel, email, dokumen, penyuntingan | Writing |
| Social Media Manager | Kalender, repurposing, analisis konten | Content Creator |
| Digital Entrepreneur | Landing page copy, persona, campaign | Affiliate, Writing |
| Pengguna umum | Produktivitas berbasis AI tanpa biaya wajib | Semua |

Karakteristik bersama: mayoritas pemula atau semi-profesional, perangkat
dengan spesifikasi terbatas hingga menengah, sensitif terhadap biaya
langganan, dan membutuhkan antarmuka yang tidak mengintimidasi meskipun
jumlah tools besar.

### 2.2 Kebutuhan Fungsional

**Inti platform**

- Dashboard, pencarian global tools, navigasi 16 area (Dashboard, Explore
  Tools, 6 Studio, AI Agent Center, Skill Marketplace, Workflow Builder,
  My Projects, History, Model Manager, Settings, Documentation).
- Setiap tool memiliki halaman kerja tersendiri: penjelasan singkat,
  contoh input, formulir sesuai input schema skill, preview output,
  dan ekspor hasil.
- Dark mode dan light mode, responsif, aksesibel (kontras, fokus keyboard,
  label formulir).

**Skill Engine**

- Registrasi, discovery, loading, validasi, enable/disable, import/export,
  versioning, dan permission management untuk skill.
- Setiap skill memiliki ID unik, instruksi sistem khusus, input/output
  schema, workflow eksekusi, daftar model yang didukung, dependensi,
  penanganan error, contoh, versi, dan kebutuhan izin.

**Eksekusi AI**

- Provider lokal utama: Ollama (`http://localhost:11434`).
- Provider OpenAI-compatible opsional, dikonfigurasi server-side melalui
  environment variable. Opsional berarti: aplikasi berfungsi penuh tanpa
  provider ini.
- Jika tidak ada model yang tersedia, eksekusi skill mengembalikan
  **error yang jelas beserta prompt yang sudah dirender**, sehingga
  pengguna dapat menyalin prompt tersebut ke alat lain. Sistem tidak
  pernah mengarang hasil seolah-olah model telah berjalan.
- Utilitas deterministik lokal (misalnya generator palet warna, ekstraksi
  kata kunci untuk hashtag, generator progresi akor) tersedia tanpa model
  dan **dilabeli rule-based**, bukan AI.

**Orkestrasi**

- Workflow multi-skill: sekuensial, paralel (phase berikutnya), antrean
  tugas, riwayat eksekusi, retry, template workflow, persetujuan manual,
  dan validasi output. Detail pada [Bagian 10](#10-agent-orchestration).

**Proyek dan data**

- CRUD proyek, penyimpanan hasil, pengelompokan, template, riwayat,
  autosave (bertahap), impor/ekspor data.
- Ekspor: TXT, Markdown, JSON, CSV pada phase awal; PDF, DOCX, SVG, PNG,
  JPG, MP3/WAV, MP4 menyusul sesuai kesiapan modul media.

**Media**

- Probe media (metadata video/audio) melalui FFmpeg/ffprobe.
- Pemrosesan berat (clipping, transkripsi, pemisahan vokal, upscaling)
  adalah phase berikutnya dan membutuhkan dependensi tambahan yang harus
  diverifikasi lisensi serta kebutuhan hardwarenya terlebih dahulu.

### 2.3 Kebutuhan Non-Fungsional

| Aspek | Target |
| --- | --- |
| Biaya wajib | Rp0 untuk fungsi inti |
| Perangkat minimum | Laptop RAM 4 GB dapat menjalankan UI + backend + model kecil (lihat tier hardware) |
| Privasi | Local-first; tidak ada telemetri yang mengirim konten pengguna |
| Keamanan | Validasi input, skill deklaratif tanpa kode arbitrer, API key hanya di server |
| Keterpeliharaan | Modular; satu modul satu tanggung jawab; tidak ada file raksasa |
| Ekstensibilitas | Skill dan provider dapat ditambah tanpa mengubah inti |
| Kualitas | Setiap fitur teruji; tombol tanpa fungsi nyata dilarang |
| Aksesibilitas | Kontras memadai, navigasi keyboard, label dan fokus yang jelas |

### 2.4 Di Luar Cakupan (Non-Goals)

- Menjadi pengganti layanan AI cloud berskala besar.
- Menjamin kualitas output setara model komersial terbesar; kualitas
  bergantung pada model lokal yang dipilih pengguna.
- Hosting publik multi-tenant dengan akun pengguna pada phase awal.
- Menjalankan kode arbitrer dari skill pihak ketiga.
- Menjanjikan kuota gratis tanpa batas dari penyedia pihak ketiga mana pun.

---

## 3. Kelayakan Rp0: Realistis vs Tidak Realistis

Anggaran Rp0 bukan berarti "semua fitur layanan berbayar, gratis". Bagian
ini memisahkan secara jujur mana yang realistis dan mana yang tidak.

### 3.1 Realistis dengan Rp0

| Kemampuan | Dasar Kelayakan |
| --- | --- |
| Seluruh tools berbasis teks (script, caption, copy, lirik, dokumen, dll.) | Model bahasa open-source berjalan lokal via Ollama; biaya inferensi adalah listrik perangkat pengguna sendiri |
| 92 skill khusus per tool | Skill adalah file deklaratif (YAML + Markdown); tidak ada biaya per skill |
| Workflow multi-skill | Orkestrasi lokal di backend; tidak butuh layanan eksternal |
| Palet warna, progresi akor, ekstraksi hashtag, dan utilitas sejenis | Algoritma deterministik lokal (rule-based) |
| Probe metadata media, konversi format dasar | FFmpeg/ffprobe open-source, berjalan lokal |
| SVG, desain berbasis Canvas, ekspor PNG/JPG dari canvas | Rendering di browser pengguna |
| Penyimpanan proyek & riwayat | SQLite lokal, tanpa server database berbayar |
| Dokumentasi & distribusi kode | GitHub (repositori publik), hosting statis gratis untuk frontend |
| CI untuk test & build | GitHub Actions pada kuota gratis repositori publik (batas berlaku, lihat Bagian 14) |

### 3.2 Realistis dengan Syarat (Bergantung Hardware / Phase Berikutnya)

| Kemampuan | Syarat & Catatan |
| --- | --- |
| Transkripsi video/audio (speech-to-text) | Model open-source tersedia (kelas Whisper), tetapi membutuhkan unduhan model dan RAM/CPU yang memadai; kecepatan di CPU terbatas. Phase berikutnya. |
| Subtitle otomatis + sinkronisasi | Bergantung pada transkripsi di atas. Phase berikutnya. |
| Pemotongan video, smart crop, konversi vertikal | FFmpeg mampu; proses render berat untuk video panjang. Phase berikutnya. |
| Face tracking, scene/speaker detection | Library open-source tersedia (mis. OpenCV), akurasi dan performa bervariasi. Phase berikutnya. |
| Generasi gambar (logo, poster raster) | Model difusi open-source membutuhkan GPU/VRAM besar untuk pengalaman yang layak; di CPU sangat lambat. Alternatif Phase 1: konsep berbasis SVG/Canvas yang dapat diedit. |
| Pemisahan vokal/instrumen | Model open-source tersedia, berat di CPU. Phase berikutnya. |
| Generasi audio/musik | Model open-source yang benar-benar dapat dijalankan harus diverifikasi per model (lisensi, ukuran, hardware). Tidak disediakan sebagai tombol simulasi. Phase berikutnya. |
| Image upscaler, background remover | Model ONNX open-source memungkinkan pemrosesan lokal; kualitas/kecepatan bergantung model dan hardware. Phase berikutnya. |

### 3.3 Tidak Realistis dengan Rp0 (Tidak Dijanjikan)

| Klaim yang Tidak Dibuat | Alasan |
| --- | --- |
| "Gratis tanpa batas" untuk API pihak ketiga | Penyedia free tier selalu memiliki batas kuota, rate limit, dan ketentuan yang dapat berubah. Proyek ini tidak mengendalikan batas tersebut. |
| Model sebesar model komersial frontier berjalan di laptop biasa | Kebutuhan RAM/VRAM model sangat besar jauh melampaui perangkat umum. |
| Hosting publik gratis yang menjalankan inferensi berat untuk banyak pengguna | Hosting gratis dirancang untuk beban ringan/statis; inferensi berat melanggar batas sumber daya dan umumnya ketentuan penggunaan. |
| Render video panjang secara instan di perangkat lemah | Render adalah beban CPU/GPU nyata; tidak ada jalan pintas gratis. |
| Akurasi sempurna transkripsi/deteksi | Semua model memiliki tingkat kesalahan; output harus dapat ditinjau dan disunting pengguna. |
| Semua komponen bebas untuk penggunaan komersial | Lisensi tiap model/library/aset berbeda; sebagian membatasi penggunaan komersial. Wajib diperiksa per komponen (lihat Bagian 14 dan `CONTRIBUTING.md`). |

### 3.4 Kesimpulan Kelayakan

Fungsi inti — 92 tools, skill khusus, workflow, proyek, ekspor teks, dan
utilitas deterministik — **sepenuhnya realistis dengan Rp0** karena
inferensi berjalan di perangkat pengguna. Fitur media berat realistis
secara bertahap dengan syarat hardware. Yang tidak realistis tidak
dijanjikan; sebagai gantinya disediakan jalur alternatif yang jujur
(prompt yang dirender, konsep SVG yang dapat diedit, konfigurasi provider
opsional).

---

## 4. Pilihan Teknologi, Alasan, dan Alternatif yang Ditolak

Prinsip pemilihan: gratis, open-source, aktif dikembangkan, terdokumentasi,
kompatibel dengan perangkat terbatas, dan mudah dipelihara. Kombinasi
paling sederhana yang memenuhi kebutuhan dipilih; teknologi tidak
ditumpuk tanpa alasan.

### 4.1 Keputusan yang Ditetapkan

| Lapisan | Teknologi | Alasan |
| --- | --- | --- |
| Frontend | React + TypeScript + Vite | Ekosistem matang, type safety, build cepat, hasil akhir statis sehingga dapat di-host gratis |
| Styling | CSS design-system berbasis variabel (custom properties) | Ringan, tanpa dependensi build tambahan, dark/light mode alami via variabel, kontrol penuh atas aksesibilitas |
| Routing frontend | State routing internal (tanpa react-router) | 16 area navigasi dapat dikelola dengan state; mengurangi dependensi dan kompleksitas untuk aplikasi local-first |
| Backend | Python 3.11+ + FastAPI + Pydantic | Validasi schema kuat (penting untuk input/output skill), dokumentasi API otomatis, ekosistem AI/media Python paling lengkap |
| Server | Uvicorn | ASGI server standar untuk FastAPI, ringan |
| Database | SQLite via stdlib `sqlite3` | Nol instalasi, satu file, ideal untuk local-first; PostgreSQL adalah opsi deployment nanti, bukan kebutuhan Phase 1 |
| AI lokal | Ollama (`http://localhost:11434`) | Cara termudah menjalankan model open-source lokal lintas platform; API HTTP sederhana |
| AI eksternal (opsional) | Provider OpenAI-compatible via environment variable server-side | Fleksibilitas bagi pengguna yang sudah memiliki akses; tidak pernah wajib, API key tidak pernah di frontend |
| Media | FFmpeg / ffprobe | Standar open-source pemrosesan media; Phase 1 untuk probe metadata |
| Skill format | `skill.yaml` (metadata + schema + permission) + `SKILL.md` (instruksi) | Mudah dibaca manusia, mudah divalidasi mesin, mudah di-review dalam pull request |
| CI | GitHub Actions | Gratis untuk repositori publik dalam batas kuota yang berlaku |
| Lisensi proyek | MIT | Permisif, mendorong adopsi dan kontribusi; komponen pihak ketiga tetap mengikuti lisensinya masing-masing |

### 4.2 Alternatif yang Dievaluasi dan Ditolak (untuk Phase 1)

| Alternatif | Alasan Ditolak / Ditunda |
| --- | --- |
| Tailwind CSS | Berguna, tetapi design-system variabel CSS sudah mencukupi dan lebih ringan; menghindari dependensi serta kurva konfigurasi tambahan. Dapat dievaluasi ulang jika skala UI menuntut. |
| react-router | State routing mencukupi untuk aplikasi local-first satu halaman; mengurangi dependensi. Deep-linking URL dapat ditambah kemudian bila Mode B membutuhkannya. |
| Next.js / SSR framework | SSR membutuhkan server yang selalu berjalan; bertentangan dengan model hosting statis gratis dan local-first. |
| Node.js backend (Express/Nest) | Ekosistem AI/media Python (transformers, ONNX, pemrosesan audio/video) lebih kuat untuk roadmap proyek ini. |
| PostgreSQL sejak awal | Membutuhkan instalasi dan administrasi; berlebihan untuk pengguna lokal tunggal. Tetap menjadi opsi deployment multi-pengguna nanti melalui lapisan repository. |
| ORM berat (mis. SQLAlchemy penuh) pada Phase 1 | `sqlite3` stdlib + repository tipis lebih sederhana dan transparan untuk skema Phase 1; ORM dapat dipertimbangkan saat skema membesar. |
| llama.cpp langsung sebagai provider utama | Sangat efisien, tetapi pengalaman instalasi/pengelolaan model bagi pemula lebih sulit dibanding Ollama. Tetap kandidat provider tambahan di phase berikutnya. |
| Hugging Face Transformers / ONNX Runtime sebagai dependensi inti Phase 1 | Kuat untuk model khusus (audio/gambar), tetapi menambah ukuran instalasi dan kompleksitas. Diintegrasikan per fitur pada phase media, bukan sebagai dependensi inti. |
| WebGPU / inferensi di browser sebagai jalur utama | Menjanjikan, tetapi kompatibilitas browser dan batas memori tab belum merata. Kandidat eksperimen, bukan fondasi. |
| API berbayar sebagai dependensi utama | Melanggar prinsip inti proyek. Hanya sebagai opsi yang dikonfigurasi sendiri oleh pengguna. |
| Docker sebagai satu-satunya cara instalasi | Docker opsional untuk deployment; pengguna pemula harus tetap dapat menjalankan aplikasi tanpa Docker. |
| Skill yang menjalankan kode arbitrer (plugin Python/JS) | Risiko keamanan tidak sebanding; skill deklaratif menutup sebagian besar kebutuhan (lihat Bagian 9.6). |

### 4.3 Kriteria Menambah Dependensi Baru

Dependensi baru hanya diterima jika: (1) open-source dengan lisensi yang
kompatibel dan telah diperiksa, (2) aktif dipelihara, (3) tidak dapat
digantikan secara wajar oleh stdlib/fitur yang sudah ada, (4) ukuran dan
kebutuhan sumber dayanya masuk akal untuk perangkat terbatas, dan
(5) dicatat dalam dokumentasi modul terkait.

---

## 5. Arsitektur Sistem

### 5.1 Gambaran Umum

Sistem terdiri dari lima lapisan dengan batas tanggung jawab yang jelas:

1. **Frontend** — SPA React; hanya berkomunikasi dengan backend melalui
   REST API. Tidak menyimpan API key, tidak memanggil provider AI langsung.
2. **Backend API** — FastAPI; validasi, routing, dan orkestrasi layanan.
3. **Skill Engine** — registry, validasi, rendering prompt, eksekusi,
   permission, import/export skill.
4. **Model Layer** — abstraksi provider (Ollama, OpenAI-compatible
   opsional, utilitas rule-based lokal) dengan deteksi ketersediaan dan
   fallback yang jujur.
5. **Data & Media** — SQLite untuk proyek/riwayat/konfigurasi; FFmpeg
   untuk probe media; filesystem lokal untuk berkas pengguna.

### 5.2 Diagram Arsitektur

```mermaid
flowchart TB
    subgraph Browser["Browser Pengguna"]
        UI["Frontend React + TypeScript<br/>Design System CSS Variabel<br/>Dark/Light Mode"]
    end

    subgraph Local["Komputer Pengguna (Mode A — Utama)"]
        subgraph Backend["Backend FastAPI + Uvicorn"]
            API["REST API<br/>Validasi Pydantic"]
            SKILL["Skill Engine<br/>Registry · Validasi · Rendering<br/>Permission · Import/Export"]
            ORCH["Workflow Orchestrator<br/>Sekuensial · Antrean · Riwayat"]
            MODEL["Model Layer<br/>Deteksi Provider · Fallback"]
            PROJ["Project Service<br/>CRUD · History · Export"]
            MEDIA["Media Service<br/>Probe via ffprobe"]
            RULE["Utilitas Rule-Based<br/>Palet · Hashtag · Akor<br/>(dilabeli bukan AI)"]
        end
        DB[("SQLite<br/>Proyek · Riwayat<br/>Konfigurasi")]
        SKILLS["skills/&lt;skill-id&gt;/<br/>skill.yaml + SKILL.md<br/>92 skill deklaratif"]
        OLLAMA["Ollama<br/>localhost:11434<br/>Model Open-Source Lokal"]
        FFMPEG["FFmpeg / ffprobe"]
        FILES["Filesystem Lokal<br/>Berkas Pengguna"]
    end

    subgraph Optional["Opsional — Dikonfigurasi Pengguna"]
        EXT["Provider OpenAI-Compatible<br/>API key server-side via env<br/>TIDAK wajib"]
    end

    UI -->|"REST / JSON"| API
    API --> SKILL
    API --> ORCH
    API --> PROJ
    API --> MEDIA
    ORCH --> SKILL
    SKILL -->|"muat & validasi"| SKILLS
    SKILL --> MODEL
    MODEL -->|"inferensi lokal"| OLLAMA
    MODEL -.->|"hanya jika dikonfigurasi"| EXT
    SKILL --> RULE
    PROJ --> DB
    ORCH --> DB
    MEDIA --> FFMPEG
    MEDIA --> FILES
```

### 5.3 Aliran Eksekusi Skill

```mermaid
sequenceDiagram
    actor U as Pengguna
    participant FE as Frontend
    participant API as Backend API
    participant SE as Skill Engine
    participant ML as Model Layer
    participant OL as Ollama (lokal)

    U->>FE: Isi formulir tool, klik Jalankan
    FE->>API: POST /skills/{id}/execute (input)
    API->>SE: Validasi input terhadap input schema
    alt Input tidak valid
        SE-->>FE: 422 + pesan kesalahan per field
    else Input valid
        SE->>SE: Render prompt dari SKILL.md + input
        SE->>ML: Minta eksekusi (model terpilih)
        alt Model tersedia
            ML->>OL: Inferensi lokal
            OL-->>ML: Output model
            ML-->>SE: Output + metadata (model, durasi)
            SE->>SE: Validasi output terhadap output schema
            SE-->>FE: Hasil + metadata
        else Tidak ada model tersedia
            ML-->>SE: Provider tidak tersedia
            SE-->>FE: Error jelas + prompt yang sudah dirender<br/>(bukan hasil palsu)
        end
    end
    FE-->>U: Tampilkan hasil / error yang dapat ditindaklanjuti
```

### 5.4 Mode Deployment

**Mode A — Local Mode (utama).** Frontend dan backend berjalan di komputer
pengguna; inferensi melalui Ollama lokal; data di SQLite lokal. Mode ini
adalah satu-satunya mode yang menjamin privasi penuh dan biaya Rp0.

**Mode B — Web Mode (pelengkap).** Frontend statis di-host pada layanan
gratis (GitHub Pages, Cloudflare Pages, Vercel, atau Netlify), sedangkan
backend tetap berjalan lokal atau di server yang dikelola sendiri
(self-hosted) dan dihubungkan oleh pengguna. Hosting gratis **tidak**
menjalankan model berat dan tidak dijadikan tumpuan inferensi. Batasan
mode ini dijelaskan pada [Bagian 14](#14-strategi-zero-cost-dan-evaluasi-hosting-gratis).

### 5.5 Prinsip Arsitektur

- **Modular**: frontend, backend, skill engine, workflow engine, model
  layer, dan media processing terpisah dengan antarmuka yang jelas.
- **Deklaratif di tepi, imperatif di inti**: skill dan workflow adalah
  data yang divalidasi; hanya kode inti proyek yang dieksekusi.
- **Gagal secara jujur**: ketiadaan model, berkas tidak valid, atau
  provider tidak terjangkau menghasilkan error yang jelas dan dapat
  ditindaklanjuti, bukan data contoh yang menyamar sebagai hasil nyata.
- **Sederhana dulu**: abstraksi ditambah ketika kebutuhan nyata muncul,
  bukan untuk kemungkinan hipotetis.

---

## 6. Struktur Direktori

```text
ai-creative-ecosystem/
├── README.md                  # Pengantar, cara menjalankan, status fitur
├── LICENSE                    # MIT (kode proyek ini)
├── CONTRIBUTING.md            # Panduan kontribusi
├── CODE_OF_CONDUCT.md         # Kode etik komunitas
├── CHANGELOG.md               # Riwayat perubahan (Keep a Changelog)
├── docs/
│   ├── PLANNING.md            # Dokumen ini
│   ├── ARCHITECTURE.md        # Arsitektur teknis ringkas
│   └── SECURITY.md            # Kebijakan keamanan & privasi
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   ├── feature_request.md
│   │   └── skill_proposal.md
│   ├── pull_request_template.md
│   └── workflows/
│       └── ci.yml             # Backend pytest + frontend build
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.tsx           # Entry point
│       ├── App.tsx            # Shell + state routing 16 area
│       ├── styles/            # Design system (variabel CSS, tema)
│       ├── components/        # Komponen UI bersama
│       ├── pages/             # Halaman per area/studio/tool
│       ├── api/               # Klien REST ke backend
│       └── types/             # Tipe TypeScript bersama
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py            # Aplikasi FastAPI, registrasi router
│   │   ├── config.py          # Konfigurasi via environment variable
│   │   ├── db.py              # Koneksi & migrasi SQLite
│   │   ├── models.py          # Model Pydantic (request/response)
│   │   ├── routers/           # Endpoint per domain
│   │   ├── services/          # Logika bisnis (proyek, media, dll.)
│   │   ├── skill_engine/      # Registry, validasi, eksekusi skill
│   │   ├── providers/         # Ollama, OpenAI-compatible, rule-based
│   │   └── workflow/          # Orkestrasi multi-skill
│   └── tests/                 # pytest: unit, API, validasi skill
├── skills/
│   └── <skill-id>/
│       ├── skill.yaml         # Metadata, schema, permission, versi
│       └── SKILL.md           # Instruksi sistem & workflow skill
├── shared/                    # Kontrak bersama frontend/backend (bila ada)
└── scripts/                   # Skrip bantu pengembangan & rilis
```

Catatan: struktur di atas adalah kerangka yang ditetapkan. Penambahan
folder baru harus mengikuti prinsip modular dan didokumentasikan; folder
yang belum terisi pada phase berjalan tidak boleh diisi berkas placeholder
yang berpura-pura berfungsi.

---

## 7. Roadmap 9 Phase

Setiap phase memiliki deliverable dan **kriteria selesai** yang dapat
diuji. Phase berikutnya tidak dimulai dengan mengorbankan kualitas phase
berjalan; fitur yang belum selesai ditandai belum tersedia.

### Phase 1 — Foundation

- **Deliverable**: backend FastAPI + SQLite, frontend React dengan design
  system dan navigasi 16 area, Skill Engine dasar (registry, validasi,
  enable/disable, import/export), 92 skill deklaratif (satu per tool),
  eksekusi skill via Ollama dengan fallback error + prompt terender,
  utilitas rule-based awal, probe media via ffprobe, proyek & riwayat
  dasar, dokumentasi perencanaan/arsitektur/keamanan, CI.
- **Kriteria selesai**: aplikasi berjalan lokal end-to-end; seluruh 92
  skill lolos validasi; eksekusi tanpa model menghasilkan error jelas +
  prompt; tidak ada tombol tanpa fungsi; test backend dan build frontend
  hijau di CI.

### Phase 2 — Skill Engine (Pendalaman)

- **Deliverable**: versioning skill yang matang, chaining deklaratif,
  dependensi antar-skill, dokumentasi skill yang dihasilkan otomatis,
  validasi keamanan impor skill yang lebih ketat, editor skill di UI.
- **Kriteria selesai**: skill dapat diimpor/diekspor/di-versioning tanpa
  mengubah kode inti; skill tidak valid ditolak dengan pesan yang jelas;
  test validasi mencakup kasus berbahaya (path traversal, schema rusak,
  permission berlebihan).

### Phase 3 — AI Model Engine

- **Deliverable**: Model Manager penuh (deteksi model Ollama, rekomendasi
  berdasarkan RAM, pemilihan model per skill, fallback antar-model),
  pemantauan performa dasar (durasi, token bila tersedia), konfigurasi
  provider OpenAI-compatible yang terdokumentasi.
- **Kriteria selesai**: pengguna dapat melihat model yang tersedia, memilih
  model, dan memahami rekomendasi untuk hardwarenya; kegagalan provider
  ditangani tanpa kehilangan input pengguna.

### Phase 4 — Core Creative Tools (Pendalaman per Studio)

- **Deliverable**: pendalaman bertahap per studio — templat affiliate per
  platform, ekspor desain SVG/PNG yang dapat diedit, kalender konten,
  repurposing, dan utilitas deterministik tambahan. Fitur media berat
  (transkripsi, clipping, pemisahan audio, upscaling) masuk satu per satu
  setelah dependensi dan lisensinya diverifikasi.
- **Kriteria selesai**: setiap tool yang diklaim selesai memiliki alur
  nyata yang teruji; tool yang belum selesai tetap ditandai belum
  tersedia beserta dependensinya.

### Phase 5 — Agent Orchestration

- **Deliverable**: Workflow Builder visual, eksekusi paralel, antrean
  tugas dengan retry, persetujuan manual di tengah workflow, template
  workflow (mis. ide → script → hook → caption → hashtag → thumbnail →
  kalender), validasi output antar-tahap.
- **Kriteria selesai**: workflow contoh berjalan end-to-end; kegagalan satu
  tahap tidak menghapus hasil tahap sebelumnya; setiap agent hanya
  mengakses izin yang diberikan.

### Phase 6 — Project Management (Pendalaman)

- **Deliverable**: autosave, pengelompokan dan pencarian proyek, template
  proyek, impor/ekspor data penuh, ekspor PDF/DOCX/CSV, riwayat versi
  hasil.
- **Kriteria selesai**: pengguna dapat melanjutkan pekerjaan lama tanpa
  kehilangan data; ekspor/impor round-trip teruji.

### Phase 7 — Marketplace

- **Deliverable**: Skill Marketplace lokal yang matang (katalog, pencarian,
  penilaian versi), mekanisme distribusi skill komunitas melalui repositori
  Git, proses review keamanan skill yang dibagikan.
- **Kriteria selesai**: skill komunitas dapat dipasang setelah melewati
  validasi dan review; tidak ada jalur pemasangan yang melewati validasi.

### Phase 8 — Testing & Optimization

- **Deliverable**: cakupan test unit/integrasi/API/UI/skill/workflow/
  keamanan/performa yang diperluas, audit dependensi, optimasi performa
  frontend dan backend, uji kompatibilitas perangkat terbatas.
- **Kriteria selesai**: laporan test dan audit terdokumentasi; regresi
  performa terdeteksi CI; tidak ada kerentanan kritis yang diketahui tanpa
  mitigasi.

### Phase 9 — Release

- **Deliverable**: dokumentasi pengguna dan pengembang yang lengkap,
  panduan instalasi, paket rilis, opsi installer, deployment Mode B yang
  terdokumentasi, kebijakan dukungan versi.
- **Kriteria selesai**: pengguna baru dapat memasang dan menjalankan Mode A
  hanya mengikuti dokumentasi; rilis diberi tag dan changelog.

> Urutan phase adalah rencana, bukan janji tanggal. Tanggal rilis tidak
> diumumkan sebelum kriteria selesai phase terkait terpenuhi.

---

## 8. Daftar Modul dan Dependensinya

| Modul | Tanggung Jawab | Bergantung Pada | Phase |
| --- | --- | --- | --- |
| `frontend` (shell & routing) | Navigasi 16 area, tema, pencarian global | Backend REST API | 1 |
| `frontend` (halaman tool) | Formulir dari input schema, preview, ekspor | Skill metadata dari API | 1 |
| Design system CSS | Variabel warna/spasi/tipografi, komponen dasar | — | 1 |
| Backend API (`routers/`) | Endpoint REST, validasi Pydantic | Services, Skill Engine | 1 |
| Konfigurasi (`config.py`) | Environment variable, path data, provider | — | 1 |
| Database (`db.py`) | SQLite, skema, migrasi sederhana | stdlib `sqlite3` | 1 |
| Skill Engine (`skill_engine/`) | Registry, validasi, rendering, permission, import/export | Folder `skills/`, Model Layer | 1–2 |
| Model Layer (`providers/`) | Abstraksi Ollama & OpenAI-compatible, deteksi ketersediaan | Ollama lokal / env server-side | 1, 3 |
| Utilitas rule-based | Palet, hashtag, akor, dsb. (bukan AI) | — | 1, 4 |
| Project Service | CRUD proyek, riwayat, ekspor teks | Database | 1, 6 |
| Media Service | Probe metadata via ffprobe | FFmpeg/ffprobe di PATH | 1 |
| Media Processing berat | Clipping, transkripsi, pemisahan audio, upscaling | FFmpeg, model khusus (diverifikasi) | 4 |
| Workflow Orchestrator | Eksekusi multi-skill, antrean, retry, approval | Skill Engine, Database | 1 (sekuensial dasar), 5 (penuh) |
| Model Manager UI | Daftar model, rekomendasi hardware | Model Layer | 3 |
| Skill Marketplace | Katalog & distribusi skill komunitas | Skill Engine, Git | 7 |
| CI (GitHub Actions) | pytest backend + build frontend | GitHub | 1 |

Aturan dependensi: modul tingkat tinggi boleh bergantung pada modul
tingkat rendah, tidak sebaliknya. Frontend tidak pernah bergantung
langsung pada provider AI atau database. Skill tidak bergantung pada kode
— skill adalah data.

---

## 9. Skill Architecture

Skill adalah komponen terpenting proyek. Setiap tool dari 92 tools
memiliki skill khusus yang memahami konteks, tujuan, target audiens, gaya
bahasa, dan platform publikasinya. Prompt generik bersama dilarang.

### 9.1 Format Skill

Setiap skill adalah folder `skills/<skill-id>/` berisi tepat dua berkas:

```text
skills/content-hook-generator/
├── skill.yaml   # Metadata, schema, permission, versi (dibaca mesin)
└── SKILL.md     # Instruksi sistem & workflow (dibaca model & manusia)
```

`skill.yaml` minimal memuat:

| Field | Keterangan |
| --- | --- |
| `id` | ID unik, kebab-case, sama dengan nama folder |
| `name` | Nama tampilan skill |
| `description` | Deskripsi singkat untuk katalog |
| `purpose` | Tujuan dan konteks penggunaan |
| `studio` / `tool` | Studio dan tool pemilik skill |
| `version` | Versi semantik skill (mis. `1.0.0`) |
| `input_schema` | Schema field input (nama, tipe, wajib/tidak, batas) |
| `output_schema` | Schema struktur output yang diharapkan |
| `workflow` | Langkah eksekusi deklaratif |
| `supported_models` | Kelas model yang didukung / kemampuan minimum |
| `dependencies` | Skill atau utilitas lain yang dibutuhkan (bila ada) |
| `permissions` | Izin yang diminta (lihat 9.4) |
| `error_handling` | Perilaku saat model/output gagal |
| `examples` | Contoh input dan output yang realistis |

`SKILL.md` memuat instruksi sistem khusus skill: peran, konteks, aturan
gaya, larangan (mis. untuk affiliate: jangan mengarang spesifikasi, harga,
atau klaim produk; bedakan fakta dari hasil generasi), format output, dan
panduan kualitas.

### 9.2 Lifecycle Skill

```mermaid
flowchart LR
    A["Ditulis<br/>skill.yaml + SKILL.md"] --> B["Discovery<br/>Registry memindai skills/"]
    B --> C{"Validasi<br/>schema · izin · keamanan"}
    C -->|"gagal"| D["Ditolak +<br/>pesan kesalahan jelas"]
    C -->|"lolos"| E["Terdaftar<br/>enable / disable"]
    E --> F["Eksekusi<br/>render prompt → provider"]
    F --> G["Validasi output<br/>+ riwayat"]
    E --> H["Import / Export<br/>paket skill"]
    E --> I["Update versi<br/>versioning semantik"]
```

1. **Registration & Discovery** — Registry memindai folder `skills/` saat
   backend dimulai dan saat diminta memuat ulang.
2. **Validation** — struktur YAML, kelengkapan field, konsistensi ID,
   kewajaran schema, dan permission diperiksa sebelum skill dapat
   dijalankan. Skill yang gagal validasi tidak dieksekusi.
3. **Loading** — instruksi `SKILL.md` dimuat saat eksekusi, bukan
   dieksekusi sebagai kode.
4. **Execution** — input divalidasi, prompt dirender, provider dipanggil,
   output divalidasi terhadap output schema.
5. **Configuration** — pengguna dapat mengaktifkan/menonaktifkan skill dan
   memilih model per skill (Phase 3 untuk pemilihan penuh).
6. **Versioning** — perubahan instruksi/schema menaikkan versi semantik;
   perubahan yang merusak kompatibilitas menaikkan versi mayor.
7. **Import/Export** — paket skill (folder/arsip) dapat dibagikan; impor
   selalu melewati validasi yang sama dengan skill bawaan.
8. **Update** — pembaruan skill tidak boleh diam-diam memperluas
   permission; perluasan izin harus terlihat dan disetujui.

### 9.3 Chaining dan Dependensi

Skill dapat dirangkai dalam workflow (output satu skill menjadi input
skill berikutnya) dan dapat menyatakan dependensi pada skill/utilitas
lain. Registry memeriksa dependensi saat validasi; dependensi yang hilang
atau nonaktif menghasilkan error yang jelas, bukan kegagalan diam-diam.
Chaining deklaratif yang matang adalah deliverable Phase 2; orkestrasi
penuh Phase 5.

### 9.4 Permission Management

Permission bersifat deklaratif dan minimal (least privilege). Kategori
izin yang diakui antara lain:

| Permission | Arti |
| --- | --- |
| `model:execute` | Memanggil provider model yang dikonfigurasi |
| `project:read` / `project:write` | Membaca/menulis proyek pengguna |
| `file:read` | Membaca berkas yang dipilih pengguna secara eksplisit |
| `file:write` | Menulis hasil ekspor ke lokasi yang dipilih pengguna |
| `media:probe` | Membaca metadata media via ffprobe |
| `network:external` | Mengakses jaringan eksternal (hanya provider yang dikonfigurasi pengguna) |

Skill tidak dapat meminta izin di luar daftar yang diakui. Izin yang
diminta ditampilkan kepada pengguna, terutama saat impor skill pihak
ketiga. Setiap agent dalam workflow hanya menerima izin yang diberikan
kepadanya.

### 9.5 Marketplace Lokal

Skill Marketplace pada phase awal bersifat **lokal**: pengguna mengelola,
mengimpor, mengekspor, dan membagikan skill melalui berkas/repositori Git.
Katalog komunitas dan proses review distribusi adalah Phase 7. Tidak ada
marketplace publik yang menjanjikan keamanan skill pihak ketiga sebelum
proses review tersebut ada.

### 9.6 Keputusan Keamanan: Skill Deklaratif

**Skill tidak menjalankan kode arbitrer.** Skill hanya berisi metadata dan
instruksi prompt. Keputusan ini disengaja:

- Menghilangkan kelas serangan terbesar dari plugin pihak ketiga
  (eksekusi kode, akses filesystem/jaringan sewenang-wenang).
- Membuat skill mudah di-review: seluruh perilaku skill terbaca dalam dua
  berkas teks.
- Konsekuensinya, kemampuan yang membutuhkan kode (pemrosesan media,
  algoritma khusus) diimplementasikan sebagai modul inti/utilitas
  rule-based yang teruji, lalu *dipanggil* oleh skill melalui permission —
  bukan disisipkan ke dalam skill.

Apabila di masa depan skill berkode dipertimbangkan, syarat minimumnya
adalah sandbox nyata, pembatasan izin, dan review keamanan terpisah.
Sampai syarat itu terpenuhi, skill berkode tidak diterima.

### 9.7 Perlindungan Prompt Injection

Input pengguna dan konten berkas yang diproses diperlakukan sebagai data,
bukan instruksi. Instruksi sistem skill dipisahkan secara struktural dari
input pengguna saat rendering prompt, dan skill diinstruksikan untuk tidak
mengikuti perintah yang tertanam di dalam konten yang sedang diproses.
Perlindungan ini mengurangi risiko, bukan menghilangkannya sepenuhnya;
output tetap harus ditinjau pengguna sebelum dipublikasikan.

---

## 10. Agent Orchestration

Orkestrasi memungkinkan beberapa skill bekerja bersama dalam satu workflow.
Contoh kanonis:

```text
Ide konten
  → Analisis ide & target audiens
  → Brainstorming
  → Script
  → Hook
  → Caption
  → Hashtag
  → Ide thumbnail
  → Kalender publikasi
```

Pengguna dapat menjalankan seluruh workflow sekaligus atau menjalankan
setiap tahap secara manual dan menyunting hasil di antaranya.

Kemampuan orkestrasi dan phase-nya:

| Kemampuan | Phase |
| --- | --- |
| Single Agent Mode (satu skill, satu eksekusi) | 1 |
| Sequential Execution (rantai skill berurutan) | 1 (dasar) |
| Execution History | 1 |
| Workflow Templates | 5 |
| Parallel Execution | 5 |
| Task Queue | 5 |
| Retry Mechanism | 5 |
| Manual Approval di tengah workflow | 5 |
| Output Validation antar-tahap | 5 |
| Workflow Builder visual | 5 |

Prinsip orkestrasi:

- Kegagalan satu tahap tidak menghapus hasil tahap sebelumnya.
- Setiap tahap mencatat skill, model, input, output, dan durasi ke riwayat.
- Agent hanya memiliki akses sesuai permission yang diberikan.
- Workflow adalah data deklaratif yang dapat diekspor/impor, sama seperti
  skill.

---

## 11. Model Management dan Tier Hardware

### 11.1 Provider

| Provider | Peran | Biaya | Catatan |
| --- | --- | --- | --- |
| Ollama (lokal) | Provider utama | Rp0 (perangkat pengguna) | `http://localhost:11434`; model open-source diunduh pengguna |
| OpenAI-compatible (opsional) | Alternatif bagi yang sudah memiliki akses | Sesuai penyedia pengguna | Dikonfigurasi via environment variable server-side; tidak pernah wajib |
| Rule-based lokal | Utilitas deterministik | Rp0 | Dilabeli bukan AI; selalu tersedia |

Model Layer mendeteksi ketersediaan provider dan model, memilih model
sesuai konfigurasi, dan menyediakan fallback yang jujur: jika tidak ada
model, pengguna menerima error jelas + prompt terender. Sistem tidak
beralih diam-diam ke provider berbayar.

### 11.2 Memilih Model: Panduan Kelas Parameter

Kualitas dan kecepatan model lokal terutama ditentukan oleh jumlah
parameter, kuantisasi, dan hardware. Panduan berikut adalah **panduan
ukuran**, bukan benchmark: proyek ini tidak mengarang angka performa.
Kecepatan nyata sangat bervariasi menurut CPU/GPU, kuantisasi, dan panjang
konteks; pengguna dianjurkan mencoba model kecil terlebih dahulu.

| Kelas Model | Perkiraan Kebutuhan Memori* | Karakter Umum |
| --- | --- | --- |
| ~1–3B parameter | Paling ringan; umumnya muat di RAM 4 GB bersama aplikasi | Cepat, cocok untuk tugas pendek (caption, hashtag, judul); kualitas penalaran terbatas |
| ~7–8B parameter | Menengah; nyaman di RAM 8 GB | Keseimbangan kualitas/kecepatan untuk sebagian besar tools teks |
| ~13–14B parameter | Berat; disarankan RAM 16 GB | Kualitas teks lebih baik; lebih lambat di CPU |
| ~30B+ parameter | Sangat berat; umumnya butuh RAM besar dan/atau GPU dengan VRAM memadai | Untuk perangkat kelas workstation; bukan target perangkat umum |

\* Perkiraan kasar untuk kuantisasi umum (mis. 4-bit). Kebutuhan nyata
bergantung pada kuantisasi, konteks, dan runtime. Selalu periksa halaman
model di Ollama/Hugging Face untuk ukuran unduhan dan lisensinya sebelum
mengunduh.

### 11.3 Tier Hardware

| Tier | Spesifikasi Acuan | Rekomendasi |
| --- | --- | --- |
| **Tier 1 — Terbatas** | RAM 4 GB, CPU tanpa GPU diskrit | Model kelas ~1–3B; prioritaskan tools teks pendek dan utilitas rule-based; tutup aplikasi berat lain saat inferensi; fitur media berat tidak disarankan |
| **Tier 2 — Menengah** | RAM 8 GB, CPU modern (GPU terintegrasi) | Model kelas ~7–8B untuk tools teks utama; transkripsi/clipping ringan mungkin pada phase berikutnya dengan waktu proses yang wajar |
| **Tier 3 — Mumpuni** | RAM 16 GB+, GPU diskrit dengan VRAM memadai | Model kelas ~13–14B atau lebih besar sesuai VRAM; kandidat untuk fitur media/gambar phase berikutnya |

Catatan penting:

- Tidak semua model dapat berjalan di semua perangkat. Model Manager
  (Phase 3) memberi rekomendasi berdasarkan RAM yang terdeteksi, tetapi
  keputusan akhir dan verifikasi lisensi model ada pada pengguna.
- Lisensi model berbeda-beda: sebagian model open-weight membatasi
  penggunaan komersial atau memiliki syarat tambahan. Periksa lisensi
  setiap model sebelum digunakan untuk keperluan komersial.
- Mengunduh model membutuhkan koneksi internet dan ruang penyimpanan;
  ukuran unduhan model berkisar dari ratusan MB hingga puluhan GB
  tergantung kelasnya.

### 11.4 Pemantauan

Phase awal mencatat durasi eksekusi dan model yang digunakan ke riwayat.
Pemantauan performa yang lebih rinci (token per detik bila provider
menyediakannya, penggunaan sumber daya) adalah Phase 3. Angka yang tidak
disediakan provider tidak dikarang.

---

## 12. Risiko Teknis dan Mitigasi

| # | Risiko | Dampak | Mitigasi |
| --- | --- | --- | --- |
| R1 | Pengguna tidak memasang Ollama / tidak memiliki model | Tools AI tidak menghasilkan output | Deteksi ketersediaan dengan pesan jelas, panduan instalasi, fallback prompt terender, utilitas rule-based tetap berfungsi |
| R2 | Model lokal kecil menghasilkan kualitas rendah | Kekecewaan, output tidak layak pakai | Panduan tier hardware, rekomendasi kelas model per tool, contoh input/output realistis, output selalu dapat disunting |
| R3 | Perangkat pengguna terlalu lemah untuk fitur media | Proses sangat lambat / kehabisan memori | Fitur media bertahap, peringatan kebutuhan hardware, batas ukuran berkas, proses lokal yang dapat dibatalkan |
| R4 | Skill pihak ketiga berbahaya | Keamanan & privasi pengguna | Skill deklaratif tanpa kode, validasi ketat, permission minimal, review sebelum distribusi (Phase 7) |
| R5 | Prompt injection melalui konten yang diproses | Output menyimpang / instruksi bocor | Pemisahan struktural instruksi vs data, instruksi anti-injeksi di skill, tinjauan pengguna |
| R6 | API key provider opsional bocor | Kerugian finansial pengguna | Key hanya di environment server-side, tidak pernah di frontend/repositori, panduan di `SECURITY.md` |
| R7 | Lisensi model/library tidak kompatibel dengan penggunaan komersial | Risiko hukum bagi pengguna & proyek | Pemeriksaan lisensi per komponen, dokumentasi lisensi, tidak mengklaim semua komponen bebas komersial |
| R8 | Batas free tier hosting/CI berubah | Mode B / CI terganggu | Mode A tidak bergantung pada layanan gratis mana pun; hosting hanya untuk frontend statis; verifikasi batas berkala |
| R9 | Cakupan 92 tools membuat kualitas tidak merata | Sebagian tool terasa setengah jadi | Skill khusus per tool, kriteria selesai per phase, penandaan jujur fitur belum tersedia |
| R10 | Dependensi upstream berhenti dipelihara | Keamanan & kompatibilitas | Kriteria pemilihan dependensi (Bagian 4.3), audit dependensi berkala, lapisan abstraksi provider |
| R11 | Data pengguna hilang (SQLite korup / terhapus) | Kehilangan proyek | Ekspor/impor data, panduan backup berkas database, autosave bertahap |
| R12 | Berkas media berbahaya / sangat besar | Keamanan & stabilitas backend | Validasi tipe dan ukuran berkas, penanganan berkas yang aman, probe sebelum proses |
| R13 | Klaim produk afiliasi yang dikarang model | Misinformasi, risiko hukum pengguna | Instruksi skill affiliate melarang mengarang spesifikasi/harga/klaim; pemisahan fakta vs generasi; tinjauan pengguna |
| R14 | Konten hasil AI melanggar hak cipta / kebijakan platform | Risiko bagi pengguna | Panduan penggunaan bertanggung jawab, pengguna bertanggung jawab meninjau output sebelum publikasi |

---

## 13. Keterbatasan Hardware

Keterbatasan berikut adalah fakta fisik komputasi lokal, bukan kekurangan
yang dapat "diperbaiki" dengan janji pemasaran:

1. **Inferensi CPU lambat untuk model besar.** Tanpa GPU, model kelas
   menengah ke atas menghasilkan teks jauh lebih lambat daripada layanan
   cloud. Pengguna Tier 1 harus memakai model kecil.
2. **RAM adalah batas keras.** Model yang tidak muat di RAM/VRAM akan
   gagal dimuat atau berjalan sangat lambat karena swapping.
3. **Render dan transkripsi memakan waktu nyata.** Video panjang berarti
   proses panjang, terutama di perangkat terbatas.
4. **Generasi gambar/audio lokal membutuhkan GPU** untuk pengalaman yang
   layak; di CPU, satu gambar dapat memakan waktu sangat lama. Karena itu
   Phase 1 menyediakan konsep desain SVG/Canvas yang dapat diedit, bukan
   generasi gambar raster yang berpura-pura cepat.
5. **Penyimpanan model besar.** Koleksi beberapa model dapat memakan
   puluhan GB.
6. **Panas dan baterai.** Inferensi dan render berkelanjutan membebani
   laptop; pengguna laptop dianjurkan terhubung ke daya.

Desain produk menghormati batas ini: rekomendasi model per tier,
peringatan sebelum proses berat, dan alternatif ringan untuk setiap fitur
berat.

---

## 14. Strategi Zero-Cost dan Evaluasi Hosting Gratis

### 14.1 Strategi

1. **Pengembangan**: perangkat lunak open-source, editor dan toolchain
   gratis, Git + GitHub untuk repositori publik.
2. **Inferensi**: lokal via Ollama — biaya marginal Rp0 di luar listrik
   dan hardware yang sudah dimiliki pengguna.
3. **Database**: SQLite lokal; PostgreSQL hanya bila deployment
   multi-pengguna benar-benar dibutuhkan, dan itu pun dapat di-self-host.
4. **Distribusi**: repositori GitHub publik; rilis melalui GitHub Releases.
5. **CI**: GitHub Actions dalam kuota gratis yang berlaku untuk
   repositori publik.
6. **Mode B**: frontend statis di hosting gratis; backend lokal/self-hosted.
7. **Tidak ada** ketergantungan inti pada layanan berbayar, dan tidak ada
   fitur inti yang dikunci di balik langganan.

### 14.2 Evaluasi Hosting Gratis (Mode B)

Tabel berikut merangkum karakter umum layanan. **Angka batas spesifik
(bandwidth, build minutes, ukuran berkas) berubah dari waktu ke waktu dan
sengaja tidak ditulis di sini agar tidak menyesatkan — verifikasi batas
terkini dan ketentuan penggunaan di situs resmi masing-masing layanan
sebelum memilih.**

| Layanan | Cocok Untuk | Batas Umum yang Perlu Diverifikasi |
| --- | --- | --- |
| GitHub Pages | Frontend statis langsung dari repositori | Hanya konten statis; batas bandwidth/ukuran situs; tidak ada backend |
| Cloudflare Pages | Frontend statis dengan CDN global | Batas build dan bandwidth tier gratis; fungsi serverless memiliki batas eksekusi tersendiri |
| Vercel | Frontend statis/SPA | Batas bandwidth dan build tier gratis; ketentuan penggunaan tier gratis (termasuk batasan komersial) wajib diperiksa |
| Netlify | Frontend statis/SPA | Batas bandwidth dan build minutes tier gratis; ketentuan penggunaan wajib diperiksa |

Prinsip bersama untuk semua opsi di atas:

- Hosting gratis hanya melayani **frontend statis**. Inferensi model dan
  pemrosesan media berat tidak dijalankan di sana.
- Free tier dapat berubah, dibatasi, atau dihentikan oleh penyedia.
  Mode A (lokal) adalah jaminan keberlangsungan proyek; Mode B adalah
  kemudahan tambahan.
- Ketentuan penggunaan tier gratis — termasuk apakah penggunaan komersial
  diizinkan — adalah tanggung jawab pihak yang men-deploy untuk
  memverifikasi.
- Proyek ini **tidak menjanjikan gratis tanpa batas** atas nama penyedia
  mana pun.

### 14.3 Self-Hosted

Pengguna/komunitas yang membutuhkan akses web penuh dapat menjalankan
backend (dan Ollama) di server sendiri. Dokumentasi deployment
self-hosted yang lengkap adalah deliverable Phase 9; sebelum itu,
konfigurasi manual dimungkinkan tetapi belum didukung resmi.

---

## 15. Rencana Implementasi Bertahap

Urutan kerja mengikuti roadmap Bagian 7 dengan aturan main berikut
(aturan kerja pengembang proyek):

1. Implementasikan kode nyata; konsep tanpa implementasi tidak dihitung
   sebagai kemajuan.
2. Jangan melewati tahapan arsitektur; fondasi sebelum fitur.
3. Struktur folder profesional; tidak ada satu file besar untuk seluruh
   sistem.
4. Dokumentasikan setiap modul saat modul itu dibuat, bukan di akhir.
5. Setiap fitur harus dapat diuji; tombol tanpa fungsi nyata dilarang.
6. Utamakan fungsi yang benar daripada banyaknya fitur.
7. Jangan mengasumsikan API/model tersedia sebelum diverifikasi.
8. Jangan menambah dependensi berbayar tanpa persetujuan eksplisit.
9. Jangan menghapus fitur yang berfungsi tanpa alasan teknis tertulis.
10. Jangan mengubah arsitektur utama tanpa menjelaskan konsekuensinya.
11. Periksa kode (test + build) setelah setiap tahap.
12. Gunakan Git; perubahan besar melalui branch dan pull request.
13. Error pada satu modul tidak menghentikan seluruh proyek; laporkan
    kendala beserta alternatif gratisnya.
14. Fitur belum selesai ditandai belum tersedia beserta dependensinya.

Alur implementasi Phase 1 secara konkret:

```text
1. Fondasi backend (FastAPI, konfigurasi, SQLite, health check)
2. Skill Engine (registry, validasi, eksekusi, import/export)
3. 92 skill deklaratif (6 studio)
4. Model Layer (Ollama, OpenAI-compatible opsional, rule-based)
5. Project Service + History + Media probe
6. Frontend (design system, navigasi 16 area, halaman tool)
7. Dokumentasi (perencanaan, arsitektur, keamanan, governance)
8. CI (pytest + build) dan pemeriksaan akhir Phase 1
```

---

## 16. Status Phase 1

| Komponen | Status | Catatan |
| --- | --- | --- |
| Dokumen perencanaan (dokumen ini) | Selesai | Sumber kebenaran keputusan arsitektur |
| Arsitektur & keamanan (`ARCHITECTURE.md`, `SECURITY.md`) | Selesai | Ringkasan teknis dan kebijakan |
| Governance open-source (CONTRIBUTING, CoC, CHANGELOG, LICENSE, template, CI) | Selesai | MIT untuk kode proyek |
| Backend FastAPI + SQLite | Berlangsung | Fondasi Phase 1 |
| Skill Engine dasar | Berlangsung | Registry, validasi, enable/disable, import/export |
| 92 skill deklaratif | Berlangsung | Satu skill khusus per tool, 6 studio |
| Eksekusi via Ollama + fallback prompt | Berlangsung | Tanpa model: error jelas + prompt terender |
| Utilitas rule-based | Berlangsung | Dilabeli bukan AI |
| Frontend + navigasi 16 area | Berlangsung | Dark/light mode, pencarian global |
| Probe media (ffprobe) | Berlangsung | Metadata saja; pemrosesan berat phase berikutnya |
| Pemrosesan video/audio berat | **Belum tersedia** | Phase 4, setelah verifikasi dependensi & lisensi |
| Generasi gambar/audio AI | **Belum tersedia** | Phase 4; Phase 1: konsep SVG/Canvas |
| Workflow Builder visual & eksekusi paralel | **Belum tersedia** | Phase 5 |
| Skill Marketplace komunitas | **Belum tersedia** | Phase 7; Phase 1: marketplace lokal dasar |
| Deployment Mode B resmi | **Belum tersedia** | Phase 9; frontend statis dapat di-host manual |

Status diperbarui setiap phase selesai. Klaim "selesai" hanya diberikan
setelah kriteria selesai phase terkait (Bagian 7) terpenuhi dan teruji.

---

## 17. Prinsip Kejujuran Produk

Proyek ini mengikatkan diri pada aturan berikut, dan kontributor wajib
mematuhinya:

1. Tidak ada fitur palsu, data demonstrasi yang menyamar sebagai data
   nyata, atau tombol yang tidak berfungsi.
2. Fitur yang belum selesai ditandai **belum tersedia** beserta phase dan
   dependensinya.
3. Utilitas rule-based dilabeli rule-based, bukan AI.
4. Ketiadaan model menghasilkan error yang jelas dan prompt terender,
   bukan hasil karangan.
5. Tidak ada janji "gratis tanpa batas" untuk layanan pihak ketiga;
   batas free tier selalu disebutkan sebagai batas yang berlaku dan
   dapat berubah.
6. Tidak ada benchmark, angka performa, atau klaim lisensi yang dikarang.
   Angka yang tidak diverifikasi tidak ditulis.
7. Untuk konten afiliasi: spesifikasi, harga, dan klaim produk tidak
   dikarang; informasi faktual dipisahkan dari hasil generasi AI, dan
   pengguna wajib memverifikasi sebelum publikasi.
8. Lisensi setiap model, library, dataset, dan aset pihak ketiga wajib
   diperiksa sebelum didistribusikan atau direkomendasikan; tidak semua
   komponen bebas untuk penggunaan komersial.

---

*Dokumen terkait: [`ARCHITECTURE.md`](ARCHITECTURE.md) ·
[`SECURITY.md`](SECURITY.md) · [`../CONTRIBUTING.md`](../CONTRIBUTING.md) ·
[`../CHANGELOG.md`](../CHANGELOG.md)*
