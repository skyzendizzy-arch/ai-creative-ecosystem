# Validasi Video & Clipper

Status: **v5.61.0 lokal, belum live; hipotesis belum terbukti.**
Dokumen ini adalah bahan siap pakai untuk menguji dua pekerjaan:

1. membuat video pendek dari ide/produk dengan renderer milik aplikasi;
2. mengubah video panjang menjadi klip pendek, dimulai dari URL file
   langsung atau file yang pengguna berhak gunakan.

Jangan menjanjikan viral, penjualan, atau dukungan tautan halaman
YouTube/TikTok/Instagram. Skor klip adalah perkiraan aturan tetap,
bukan AI dan bukan jaminan hasil.

## Pertanyaan yang harus dijawab

1. Apakah pembuat klip benar-benar kesulitan memilih bagian terbaik
   dari video panjang, atau masalah utamanya hal lain?
2. URL seperti apa yang pertama ditempel peserta bila diminta
   “tempel URL video yang mau kamu klip”?
3. Apakah kartu klip berperingkat cukup bagus untuk benar-benar
   diposting?
4. Apakah Buat Video terasa satu pekerjaan selesai, atau masih
   terasa berpindah halaman dan terlalu banyak keputusan?
5. Apakah peserta kembali memakai untuk video berikutnya dan bersedia
   membayar setelah nilai nyata terbukti?

## Kriteria peserta

Target 5–8 peserta uji tugas. Utamakan orang yang dalam 90 hari
terakhir benar-benar memposting klip pendek dari video panjang atau
video produk, untuk diri sendiri atau klien.

Campuran yang dicari:

- 2–3 clipper podcast, live, webinar, ceramah, gaming, atau review;
- 2–3 affiliate/penjual kecil yang membuat video produk sendiri;
- 1–2 kreator pemula yang rutin posting tetapi masih manual;
- campuran pengguna HP dan komputer;
- campuran yang memakai editor gratis, editor berbayar, chatbot,
  template, dan cara manual.

Bukan peserta ideal:

- baru berencana membuat konten;
- hanya tertarik pada AI secara umum;
- tidak mempunyai video/produk nyata untuk diuji;
- diminta membagikan kata sandi, kunci API, data pelanggan, atau
  data penjualan pribadi.

## Jenis komunitas/profil yang dicari

Cari melalui izin pengelola komunitas dan aturan grup. Jangan spam,
jangan kirim pesan massal, dan jangan menghubungi orang tanpa izin
Sky/pengelola yang berwenang.

- komunitas clipper dan editor video pendek Indonesia;
- komunitas kreator TikTok/Reels/Shorts;
- grup affiliate marketplace dan penjual kecil;
- komunitas podcaster, streamer, webinar, dan pengajar daring;
- UMKM yang rutin membuat video produk sendiri;
- freelancer editor yang mengerjakan klip untuk klien;
- komunitas kampus/UKM media yang benar-benar memposting karya.

Catat sumber rekrutmen secara umum, bukan data pribadi, di tabel
pelacakan.

## Pesan penyaring WhatsApp/DM singkat

Versi clipper:

> Halo, aku lagi menguji alat bantu membuat klip pendek dari video
> panjang. Boleh tanya sebentar: dalam 3 bulan terakhir, kamu pernah
> memotong video panjang jadi klip pendek untuk diposting? Biasanya
> dari video apa dan pakai cara/alat apa? Kalau cocok, aku mau minta
> 20 menit untuk mencoba alurnya pakai videomu sendiri. Nggak ada
> janji viral atau penjualan, ini murni uji kegunaan.

Versi affiliate/penjual kecil:

> Halo, aku lagi menguji alur membuat video produk pendek dari fakta
> produk, naskah, gambar, caption, dan musik. Dalam 3 bulan terakhir,
> kamu pernah membuat/memposting video produk sendiri? Biasanya
> langkahnya bagaimana dan bagian mana paling lama? Kalau cocok, aku
> mau minta 20 menit untuk mencoba pakai produkmu sendiri. Nggak ada
> janji viral atau penjualan, ini murni uji kegunaan.

Versi tindak lanjut setelah peserta setuju:

> Terima kasih. Siapkan satu video panjang atau produk nyata yang
> memang ingin kamu jadikan konten dan kamu berhak memakainya. Kita
> akan mulai dari caramu biasanya bekerja, lalu kamu mencoba alurnya
> sendiri sekitar 20 menit. Kamu tidak perlu membagikan kata sandi,
> kunci API, data pelanggan, atau data penjualan.

## Tabel pelacakan peserta

Gunakan kode peserta, bukan nama lengkap/nomor telepon, di dokumen
bersama. Kontak pribadi disimpan terpisah oleh orang yang merekrut.

| Kode | Sumber umum | Profil | Pernah posting ≤90 hari | Video/produk nyata | Jadwal | Status | Jenis URL pertama | Selesai tanpa bantuan | Waktu | Klip peringkat pilihan | Mau posting | Kembali ≤14 hari | Catatan perilaku |
|---|---|---|---|---|---|---|---|---:|---:|---|---|---|---|
| P01 |  | clipper/affiliate/kreator | ya/tidak | ya/tidak |  | dihubungi/setuju/selesai/batal | file/platform/drive/file lokal | ya/tidak | menit |  | ya/edit/tidak | ya/tidak |  |
| P02 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| P03 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| P04 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| P05 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| P06 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| P07 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| P08 |  |  |  |  |  |  |  |  |  |  |  |  |  |

Status yang boleh dipakai: `calon`, `dihubungi`, `tidak cocok`,
`setuju`, `terjadwal`, `selesai`, `batal`, `tindak lanjut 48 jam`,
`tindak lanjut 14 hari`.

## Persiapan sebelum sesi

- Jalankan v5.61.0 lokal. Yang live v5.59.0 belum mempunyai halaman
  Video & Clipper.
- Pastikan FFmpeg dan transkripsi lokal siap. Tanpa transkripsi,
  skor hanya dari jeda/adegan/durasi dan kualitas pilihan klip tidak
  boleh dinilai seolah-olah isi ucapan sudah dibaca.
- Siapkan video cadangan yang sah dipakai bila peserta tidak membawa
  file sendiri. Video contoh domain publik di kit proactivity hanya
  untuk latihan alur, bukan bukti kualitas konten Indonesia.
- Siapkan pencatat waktu dan lembar catatan. Minta izin sebelum
  merekam layar/suara; jangan merekam data pribadi yang tidak perlu.
- Jelaskan batas URL sebelum tugas dimulai hanya setelah tes
  ekspektasi URL selesai, agar reaksi peserta tetap jujur.

## Naskah sesi 20 menit

### 0–2 menit — Pembuka

> Terima kasih sudah mau mencoba. Kami menguji alurnya, bukan
> menguji kamu. Kalau ada bagian membingungkan, itu masukan untuk
> kami. Tolong ucapkan apa yang sedang kamu pikirkan saat mencoba.
> Tidak ada janji viral atau penjualan.

### 2–9 menit — Perilaku masa lalu

Tanyakan sebelum demo:

1. Klip/video produk terakhir yang kamu posting itu apa dan kapan?
2. Langkah persisnya bagaimana dari bahan awal sampai posting?
3. Berapa lama memilih bagian/menyusun naskah dan mengedit?
4. Bagian mana paling menyebalkan atau membuatmu menunda?
5. Alat apa yang dipakai sekarang? Gratis atau berbayar?
6. Pernah batal posting karena kelamaan memilih/mengedit?
7. Video/produk berikutnya apa yang memang harus kamu buat?

Jangan bertanya “kamu mau aplikasi seperti ini?” sebagai bukti.

### 9–11 menit — Tes ekspektasi URL

Minta peserta:

> Tempel URL video yang paling ingin kamu jadikan klip pendek.

Catat sebelum membantu:

- tautan file langsung MP4/WebM/MOV/M4V;
- halaman YouTube/TikTok/Instagram/Facebook/X/Twitch/Vimeo;
- tautan Drive/cloud;
- tidak punya URL, file ada di HP/komputer.

Bila tautan platform ditolak, catat reaksi persisnya: maklum,
kecewa, bingung, atau batal. Jangan membela fitur; reaksi itu data.

### 11–18 menit — Tugas utama

Pilih satu jalur sesuai profil peserta. Penguji diam kecuali peserta
benar-benar berhenti; setiap bantuan dicatat.

Jalur Clipper:

1. Peserta memakai video sendiri yang ia berhak gunakan, tautan file
   langsung, unggahan file, atau video cadangan sah.
2. Peserta menjalankan analisis sendiri.
3. Setelah kartu muncul, tanya: “Mana yang paling mungkin kamu
   posting? Kenapa?”
4. Tanya: “Ada bagian lebih bagus yang tidak muncul?”
5. Peserta memilih satu klip dan me-render vertikal 9:16 dengan
   caption.
6. Catat waktu, peringkat klip pilihan, edit yang masih dibutuhkan,
   dan apakah hasil benar-benar akan diposting.

Jalur Buat Video:

1. Peserta memakai fakta produk/ide nyata; harga dan spesifikasi
   hanya dari peserta.
2. Peserta menyusun atau memeriksa naskah per adegan.
3. Peserta memilih gambar sendiri, musik/suara bila mau, dan ukuran.
4. Peserta mencentang pemeriksaan dan me-render video.
5. Tanya bagian mana terasa terlalu banyak keputusan atau berpindah
   halaman.
6. Catat apakah hasil siap diposting, perlu edit ringan, atau harus
   dibuat ulang.

### 18–20 menit — Penutup

1. “Bagian mana yang paling tidak membantu?”
2. “Kalau alat ini ada minggu depan, untuk video apa kamu akan
   memakainya lagi?”
3. “Apa yang harus berubah supaya kamu mau membayar?”
4. “Boleh kami tindak lanjuti 48 jam lagi untuk menanyakan apakah
   hasilnya benar-benar diposting?”

Kesediaan membayar hanya disimpulkan dari perilaku nyata, bukan
jawaban “mungkin mau”.

## Lembar catatan per peserta

| Hal | Catatan |
|---|---|
| Kode peserta dan profil umum |  |
| Pekerjaan terakhir yang benar-benar dilakukan |  |
| Cara/alat sekarang dan biayanya |  |
| Waktu cara lama |  |
| Jenis URL pertama yang ditempel |  |
| Reaksi saat tautan platform ditolak |  |
| Selesai tanpa bantuan? | ya / dibantu di langkah … |
| Waktu dari mulai sampai hasil ter-render | … menit |
| Titik bingung/berhenti |  |
| Klip pilihan peserta peringkat ke-berapa |  |
| Alasan memilih/menolak kartu klip |  |
| Hasil Buat Video: siap/edit ringan/buat ulang |  |
| Mau memposting hasil? | ya / setelah edit … / tidak |
| Diposting ≤48 jam? | ya / tidak / belum tahu |
| Kembali memakai ≤14 hari? | ya / tidak / belum tahu |
| Kalimat peserta yang paling jujur | kutip persis |

## Aturan keputusan lanjut/perbaiki/pivot

Ambang awal yang diusulkan, bukan data pasar:

- minimal 70% peserta menyelesaikan tugas tanpa bantuan;
- median waktu tugas utama 15 menit atau kurang di luar waktu tunggu
  render/transkripsi yang dicatat terpisah;
- minimal 60% hasil dipilih untuk diposting dengan edit ringan;
- minimal 50% hasil benar-benar diposting dalam 48 jam;
- minimal 40% peserta kembali memakai dalam 14 hari;
- nol klaim produk kritis karangan pada jalur Buat Video;
- tidak ada peserta yang mengira skor adalah jaminan viral setelah
  membaca penjelasan aplikasi.

Keputusan:

- **Lanjut:** peserta selesai, memilih hasil, memposting, dan kembali.
  Perdalam kualitas skor/alur dari alasan peserta.
- **Perbaiki antarmuka:** peserta ingin hasil akhir tetapi berhenti di
  langkah, istilah, atau terlalu banyak keputusan.
- **Perbaiki kualitas:** peserta selesai tetapi tidak ada klip/video
  yang mau diposting. Jangan tambah fitur sebelum pilihan klip,
  transkrip, naskah, atau visual membaik.
- **Ubah janji URL:** mayoritas menempel tautan platform dan
  kecewa/batal. Posisikan unggah file sebagai pintu utama atau cari
  jalur platform yang sah; jangan scraping diam-diam.
- **Pivot wedge:** kesulitan memilih klip/membuat video ternyata bukan
  masalah utama. Kembali ke bukti wawancara, misalnya Paket Konten
  Produk, mencari bahan, traffic, atau pekerjaan lain yang lebih
  menyakitkan.
- **Jangan monetisasi dulu:** belum ada posting nyata dan pemakaian
  ulang, walaupun peserta memuji tampilannya.

## Batas etika dan privasi

- Hanya proses video yang peserta miliki atau punya izin memakai.
- Jangan meminta kata sandi, kunci API, data pelanggan, atau data
  penjualan pribadi.
- Jangan menyimpan URL lengkap, file peserta, atau transkrip lebih
  lama dari kebutuhan sesi tanpa izin jelas.
- Gunakan kode peserta di catatan bersama.
- Sampaikan bahwa skor adalah perkiraan aturan tetap, bukan AI dan
  bukan jaminan viral.
- Renderer Buat Video bukan video generatif AI dari teks.
