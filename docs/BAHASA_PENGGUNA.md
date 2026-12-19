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

## Tahap berikutnya (belum dikerjakan)

- Kamus sinonim dan kelompok niat saran tool terus diperluas dari
  contoh tulisan pengguna nyata yang masuk (belum ada telemetri —
  penambahan berdasarkan contoh yang dilaporkan pengguna).
- Penafsiran kata santai pada masukan Media Lab/guided yang lebih
  dalam (mis. nama operasi dari kalimat bebas, bukan hanya
  pencarian operasi).
- Saran tool dari kalimat bebas belum memahami kalimat majemuk
  dengan dua kebutuhan sekaligus secara terpisah; ia menyarankan
  gabungan tool paling relevan dari kedua kebutuhan itu.
