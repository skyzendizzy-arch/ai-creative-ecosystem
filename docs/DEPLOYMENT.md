# Deployment — Mode A (Lokal) & Mode B (Web)

## Mode A — Lokal penuh (direkomendasikan)

Semua berjalan di perangkat Anda: frontend, backend, Ollama, Whisper,
FFmpeg. Ini satu-satunya mode yang menjalankan model AI dan pemrosesan
media berat secara gratis tanpa batas, karena memakai hardware Anda
sendiri. Lihat README untuk langkah pemasangan, atau gunakan Docker:

```bash
docker compose up --build
# Frontend: http://localhost:5173  Backend: http://localhost:8000
```

Ollama tetap berjalan di host; container backend menjangkaunya lewat
`host.docker.internal` (sudah dikonfigurasi di `docker-compose.yml`).

## Mode B — Web (frontend statis + backend Anda)

Hosting gratis (GitHub Pages, Cloudflare Pages, Netlify, Vercel) hanya
menyajikan file statis. Hosting tersebut **tidak** bisa menjalankan
Ollama, Whisper, atau FFmpeg untuk Anda secara gratis — siapa pun yang
menjanjikan itu tanpa biaya sedang memakai kuota terbatas atau API
berbayar di belakang layar. Mode B yang jujur:

1. Build frontend dengan alamat backend Anda:
   ```bash
   cd frontend
   VITE_API_URL=https://backend-anda.example.com npm run build
   ```
2. Unggah folder `frontend/dist` ke hosting statis gratis pilihan Anda.
3. Jalankan backend di mesin Anda sendiri (PC rumah, mini-PC, VPS yang
   Anda miliki) dan ekspos secara aman, misalnya lewat tunnel
   (Cloudflare Tunnel / Tailscale) dengan HTTPS.
4. Atur CORS backend agar hanya menerima origin frontend Anda:
   `ACE_CORS_ORIGINS=https://situs-anda.example.com`.

Tanpa backend yang terjangkau, frontend tetap bisa dijelajahi (katalog
97 tools) dan menampilkan banner offline yang jujur — tidak ada hasil
palsu.

## Keamanan deployment

- Jangan ekspos backend ke internet tanpa HTTPS dan tanpa membatasi
  CORS. Backend ini dirancang untuk satu pengguna (tanpa login);
  untuk multi-pengguna diperlukan autentikasi (roadmap).
- API key provider eksternal (opsional) dipasang pengguna sendiri,
  dari halaman Pengaturan (tersimpan di file folder data backend,
  di luar database sehingga tidak ikut cadangan ZIP, tidak pernah
  dikembalikan ke frontend) atau lewat environment variable server
  (`ACE_EXTERNAL_*`, mengalahkan simpanan Pengaturan). Bila akun
  multi-pengguna aktif, hanya admin yang boleh mengubahnya.
  Simpanan Pengaturan tidak dienkripsi tambahan — lindungi folder
  data seperti melindungi kuncinya.
- Batasi ukuran unggahan via `ACE_MAX_UPLOAD_MB` sesuai kapasitas disk.

## Alamat web resmi (GitHub Pages)

Frontend statis diterbitkan di
https://skyzendizzy-arch.github.io/ai-creative-ecosystem/
dari branch `gh-pages` (build `vite build --base=./` + `.nojekyll`).
Di alamat web ini katalog dan antarmuka bisa dijelajahi; fungsi AI/media
tetap membutuhkan backend lokal pengguna (atur alamatnya di Pengaturan).
Untuk memperbarui: build ulang frontend dengan `--base=./`, lalu unggah
isi `dist/` ke branch `gh-pages`.
