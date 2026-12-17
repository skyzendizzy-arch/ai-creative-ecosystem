# Arsitektur Teknis — AI Creative Ecosystem

Dokumen ini adalah ringkasan teknis arsitektur. Keputusan, alasan, dan
roadmap lengkap ada di [`PLANNING.md`](PLANNING.md); kebijakan keamanan
ada di [`SECURITY.md`](SECURITY.md).

## 1. Komponen

| Komponen | Teknologi | Tanggung Jawab |
| --- | --- | --- |
| Frontend | React + TypeScript + Vite, CSS design-system berbasis variabel, state routing internal (tanpa react-router) | Antarmuka 16 area navigasi, halaman kerja per tool, dark/light mode, pencarian global. Hanya berkomunikasi dengan backend via REST. Tidak menyimpan API key. |
| Backend API | Python 3.11+, FastAPI, Pydantic, Uvicorn | Validasi request/response, routing per domain, orkestrasi layanan. |
| Skill Engine | Modul backend `skill_engine/` | Discovery, registrasi, validasi, rendering prompt, eksekusi, permission, enable/disable, import/export skill deklaratif. |
| Model Layer | Modul backend `providers/` | Abstraksi provider: Ollama lokal (utama), OpenAI-compatible opsional via environment variable server-side, utilitas rule-based lokal. Deteksi ketersediaan dan fallback yang jujur. |
| Workflow Orchestrator | Modul backend `workflow/` | Eksekusi multi-skill sekuensial (Phase 1 dasar); paralel, antrean, retry, approval manual pada Phase 5. |
| Project Service | Modul backend `services/` | CRUD proyek, riwayat eksekusi, ekspor hasil (TXT/Markdown/JSON/CSV pada phase awal). |
| Media Service | FFmpeg/ffprobe | Probe metadata media pada Phase 1. Pemrosesan berat adalah phase berikutnya. |
| Database | SQLite via stdlib `sqlite3` | Proyek, riwayat, konfigurasi. PostgreSQL adalah opsi deployment nanti, bukan kebutuhan Phase 1. |
| Skill Registry (data) | Folder `skills/<skill-id>/` | 92 skill deklaratif: `skill.yaml` (metadata + schema + permission) dan `SKILL.md` (instruksi). Skill tidak menjalankan kode arbitrer. |

Enam studio dan jumlah tools: Content Creator 16, Clipper 15, Affiliate
15, Music 16, Design 18, Writing & Productivity 12 — total 92 tools,
masing-masing dengan skill khusus.

## 2. Diagram Komponen dan Aliran Data

```mermaid
flowchart TB
    UI["Frontend React<br/>state routing · design system CSS"]
    subgraph BE["Backend FastAPI"]
        API["REST API + Validasi Pydantic"]
        SE["Skill Engine"]
        WO["Workflow Orchestrator"]
        ML["Model Layer"]
        PS["Project Service"]
        MS["Media Service"]
        RB["Utilitas Rule-Based<br/>(bukan AI)"]
    end
    DB[("SQLite")]
    SK["skills/&lt;id&gt;/<br/>skill.yaml + SKILL.md"]
    OL["Ollama<br/>localhost:11434"]
    EXT["Provider OpenAI-Compatible<br/>(opsional, env server-side)"]
    FF["ffprobe / FFmpeg"]

    UI -->|"REST JSON"| API
    API --> SE
    API --> WO
    API --> PS
    API --> MS
    WO --> SE
    SE --> SK
    SE --> ML
    SE --> RB
    ML --> OL
    ML -.-> EXT
    PS --> DB
    WO --> DB
    MS --> FF
```

### Aliran eksekusi skill

1. Frontend mengirim input tool ke `POST /api/skills/{skill_id}/execute`.
2. Backend memvalidasi input terhadap `input_schema` skill. Input tidak
   valid menghasilkan `422` dengan pesan per field.
3. Skill Engine merender prompt dari `SKILL.md` + input pengguna. Instruksi
   sistem dan input pengguna dipisahkan secara struktural (mitigasi prompt
   injection; lihat `SECURITY.md`).
4. Model Layer memanggil provider terpilih:
   - Ollama lokal bila tersedia;
   - provider OpenAI-compatible hanya bila dikonfigurasi pengguna via
     environment variable server-side;
   - utilitas rule-based untuk skill deterministik (dilabeli bukan AI).
5. Bila tidak ada model tersedia, API mengembalikan error yang jelas
   **beserta prompt yang sudah dirender**. Sistem tidak mengarang hasil.
6. Output divalidasi terhadap `output_schema`, dicatat ke riwayat
   (skill, model, durasi, status), dan dikembalikan ke frontend.
7. Pengguna dapat menyimpan hasil ke proyek dan mengekspornya.

## 3. API Surface (Phase 1)

Semua endpoint berada di bawah prefix `/api`. Dokumentasi interaktif
tersedia dari FastAPI (OpenAPI) saat backend berjalan lokal.

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/health` | Status backend dan ketersediaan provider |
| `GET` | `/api/studios` | Daftar 6 studio beserta tools-nya |
| `GET` | `/api/tools` | Daftar 92 tools (mendukung pencarian) |
| `GET` | `/api/skills` | Daftar skill terdaftar beserta status enable/disable |
| `GET` | `/api/skills/{skill_id}` | Detail skill: metadata, schema, permission, contoh |
| `POST` | `/api/skills/{skill_id}/execute` | Eksekusi skill dengan input tervalidasi |
| `POST` | `/api/skills/{skill_id}/enable` | Mengaktifkan skill |
| `POST` | `/api/skills/{skill_id}/disable` | Menonaktifkan skill |
| `POST` | `/api/skills/import` | Impor paket skill (selalu melewati validasi) |
| `GET` | `/api/skills/{skill_id}/export` | Ekspor paket skill |
| `GET` | `/api/models` | Model yang tersedia dari provider + rekomendasi tier |
| `POST` | `/api/workflows/execute` | Eksekusi workflow sekuensial multi-skill |
| `GET` | `/api/projects` | Daftar proyek |
| `POST` | `/api/projects` | Membuat proyek |
| `GET` | `/api/projects/{project_id}` | Detail proyek |
| `PUT` | `/api/projects/{project_id}` | Memperbarui proyek |
| `DELETE` | `/api/projects/{project_id}` | Menghapus proyek |
| `GET` | `/api/history` | Riwayat eksekusi |
| `POST` | `/api/media/probe` | Probe metadata berkas media via ffprobe |
| `GET` | `/api/settings` | Konfigurasi non-rahasia yang berlaku |
| `PUT` | `/api/settings` | Memperbarui konfigurasi non-rahasia |

Catatan:

- Endpoint yang belum terimplementasi pada phase berjalan tidak boleh
  ditampilkan di UI seolah berfungsi; fitur ditandai belum tersedia.
- API key provider tidak pernah dikembalikan oleh endpoint mana pun dan
  tidak pernah diterima dari frontend; konfigurasi hanya via environment
  variable server-side.
- Bentuk error konsisten: kode status HTTP yang tepat, pesan yang dapat
  ditindaklanjuti, dan — untuk kegagalan ketersediaan model — prompt yang
  sudah dirender.

## 4. Skema Database (SQLite)

Skema Phase 1 sengaja sederhana. Migrasi dilakukan secara eksplisit dan
tercatat; perubahan skema yang merusak harus disertai jalur migrasi.

```sql
-- Skema aktual v0.1.0 (backend/app/db.py)
CREATE TABLE projects (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, studio TEXT DEFAULT '',
    tool_id TEXT DEFAULT '', content TEXT DEFAULT '',
    inputs_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE executions (
    id TEXT PRIMARY KEY, skill_id TEXT NOT NULL, tool_id TEXT DEFAULT '',
    inputs_json TEXT DEFAULT '{}', output TEXT DEFAULT '',
    status TEXT NOT NULL,          -- completed | no-model
    provider TEXT DEFAULT '',      -- ollama | openai-compatible | local-rule-based
    model TEXT DEFAULT '', created_at TEXT NOT NULL
);
CREATE TABLE workflows (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, steps_json TEXT NOT NULL,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE skill_state (
    skill_id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
```

Prinsip data:

- Berkas media pengguna tetap di filesystem lokal; database menyimpan
  metadata dan hasil teks, bukan salinan berkas besar.
- Rahasia (API key) tidak disimpan di database maupun frontend; hanya di
  environment variable proses backend.
- Ekspor/impor data proyek tersedia agar pengguna tidak terkunci
  (lock-in) pada format internal.

## 5. Format Skill

Setiap skill adalah folder `skills/<skill-id>/` berisi:

- `skill.yaml` — `id`, `name`, `description`, `purpose`, `studio`/`tool`,
  `version` (semantik), `input_schema`, `output_schema`, `workflow`,
  `supported_models`, `dependencies`, `permissions`, `error_handling`,
  `examples`.
- `SKILL.md` — instruksi sistem khusus skill tersebut.

Skill bersifat **deklaratif**: tidak ada kode yang dieksekusi dari folder
skill. Kemampuan berkode (media, algoritma) adalah modul inti yang
dipanggil melalui permission. Detail lifecycle dan permission ada di
`PLANNING.md` Bagian 9.

## 6. Keamanan (Ringkasan)

- Validasi input di setiap batas: Pydantic untuk API, schema untuk skill,
  tipe dan ukuran untuk berkas.
- Skill deklaratif tanpa kode arbitrer; impor skill selalu divalidasi
  (termasuk perlindungan path traversal pada paket impor).
- Permission minimal per skill; agent workflow hanya menerima izin yang
  diberikan.
- API key hanya server-side via environment variable.
- Local-first: secara bawaan backend hanya melayani mesin pengguna;
  membuka akses jaringan adalah keputusan eksplisit pengguna dengan
  konsekuensi yang didokumentasikan.
- Rate limiting dan autentikasi menjadi relevan pada deployment
  multi-pengguna (phase berikutnya); pada Mode A lokal tunggal, permukaan
  serangan dibatasi dengan binding lokal.
- Detail lengkap: [`SECURITY.md`](SECURITY.md).

## 7. Mode Deployment

| Mode | Frontend | Backend & Model | Catatan |
| --- | --- | --- | --- |
| **A — Local (utama)** | Berjalan lokal / disajikan backend | Lokal, Ollama lokal, SQLite lokal | Privasi penuh, biaya Rp0 |
| **B — Web (pelengkap)** | Statis di hosting gratis | Lokal atau self-hosted, dihubungkan pengguna | Hosting gratis tidak menjalankan model berat; batas free tier berlaku dan dapat berubah |

Tidak ada API berbayar yang wajib pada mode mana pun.

## 8. Pengujian

- Backend: pytest (unit, API, validasi skill, workflow).
- Frontend: build TypeScript/Vite harus hijau; pengujian UI diperluas pada
  Phase 8.
- CI GitHub Actions menjalankan keduanya pada setiap push dan pull
  request (`.github/workflows/ci.yml`).
