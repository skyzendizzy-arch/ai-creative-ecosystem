# Audit Keseluruhan Ulang AI Creative Ecosystem — 21 Desember 2026 Malam

Audit ulang atas kata Sky "audit lagi" (21:24 WIB), pada keadaan
**v5.62.1 live** (commit unggahan `97ed538`, deploy Pages `97bf95a`;
lokal `7386691`). Audit read-only terhadap kode produk: tidak ada
fitur/kode diubah, tidak ada unggahan/deploy, tidak ada peserta/orang
luar dihubungi, tidak ada akun/biaya. Enam bidang diaudit terpisah
(produk/UX, backend/keamanan, frontend/E2E/aksesibilitas,
media/Video & Clipper + jalur pemula Windows, fondasi publik/biaya,
dokumen/status/klaim), lalu disintesis di sini. Pembanding:
`docs/AUDIT_KESELURUHAN_2026-12-21.md` (audit pagi, live v5.59.0).

Bukti pemeriksaan malam ini: build frontend bersih (JS satu chunk
970,30 kB, gzip 273,59 kB); E2E subset kritis 25 tes — run pertama
19 lulus/6 gagal karena kontensi CPU audit paralel (macet di layar
"Menyiapkan aplikasi…"), rerun 7/7 lulus sehingga subset efektif
25/25 tetapi flake-nya nyata; tes backend keamanan/provider/publik/
Paket 21 passed (suite penuh 169 tidak diulang); probe dinamis
bypass path non-admin (semua 403/404), payload Ollama, dan claim
checker; hitung ulang katalog 97 = 66 + 7 + 24.

## Ringkasan eksekutif

Sejak audit pagi, tiga dari lima temuan kritis **tertutup secara
substansi dan kini live**: E2E merah (K2), otorisasi lokal bersama
(K3), CSRF/DNS rebinding (K4). Kartu Contoh hasil yang Sky minta
diluruskan juga sudah live di v5.62.1.

Yang **tidak berubah sama sekali**: K1 bukti manusia (nol peserta
luar, nol posting, nol pemakaian ulang, nol bukti bayar) dan K5
layanan publik tinggal pakai belum ada. Skor problem–solution,
beta, publik umum, dan biaya tidak naik — tidak ada bukti baru yang
menopangnya.

Bukti pemakaian nyata Sky hari ini justru membuka kelas masalah
yang audit pagi hanya sebut sekilas: **jalur pemula Windows**.
Fitur unggulan Clipper tidak bisa diuji karena FFmpeg belum
terpasang, dan aplikasi tidak memeriksa itu sebelum mengunduh;
model Ollama `qwen3.5:4b` berpikir sangat panjang karena
`providers.py` belum mengirim `think: false`; prompt media
`mulai.bat` menampilkan caret literal dan hanya muncul sekali
seumur hidup; sesudah FFmpeg terpasang pun belum terkonfirmasi
aplikasi membacanya. Ini bukan kegagalan Sky — ini gesekan produk
yang akan dialami setiap pengguna pemula pertama.

Kesimpulan: produk lokal makin kokoh dan jujur, tetapi dua hal
paling menentukan belum bergerak — **bukti manusia** dan
**pengalaman pertama pemula**. Urutan berikutnya bukan fitur baru,
melainkan paket perbaikan kecil dari bukti Sky hari ini, lalu
validasi manusia satu kohort.

## Skor kesiapan

| Bidang | Pagi | Malam | Dasar |
|---|---:|---:|---|
| Edisi lokal satu pengguna | 72 | **74** | E2E/keamanan pulih; ditahan jalur pemula Windows dan bootstrap rapuh |
| Problem–solution | 30 | **30** | Nol bukti manusia baru; uji Sky = pemilik, bukan segmen target |
| UX/UI | 70 | **72** | Pencemar validasi + kartu lurus; belum uji usability manusia |
| Bahasa pengguna | 80 | **80** | Matang dan teruji; belum korpus pengguna nyata |
| Fungsi backend | 90 | **85** | Turun karena audit malam menimbang reliabilitas/resource, bukan regresi |
| Jaring regresi frontend | 55 | **72** | 131 E2E, subset kritis hijau; CI belum aktif, flake terbukti |
| Keamanan lokal satu pengguna | 65 | **76** | Guard Host/Origin, konfirmasi kunci; plaintext + parser membatasi |
| Keamanan lokal bersama/LAN | 30 | **64** | Lompatan v5.62.0; sisa model-override non-admin, OpenAPI terbuka |
| Media/Clipper | — | **58** | Pagar + progres kuat; kecepatan, skor, preflight lemah |
| Jalur pemula Windows | — | **42** | Python+Node+FFmpeg+paket media manual; bukti Sky nyata |
| Beta tertutup publik | 45 | **45** | Pendaftaran belum tertutup, sesi/data browser belum per akun |
| Publik umum tinggal pakai | 30 | **30** | Layanan publik belum live sama sekali |
| Biaya/monetisasi | 25 | **25** | Kuota perkiraan; biaya satuan/simulator belum ada |
| Dokumen/status/klaim | 62 | **68** | Angka selaras; label live basi lagi dalam sehari |

## Temuan audit pagi: status kini

### Tertutup (terverifikasi)

- **K2 E2E merah** — 131 tes, subset kritis 25 hijau pada rerun,
  data/server deterministik. Sisa: CI workflow belum terunggah
  (izin workflows) sehingga gerbang belum nyata di GitHub, dan
  flake di bawah beban terbukti malam ini.
- **K3 otorisasi lokal bersama** — tindakan global khusus admin,
  isolasi pemilik, registrasi tertutup setelah akun pertama,
  redaksi non-admin; probe bypass path semua 403/404. Sisa temuan
  baru di bawah.
- **K4 CSRF/DNS rebinding** — guard Host/Origin/Referer/
  Sec-Fetch-Site, konfirmasi kunci provider ke origin baru, HTTPS
  provider non-loopback, Docker bind localhost.
- **Pencemar validasi** — form Clipper layar pertama, progres
  tahap + waktu berjalan, satu CTA hitam Beranda, teks sadar
  edisi, aria-live membaik (3 + 17 role=status + 9 role=alert).
- **Kartu Contoh hasil miring** — diluruskan atas pilihan Sky,
  live v5.62.1, CSS build tanpa `rotate(1deg)`. Catatan: kartu
  contoh Beranda masih `rotate(.7deg)` (`styles.css:1721`) —
  belum ditanyakan ke Sky.

### Masih terbuka

- **K1 bukti manusia** — task validasi OpenSpec masih kosong;
  kit dan ambang bagus, belum satu pun dijalankan.
- **K5/T1/T4/T5/T6 publik** — layanan belum live; pendaftaran
  publik terbuka tanpa allowlist/anti akun massal; token bearer
  30 hari di localStorage tanpa UI logout; data browser
  (Konteksku, chat, dokumen, preset, pola) tidak terikat akun;
  gateway kuota perkiraan karakter, bukan biaya nyata; privasi/
  retensi/hapus akun/moderasi belum ada; worker media publik
  belum ada (media/DocQA/Clipper publik tetap tertutup — benar).
- **T2/T3 Clipper/Buat Video** — ekspektasi URL platform belum
  diuji; analisis ±236 dtk dan render caption ±233 dtk uji kering
  belum membaik terukur; pilihan klip teratas belum tajam;
  Paket → video belum satu konteks.
- **T7 dokumen** — kambuh sebagian: semua dokumen status
  tertinggal label live (README/STATUS/CHANGELOG menyebut
  v5.62.1 lokal; SECURITY masih live v5.59.0 dan "Versi yang
  Didukung" salah dua arah). Angka substansi (97=66+7+24,
  Media Lab 56, 73+24, CI belum aktif) tetap selaras dan jujur.
  Deskripsi GitHub 92 tools dan tag v5.52.0 dari catatan pagi,
  belum terverifikasi remote malam ini.
- **T8 performa** — bundle 970 kB satu chunk tanpa code-splitting,
  24 backdrop-filter; HP kelas rendah belum teruji.

## Temuan baru / dipertegas bukti Sky hari ini

1. **Ollama berpikir tanpa batas di aplikasi.** Payload
   `_generate_ollama` (`providers.py:80-88`) tanpa `think:false`
   dan tanpa `num_predict`; `max_output_tokens` diabaikan jalur
   Ollama; `stream:false` + timeout 300 dtk = menunggu tanpa
   tanda. Persis proses berpikir sangat panjang qwen3.5:4b yang
   Sky lihat. Perbaikan kecil satu choke point + retry tanpa
   `think` untuk Ollama lama + tes payload.
2. **Clipper tidak preflight FFmpeg.** `_validate_request`
   (`url_clipper.py:378-397`) tidak memeriksa FFmpeg; job
   mengunduh dulu (bisa 200 MB) baru gagal di probe. Halaman
   Video & Clipper tidak menampilkan status FFmpeg/Whisper
   sebelum tombol Analisis. Persis kegagalan Sky hari ini.
3. **`mulai.bat` tidak bisa menyembuhkan diri.** Prompt pasang
   media hanya pada instal pertama (`mulai.bat:34,41-48`); sekali
   dijawab N, tidak pernah ditanya lagi dan keberadaan
   faster-whisper/rembg/RapidOCR di venv tidak pernah diperiksa —
   menjelaskan venv Sky tanpa rembg/RapidOCR. Caret literal
   `^(...^)?` adalah bug yang justru dikunci tes
   (`test_launcher.py:25`). Hanya `ffmpeg` diperiksa, bukan
   `ffprobe`. Backend baru dinyalakan diminimalkan tanpa cek
   port/versi — backend lama yang masih hidup membuat yang baru
   gagal diam-diam dan browser tetap ke PATH/versi lama;
   kandidat kuat "FFmpeg terpasang tapi belum terkonfirmasi
   terbaca". Browser dibuka sebelum frontend siap (jeda tetap
   3 dtk). Instruksi UI untuk media masih `pip install`/ffmpeg.org
   — bukan jalur pemula; yang terbukti bekerja di mesin Sky
   adalah file bantuan sekali klik, yang belum resmi di repo.
4. **Bootstrap frontend rapuh.** Seluruh UI digerbangi
   `/api/auth/status` dan `api()` tanpa timeout; backend lambat
   = layar "Menyiapkan aplikasi…" tanpa batas dan tanpa tombol
   coba lagi. Terbukti menggagalkan 6 E2E malam ini; di mesin
   pemula lambat ini pengalaman nyata.
5. **Gerbang klaim Paket belum menegakkan janji intinya.** Hook
   tidak diperiksa claim checker; disclosure boleh dikosongkan;
   paket bisa ditandai siap/posting walau ada temuan kritis.
   Probe lolos bersih: harga tertulis kata ("lima puluh ribu"),
   manfaat karangan, testimoni karangan. Bertabrakan dengan
   ambang kit "nol klaim kritis lolos".
6. **Pengukuran validasi di aplikasi bias.** `startedAt` baru
   diisi saat produk pertama disimpan, jadi durasi mengecualikan
   waktu isi form; "completed" = simpan pertama status apa pun;
   tidak mencatat tanpa-bantuan/besar edit/klaim lolos/jenis URL
   pertama; Clipper tanpa instrumentasi. Ambang kit hanya bisa
   dinilai dari observasi manual untuk sekarang.
7. **Asimetri progres & resume.** Paket tidak punya waktu
   berjalan/batal (dengan model berpikir panjang peserta bisa
   mengira macet); refresh menghilangkan form Paket dan job
   Clipper; tombol "Unggah file saja" mendarat di atas Media Lab,
   jauh dari panel auto-clipper tanpa deep-link.
8. **Non-admin bisa membelanjakan kunci provider admin** dengan
   `payload.model` pilihannya sendiri, tanpa kuota AI lokal per
   pengguna. Sisa celah K3.
9. **Resource/event loop.** Endpoint media async memanggil
   subprocess sinkron 900–1800 dtk tanpa threadpool — satu render
   membekukan seluruh API; upload dibaca penuh ke RAM sebelum cek
   ukuran; workflow paralel tanpa cap; parser PDF/DOCX/Pillow/
   FFmpeg belum disandbox dan tanpa cap dekompresi/piksel;
   restore zip-bomb (admin-only). Kunci provider plaintext
   (Windows chmod no-op), backup tak terenkripsi memuat hash
   password/sesi. `/docs`+`/openapi.json` terbuka untuk non-admin
   dan Host asing. Prompt injection fence belum di-escape merata
   (pola benar sudah ada di DocQA).
10. **Render Clipper encode dua kali** (potong re-encode lalu
    bakar caption re-encode penuh) dan analisis decode berulang;
    skor tanpa transkrip maksimum 55 tetapi ditampilkan "/100";
    ada overfit uji kering (`"expenses "` di daftar fragmen).
    Job tanpa batal/heartbeat: backend restart meninggalkan job
    menggantung, UI menunggu sampai 30 menit; label "Menunggu
    giliran" tidak jujur karena tidak ada antrean.

## Yang sudah kuat (pertahankan)

Kejujuran batas di mana-mana: katalog nyata, tanpa model tidak
mengarang, aturan tetap berlabel bukan AI, media publik tanpa
tombol palsu, skor clipper berlabel perkiraan, penolakan platform
jujur + alternatif unggah. Pagar SSRF URL Clipper kuat. Skill
deklaratif tanpa kode. Gateway reservasi-sebelum-panggil tanpa
menyimpan prompt. DocQA hanya Ollama lokal + sumber. Bahasa
pengguna santai/typo/samar matang. Kit validasi berbasis perilaku
masa lalu dengan ambang dan aturan pivot jelas. Checklist yang
dilewati Sky tidak dihidupkan diam-diam.

## Belum teruji / belum terkonfirmasi

Uji Clipper Reagan dan pemakaian model di aplikasi oleh Sky;
kecepatan di mesin pengguna nyata; problem–solution, posting,
pemakaian ulang, retensi, kesediaan membayar; ekspektasi URL
peserta pertama; kualitas klip konten Indonesia; HP kelas rendah,
kontras semua posisi wallpaper, pembaca layar nyata; beban
bersamaan dan biaya provider nyata; jalur Windows bersih tanpa
Python/Node; CI workflow di GitHub; deskripsi/tag GitHub terkini.

## Urutan berikutnya yang direkomendasikan

1. **Paket perbaikan kecil dari bukti Sky** (satu increment,
   bukan fitur): `think:false`+`num_predict`; preflight FFmpeg
   Clipper + banner status; resmikan `pasang-media.bat` sekali
   klik ke repo dan ganti instruksi pip/ffmpeg.org di UI;
   perbaiki `mulai.bat` (caret+tesnya, ffprobe, cek paket media
   tiap jalan, cek port/versi backend, browser setelah frontend
   siap); bootstrap timeout + tombol coba lagi; gerbang klaim
   (hook diperiksa, blokir siap/posting saat kritis/disclosure
   kosong); samakan dokumen status pasca-unggah (SECURITY
   didahulukan); luruskan/tanyakan kartu hero Beranda.
2. **Selesaikan smoke test pemilik**: konfirmasi Clipper dari URL
   + model di aplikasi di Windows Sky sesudah paket di atas.
   Bukan validasi pasar, tapi blocker teknis harus bersih dulu.
3. **Validasi manusia satu kohort**: wawancara 8–12 affiliate/
   penjual kecil, uji tugas 5–8 produk mereka sendiri, sisipkan
   tes ekspektasi URL Clipper; nilai dari observasi dengan ambang
   kit. Butuh keputusan peserta + izin menghubungi dari Sky.
4. **Putuskan wedge dari bukti**, baru beta tertutup sungguhan
   (allowlist, sesi aman, data per akun, infrastruktur minimum,
   gateway biaya nyata + simulator, privasi/operasional), worker
   media, lalu publik umum/freemium.

## Keputusan yang tetap membutuhkan Sky

Peserta pertama dan izin menghubungi orang/komunitas; pagu biaya
uji dan pemilik akun layanan/domain/provider; cara masuk publik
dan retensi; deskripsi repo GitHub 92→97 (tag/Release termasuk
item yang dilewati Sky — tanyakan dulu); unggahan workflow CI
dengan izin workflows.

## Kesimpulan

Audit pagi menutup utang teknis terbesarnya dalam sehari — itu
nyata dan kini live. Audit malam menunjukkan utang berikutnya
berpindah tempat: **pengalaman pertama pemula** (FFmpeg, model
berpikir, peluncur) dan tetap **bukti manusia**. Keduanya tidak
diselesaikan tool ke-98.
