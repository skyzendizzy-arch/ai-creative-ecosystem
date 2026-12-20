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

## Yang sudah berjalan (tahap ketujuh, v5.32.0)

- **Panel kalimat bebas di halaman Video Pendek**
  (`suggestShortVideoSections` di `frontend/src/awam.ts` + panel
  di `ShortVideoPage`): pengguna menceritakan keinginannya apa
  adanya dan aplikasi menyarankan bagian halaman yang benar,
  bisa diklik untuk menggeser, menyorot, dan memfokuskannya
  (id/en). Contoh teruji E2E: "mau bikin seri tiktok tiap
  hari" → Preset Seri; "captionnya pengen di atas" → Langkah 1;
  "musik latar yg santai" → Langkah 2; "cadangin data seriku"
  → Cadangan Seri; "episode kemarin udah kuposting" → Hasil
  Render Terakhir; English "I want a daily series", "back up
  my series", "captions on top please". Ringkasan Seri dan
  Langkah 3 juga terjangkau. Kalimat yang belum terbaca diberi
  contoh kalimat yang bisa diklik, bukan jalan buntu. Aturan
  tetap, dilabeli bukan AI.
- **Tes otomatis**: +3 E2E di `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap kedelapan, v5.34.0)

- **Panel kalimat bebas di Proyek Saya, Riwayat, dan Workflow
  Otomatis** (`suggestPageSections` di `frontend/src/awam.ts` +
  panel `SentenceFinder` di `App.tsx`, pola yang sama seperti
  Video Pendek v5.32.0): pengguna menceritakan keinginannya apa
  adanya dan aplikasi menyarankan bagian/aksi yang benar-benar
  ada di halaman itu, bisa diklik untuk menggeser, menyorot, dan
  memfokuskannya (id/en). Panel hanya mengarahkan — aksi tetap
  dilakukan pengguna sendiri. Contoh teruji E2E:
  - Proyek Saya: "proyek lamaku mana ya" → kotak cari proyek
    (judul/isi/studio/tag); "mau unduh proyekku jadi pdf" →
    tombol Ekspor .md/.txt/.json/.docx/.pdf di panel editor
    (bila proyek belum dibuka, fokus ke panel editornya dan
    saran menjelaskan proyek dibuka dulu dari daftar); "mulai
    proyek baru dari contoh" → contoh proyek; "edit judul
    proyekku" → panel editor; "hapus proyek yang lama" →
    daftar proyek (tombol Hapus per baris, dengan peringatan
    proyek langsung terhapus); English "where is my old
    project", "download my project as pdf".
  - Riwayat: "hasil kemarin mana ya" dan "cari riwayat
    caption" → kotak cari riwayat; "buka lagi toolnya" →
    daftar riwayat (tombol Buka Tool per baris); "hapus
    riwayat lama" dan "riwayatku mau dibersihin" → daftar
    riwayat dengan penjelasan jujur bahwa hapus dilakukan satu
    per satu (tidak ada tombol hapus semua sekaligus); English
    "find my old result", "clear my history".
  - Workflow Otomatis: "mau alurku jalan otomatis tiap hari"
    → tombol Jadwalkan pada alur tersimpan; "contoh alur siap
    pakai dong" → contoh alur; "bikin workflow sendiri" →
    pembuat alur; "jalankan alurku" → bagian Jalankan alur;
    "lihat antrean terjadwal" → Antrean terjadwal; "pengen
    setujui tiap langkah dulu" → cara menjalankan Manual;
    English "run my workflow automatically every day",
    "create my own workflow", "see my scheduled queue".
  Kalimat yang belum terbaca diberi contoh kalimat yang bisa
  diklik di ketiga halaman, bukan jalan buntu. Aturan tetap,
  dilabeli bukan AI. Dengan ini halaman utama yang punya
  banyak bagian (Beranda, Media Lab, Video Pendek, Proyek Saya,
  Riwayat, Workflow Otomatis) semuanya terjangkau dari kalimat
  bebas.
- **Tes otomatis**: +5 E2E di `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap kesembilan, v5.35.0)

- **Riwayat disaring per studio dan dihapus terpilih/semua**
  (menuntaskan batas jujur tahap kedelapan): halaman Riwayat kini
  punya tombol saringan Semua + Creator, Clipper, Affiliate,
  Musik, Desain, dan Writing & Productivity lengkap dengan
  jumlahnya (id/en), mengikuti studio yang benar-benar tercatat
  pada tiap riwayat — studio ikut dicatat saat tool dijalankan
  sejak versi ini; entri lama yang tool-nya masih dikenal katalog
  mengikuti studio tool itu, sedangkan entri lama yang studionya
  tidak tercatat dan tool-nya tidak dikenal lagi masuk kelompok
  "Studio tidak tercatat" dengan penjelasan apa adanya, tidak
  ditebak. Tiap baris bisa dicentang; tombol Pilih semua yang
  tampil, Hapus yang dipilih (n), dan Hapus semua riwayat (n)
  (atau Hapus semua yang tampil (n) bila saringan/pencarian
  aktif) menghapus sekaligus setelah konfirmasi berbahasa awam
  yang menyebut jumlahnya dan bahwa hapus tidak bisa
  dikembalikan; Batal tidak menghapus apa pun. Panel kalimat
  bebas Riwayat diperbarui: "riwayat musik aja" (juga studio lain
  dan English "music history only") langsung memasang saringan
  studionya — aman karena tombol Semua mengembalikannya —
  sedangkan "riwayatku mau dibersihin", "hapus semua riwayat",
  dan "clear my history" mengarahkan ke tombol hapus yang nyata
  dan memfokuskannya; panel tetap tidak menghapus sendiri.
  Contoh teruji E2E id/en sampai konfirmasi, Batal, dan jumlah
  yang benar-benar terhapus.
- **Lima kebutuhan dalam satu kalimat dipisah per kelompok**
  (lanjutan pola empat kebutuhan v5.31.0, `splitManyWithoutConnector`
  kini dicoba untuk lima dulu dan potongan penghubung boleh
  berisi sampai empat kebutuhan): "jualan tiktok lagu ultah
  caption ig logo toko email kantor" → lima kelompok; "jualan
  tiktok sekalian lagu ultah caption ig logo toko email kantor"
  → lima kelompok; English "sell on tiktok birthday song make a
  logo write an email hashtag ig" → lima kelompok. Pengaman anti
  salah-pecah yang sama: semua potongan skor teratasnya ≥ 20,
  keluarga kebutuhan berbeda semua, keluarga terkait hanya
  menghalangi potongan bersebelahan kecuali kata kerja pembuat
  diulang, batas kata tujuan dijaga ("jualan di tiktok buat
  ultah pacar" dan "bikin caption jualan di tiktok" tetap satu
  kelompok — diuji E2E). Kamus niat ditambah "email
  kantor"/"email kerja".
- **Tes otomatis**: +1 tes backend di `backend/tests/test_api.py`
  (studio tercatat, hapus terpilih/semua, penolakan permintaan
  kosong/campur) + 4 E2E baru di `frontend/e2e/app.spec.ts`;
  E2E panel Riwayat tahap kedelapan diperbarui.

## Yang sudah berjalan (tahap kesepuluh, v5.36.0)

- **Unduh proyek langsung dari daftar Proyek Saya**
  (menuntaskan batas jujur tahap kedelapan "ekspor butuh proyek
  dibuka dulu"): tiap baris proyek punya tombol Unduh yang
  membuka pilihan format yang sama persis dengan ekspor di panel
  editor (.md/.txt/.json/.docx/.pdf, endpoint yang sama, id/en),
  jadi proyek tidak perlu dibuka hanya untuk diunduh. Panel
  kalimat bebas Proyek Saya diperbarui: "mau unduh proyekku jadi
  pdf" dan English "download my project as pdf" mengarahkan ke
  tombol Unduh proyek pertama yang tampil di daftar,
  memfokuskannya, dan membuka pilihan formatnya; format tetap
  dipilih sendiri oleh pengguna — panel tidak mengunduh sendiri.
  Contoh teruji E2E id/en sampai file .pdf/.md benar-benar
  terunduh dari daftar tanpa proyek dibuka, kelima format
  menunjuk endpoint ekspor proyek yang benar, dan menu bisa
  ditutup lagi. Aturan tetap, dilabeli bukan AI.
- **Tes otomatis**: +2 E2E di `frontend/e2e/app.spec.ts`; E2E
  panel Proyek Saya tahap kedelapan diperbarui.

## Yang sudah berjalan (tahap kesebelas, v5.37.0)

- **Enam kebutuhan dalam satu kalimat dipisah per kelompok**
  (lanjutan pola dua–lima kebutuhan, `splitManyWithoutConnector`
  kini dicoba untuk enam dulu dan potongan penghubung boleh
  berisi sampai lima kebutuhan): "jualan tiktok lagu ultah
  caption ig logo toko email kantor artikel blog" → enam
  kelompok; "jualan tiktok sekalian lagu ultah caption ig logo
  toko email kantor artikel blog" → enam kelompok; English "sell
  on tiktok birthday song make a logo write an email hashtag ig
  color palette" → enam kelompok. Pengaman anti salah-pecah yang
  sama: semua potongan skor teratasnya ≥ 20, keluarga kebutuhan
  berbeda semua, keluarga terkait hanya menghalangi potongan
  bersebelahan kecuali kata kerja pembuat diulang, batas kata
  tujuan dijaga ("jualan di tiktok buat ultah pacar" dan "bikin
  caption jualan di tiktok" tetap satu kelompok — diuji E2E).
  Teks panel Beranda diperbarui menjadi "Dua sampai enam
  kebutuhan" (id/en).
- **Hitungan per studio Riwayat akurat melebihi 1.000 riwayat**
  (menuntaskan batas jujur tahap kesembilan): agregat studio
  dihitung backend dari seluruh riwayat dengan aturan yang sama
  seperti antarmuka (studio tercatat → studio tool yang masih
  dikenal → "Studio tidak tercatat", tidak ditebak); saringan
  studio dan pencarian dikerjakan server atas seluruh riwayat,
  yang tampil maks. 1.000 terbaru yang cocok dan aplikasi
  mengatakannya apa adanya bila yang cocok lebih banyak; tombol
  "Hapus semua yang cocok (n)" menghapus semua yang cocok
  saringan/pencarian (jumlah konfirmasi = jumlah sebenarnya,
  Batal tidak menghapus apa pun), hapus semua riwayat tetap total
  sebenarnya. Contoh teruji: 1.010 riwayat (1.005 Musik, 3
  Desain lama, 2 tidak tercatat) di tes backend + E2E.
- **Tes otomatis**: +1 tes backend di `backend/tests/test_api.py`
  + 3 E2E baru di `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap kedua belas, v5.38.0)

- **Daftar Riwayat tampil bertahap sampai yang terlama**
  (menuntaskan batas jujur tahap kesebelas "yang tampil maks.
  1.000 terbaru"): yang tampil 200 terbaru yang cocok
  saringan/pencarian dulu — halaman lebih ringan dibuka — lalu
  tombol "Muat {n} riwayat berikutnya (sisa {m})" di bawah daftar
  memuat 200 lagi yang lebih lama (id/en) sampai semua yang cocok
  terjangkau, termasuk melebihi 1.000; tombol hilang bila sudah
  semua tampil. Backend menerima `offset` pada daftar riwayat dan
  melaporkan `has_more`; hitungan per studio, jumlah yang cocok,
  dan "Hapus semua yang cocok" tetap angka sebenarnya dari
  seluruh riwayat. Contoh teruji: 1.010 riwayat dimuat bertahap
  200 → 400 → … → 1.010 sampai riwayat terlama tampil (E2E id),
  250 riwayat English sampai tombol hilang, dan tes backend
  offset tanpa tumpang tindih antar kelompok.
- **Tujuh kebutuhan dalam satu kalimat dipisah per kelompok**
  (lanjutan pola dua–enam kebutuhan, `splitManyWithoutConnector`
  kini dicoba untuk tujuh dulu dan potongan penghubung boleh
  berisi sampai enam kebutuhan): "jualan tiktok lagu ultah
  caption ig logo toko email kantor artikel blog palet warna" →
  tujuh kelompok; "jualan tiktok sekalian lagu ultah caption ig
  logo toko email kantor artikel blog palet warna" → tujuh
  kelompok; English "sell on tiktok birthday song make a logo
  write an email hashtag ig color palette blog article" → tujuh
  kelompok (frasa penanda "blog article" ditambah ke kamus niat).
  Pengaman anti salah-pecah yang sama: semua potongan skor
  teratasnya ≥ 20, keluarga kebutuhan berbeda semua, keluarga
  terkait hanya menghalangi potongan bersebelahan kecuali kata
  kerja pembuat diulang, batas kata tujuan dijaga ("jualan di
  tiktok buat ultah pacar" dan "bikin caption jualan di tiktok"
  tetap satu kelompok — diuji E2E). Teks panel Beranda
  diperbarui menjadi "Dua sampai tujuh kebutuhan" (id/en).
- **Tes otomatis**: tes backend riwayat >1.000 diperluas di
  `backend/tests/test_api.py` + 4 E2E baru di
  `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap ketiga belas, v5.39.0)

- **Jadwal workflow tanpa mentok alur tersimpan**
  (menuntaskan batas jujur "jadwal workflow butuh alur tersimpan
  dulu"): tombol Jadwalkan ada di tiap contoh alur siap pakai
  dan tombol "Simpan & Jadwalkan…" di pembuat alur, selain
  tombol Jadwalkan pada alur tersimpan yang sudah ada. Alur dari
  contoh/pembuat disimpan dulu dalam langkah konfirmasi yang
  sama; tidak ada yang berjalan sebelum pengguna klik "Ya,
  jadwalkan", dan Batal tidak menyimpan/menjadwalkan apa pun.
  Form jadwal bahasa awam (id/en) menggantikan prompt menit
  mentah: Tiap jam/6 jam/12 jam/hari/minggu atau atur sendiri
  5–10080 menit, bahan langkah pertama wajib diisi dengan
  alasan yang dinyatakan bila kosong, dan catatan jujur bahwa
  jadwal hanya berjalan saat mesin aplikasi menyala di komputer
  pengguna (bila mati, menunggu dan berjalan sekali saat mesin
  menyala lagi). Saran kalimat bebas "mau alurku jalan otomatis
  tiap hari" / "run my workflow automatically every day"
  diperbarui: tombol Jadwalkan ada di contoh, pembuat, dan
  daftar tersimpan, belum punya alur tersimpan pun bisa; panel
  tetap hanya mengarahkan, tidak menjadwalkan sendiri. Contoh
  teruji E2E id/en sampai Batal, konfirmasi, antrean terjadwal
  menampilkan "tiap hari"/"every 6 hours", dan bersih-bersih.
- **Tes otomatis**: +2 E2E di `frontend/e2e/app.spec.ts`.

## Yang sudah berjalan (tahap keempat belas, v5.40.0)

- **Kalimat samar ditanya dulu, bukan jalan buntu**
  (`clarifyNeed` di `frontend/src/awam.ts` + panel Beranda):
  kalimat yang maksudnya terbaca sebagian tetapi bentuk
  kebutuhannya belum jelas — "mau bikin konten", "bantuin dong
  buat sosmed", "pengen promosi", "buat usaha kecilku", "mau
  jualan" (tanpa platform/produk jelas), "pengen ngonten",
  typo ringan ("kontenn dong", "promosii dong"), English "help
  me promote my business", "i want to make content", "help
  with social media" — kini memunculkan pertanyaan penjelas
  singkat "Biar sarannya pas, kamu mau yang mana?" (id/en)
  dengan enam pilihan yang bisa diklik: Jualan/promosi produk,
  Konten video pendek, Caption & hashtag, Lagu/musik, Logo &
  desain, Tulisan/email. Pilihan yang paling nyambung dengan
  kata pengguna didahulukan. Klik pilihan menggabungkan kata
  pengguna yang sudah ada dengan kata pilihan itu lalu
  menjalankan saran tool untuk gabungannya (mis. "pengen
  promosi" + Konten video pendek → saran video promosi: AI
  Video Script Generator, AI Hook Generator, Long Video to
  Short Video); setiap pilihan terbukti menghasilkan saran
  tool yang masuk akal, bukan tombol mati. Bila saran awal
  yang lemah sudah ada, saran itu tetap ditampilkan di bawah
  pertanyaan ("Atau langsung lihat saran awal ini:") — tidak
  ada yang disembunyikan. Aturan tetap, dilabeli bukan AI.
- **Kalimat yang sudah jelas tidak diganggu pertanyaan**:
  saran kuat (frasa penanda), dua–tujuh kebutuhan, atau kata
  kebutuhan spesifik (caption, logo, lagu, ...) langsung
  disarankan seperti sebelumnya, pengaman anti salah-pecah
  tetap ("jualan di tiktok buat ultah pacar" dan "bikin
  caption jualan di tiktok" tetap satu kelompok, tanpa
  pertanyaan). Kalimat yang sama sekali belum terbaca ("asdf
  qwer zxcv") tetap diberi contoh kalimat yang bisa diklik,
  bukan pertanyaan penjelas.
- **Kamus diperluas dari tulisan nyata**: "konten viral",
  "video viral", "biar fyp"/"masuk fyp" → AI Hook Generator
  dengan alasan jujur bahwa tidak ada tool yang bisa
  menjanjikan viral/FYP; "fyp" saja tetap langsung disarankan;
  "jualan di wa/whatsapp" (termasuk typo "watsap"), "jualan
  online/olshop", "promosiin produk", "deskripsi produk",
  "ngonten", "branding usaha"/"identitas merek" → logo +
  Brand Identity Assistant, "video pendek"/"konten video"/
  "video promosi" → naskah video pendek + hook + klip, dan
  kata "musik/music" kini terbaca sebagai kebutuhan lagu.
  Skor saran diperbaiki: satu kata pengguna hanya dihitung
  sekali per kelompok niat, supaya typo yang mirip dua kata
  penanda ("jualann") tidak menggelembungkan skor dan kalimat
  samar lolos dari pertanyaan penjelas.
- **Tes otomatis**: +3 E2E di `frontend/e2e/app.spec.ts`
  (kalimat samar id → pertanyaan + klik pilihan → saran tool,
  termasuk gabungan kata pengguna; kalimat samar English;
  kalimat jelas tanpa pertanyaan + kalimat tak terbaca tetap
  contoh bisa diklik).

## Yang sudah berjalan (tahap kelima belas, v5.41.0)

- **Pertanyaan penjelas di panel halaman lain**
  (`clarifyPanel` di `frontend/src/awam.ts` + panel Media Lab,
  Video Pendek, dan `SentenceFinder` Proyek Saya/Riwayat/
  Workflow): pola pertanyaan penjelas Beranda v5.40.0 dibawa ke
  semua panel kalimat bebas. Kalimat yang maksudnya terbaca
  sebagian tetapi bentuk kebutuhannya belum jelas — "fileku mau
  diapakan ya" (Media Lab), "videoku gimana ya" (Video Pendek),
  "proyekku gimana ya" (Proyek Saya), "riwayatku gimana"
  (Riwayat), "alurku gimana ya" (Workflow), English "my file
  please" / "my workflow please" — memunculkan pertanyaan
  "Biar sarannya pas, kamu mau yang mana?" (id/en) dengan
  pilihan kontekstual halaman itu yang bisa diklik, mis. Media
  Lab: Kecilkan ukuran file-nya, Bikin tegak buat story/reels,
  Hilangkan latar foto, Rekaman jadi tulisan, Bersihkan suara
  yang berisik, Cek dulu sebelum posting; Workflow: Jalan
  otomatis tiap hari, Contoh alur siap pakai, Bikin alur
  sendiri, Jalankan alurku, Lihat antrean terjadwal, Setujui
  tiap langkah dulu. Klik pilihan menggabungkan kata pengguna
  apa adanya dengan kata pilihan itu (kotak kalimat ikut
  terisi, transparan dan bisa diedit) lalu saran dicarikan
  untuk gabungannya; saran awal yang lemah tetap ditampilkan di
  bawah pertanyaan. Kalimat yang sudah jelas (frasa penanda
  terbaca atau kata kebutuhan spesifik disebut) langsung
  disarankan seperti sebelumnya tanpa diganggu pertanyaan, dan
  kalimat yang sama sekali belum terbaca tetap diberi contoh
  kalimat yang bisa diklik. Panel tetap hanya mengarahkan —
  tidak menghapus, mengekspor, atau menjadwalkan sendiri.
  Aturan tetap, dilabeli bukan AI.
- **Tes otomatis**: +2 E2E di `frontend/e2e/app.spec.ts`
  (kalimat samar id di kelima panel sampai klik pilihan dan
  target terfokus + kalimat jelas tanpa pertanyaan + kalimat
  tak terbaca tetap contoh; English Media Lab + Workflow).

## Yang sudah berjalan (tahap keenam belas, v5.42.0)

- **Kalimat sangat samar yang hanya meminta bantuan ditanya
  pilihannya** (`isHelpSeeking` di `frontend/src/awam.ts`,
  dipakai `clarifyNeed` Beranda dan `clarifyPanel` semua panel
  halaman lain): pengguna yang belum tahu mau apa dan hanya
  menulis "bantuin dong", "tolong dong", "bingung nih mau
  mulai dari mana", "ga tau mau apa", "gimana ya" (juga typo
  ringan dan English "help me please", "i need help", "where
  do i start", "not sure", "no idea") kini memunculkan
  pertanyaan "Biar sarannya pas, kamu mau yang mana?" (id/en)
  dengan pilihan yang bisa diklik — enam pilihan umum di
  Beranda, pilihan kontekstual halaman itu di Media Lab,
  Video Pendek, Proyek Saya, Riwayat, dan Workflow Otomatis —
  bukan hanya contoh kalimat. Klik pilihan menggabungkan kata
  pengguna apa adanya dengan kata pilihan itu (kotak kalimat
  ikut terisi, transparan dan bisa diedit) lalu saran
  dicarikan untuk gabungannya. Petunjuk panel Beranda menyebut
  cara ini secara eksplisit (id/en). Pengaman: kalimat minta
  bantuan yang kebutuhannya sudah jelas ("bantuin bikin
  caption ig", "tolong hapus riwayat lama") tidak diganggu
  pertanyaan, jualan yang platformnya jelas tetap langsung
  disarankan, dan kalimat yang sama sekali belum terbaca
  ("asdf qwer zxcv") tetap diberi contoh kalimat yang bisa
  diklik. Panel tetap hanya mengarahkan. Aturan tetap,
  dilabeli bukan AI.
- **Tes otomatis**: +2 E2E di `frontend/e2e/app.spec.ts`
  (kalimat sangat samar id di Beranda + kelima panel sampai
  klik pilihan dan target terfokus + kalimat jelas tanpa
  pertanyaan; English Beranda + Media Lab + Workflow).

## Yang sudah berjalan (tahap ketujuh belas, v5.43.0)

- **Belajar dari caramu** (panel Beranda di bawah panel kalimat
  bebas; pola *learning loop* + gerbang persetujuan dari Hermes
  Agent, tulisan sendiri — lihat `docs/BELAJAR_DARI_PROYEK_SERUPA.md`
  bagian 9): aplikasi kini juga memahami pengguna dari cara ia
  benar-benar bekerja, bukan hanya dari kalimat yang ia tulis.
  `GET /api/executions/patterns` menghitung transisi tool A→B dari
  riwayat pengguna sendiri dengan aturan tetap (dilabeli bukan AI):
  hanya eksekusi `completed`, maks. 200 terakhir dalam 90 hari,
  entri tanpa model (`no-model`) dan olahan Media Lab tidak
  dihitung, tool di luar katalog dilewati, lima tool yang dilewati
  Sky tidak pernah disarankan, transisi dihitung sekali per hari
  kalender (zona waktu perangkat), dan pola hanya tampil bila
  terjadi ≥3 kali di ≥2 hari berbeda. Endpoint hanya membaca
  kolom ringan (`tool_id`, `status`, `provider`, `created_at`) —
  isi tulisan pengguna (`inputs`/`output`) tidak pernah dibaca.
  Kartu langkah berikutnya ("Terakhir kamu pakai X. Biasanya
  setelah itu kamu lanjut ke Y — sudah N kali di M hari berbeda.")
  plus maks. satu kartu rutinitas tersering, id/en penuh. Tombol:
  Buka Y, Jadikan workflow (menyimpan "Cara kerjaku: X → Y" lewat
  `POST /api/workflows` yang sudah ada, tanpa menjalankan apa pun;
  setelah tersimpan tombol menjadi Buka Workflow dan tidak membuat
  ganda), Lupakan pola ini (tersimpan per-browser di
  `ace-belajar-ditolak` beserta hitungan saat ditolak; muncul lagi
  hanya bila hitungan bertambah ≥2), dan Matikan saran ini
  (`ace-belajar-mati`). Panel hanya tampil bila ada bukti pola —
  pengguna baru tidak melihat panel kosong, dan mesin aplikasi
  mati berarti panel tidak tampil tanpa error baru.
- **Batas jujur** (dinyatakan di kaki panel dan di sini): pola bisa
  berasal dari langkah workflow yang pernah berjalan karena
  asalnya tidak bisa dibedakan dari pemakaian manual; riwayat
  tidak dipisah per pengguna (tanpa `user_id`), jadi di mesin
  aplikasi bersama pola semua pengguna tercampur sedangkan
  penolakan/mati saran tersimpan per-browser; hari kalender
  mengikuti zona waktu perangkat; saran hanya membuka tool atau
  menyimpan workflow atas klik pengguna, tidak ada yang berjalan
  sendiri; menghapus riwayat menghapus polanya juga.
- **Tes otomatis**: +1 tes backend agregasi pola (pola mentah 4
  transisi/3 hari terhitung 3 kali/3 hari, di bawah ambang tidak
  tampil, `no-model`/Media Lab/tool asing/tool dilewati tidak
  dihitung, hari yang sama dihitung sekali, hapus riwayat
  menghapus pola) dan +3 E2E (panel id + angka + label bukan AI +
  buka tool + lupakan tetap hilang setelah reload; jadikan
  workflow dengan langkah benar tanpa menjalankan apa pun dan
  tanpa ganda setelah reload; English tanpa sisa Indonesia +
  pola kosong/mesin mati panel tidak tampil).

## Yang sudah berjalan (tahap kedelapan belas, v5.45.0)

- **Kata awam kategori tool baru** (Fabric versi ringan, tulisan
  sendiri — lihat `docs/BELAJAR_DARI_PROYEK_SERUPA.md` bagian 11):
  panel Beranda dan pencarian mengenali "ambil intisari artikel
  ini" → Ambil Wawasan, "cek klaim ini bener ga" → Bedah Klaim,
  "nilai captionku dong" → Nilai Kontenku, "rapikan tulisanku"
  → Perbaiki Tulisanku, "rapikan promptku" → Perbaiki Promptku
  (juga English "rate my caption", "improve my prompt"). Aturan
  tetap, dilabeli bukan AI; panel tetap hanya mengarahkan.
- **Konteksku**: pengguna tidak perlu menulis ulang gaya brand,
  audiens, dan produknya — latar tersimpan di browser dipilih
  sekali di Beranda dan ikut transparan ke tool model AI
  (terlihat di halaman tool, bisa dimatikan per pemakaian).
- **Tes otomatis**: +4 tes backend Fabric ringan (katalog 97,
  skill baru lengkap + ketat, tepat 17 skill berstruktur ketat,
  tool baru jujur tanpa model + Konteksku ikut prompt) dan +3 E2E
  (Konteksku simpan→ikut prompt→matikan→hapus konfirmasi;
  lima kalimat awam tool baru + pencarian; English penuh).

## Yang sudah berjalan (tahap kesembilan belas, v5.48.0)

- **Tanya Dokumenku paham sinonim id/en**: pertanyaan dokumen
  boleh memakai kata awam, singkatan, dan campuran English —
  "berapa duit kopi susu gula aren?", "what is the price of the
  coffee?", "di mana tempatnya?", "tgl peluncurannya kapan?",
  "berapa cuti tahunan karyawan?" (dokumen English berkata
  "annual leave") menemukan potongan yang benar lewat 418
  kelompok sinonim tulisan sendiri. Aturan tetap, dilabeli bukan
  AI; kata persis berbobot lebih tinggi dan gerbang kejujuran
  tidak dilonggarkan ("berapa harga roket ke bulan?" tetap tidak
  ditemukan). Sumber menampilkan kata dokumen yang cocok.
  Batas jujur: mengenali kata + sinonim umum, bukan makna.
- **Tes otomatis**: +2 tes backend sinonim Tanya Dokumenku dan
  E2E alur yang sama diperluas (tanya duit, tanya English,
  umpan sinonim, kata cocok tampil).

## Yang sudah berjalan (v5.49.0)

- **Tanya Dokumenku simpan opt-in di browser**: bukan tahap
  bahasa baru — gesekan pemula yang dihilangkan. Bawaan dokumen
  tetap tidak disimpan; atas klik eksplisit pengguna potongan
  teksnya tersimpan hanya di browser perangkat ini (maks 3),
  bisa dilanjutkan tanpa unggah ulang dan dihapus berkonfirmasi.
  Batas privasinya dinyatakan bahasa awam id/en di UI.
- **Tes otomatis**: +1 E2E (bawaan tidak tersimpan; simpan →
  muat ulang → lanjutkan → tanya; batas 3; hapus → hilang;
  HP 360px).

## Tahap berikutnya (belum dikerjakan)

- Kamus sinonim dan kelompok niat terus diperluas dari contoh
  tulisan pengguna nyata yang masuk (belum ada telemetri —
  penambahan berdasarkan contoh yang dilaporkan pengguna).
- Pemecahan kebutuhan hanya bila tiap potongan kuat dan jelas
  berbeda (dua sampai tujuh kebutuhan); delapan kebutuhan atau
  lebih, atau kebutuhan lanjutan yang hanya disebut samar,
  masih bisa tersaji sebagai gabungan (saran tetap tampil,
  tidak hilang). Kalimat samar yang berdiri sendiri kini
  ditanya dulu dengan pilihan bisa diklik (Beranda v5.40.0,
  panel halaman lain v5.41.0, kalimat sangat samar yang hanya
  meminta bantuan v5.42.0), tetapi pertanyaannya hanya
  bentuk kebutuhan umum halaman itu, dan pilihan yang diklik
  menggabungkan kata pengguna
  apa adanya sehingga saran gabungannya bisa tetap memuat
  kelompok kebutuhan asal pengguna di samping kelompok
  pilihan.
- Batas jujur panel kalimat bebas: saran hanya mengarahkan ke
  bagian halaman (saran studio di Riwayat memasang saringannya,
  yang aman dan bisa dibatalkan), tidak menjalankan aksi yang
  mengubah data sendiri (mis. tidak menghapus, mengekspor, atau
  menjadwalkan sendiri). Contoh
  kalimat yang bisa diklik diperluas dari kebutuhan tersering
  yang dilaporkan pengguna.
