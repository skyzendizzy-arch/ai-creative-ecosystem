# Belajar dari Proyek Serupa

Dokumen ini mencatat hasil mempelajari proyek-proyek GitHub yang mirip
dengan AI Creative Ecosystem (atas permintaan Sky, 19 Desember 2026):
konsep tiap proyek, bagian yang terasa lebih unggul dari proyek kita,
yang kami adopsi, dan yang sengaja tidak kami adopsi beserta alasannya.

**Aturan mainnya:** semua implementasi di proyek kita adalah tulisan
sendiri. Tidak ada kode atau teks yang disalin dari proyek mana pun.
Untuk proyek yang lisensinya membatasi atau tidak jelas, kami hanya
mempelajari *konsepnya*. Prinsip proyek kita tidak berubah: local-first,
Rp0, tanpa API berbayar wajib, tanpa fitur palsu, bahasa awam, dan
utilitas rule-based selalu dilabeli bukan AI.

---

## 1. naqashafzal/AI-Content-Studio

- **Lisensi:** tidak jelas — GitHub membacanya sebagai "Other"
  (NOASSERTION) meskipun README mengklaim MIT. Karena itu: konsep saja,
  tanpa menyalin apa pun.
- **Konsep:** studio konten local-first dengan 15 workspace (riset,
  storyboard, clipper, dubbing, penerbitan), mesin lokal Ollama +
  Whisper + FFmpeg, diagnostik kesehatan mesin per bagian, dan penjaga
  anggaran untuk model cloud opsional.
- **Yang lebih unggul dari kita:** diagnostiknya per bagian — pengguna
  melihat bagian mana yang siap dan mana yang belum, bukan satu status
  umum. Alur "Quick Creator"-nya juga membuat pemula mulai dari satu
  pintu, bukan memilih di antara banyak workspace.
- **Yang diadopsi:**
  - Panel **"Kesiapan perangkatmu"** di Beranda + endpoint
    `GET /api/readiness`: 8 bagian (mesin aplikasi, pengolah video &
    suara, otak AI, pembuat subtitle, penghapus latar, pembaca teks
    gambar, pemotong mengikuti wajah, biaya) masing-masing dengan
    status siap/belum, penjelasan awam, dan langkah berikutnya.
    Diukur langsung di perangkat, tidak dikarang.
  - Satu pintu masuk terpandu untuk pemula: halaman **Video Pendek**
    (lihat juga MoneyPrinterTurbo di bawah).
- **Yang sengaja tidak diadopsi:** penjaga anggaran cloud dan perutean
  ke API berbayar (proyek kita Rp0 tanpa API berbayar wajib — panel
  kesiapan justru menegaskan biaya Rp0), unggah otomatis ke platform
  (butuh akun/kredensial pengguna dan berisiko), dubbing multibahasa
  dan agen otonom penuh (di luar cakupan dan sulit diverifikasi
  kejujurannya untuk pemula), serta seluruh kode/teksnya karena
  lisensinya tidak jelas.

## 2. vinnyclegg-dev/Local-AI-Studio

- **Lisensi:** Apache-2.0.
- **Konsep:** workstation lokal (LLM, gambar, musik, TTS/STT, cloning
  suara) di GPU sendiri, tanpa biaya API. Semua tab mengirim pekerjaan
  ke **satu antrean** yang mengurus pemuatan model, perkiraan waktu,
  dan bertahan setelah restart; panduan hardware-nya terukur, bukan
  asumsi.
- **Yang lebih unggul dari kita:** satu antrean untuk semua pekerjaan
  berat — pengguna tidak perlu mengelola sendiri urutan prosesnya.
  Panduan perangkatnya juga jujur soal angka terukur.
- **Yang diadopsi:**
  - **Antrean Banyak File** di Media Lab: pilih banyak file sekaligus,
    antrean memprosesnya satu per satu memakai operasi terpilih,
    status per file (menunggu/proses/selesai/gagal), hasil yang sudah
    selesai tetap bisa diunduh, dan sisanya bisa dibatalkan kapan pun.
  - Semangat "terukur, bukan asumsi" pada panel kesiapan: RAM dan
    ruang kosong yang ditampilkan adalah hasil pengukuran perangkat
    saat itu juga.
- **Yang sengaja tidak diadopsi:** ketergantungan GPU NVIDIA dan model
  generatif berat (gambar/video/suara) — pengguna kita banyak yang
  perangkatnya sederhana, dan generasi gambar termasuk item yang Sky
  lewati. Antrean persisten lintas restart juga belum: antrean kita
  hidup di halaman Media Lab; bila halaman ditutup, pekerjaan yang
  belum jalan tidak dilanjutkan (dinyatakan apa adanya di UI lewat
  status per file).

## 3. OptimaiNetwork/optimai-creative-agents

- **Lisensi:** MIT.
- **Konsep:** 42 template agen kreatif; sebagian berjalan murni di
  browser (canvas: poster, mockup, palet, komposisi gambar) tanpa
  instalasi dan tanpa model, sebagian memakai Ollama lokal. Resepnya
  JSON tervalidasi — file resep tidak bisa menyuruh menjalankan kode
  atau memilih alamat model sembarangan.
- **Yang lebih unggul dari kita:** ada bagian yang langsung bekerja di
  browser tanpa mesin aplikasi sama sekali. Ini penting untuk pengguna
  yang baru membuka alamat web kita (mode web) — selama ini mereka
  hanya bisa menjelajah katalog.
- **Yang diadopsi:**
  - **Edit Gambar Cepat** di Beranda: ubah ukuran (persegi/vertikal/
    thumbnail/asli), sentuhan warna, dan teks pada gambar, murni
    dengan canvas browser, dilabeli jelas "tanpa mesin aplikasi dan
    tanpa AI", dengan validasi tipe dan ukuran file (maks 20 MB)
    berbahasa awam.
  - **Resep Video Pendek (JSON)** yang bisa diunduh dan dibuka lagi di
    halaman Video Pendek, dengan validasi isi (naskah wajib ada,
    ukuran hanya 9:16/1:1/16:9, panjang dibatasi) — resep hanya
    berisi teks pilihan pengguna, tidak bisa menjalankan apa pun.
- **Yang sengaja tidak diadopsi:** SDK untuk developer dan model
  vision/WebLLM di browser (unduhan ratusan MB dan butuh GPU browser;
  belum cocok untuk pemula kita). Template agennya juga tidak disalin —
  katalog 92 tool + AI Skill kita sudah menjadi padanannya.

## 4. visoire/workcraft

- **Lisensi:** MIT OR Apache-2.0 (masih alpha).
- **Konsep:** satu workspace local-first berisi 44 aplikasi (dokumen,
  foto, video, musik, desain, 3D); file tetap milik pengguna di
  foldernya; asisten AI per aplikasi menunjukkan tiap langkah sehingga
  bisa diperiksa dan di-undo.
- **Yang lebih unggul dari kita:** rasa "semua dalam satu jendela" dan
  jaminan bahwa langkah yang diambil sistem selalu bisa diperiksa
  manusia sebelum berdampak.
- **Yang diadopsi:**
  - Semangat periksa-dulu: **daftar periksa persetujuan** di Langkah 3
    alur Video Pendek — tombol buat video tidak aktif sebelum pengguna
    mencentang pemeriksaan naskah, hak atas gambar/suara, dan
    pemahaman bahwa teks tampil persis seperti naskahnya.
  - Pratinjau adegan + perkiraan durasi sebelum render, supaya hasil
    tidak mengejutkan.
  - (Sudah ada sebelumnya dan sejalan: riwayat versi instruksi skill
    yang bisa dipulihkan, proyek & riwayat yang bisa dihapus.)
- **Yang sengaja tidak diadopsi:** menggabungkan 44 aplikasi pihak
  ketiga ke dalam satu jendela (cakupan raksasa, masih alpha, dan
  katalog studio kita sudah memberi rasa satu tempat), mode tim/cloud
  storage, dan server MCP — belum dibutuhkan pemula kita.

## 5. harry0703/MoneyPrinterTurbo

- **Lisensi:** MIT.
- **Konsep:** topik → video pendek jadi dalam satu alur tetap: naskah
  dibuat LLM, footage stok dicocokkan, voiceover TTS, subtitle, musik
  latar, lalu render; ada UI web, API, dan mode batch sampai 100 tugas.
- **Yang lebih unggul dari kita:** satu alur lurus dari ide sampai file
  jadi. Di proyek kita sebelumnya pengguna harus berpindah-pindah tool
  dan Media Lab sendiri.
- **Yang diadopsi:**
  - Halaman **Video Pendek dari Naskah & Gambarmu**: Langkah 1 naskah
    (dibagi per adegan dengan aturan tetap, dilabeli bukan AI, lengkap
    perkiraan durasi per adegan), Langkah 2 gambar + suara milik
    pengguna dan pilihan ukuran, Langkah 3 daftar periksa, lalu render
    lokal dan pratinjau + unduh. Naskah bisa disimpan ke Proyek Saya,
    dan ada jalan pintas ke tool naskah video bila belum punya naskah.
  - Semangat batch-nya diterjemahkan menjadi Antrean Banyak File
    (lihat Local-AI-Studio).
- **Yang sengaja tidak diadopsi:** footage stok dari layanan luar dan
  TTS cloud sebagai bawaan (melanggar semangat Rp0/local-first dan hak
  pakai media harus jelas), naskah yang dibuatkan tanpa pengguna
  membaca (di kita naskah selalu milik pengguna dan wajib diperiksa),
  serta unggah otomatis ke platform.

## 6. mutonby/openshorts

- **Lisensi:** MIT.
- **Konsep:** video panjang → klip vertikal siap posting: deteksi
  momen terbaik, reframe mengikuti wajah, subtitle dibakar, dubbing,
  plus alat judul/thumbnail.
- **Yang lebih unggul dari kita:** pengemasan klipnya terasa "sekali
  jalan sampai siap posting", termasuk caption yang langsung menempel.
- **Yang sudah setara di proyek kita (tidak diduplikasi):** usulan klip
  otomatis dengan skor + alasan transparan (rule-based, dilabeli bukan
  prediksi viral AI) di `backend/app/clipper.py`, subtitle per klip,
  pemotong vertikal, smart crop mengikuti wajah, dan bakar caption di
  Media Lab. Rilis ini menambahkan mata rantai terakhirnya:
  **Periksa Hasil Sebelum Posting** supaya klip hasil potongan dicek
  dulu kualitasnya.
- **Yang sengaja tidak diadopsi:** ketergantungan Gemini/ElevenLabs/
  fal.ai untuk fitur AI-nya (berbayar/berkunci), dubbing suara buatan,
  aktor AI, dan posting otomatis — semuanya di luar prinsip Rp0 dan
  kejujuran hasil kita.

## 7. OpenMontage

- **Lisensi:** AGPL-3.0 — konsep saja, tanpa menyalin kode/teks, dan
  tanpa mengadopsi ketergantungan API berbayarnya.
- **Konsep:** sistem produksi video agentik: 12 pipeline, 100+ tools,
  700+ file skill; tiap produksi berjalan riset → proposal → naskah →
  rencana adegan → aset → edit → komposisi, dengan **gerbang
  persetujuan manusia** di titik keputusan, estimasi + batas biaya
  sebelum eksekusi, dan **tinjauan mandiri setelah render** (validasi
  file, sampel frame, analisis audio, cek subtitle) sebelum hasil
  ditampilkan.
- **Yang lebih unggul dari kita:** kedisiplinan gerbang persetujuan dan
  tinjauan hasil akhirnya. Proyek kita sebelumnya langsung memberi
  file hasil tanpa pemeriksaan kualitas.
- **Yang diadopsi (versi Rp0):**
  - Gerbang persetujuan manusia → daftar periksa Langkah 3 di alur
    Video Pendek (tanpa gerbang biaya, karena biayanya memang Rp0 dan
    itu dinyatakan di panel kesiapan).
  - Tinjauan mandiri setelah render → panel **Periksa Hasil Sebelum
    Posting** di Media Lab + endpoint `POST /api/media/review`:
    mengukur file aslinya (durasi, ukuran/aspek, ada-tidaknya suara,
    level suara, jeda hening, bagian hitam) dan melaporkan tiap hal
    sebagai siap/perlu dicek beserta saran perbaikan berbahasa awam.
    Dilabeli jelas pemeriksaan aturan tetap, bukan AI.
  - Rencana adegan yang terlihat sebelum render → pratinjau adegan di
    Langkah 1 Video Pendek.
- **Yang sengaja tidak diadopsi:** 60+ integrasi penyedia berbayar dan
  tata kelola anggaran dolarnya, orkestrasi lewat asisten coding
  (pengguna kita pemula, bukan developer), riset web otomatis, dan
  lisensi AGPL-nya untuk kode kita.

## 8. Platform umum: Open WebUI, Dify, ComfyUI

- **Lisensi:** Open WebUI lisensi khusus, Dify Modified Apache-2.0,
  ComfyUI GPL-3.0 — konsep saja.
- **Konsep:** Open WebUI = antarmuka chat + manajemen model lokal yang
  matang; Dify = pembangun workflow/aplikasi AI visual; ComfyUI =
  pipeline generasi gambar/video berbasis node dengan kontrol penuh.
- **Yang lebih unggul dari kita:** kematangan manajemen model (Open
  WebUI), kejelasan menyusun workflow (Dify), dan kedalaman kontrol
  pipeline (ComfyUI).
- **Yang sudah setara / diadopsi seperlunya:** halaman Model AI kita
  sudah memberi rekomendasi model per RAM + tes kecepatan (padanan
  manajemen model versi pemula); Workflow Otomatis + jadwal sudah
  menjadi padanan pembangun workflow versi sederhana; resep JSON
  tervalidasi di alur Video Pendek mengambil semangat "pipeline yang
  bisa disimpan dan dipakai ulang" dari ComfyUI tanpa node yang
  membingungkan pemula.
- **Yang sengaja tidak diadopsi:** antarmuka chat generik (bukan fokus
  studio kreator kita), editor node (terlalu teknis untuk pemula dan
  generasi gambar termasuk item yang Sky lewati), serta RAG/aplikasi
  perusahaan ala Dify.

## 9. NousResearch/hermes-agent (Hermes Agent)

- **Lisensi:** MIT, dengan pengecualian kredensial pihak ketiga —
  fork wajib memakai OAuth client Google-nya sendiri; GitHub
  mendeteksi lisensinya sebagai "Other" (NOASSERTION). Karena itu
  dan aturan main dokumen ini: pola/konsep saja, tanpa menyalin
  kode atau teksnya. Sumber resmi:
  https://github.com/NousResearch/hermes-agent,
  https://github.com/NousResearch/hermes-agent/blob/main/LICENSE,
  https://hermes-agent.nousresearch.com/docs/user-guide/features/skills,
  https://hermes-agent.nousresearch.com/docs/user-guide/features/memory,
  https://hermes-agent.nousresearch.com/docs/user-guide/features/delegation,
  https://hermes-agent.nousresearch.com/docs/user-guide/features/cron,
  https://hermes-agent.nousresearch.com/docs/user-guide/messaging,
  https://hermes-agent.nousresearch.com/docs/integrations/providers.
- **Konsep:** agen pribadi dengan *learning loop* — skill dibuat
  dari pengalaman (`skill_manage`), diasah lewat patch, ditinjau
  berkala di latar belakang, dengan gerbang persetujuan opsional
  (`skills.write_approval`) sebelum perubahan skill disimpan.
  Memori terbatas `MEMORY.md`/`USER.md` plus pencarian sesi SQLite
  FTS5 (`session_search`), gateway 20+ platform pesan, subagent
  (`delegate_task`), dan cron berbahasa alami. Ollama bisa dipakai,
  tetapi syarat konteksnya ≥64k token dan model kecil lemah di
  tool-calling; jalur resmi Nous Portal berbayar.
- **Yang lebih unggul dari kita:** agennya benar-benar belajar dari
  cara penggunanya bekerja — kebiasaan yang berulang menjadi skill
  yang bisa dipakai ulang, dan pengguna memegang gerbang
  persetujuan sebelum hasil belajar itu disimpan. Kita sebelumnya
  hanya menyarankan dari kalimat yang ditulis pengguna saat itu;
  riwayat pemakaian sendiri belum dipakai untuk menyarankan
  langkah berikutnya.
- **Yang diadopsi (v5.43.0, tulisan sendiri):**
  - Pola *learning loop* versi pemula: panel **"🔁 Belajar dari
    caramu"** di Beranda membaca urutan tool dari riwayat
    pengguna sendiri (hanya nama tool + urutannya, isi tulisan
    tidak dibaca; `GET /api/executions/patterns`) dan menyarankan
    langkah berikutnya yang terbukti berulang (≥3 kali di ≥2 hari
    berbeda, dihitung sekali per hari kalender), dilabeli aturan
    tetap bukan AI.
  - Gerbang persetujuan ala `skills.write_approval`: tidak ada
    yang tersimpan atau berjalan sendiri — pola hanya menjadi
    workflow bila pengguna klik "Jadikan workflow", dan pengguna
    bisa "Lupakan pola ini" atau mematikan sarannya.
- **Yang sengaja tidak diadopsi:** gateway 20+ platform pesan
  (butuh akun/kredensial pengguna di tiap platform dan di luar
  cakupan studio kreator pemula), subagent `delegate_task` dan
  cron agen otonom (workflow + jadwal kita sudah ada versi
  sederhananya yang terverifikasi), syarat konteks ≥64k token dan
  ketergantungan tool-calling model besar (perangkat pengguna kita
  banyak yang sederhana; pola kita dihitung aturan tetap Rp0
  tanpa model sama sekali), jalur Nous Portal berbayar (proyek
  kita Rp0 tanpa API berbayar wajib), memori `MEMORY.md`/`USER.md`
  dan `session_search` atas isi percakapan (kita sengaja hanya
  membaca nama tool dan urutannya, bukan isi tulisan pengguna),
  serta seluruh kode/teksnya.

## 10. Fission-AI/OpenSpec

- **Lisensi:** MIT. Pola/konsep saja dengan tulisan sendiri; tidak
  ada kode, teks, atau CLI OpenSpec yang diambil/dipasang.
- **Konsep:** spec hidup per kemampuan (`openspec/specs/`) yang
  menggambarkan perilaku saat ini sebagai Requirement + Scenario,
  dan usulan perubahan (`openspec/changes/<nama>/`: proposal, delta
  spec, design, tasks) yang disepakati sebelum kode ditulis, lalu
  di-archive dengan menggabungkan delta ke spec hidup
  (explore → propose → review → apply → archive).
- **Yang lebih unggul dari kita:** perilaku aplikasi tertulis ringkas
  dan bisa diuji di satu tempat; selama ini perilaku kita tersebar
  di CHANGELOG, `docs/BAHASA_PENGGUNA.md`, dan ingatan percakapan,
  sehingga perubahan besar berisiko menggeser perilaku lama
  diam-diam.
- **Yang diadopsi (v5.44.0, versi ringan, tulisan sendiri, atas
  persetujuan Sky 2026-12-20):**
  - Spec hidup 8 kemampuan inti perilaku v5.43.0 yang nyata di
    `openspec/specs/` (paham-bahasa-pengguna, panel-kalimat-bebas,
    tool-ai-skill-model-lokal, media-lab, video-pendek-seri,
    riwayat, workflow-terjadwal, belajar-dari-pola), Bahasa
    Indonesia sederhana karena dokumen internal, lengkap dengan
    batas jujur sebagai requirement dan rujukan bukti tes/dokumen.
  - Delta ringan hanya untuk perubahan besar/berisiko: template siap
    salin `openspec/changes/_template/`, gerbang setuju Sky sebelum
    kode untuk perubahan besar, archive = gabung delta ke spec
    hidup. Cara pakainya di `openspec/README.md`.
  - Satu contoh delta retrospektif yang dilabeli jujur (belajar dari
    pola v5.43.0, ditulis sesudahnya sebagai contoh).
- **Yang sengaja tidak diadopsi:** CLI OpenSpec dan kewajiban delta
  untuk setiap rilis mikro (tahap CLI ditunda; rilis mikro kita
  tetap cukup CHANGELOG), format/istilah Inggrisnya apa adanya
  (spec kita Bahasa Indonesia sederhana), serta spec untuk seluruh
  92 tool sekaligus (kualitas di atas kuantitas: 8 kemampuan inti
  dulu).

---

## 11. danielmiessler/Fabric

- **Lisensi:** MIT. Pola/konsep saja dengan tulisan sendiri; tidak
  ada isi pattern, kode, atau teks Fabric yang disalin.
- **Konsep:** 240+ "Patterns" (instruksi terstruktur
  IDENTITY→STEPS→OUTPUT→INPUT), piping antar-pattern, contexts
  (latar tersimpan yang ikut ke pattern), dan strategies.
- **Yang lebih unggul dari Fabric:** ketegasan struktur output,
  kategori extract/analyze/rate/improve yang selama ini kosong di
  katalog kita, pattern meta (memperbaiki prompt/pattern itu
  sendiri), dan composability.
- **Yang lebih unggul dari kita:** pemahaman bahasa awam pengguna
  (santai/singkatan/typo/campur Inggris), UI pemula id/en,
  anti-karang (tanpa model = prompt panduan, bukan hasil palsu),
  media lokal, serta persona + metrik sukses + anti-patterns di
  tiap skill.
- **Yang diadopsi (v5.45.0, versi ringan, tulisan sendiri, atas
  persetujuan Sky 2026-12-20 08:39 WIB):**
  - Struktur output diperketat pada 5 skill baru + 12 skill lama:
    batas maksimum tegas + "bahan kurang, bilang kurang" —
    sengaja BUKAN minimum paksa ala Fabric.
  - 5 tool baru kategori kosong: Ambil Wawasan (extract), Bedah
    Klaim (analyze), Nilai Kontenku (rate; penilaian model,
    bukan jaminan viral), Perbaiki Tulisanku (improve),
    Perbaiki Promptku (meta). Katalog 92 → 97.
  - Konteksku: latar tersimpan lokal (gaya brand/audiens/produk)
    dipilih sekali, ikut transparan ke tool model AI, bisa
    dimatikan per pemakaian dan dihapus dengan konfirmasi.
  - Delta OpenSpec ringan `fabric-ringan` ditulis dan disetujui
    sebelum kode, lalu di-archive ke spec hidup.
- **Yang sengaja tidak diadopsi:** isi 240+ pattern-nya, piping
  antar-tool, strategies, minimum output paksa, dan antarmuka
  CLI-nya (pengguna kita pemula di web, bukan terminal).

---

## 12. heygen-com/hyperframes (HyperFrames)

- **Lisensi:** Apache 2.0. Konsep saja dengan tulisan sendiri;
  tidak ada kode, teks, skill, atau blok katalog HyperFrames yang
  disalin.
- **Konsep:** "video adalah file HTML" — HTML/CSS/JavaScript dan
  animasi yang bisa di-seek dirender deterministik jadi MP4 oleh
  Chrome headless + FFmpeg. Mengubah satu baris dialog hanya
  mengubah bagian itu, bukan me-render ulang dari nol. Dilengkapi
  Studio browser/desktop, skill untuk coding agent, katalog blok,
  dan model premium berbayar di versi Pro.
- **Yang lebih unggul dari HyperFrames:** video sebagai dokumen
  yang bisa diedit per frame, caption animasi/kinetik, dan edit
  berbasis naskah dengan hasil yang bisa diperiksa sebelum render.
- **Yang lebih unggul dari kita:** jalan di perangkat sederhana
  tanpa Node 22 + Chrome headless, Rp0 tanpa kredit/akun, bahasa
  awam id/en untuk pemula, dan kejujuran label (aturan tetap
  disebut bukan AI; tanpa model tidak mengarang hasil).
- **Yang diadopsi (v5.46.0, versi ringan, tulisan sendiri, atas
  persetujuan Sky 2026-12-20 08:48 WIB):** gaya teks adegan
  bergerak di Video Pendek — Diam, Muncul perlahan, Bergeser
  naik, Sorot kata per kata — sebagai template tetap yang
  dirender lokal dengan FFmpeg + lapisan teks Pillow yang sudah
  ada, tanpa dependency baru. Pratinjau mencerminkan gaya, gaya
  ikut resep JSON/preset seri/pengaturan riwayat, dan data lama
  tanpa gaya terbuka sebagai Diam. Delta OpenSpec ringan
  `hyperframes-ringan` ditulis sesuai persetujuan itu lalu
  di-archive ke spec hidup.
- **Yang sengaja tidak diadopsi:** kredit/model premium HeyGen
  (video/suara/musik berbayar), render cloud/AWS Lambda, akun
  HeyGen, ketergantungan Node 22 + Chrome headless penuh, editor
  HTML bebas dan katalog bloknya, serta remake video orang lain
  (hak pakai media harus jelas).

## 13. patchy631/ai-engineering-hub (AI Engineering Hub)

- **Lisensi:** MIT. Konsep saja dengan tulisan sendiri; tidak ada
  kode, teks, atau notebook tutorial yang disalin.
- **Konsep:** bukan aplikasi, melainkan koleksi 93+ proyek tutorial
  yang bisa dijalankan, disusun tiga tingkat (Pemula 22, Menengah
  48, Lanjut 23) plus roadmap belajar AI engineering: OCR lokal,
  chat lokal, RAG sederhana sampai agentic, agent multi-langkah,
  voice agent, MCP, perbandingan model, fine-tuning, NotebookLM
  clone. Banyak yang lokal via Ollama, banyak juga yang memakai API
  berbayar/berkuota (Gemini, Cohere, Groq, AssemblyAI, Firecrawl,
  dll.). ±42 ribu bintang saat dipelajari (2026-12-20).
- **Yang lebih unggul dari AI Engineering Hub:** "chat dengan
  dokumenmu" versi lokal dan peta belajar bertingkatnya jelas;
  tutorial RAG sederhananya membuktikan nilai bertanya ke dokumen
  sendiri tanpa membaca semuanya.
- **Yang lebih unggul dari kita:** satu produk utuh untuk pengguna
  awam (bukan koleksi notebook untuk programmer), Rp0 tanpa API
  wajib, bahasa awam id/en, dan kejujuran label/sumber.
- **Yang diadopsi (v5.47.0, versi ringan, tulisan sendiri, atas
  persetujuan Sky 2026-12-20 09:47 WIB):** halaman **Tanya
  Dokumenku** — unggah PDF/DOCX/TXT/Markdown sendiri, teks
  diekstrak lokal dan dipecah jadi potongan, potongan relevan
  dicari skor kata kunci aturan tetap berlabel bukan AI (tanpa
  database vektor/embedding), jawaban disusun Ollama lokal hanya
  dari potongan itu dengan sumber selalu ditampilkan; tanpa model
  tampil potongan + prompt siap pakai, tidak ditemukan dinyatakan
  terus terang. Dokumen tidak disimpan (hanya memori sesi halaman)
  dan potongannya tidak pernah dikirim ke provider eksternal.
  Delta OpenSpec ringan `ai-engineering-hub-ringan` ditulis sesuai
  persetujuan itu lalu di-archive ke spec hidup `tanya-dokumenku`.
- **Yang sengaja tidak diadopsi:** tutorial API berbayar/berkuota,
  fine-tuning dan model reasoning (GPU besar), RAG enterprise/MCP
  infrastruktur berat, database vektor/embedding, dan podcast
  dokumen ala NotebookLM (butuh TTS lokal yang belum ada).

---

## Ringkasan yang masuk ke v5.7.0

1. **Video Pendek dari Naskah & Gambarmu** — alur terpandu satu pintu
   (MoneyPrinterTurbo + Quick Creator AI Content Studio), gerbang
   daftar periksa (OpenMontage + WorkCraft), resep JSON tervalidasi
   (OptimAI), render lokal dari media milik pengguna.
   Kode: `frontend/src/guided.tsx`, `backend/app/guided.py`,
   `POST /api/media/short-video`.
2. **Kesiapan perangkatmu** — diagnostik per bagian berbahasa awam
   (AI Content Studio + semangat terukur Local-AI-Studio).
   Kode: `GET /api/readiness`, panel di Beranda.
3. **Antrean Banyak File** di Media Lab — satu antrean berurutan
   dengan status, unduhan per file, dan pembatalan sisa
   (Local-AI-Studio + batch MoneyPrinterTurbo).
4. **Edit Gambar Cepat di browser** — bekerja tanpa mesin aplikasi,
   dilabeli bukan AI (OptimAI).
5. **Periksa Hasil Sebelum Posting** — tinjauan mandiri hasil akhir
   versi Rp0 (OpenMontage), melengkapi rantai clipper yang sudah ada
   (OpenShorts). Kode: `POST /api/media/review`, panel di Media Lab.

Semua yang di atas berfungsi nyata, berjalan lokal, dan tidak menambah
ketergantungan berbayar apa pun.
