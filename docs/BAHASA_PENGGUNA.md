# Tool Paham Bahasa Pengguna

Keputusan pemilik (Sky, 2026-12-19): "bahasa awam" bukan terutama
teks antarmuka sederhana. Maksudnya penggunanya — pengguna paham
bahasa/perintah di aplikasi, tetapi belum tentu bisa menuliskan
keinginannya dengan benar. Karena itu setiap tool harus memahami
kosakata dan bahasa yang luas, termasuk bahasa orang awam, dan
menafsirkan maksud pengguna dengan benar.

## Prinsip

1. **Tulisan santai bukan kesalahan.** Singkatan (yg, biar, pengen,
   ig, tt), salah ketik ringan, campuran Indonesia-Inggris, dan
   brief samar diterima dan ditafsirkan — tidak ditolak, tidak
   diminta menulis ulang hanya karena tidak baku.
2. **Samar dinyatakan, bukan ditebak diam-diam.** Bila maksudnya
   samar, model memulai hasil dengan satu baris "Saya pahami
   maksudmu: ..." lalu melanjutkan dengan tafsiran terbaik.
3. **Pemahaman bukan izin mengarang.** Spesifikasi, harga, dan
   klaim produk hanya dari yang pengguna tulis sendiri.
4. **Bantuan tanpa model tetap jujur.** Pemeriksa brief dan
   pencarian kata awam adalah aturan tetap, dilabeli bukan AI,
   tidak mengubah tulisan pengguna, dan tidak mengarang isi.

## Yang sudah berjalan (tahap pertama, v5.26.0)

- **Skill Engine** (`backend/app/skills.py`): setiap prompt tool AI
  membawa blok "Memahami bahasa pengguna" — tafsirkan brief santai,
  nyatakan pemahaman bila samar, jangan karang fakta.
- **Pencarian tool & operasi Media Lab** (`frontend/src/awam.ts`):
  memahami kata santai/singkatan/sinonim dan salah ketik ringan.
  Contoh yang diuji E2E: `bikin vidio pendek` → Long Video to
  Short Video, `hilangin background` → Image Background Remover,
  `caption ig` → AI Caption Generator, `hasteg` → AI Hashtag
  Generator, `bikin vidio tegak` → operasi vertikal 9:16.
- **Tombol "🧭 Bantu periksa tulisanku"** di halaman tool: aturan
  tetap yang mengenali apakah brief sudah menyebut untuk siapa,
  gaya, tujuan, platform, dan panjang/durasi (termasuk gaya
  tulisan `lucu2`, `30dtk`), lalu menyarankan yang belum terbaca.
  Tulisan pengguna tidak diubah.
- **Tes otomatis**: `backend/tests/test_bahasa_pengguna.py`
  (contoh brief awam nyata) + dua E2E pencarian/periksa brief di
  `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap kedua, v5.27.0)

- **Saran tool dari kalimat kebutuhan bebas di Beranda**
  (`suggestTools` di `frontend/src/awam.ts` + panel "🧭 Ceritakan
  kebutuhanmu, kami carikan tool-nya"): pengguna menulis apa
  adanya, aplikasi menyarankan tool relevan dengan alasan singkat
  bahasa awam (id/en) yang bisa diklik. Contoh yang diuji E2E:
  "aku mau jualan di tiktok" → Affiliate Caption Generator dkk.,
  "vidio panjangku mau dipotong jadi klip" → Long Video to Short
  Video, "pengen bikin lagu buat ultah pacar" → Lyrics Generator,
  "cut my long video into clips" (English). Aturan tetap, dilabeli
  bukan AI. Kalimat yang belum terbaca ("asdf qwer zxcv") diberi
  contoh kalimat yang bisa diklik, bukan jalan buntu. Tool yang
  dilewati pemilik tidak disarankan.
- **Penafsiran masukan tool lokal lebih dalam**
  (`backend/app/local_tools.py`), menyatakan "Saya pahami
  maksudmu: ..." / "I understand you mean: ..." dan tetap berlabel
  aturan tetap bukan AI:
  - Akor: solmisasi Indonesia dan variasi nama kunci ("la minor",
    "do mayor", "fis minor", "bes mayor", "a minor", "Am",
    "kunci G") + suasana santai ("galau" mendahulukan progresi
    melankolis, "santai akustik", "romantis", "ceria").
  - Palet: nama warna dan suasana ("biru pastel", "dongker",
    "hangat dan ceria", "elegan", "warna bumi"); warna HEX
    eksplisit pengguna tetap dipertahankan apa adanya.
  - Hashtag: kata pengisi santai diabaikan ("bikinin hasteg buat
    jualan kopi rumahan yg lucu2 dong" → hashtag dari topiknya).
  - Ikon SVG: kata sehari-hari (daun, petir, keranjang belanja,
    rumah, telepon, dll.). Summarizer: permintaan panjang kata
    santai ("ringkas singkat saja" vs "detail/lengkap").
- **Kamus sinonim pencarian diperluas**, dibuktikan E2E:
  "rangkumin artikel" → AI Summarizer, "lagu ultah" → AI
  Songwriter, "jualan olshop", "terjemahin" → AI Translator,
  "akor gitar", "warna pastel".
- **Tes otomatis**: +6 tes backend di
  `backend/tests/test_bahasa_pengguna.py` + 5 E2E baru di
  `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap ketiga, v5.28.0)

- **Dua kebutuhan dalam satu kalimat dipisah per kebutuhan**
  (`suggestToolGroups` di `frontend/src/awam.ts`): kalimat dipecah
  pada kata penghubung yang jelas (sekalian, sekaligus, terus,
  lalu, dan juga, plus, and also, ...), tiap potongan disarankan
  sendiri dan diberi label potongan kalimat pengguna. Contoh yang
  diuji E2E: "mau jualan di tiktok sekalian bikin lagu ultah" →
  kelompok "mau jualan di tiktok" (Affiliate Caption dkk.) dan
  kelompok "bikin lagu ultah" (Lyrics Generator dkk.); English
  "I want to sell on TikTok and also make a birthday song" juga
  terpisah. Tool yang sama tidak diulang antar kelompok; bila
  pecahan tidak terbaca, kalimat utuh tetap dipakai.
- **Saran operasi Media Lab dari kalimat bebas**
  (`suggestMediaOps` + panel "🧭 Ceritakan file-mu mau diapakan"):
  pengguna menceritakan file-nya mau diapakan, aplikasi
  menyarankan operasi yang benar dan saran bisa diklik untuk
  langsung memilih operasinya. Contoh yang diuji E2E: "vidio ku
  kegedean mau dikecilin" → kompres video, "suara rekamanku
  berisik banget" → kurangi noise, "my video is too big, shrink
  it" → compress. Aturan tetap, dilabeli bukan AI; kalimat belum
  terbaca diberi contoh, bukan jalan buntu.
- **Kamus sinonim pencarian diperluas** dengan kata sehari-hari
  file/media (kegedean, dikecilin, berisik, kresek, sensor,
  privasi, kebalik, kekecilan, burik, jadul, karaoke, gema,
  persegi/kotak, melebar, dll.).
- **Tes otomatis**: +3 E2E di `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap keempat, v5.29.0)

- **Dua kebutuhan tanpa kata penghubung dipisah per kebutuhan**
  (`splitWithoutConnector` di `frontend/src/awam.ts`): "jualan
  tiktok lagu ultah" → kelompok "jualan tiktok" + "lagu ultah";
  "bikin caption jualan bikin lagu ultah" → kelompok caption +
  kelompok lagu; English "sell on tiktok birthday song" juga
  terpisah. Pengaman aturan tetap: hanya pecah bila kedua sisi
  punya kata kepala kebutuhan kuat dari keluarga berbeda dan
  saran kedua sisi terbaca; batas kata tujuan ("buat ultah
  pacar") dan keluarga yang lazim satu kebutuhan (caption untuk
  jualan, akor untuk lagu) tidak dipecah kecuali kata kerja
  pembuat diulang. Kasus negatif yang diuji E2E: "jualan di
  tiktok buat ultah pacar" dan "bikin caption jualan di tiktok"
  tetap satu kelompok. Bila ragu, kalimat utuh tetap dipakai.
- **Saran Media Lab mencakup panel khusus** (`panel:...` di
  `suggestMediaOps` + `openPanelSuggestion` di `App.tsx`):
  transkripsi ("rekaman rapatku mau jadi tulisan", "my meeting
  recording into text"), hapus latar ("foto produkku latarnya
  mau dihilangin", "remove the background from my product
  photo"), dan watermark ("kasih tanda air di videoku", "add a
  watermark to my video"). Klik saran menggeser halaman ke panel
  yang benar, menyorotnya, dan memfokuskannya (watermark langsung
  ke kolom teksnya) — diuji E2E sampai panel benar terfokus.
  Watermark yang tersedia adalah teks nama/@username, dinyatakan
  di saran (bukan gambar logo); panel transkripsi/hapus latar
  tetap menyatakan apa adanya bila komponen opsionalnya belum
  terpasang. Aturan tetap, dilabeli bukan AI.
- **Tes otomatis**: +4 E2E di `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap kelima, v5.30.0)

- **Panel khusus Media Lab lain disarankan dari kalimat bebas**
  (`panel:...` di `suggestMediaOps` + target di `App.tsx`): PDF
  Assistant ("pdf ku mau diringkas", "summarize my pdf"), OCR
  ("screenshot ini tulisannya mau diambil jadi teks"), meme
  ("bikin meme dari foto ini", "make a meme from this photo"),
  slideshow/kolase ("foto-foto jadi slideshow dong"), kartu
  kutipan, gabung video ("gabungin dua vidio jadi satu"), potong
  segmen ("potong vidio dari detik 5 sampai 20"), auto-clipper
  ("cariin klip terbaik dari vidio panjangku"), smart crop
  wajah, generator musik ("buatin musik bebas lisensi buat
  vidio"), bakar caption, dan BPM. Klik saran menggeser halaman,
  menyorot, dan memfokuskan panel/bagian yang benar — diuji E2E
  sampai target benar terfokus. Batas tiap fitur dinyatakan di
  saran (mis. auto-clipper aturan tetap bukan prediksi viral,
  generator musik sintesis prosedural bukan model AI).
- **Tiga kebutuhan dalam satu kalimat dipisah per kelompok**
  (`splitThreeWithoutConnector` + potongan penghubung yang masih
  boleh berisi dua kebutuhan tanpa penghubung): "jualan tiktok
  lagu ultah caption ig" → tiga kelompok; "jualan tiktok
  sekalian lagu ultah caption ig" → tiga kelompok; English "sell
  on tiktok birthday song make a logo" → tiga kelompok.
  Pengaman anti salah-pecah: ketiga potongan skor teratasnya
  sama-sama kuat (≥ 20), keluarga kebutuhan berbeda semua,
  keluarga terkait hanya bila kata kerja pembuat diulang, dan
  batas kata tujuan tetap dijaga ("jualan di tiktok buat ultah
  pacar" tetap satu kelompok — diuji E2E).
- **Tes otomatis**: +4 E2E di `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap keenam, v5.31.0)

- **Bagian Media Lab tersisa disarankan dari kalimat bebas**
  (`panel:...` di `suggestMediaOps` + target di `App.tsx` /
  `guided.tsx`): antrean banyak file ("file banyak mau diproses
  sekaligus", "process many files at once"), periksa hasil
  sebelum posting ("cek vidio sebelum posting dong"), PiP
  ("vidio kecil di pojok buat reaction"), ekstrak frame,
  sebelum/sesudah, audiogram ("podcast jadi vidio buat
  youtube"), label pembicara ("siapa yang ngomong di rekaman
  ini", "who is speaking in this recording" — dinyatakan
  estimasi pitch, bukan diarization AI), geser waktu subtitle
  ("subtitle telat setengah detik", "subtitles out of sync"),
  potong per 60 detik, musik latar campur/ganti ("tambah musik
  latar buat vidio ini"), dan cek info file (Probe Media).
  Operasi daftar yang belum punya niat dilengkapi: contact
  sheet, spektrogram, fade audio, balik gambar vertikal. Klik
  saran menggeser halaman, menyorot, dan memfokuskan bagian
  yang benar — diuji E2E sampai target benar terfokus. Dengan
  ini seluruh bagian Media Lab yang nyata ada terjangkau dari
  kalimat bebas; daftar batas panel di tahap sebelumnya tuntas.
- **Empat kebutuhan dalam satu kalimat dipisah per kelompok**
  (`splitManyWithoutConnector`): "jualan tiktok lagu ultah
  caption ig logo toko" → empat kelompok; campuran satu
  penghubung + tiga kebutuhan tanpa penghubung juga bisa;
  English "sell on tiktok birthday song make a logo write an
  email" → empat kelompok. Pengaman anti salah-pecah yang sama
  seperti tiga kebutuhan: semua potongan skor teratasnya ≥ 20,
  keluarga kebutuhan berbeda semua, keluarga terkait hanya
  menghalangi potongan bersebelahan kecuali kata kerja pembuat
  diulang, batas kata tujuan dijaga ("jualan di tiktok buat
  ultah pacar" tetap satu kelompok — diuji E2E).
- **Tes otomatis**: +4 E2E di `frontend/e2e/app.spec.ts`.

## Tahap berikutnya (belum dikerjakan)

- Kamus sinonim dan kelompok niat terus diperluas dari contoh
  tulisan pengguna nyata yang masuk (belum ada telemetri —
  penambahan berdasarkan contoh yang dilaporkan pengguna).
- Pemecahan kebutuhan hanya bila tiap potongan kuat dan jelas
  berbeda (dua sampai empat kebutuhan); kalimat samar, lima
  kebutuhan atau lebih, atau kebutuhan lanjutan yang hanya
  disebut samar masih bisa tersaji sebagai gabungan (saran
  tetap tampil, tidak hilang).
- Arah berikutnya yang paling bernilai setelah daftar batas
  ini tuntas: kalimat bebas yang sama di halaman lain yang
  belum punya panel saran (mis. Video Pendek: "bikin vidio dari
  naskahku" mengarahkan ke langkah yang benar), dan contoh
  kalimat yang bisa diklik diperluas dari kebutuhan tersering.
