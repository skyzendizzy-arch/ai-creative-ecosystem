# AI Creative Ecosystem

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Repo publik: https://github.com/skyzendizzy-arch/ai-creative-ecosystem
Alamat web: https://skyzendizzy-arch.github.io/ai-creative-ecosystem/

Platform AI kreatif **open-source** untuk content creator, video clipper,
affiliate marketer, musisi, desainer, penulis, dan wirausahawan digital.
Dua edisi dibedakan jujur: **edisi lokal** yang berjalan hari ini bersifat
local-first dan tanpa biaya wajib (model Ollama/API pilihanmu sendiri, media
FFmpeg di perangkatmu); **edisi publik tinggal pakai** yang membiayai dirinya
sendiri adalah target final — fondasi kodenya ada, tetapi layanannya **belum
live**, jadi pengguna publik kelak akan memakai server/provider terpusat
berkuota, bukan memasang mesin sendiri.

**97 tools · 6 studio · 97 AI Skills khusus** — 66 tool model AI + 7 utilitas
aturan tetap di browser (bukan AI) + 24 tool media. Katalog fondasi publik:
73 siap (66 AI terpusat berkuota + 7 browser), 24 media belum tersedia tanpa
tombol palsu. Media Lab: 56 operasi konversi terverifikasi dari kode;
kemampuan khusus/panel lain belum diinventarisasi satu per satu.

🌏 **2 bahasa** — Bahasa Indonesia dan English — untuk antarmuka,
bahasa output AI, dan transkripsi.

> **English:** AI Creative Ecosystem is an open-source creative platform:
> 97 tools in 6 studios (Creator, Clipper, Affiliate, Music, Design,
> Writing), each with its own AI Skill. Today's **local edition** is
> local-first with no mandatory paid API (Ollama or your own optional API
> key, FFmpeg media on your device). The **public, ready-to-use edition**
> is the final goal — its code foundation exists but the service is **not
> live yet**; it will run on a central server/provider with quotas.
> Interface in Indonesian and English. Quick start (local): run
> `mulai.bat` (Windows) or `./mulai.sh` (macOS/Linux).

> Status: **live v5.62.1** di GitHub `main` + alamat web (tampilan/PWA;
> AI/media penuh tetap butuh mesin lokal). **v5.63.0 masih lokal, belum
> diunggah**: paket perbaikan audit malam dari uji mandiri Sky — Ollama
> tidak berpikir tanpa batas (`think:false`), Clipper memeriksa
> FFmpeg sebelum unduh + panel kesiapan media, `pasang-media.bat`
> sekali klik resmi dan `mulai.bat` menyembuhkan diri, gerbang klaim
> Paket (harga tertulis kata/testimoni tertangkap; siap/posting
> tertahan bila temuan kritis). Verifikasi lokal: backend relevan
> 56 passed, E2E Clipper+Paket 13 passed, build bersih, screenshot
> desktop/HP 360px overflow 0. Kartu Contoh hasil diluruskan live di
> v5.62.1 atas pilihan Sky.
> v5.62.0 adalah perbaikan audit
> keseluruhan 2026-12-21: suite E2E yang merah dipulihkan + gerbang CI
> lokal (workflow belum diunggah), keamanan lokal bersama diperketat
> (admin global, isolasi pemilik saat akun aktif, Host/Origin/CSRF,
> konfirmasi pakai ulang kunci provider, HTTPS provider non-loopback,
> Docker terikat localhost, registrasi lokal tertutup setelah akun
> pertama kecuali `ACE_ALLOW_LOCAL_REGISTRATION`, data lama tanpa
> pemilik dialihkan ke admin pertama, info provider/sistem diredaksi
> untuk non-admin), progres tahap Clipper + form URL di layar pertama,
> satu CTA utama Beranda, dan teks sadar edisi. Verifikasi v5.62.0 lokal: backend penuh 169 passed, E2E penuh 131 passed,
> subset kritis terintegrasi 25 passed, build bersih (peringatan chunk lama),
> HP 360px overflow 0 — klaim tes lama di bawah adalah
> riwayat per versi, bukan status suite kini (audit menemukan E2E penuh
> merah; pemulihannya isi v5.62.0).
>
> Sudah nyata: transkripsi/subtitle Whisper, auto-clipper, caption burn-in,
> smart crop wajah, hapus latar U2Net, OCR, BPM, label pembicara, generator
> musik prosedural, normalisasi loudness, GIF/contact sheet, watermark,
> potong/gabung video, audiogram, slideshow, musik latar, denoise,
> color grade, picture-in-picture, filter gambar, QR affiliate, PDF
> Assistant, ekspor DOCX/PDF. Di v5.61.0 lokal: **validasi internal Video & Clipper** — caption klip dipecah frasa pendek, skor pembuka fragmen diperketat, CTA langsung ke Langkah 1 Buat Video, dan kit rekrutmen manusia siap pakai; belum bukti permintaan pengguna. Di v5.60.0 lokal: **Pembuat Video + Clipper dari URL** — pintu terarah ke renderer video kita sendiri dari ide/produk (bukan generatif AI dari teks) dan clipper tautan file video langsung yang sah dengan pagar SSRF, skor potensi transparan, kartu klip, pratinjau, dan render 9:16; tautan platform tidak di-scrape dan edisi publik tetap tertutup. Di v5.59.0: **search bar Pastel Kaca** — pill kaca ringkas dengan dropdown saran tool bahasa awam yang bisa langsung dibuka, jalur cepat saat kosong, dan placeholder HP utuh. Di v5.58.0: **UI pastel kaca** — bahasa visual terang pastel menjadi bawaan pengguna baru (preset Pastel Kaca; pilihan tema lama tetap dihormati), shell sidebar/main melayang sebagai panel kaca membulat di atas live wallpaper pastel lembut, navigasi pill ringkas dengan item aktif hitam, tipografi hitam besar, tujuh jalur hasil sebagai kartu pastel besar, CTA utama pill hitam, halaman jalur/Paket Konten Produk memakai panel kaca dan pratinjau hasil yang sama; tema Gelap Pastel dan foto latar sendiri tetap tersedia. Prinsip diambil dari lima referensi UI Sky; aset/teks/merek/layout persis tidak disalin. Di v5.57.0 (live): **UI terarah hasil + live wallpaper** — Beranda bertanya “Mau menyelesaikan apa hari ini?”, Paket Konten Produk menjadi jalur utama, tujuh jalur pekerjaan mengarahkan ke tool/workflow relevan, katalog menjadi lapisan kedua, navigasi dipersempit, dan latar aurora bawaan bergerak sangat perlahan (bisa dimatikan, menghormati reduced motion, tema terang tetap hidup, foto sendiri tetap menang). Di v5.56.0: **redesain fokus Paket Konten Produk** — wizard Produk → Hook → Paket siap posting, navigasi global disembunyikan selama alur, contoh hasil terlihat sejak awal, satu komposer produk+fakta, detail opsional progressive disclosure, tiga kartu hook tanpa input duplikat, dan pratinjau hasil siap posting dengan sunting kontekstual. Di v5.55.0 (live): **Paket Konten Produk** — alur inti yang diuji untuk affiliate/penjual kecil: fakta produk sekali isi, tepat tiga hook, paket skrip/caption/CTA/hashtag/disclosure siap sunting/salin, pemeriksaan klaim aturan tetap berlabel bukan AI, simpan/variasi/status posting, jalur manual jujur tanpa model, dan kit validasi manusia di `docs/VALIDASI_PAKET_KONTEN_PRODUK.md`. Problem–solution fit belum terbukti. Di v5.54.0 (live): **katalog publik jujur + 7 tool browser** — dari 97 tool, 73 siap katalog publik (66 AI terpusat berkuota + 7 aturan tetap di browser berlabel bukan AI) dan 24 media dinyatakan belum tersedia tanpa tombol palsu; pencarian/saran/favorit/terakhir dipakai/workflow publik tidak menawarkan media sebagai siap, tool browser tidak memanggil API eksekusi/tidak memotong jatah, dan fixture 16 kasus menjaga hasil browser setara backend lokal. Di v5.53.0 (live): **fondasi aplikasi publik tinggal pakai** — mode `ACE_EDITION=public` fail-closed, pendaftar pertama bukan admin, data inti terpisah per pemilik, route global berbahaya ditutup, AI gateway berkuota + buku besar tanpa isi pribadi + pemutus anggaran, UI sisa jatah id/en. Belum layanan publik live: PostgreSQL, object storage, email magic link, worker media, observability, domain/akun layanan/pagu biaya masih sisa Fase 1. Di v5.52.0: **UI premium + kolom percakapan Beranda + tema/foto latar sendiri + pratinjau hasil media** — Beranda dimulai dari chat kebutuhan pengguna (bubble, Enter/Shift+Enter, contoh bisa diklik, kartu tool per kelompok kebutuhan, riwayat hanya di browser ini; dijawab Ollama/provider eksternal yang dipasang pengguna bila siap dengan label layanan/model apa adanya, atau aturan tetap berlabel bukan AI bila tidak ada model), lima tema bawaan dan foto latar sendiri yang hanya diproses/disimpan di IndexedDB browser dengan overlay/blur/ganti/hapus/reset, dan hasil Media Lab/batch/perbaikan/QR serta riwayat render Video Pendek bisa diputar/dilihat di aplikasi di samping unduhan lama (controls tanpa autoplay, foto ukuran penuh, format tak terputar dijelaskan jujur). Juga **panel API terkunci saat mesin lokal mati + peluncur Windows diperbaiki** — di alamat web statis (mis. GitHub Pages) tanpa mesin aplikasi lokal, bagian "Model AI dari internet" kini terkunci penuh (layanan, alamat, nama model, kunci API, urutan pakai, Simpan, Tes koneksi, hapus) dengan pesan bahasa awam agar kunci tidak diisi/dikirim ke hosting web dan tidak ada error mentah "Permintaan gagal (405)"; kunci hanya bisa dipasang setelah aplikasi lokal menyala. `mulai.bat` tidak lagi berhenti dengan "? was unexpected at this time" (tanda kurung prompt fitur media kini ter-escape), tidak lagi meng-upgrade pip lewat pip.exe, penyiapan bisa dilanjutkan setelah gagal sebagian, kegagalan penyiapan/`npm run dev` berhenti dengan pesan jelas + pause, dan catatan FFmpeg belum terpasang dinyatakan bukan error (Gemini tetap bisa dipakai tanpanya), dan model bawaan Gemini kini `gemini-3.5-flash-lite` yang terbukti tersedia pada tes nyata akun gratis (nama model tetap bisa diganti). Di v5.51.0: **pasang API Gemini dari halaman Pengaturan** — bagian "Model AI dari internet (opsional)" (id/en): pilihan siap pakai Gemini (alamat layanan terisi otomatis, tinggal tempel kunci gratis dari Google AI Studio + nama model bisa diganti, bawaan gemini-3.8-flash) atau layanan lain yang kompatibel, tautan ambil kunci, tombol Tes koneksi nyata dengan hasil bahasa awam (kunci salah/kuota habis/model tidak ditemukan/tidak ada internet dibedakan), dan pilihan urutan pakai eksplisit (bawaan otomatis Ollama lokal dulu; "layanan internet ini dulu" untuk mencoba Gemini di tool AI). Kunci tersimpan hanya di folder data mesin lokal di luar database (tidak ikut cadangan ZIP), tidak pernah dikembalikan/ditampilkan lagi di halaman web (status hanya "sudah terpasang ••••"), bisa dihapus berkonfirmasi, hanya admin bila akun multi-pengguna aktif, dan environment `ACE_EXTERNAL_*` lama tetap mengalahkan simpanan Pengaturan (dinyatakan di UI). Batas jujur dinyatakan di UI: kuota gratis ada batasnya, brief terkirim ke penyedia saat layanan dipakai, simpanan kunci tidak dienkripsi tambahan, dan Tanya Dokumenku tetap tidak mengirim potongan dokumen ke layanan internet. Kalimat bebas Beranda "pasang api gemini"/"pakai gemini" (id/en) mengarahkan ke bagian ini. Katalog tetap 97 tools. Di v5.50.0: **kendali penuh "Belajar dari caramu"** — saran yang dimatikan kini bisa dinyalakan lagi dari Beranda (baris kecil apa adanya + tombol "Nyalakan lagi saran ini", tidak perlu membersihkan data browser), dan pola yang dilupakan bisa ditampilkan lagi atas klikmu sendiri, termasuk bila semua pola sedang dilupakan; perilaku lama tetap (pola dilupakan muncul sendiri hanya bila hitungannya bertambah, tidak ada yang berjalan sendiri, isi tulisan tidak dibaca), id/en. Di v5.49.0: **Tanya Dokumenku bisa disimpan di browser ini** — bawaannya dokumen tetap tidak disimpan di mana pun, tetapi kalau kamu mau, klik "Simpan di browser ini" setelah dokumen terbaca dan potongan teksnya (bukan file asli) tersimpan hanya di browser perangkat ini, maks 3 dokumen, supaya lain kali tinggal klik Lanjutkan tanpa unggah ulang; hapusnya berkonfirmasi dan benar-benar menghapus. Tidak diunggah ke internet/layanan luar; simpanan hilang bila data browser dibersihkan atau ganti browser/perangkat, dan di komputer bersama orang lain yang memakai browser yang sama bisa membukanya — semua dinyatakan apa adanya di halaman (id/en). Di v5.48.0: **Tanya Dokumenku paham bahasa penggunanya** — pencarian potongan dokumen kini memperluas kata pertanyaan dengan sinonim/kata awam/singkatan umum Indonesia/English dua arah (bertanya "berapa duitnya?", "tgl berapa?", atau "what is the price?" menemukan potongan berkata "seharga"/"tanggal"), aturan tetap berlabel bukan AI tanpa database vektor; kata persis tetap berbobot lebih tinggi, gerbang kejujuran tidak dilonggarkan (umpan sinonim di luar isi dokumen tetap dinyatakan tidak ditemukan), dan sumber menampilkan kata dokumen yang cocok supaya pengguna melihat kenapa potongan itu dipilih. Batas jujur: mengenali kata + sinonim umum, bukan makna — kata di luar kamus tetap harus mirip isi dokumen. Di v5.47.0: AI Engineering Hub versi ringan (pola patchy631/ai-engineering-hub MIT, tulisan sendiri, atas persetujuan Sky) — halaman **Tanya Dokumenku**: unggah PDF/Word/teks/Markdown milikmu, lalu tanyakan isinya; teks diekstrak lokal, potongan relevan dicari aturan kata kunci berlabel bukan AI (tanpa database vektor/API), jawaban disusun Ollama lokal hanya dari potongan itu dengan sumber selalu ditampilkan, tanpa model tampil potongan + prompt siap pakai, dan jawaban yang tidak ada di dokumen dinyatakan tidak ditemukan. Dokumen tidak disimpan (hanya memori sesi halaman) dan potongannya tidak pernah dikirim ke provider eksternal; katalog tetap 97 tools. Di v5.46.0: HyperFrames versi ringan (pola heygen-com/hyperframes Apache 2.0, tulisan sendiri, atas persetujuan Sky) — **gaya teks adegan bergerak** di Video Pendek: Diam, Muncul perlahan, Bergeser naik, atau Sorot kata per kata, sebagai template tetap berlabel bukan AI yang dirender lokal dengan FFmpeg yang sudah ada (tanpa Chrome headless/Node/kredit cloud); pratinjau caption mencerminkan gayanya, gaya ikut resep JSON/preset seri/pengaturan riwayat, dan resep/preset lama tanpa gaya terbuka sebagai Diam; sorot kata membagi waktu adegan rata per kata, bukan mengikuti suara rekaman. Di v5.45.0: Fabric versi ringan (pola danielmiessler/Fabric MIT, tulisan sendiri, atas persetujuan Sky) — **Konteksku** di Beranda: simpan latar sekali (gaya brand, audiens, produk), pilih yang aktif, lalu latar itu otomatis ikut ke tool model AI secara transparan (isinya terlihat di halaman tool, bisa dimatikan sekali pakai, bisa diedit/dihapus dengan konfirmasi, tersimpan hanya di browser ini); **5 tool baru** kategori yang selama ini kosong — Ambil Wawasan, Bedah Klaim, Nilai Kontenku (penilaian model, bukan jaminan viral), Perbaiki Tulisanku, Perbaiki Promptku — katalog jadi 97 tools, kata awamnya dikenali panel Beranda dan pencarian ("ambil intisari artikel ini", "nilai captionku", "rapikan promptku"), tanpa model tetap prompt panduan jujur; struktur output diperketat pada 5 skill baru + 12 skill lama (batas maksimum tegas + "bahan kurang, bilang kurang", bukan minimum paksa). Di v5.44.0: OpenSpec versi ringan untuk pengembang — perilaku aplikasi yang sudah nyata kini tertulis ringkas sebagai spec hidup 8 kemampuan inti di folder `openspec/specs/` (paham bahasa pengguna, panel kalimat bebas, tool AI + model lokal, Media Lab, Video Pendek & seri, Riwayat, workflow terjadwal, belajar dari pola), lengkap dengan batas jujurnya; perubahan besar berikutnya ditulis dulu sebagai usulan delta di `openspec/changes/` dan disetujui Sky sebelum kode ditulis, sedangkan rilis mikro tetap seperti biasa (pola OpenSpec Fission-AI MIT, tulisan sendiri, tanpa CLI; cara pakai di `openspec/README.md`). Ini dokumen internal — tampilan dan fitur aplikasi tidak berubah. Di v5.43.0: panel "🔁 Belajar dari caramu" di Beranda belajar dari cara kamu benar-benar bekerja — bila tool terakhir yang kamu pakai biasanya kamu lanjutkan ke tool lain (terbukti ≥3 kali di ≥2 hari berbeda dari riwayatmu sendiri), aplikasi menyarankan langkah berikutnya lengkap dengan angkanya, bisa langsung dibuka, dijadikan workflow tersimpan "Cara kerjaku: X → Y" (tidak berjalan sendiri, hanya atas klikmu), dilupakan, atau dimatikan sarannya. Dihitung aturan tetap berlabel bukan AI hanya dari nama tool dan urutannya — isi tulisanmu tidak dibaca, pengguna baru tidak melihat panel kosong, dan menghapus riwayat menghapus polanya juga (id/en). Di v5.42.0: kalimat sangat samar yang hanya meminta bantuan kini juga ditanya pilihannya — tulis "bantuin dong", "tolong dong", "bingung nih mau mulai dari mana", "ga tau mau apa", atau "gimana ya" (juga English "help me please") di Beranda maupun panel kalimat bebas Media Lab, Video Pendek, Proyek Saya, Riwayat, dan Workflow Otomatis, lalu aplikasi bertanya "Biar sarannya pas, kamu mau yang mana?" dengan pilihan yang bisa diklik; klik pilihan menggabungkan katamu apa adanya lalu mencarikan saran tool/bagiannya, kalimat yang kebutuhannya sudah jelas tidak diganggu pertanyaan, dan panel tetap hanya mengarahkan. Aturan tetap berlabel bukan AI. Di v5.41.0: pertanyaan penjelas kalimat samar kini juga ada di panel kalimat bebas Media Lab, Video Pendek, Proyek Saya, Riwayat, dan Workflow Otomatis — tulis "fileku mau diapakan ya", "videoku gimana ya", "proyekku gimana ya", "riwayatku gimana", atau "alurku gimana ya" (juga English) dan aplikasi bertanya "Biar sarannya pas, kamu mau yang mana?" dengan pilihan kontekstual halaman itu yang bisa diklik; klik pilihan menggabungkan katamu apa adanya lalu mencarikan saran bagiannya, kalimat yang sudah jelas tidak diganggu pertanyaan, dan panel tetap hanya mengarahkan. Aturan tetap berlabel bukan AI. Di v5.40.0: kalimat kebutuhan yang masih samar di Beranda ("mau bikin konten", "bantuin dong buat sosmed", "pengen promosi", "buat usaha kecilku") kini tidak jadi jalan buntu — aplikasi bertanya singkat "Biar sarannya pas, kamu mau yang mana?" dengan pilihan yang bisa diklik (Jualan/promosi produk, Konten video pendek, Caption & hashtag, Lagu/musik, Logo & desain, Tulisan/email); klik pilihan menggabungkan kata yang sudah kamu tulis lalu mencarikan tool-nya (mis. "pengen promosi" + video pendek -> saran video promosi). Kalimat yang sudah jelas langsung disarankan seperti sebelumnya, tanpa diganggu pertanyaan. Kamus diperluas: "konten viral" dan "fyp" (tanpa menjanjikan viral), "jualan di wa/whatsapp", "jualan online/olshop", "promosiin", "ngonten", "branding usaha", typo ringan (id/en). Aturan tetap berlabel bukan AI. Di v5.39.0: menjadwalkan alur kini tidak mentok bila belum punya alur tersimpan — tombol Jadwalkan ada di contoh alur siap pakai dan tombol Simpan & Jadwalkan di pembuat alur (alur disimpan dulu dalam langkah konfirmasi yang sama, tidak ada yang berjalan sebelum klik "Ya, jadwalkan"); form jadwal bahasa awam menggantikan prompt menit mentah (Tiap jam/6 jam/12 jam/hari/minggu/atur sendiri, bahan langkah pertama wajib diisi), dan aplikasi menyatakan jujur jadwal hanya berjalan saat mesin aplikasi menyala di komputermu (id/en). Di v5.38.0: daftar Riwayat kini tampil bertahap — 200 terbaru dulu, tombol "Muat riwayat berikutnya" di bawah daftar memuat 200 lagi yang lebih lama sampai semua yang cocok saringan/pencarian terjangkau, termasuk melebihi 1.000 (id/en); tujuh kebutuhan sekaligus di Beranda kini dipisah per kelompok ("jualan tiktok lagu ultah caption ig logo toko email kantor artikel blog palet warna" → tujuh kelompok, juga campuran satu penghubung dan English), dengan pengaman anti salah-pecah yang sama. Aturan tetap berlabel bukan AI. Di v5.37.0: enam kebutuhan sekaligus di Beranda kini dipisah per kelompok ("jualan tiktok lagu ultah caption ig logo toko email kantor artikel blog" → enam kelompok, juga campuran satu penghubung dan English), dengan pengaman anti salah-pecah yang sama; hitungan per studio di Riwayat kini akurat untuk seluruh riwayat, bukan hanya 1.000 terbaru — saringan studio dan pencarian dikerjakan atas semua riwayat, tombol Hapus semua yang cocok menghapus semua yang cocok saringan/pencarian (jumlah konfirmasi = jumlah sebenarnya), dan bila yang cocok melebihi yang tampil aplikasi mengatakannya apa adanya. Aturan tetap berlabel bukan AI. Di v5.36.0: proyek kini bisa diunduh langsung dari daftar Proyek Saya tanpa membuka proyeknya dulu — tombol Unduh di tiap baris membuka pilihan format yang sama dengan ekspor di panel editor (.md/.txt/.json/.docx/.pdf, id/en); panel kalimat bebas "mau unduh proyekku jadi pdf" / "download my project as pdf" mengarahkan ke tombol Unduh itu dan membuka pilihan formatnya (panel tetap tidak mengunduh sendiri). Aturan tetap berlabel bukan AI. Di v5.35.0: Riwayat kini bisa disaring per studio (Semua + Creator, Clipper, Affiliate, Musik, Desain, Writing, lengkap dengan jumlahnya; entri lama yang studionya tidak tercatat dan tool-nya tidak dikenal lagi masuk kelompok "Studio tidak tercatat", tidak ditebak) dan dihapus terpilih/semua sekaligus dengan konfirmasi berbahasa awam yang menyebut jumlahnya dan bahwa hapus tidak bisa dibatalkan (id/en); panel kalimat bebas Riwayat diperbarui ("riwayat musik aja" langsung memasang saringan Musik, "riwayatku mau dibersihin" / "hapus semua riwayat" mengarahkan ke tombol hapus yang nyata — panel tetap hanya mengarahkan, tidak menghapus sendiri). Lima kebutuhan sekaligus di Beranda kini dipisah per kelompok ("jualan tiktok lagu ultah caption ig logo toko email kantor" → lima kelompok, juga campuran satu penghubung dan English), dengan pengaman anti salah-pecah yang sama. Aturan tetap berlabel bukan AI. Di v5.34.0: tool paham bahasa pengguna (tahap kedelapan) — panel kalimat bebas kini juga ada di Proyek Saya, Riwayat, dan Workflow Otomatis: tulis keinginanmu apa adanya ("proyek lamaku mana ya", "mau unduh proyekku jadi pdf", "hasil kemarin mana ya", "hapus riwayat lama", "mau alurku jalan otomatis tiap hari", "lihat antrean terjadwal", juga English) lalu aplikasi menyarankan bagian/aksi nyata di halaman itu dan klik saran menggeser, menyorot, dan memfokuskannya; kalimat yang belum terbaca diberi contoh yang bisa diklik, panel hanya mengarahkan dan tidak menjalankan aksi sendiri. Aturan tetap berlabel bukan AI. Di v5.33.0: audit final tuntas — Ollama + model nyata dan hapus latar U2Net teruji ujung-ke-ujung, 92/92 halaman tool dan 56/56 operasi konversi Media Lab disapu otomatis, sisa teks Indonesia di mode English dibersihkan, bug proxy Ollama lokal diperbaiki (laporan docs/AUDIT_TOOLS.md). Di v5.32.0: tool paham bahasa pengguna (tahap ketujuh) — panel kalimat bebas kini ada di halaman Video Pendek: tulis keinginanmu apa adanya ("mau bikin seri tiktok tiap hari", "captionnya pengen di atas", "musik latar yg santai", "cadangin data seriku", "episode kemarin udah kuposting", juga English) lalu aplikasi menyarankan bagian halaman yang benar dan klik saran menggeser, menyorot, dan memfokuskannya; kalimat yang belum terbaca diberi contoh yang bisa diklik. Aturan tetap berlabel bukan AI. Di v5.31.0: tool paham bahasa pengguna (tahap keenam) — bagian Media Lab tersisa kini disarankan dari kalimat bebas dan difokuskan saat diklik (id/en): antrean banyak file ("file banyak mau diproses sekaligus"), periksa hasil sebelum posting ("cek vidio sebelum posting dong"), PiP ("vidio kecil di pojok"), ekstrak frame, sebelum/sesudah, audiogram ("podcast jadi vidio"), label pembicara ("siapa yang ngomong di rekaman ini"), geser waktu subtitle ("subtitle telat"), potong per 60 detik, musik latar campur/ganti, cek info file; empat kebutuhan dalam satu kalimat dipisah per kelompok di Beranda bila penandanya jelas ("jualan tiktok lagu ultah caption ig logo toko" → empat kelompok), dengan pengaman agar kalimat satu kebutuhan tidak salah pecah. Aturan tetap berlabel bukan AI. Di v5.30.0: tool paham bahasa pengguna (tahap kelima) — saran Media Lab dari kalimat bebas kini mencakup panel khusus lain: PDF Assistant ("pdf ku mau diringkas"), OCR ("screenshot ini tulisannya mau diambil jadi teks"), meme, slideshow/kolase, kartu kutipan, gabung video, potong segmen, auto-clipper, smart crop wajah, generator musik, bakar caption, dan BPM — klik saran membuka dan menyorot panel/bagian yang benar (id/en); tiga kebutuhan dalam satu kalimat dipisah per kelompok di Beranda bila penandanya jelas ("jualan tiktok lagu ultah caption ig" → tiga kelompok, juga campuran satu penghubung), dengan pengaman agar kalimat satu kebutuhan tidak salah pecah. Aturan tetap berlabel bukan AI. Di v5.29.0: tool paham bahasa pengguna (tahap keempat) — dua kebutuhan tanpa kata penghubung kini dipisah per kelompok di Beranda ("jualan tiktok lagu ultah" → kelompok jualan + kelompok lagu ultah; "bikin caption jualan bikin lagu ultah"; English "sell on tiktok birthday song"), dengan pengaman agar kalimat satu kebutuhan tidak salah pecah ("jualan di tiktok buat ultah pacar" tetap satu kelompok); saran operasi Media Lab dari kalimat bebas kini mencakup panel khusus transkripsi ("rekaman rapatku mau jadi tulisan"), hapus latar ("foto produkku latarnya mau dihilangin"), dan watermark teks ("kasih tanda air di videoku") — klik saran membuka dan menyorot panel yang benar. Di v5.28.0: tool paham bahasa pengguna (tahap ketiga) — kalimat berisi dua kebutuhan di Beranda kini dipisah per kebutuhan dengan label potongan kalimat pengguna ("mau jualan di tiktok sekalian bikin lagu ultah" memberi kelompok jualan dan kelompok lagu, id/en), dan Media Lab menyarankan operasi dari kalimat bebas ("vidio ku kegedean mau dikecilin" → kompres video, "suara rekamanku berisik banget" → kurangi noise, "foto ini mau dibikin tegak buat story" → vertikal/story) yang bisa diklik untuk langsung memilih operasinya; aturan tetap berlabel bukan AI, kamus sinonim pencarian diperluas dengan kata sehari-hari file/media. Di v5.27.0: tool paham bahasa pengguna (tahap kedua) — di Beranda, pengguna menulis kebutuhannya apa adanya ("aku mau jualan di tiktok", "pengen bikin lagu buat ultah pacar", "vidio panjangku mau dipotong jadi klip", juga English) lalu aplikasi menyarankan tool yang relevan beserta alasan bahasa awam yang bisa diklik, dari aturan tetap berlabel bukan AI; kalimat yang belum terbaca diberi contoh yang bisa diklik, bukan jalan buntu. Tool lokal menafsirkan masukan lebih dalam: akor paham solmisasi Indonesia dan variasi nama kunci ("la minor", "a minor", "Am", "fis minor") plus suasana santai ("galau" mendahulukan progresi melankolis), palet paham nama warna dan suasana ("biru pastel", "hangat dan ceria"), hashtag mengabaikan kata pengisi santai, ikon dan ringkasan paham kata sehari-hari — semuanya menyatakan "Saya pahami maksudmu: ..." dan tetap berlabel aturan tetap bukan AI. Kamus sinonim pencarian diperluas ("rangkumin artikel", "lagu ultah", "jualan olshop", "terjemahin"). Di v5.26.0: tool paham bahasa pengguna (tahap pertama) — Skill Engine diajari menafsirkan brief santai, singkatan, salah ketik, dan campuran Indonesia-Inggris tanpa menolak tulisan tidak baku dan tanpa mengarang fakta; pencarian tool dan operasi Media Lab memahami kata awam ("bikin vidio pendek", "hilangin background", "caption ig", "hasteg"); tombol "Bantu periksa tulisanku" di halaman tool mengenali kelengkapan brief dengan aturan tetap berlabel bukan AI. Prinsip dan contoh yang diuji di docs/BAHASA_PENGGUNA.md. Di v5.25.0: pengingat cadangan seri di halaman Video Pendek — bila preset, catatan episode, atau tanda posting berubah sejak cadangan satu file terakhir diunduh (atau belum pernah dicadangkan), halaman mengingatkan dengan bahasa awam id/en lengkap dengan tombol unduh langsung; pengingat hanya tampil di halaman itu, bukan notifikasi di luar aplikasi, dan diam saja bila belum ada data seri. Di v5.24.0: mode English dituntaskan untuk seluruh halaman utama dan deskripsi 92/92 tools. Baru di v5.23.0: audit menyeluruh atas perintah Sky — 92 tools diuji satu per satu (61 model AI jujur tanpa model, 7 lokal hasil nyata berlabel bukan AI id/en, 24 media kini mengarahkan ke Media Lab alih-alih mengarang timestamp), 87 operasi Media Lab (klaim lama; angka terverifikasi kini 56 operasi konversi, kemampuan khusus belum diinventarisasi satu per satu) dan 92 halaman tool diuji, 22 bug ditemukan dan diperbaiki (akun aktif mematikan sebagian Media Lab, mode web salah alamat, gambar rusak error 500, video tanpa suara, halaman tool meluber di HP, pesan "Failed to fetch", akor minor salah, dan lainnya), suite uji audit permanen di `backend/tests/test_audit_tools.py`, laporan lengkap `docs/AUDIT_TOOLS.md`. Di v5.22.0: cadangan satu file untuk seluruh data seri Video Pendek — semua preset, resep yang sedang tampil, dan catatan episode (judul, seri, tanda posting, teks posting) diunduh sebagai satu file dan diimpor kembali sekaligus di perangkat/browser lain; gambar, suara rekaman, dan file video tidak ikut cadangan (dinyatakan di UI dan di dalam file), preset yang namanya bentrok diberi penanda "(impor)" tanpa menimpa, dan file yang salah ditolak tanpa mengubah apa pun. Di v5.21.0: file ringkasan seri Video Pendek yang sudah diunduh bisa diimpor kembali untuk memulihkan catatan episode dan tanda posting setelah data browser dibersihkan — yang pulih hanya catatan teksnya, bukan file videonya; file format lama tetap bisa diimpor, file yang salah ditolak tanpa mengubah apa pun, dan episode yang sudah ada tidak diduplikasi. Di v5.20.0: riwayat render Video Pendek bisa disaring per seri/preset (termasuk kelompok tanpa preset), ringkasan seri mengikuti saringan itu, dan ringkasan seri bisa diunduh sebagai file teks siap simpan supaya catatan serimu tidak hilang saat data browser dibersihkan. Di v5.19.0: aplikasi kini hanya memakai Bahasa Indonesia dan English — 15 bahasa lain dihapus dari antarmuka, label Media Lab, bahasa output AI, dan pilihan transkripsi; pilihan bahasa lama yang tersimpan otomatis kembali ke Bahasa Indonesia. Di v5.18.0: ringkasan seri satu layar di halaman Video Pendek — berapa episode sudah diposting, berapa yang belum, episode berikutnya nomor berapa, dan pengingat jadwal preset aktif, dihitung dari riwayat render + tanda postingmu sendiri di browser ini (batasnya dinyatakan apa adanya). Di v5.17.0: teks posting tiap episode (judul final + caption) ikut tersimpan bersama riwayat render Video Pendek — tombol "Salin Caption + Judul" tersedia juga dari riwayat untuk episode lama — plus penanda "sudah diposting" per episode yang ditandai pengguna sendiri dan tersimpan di browser (catatan pengguna, bukan deteksi otomatis; tanpa unggah otomatis). Di v5.16.0: daftar periksa "Siap Posting" per episode di halaman Video Pendek setelah render (judul final termasuk nomor episode, caption tiap adegan, status Periksa Hasil yang belum dilakukan ditandai apa adanya, pengingat jadwal episode berikutnya) plus tombol "Salin Caption + Judul" siap tempel ke aplikasi posting — tanpa unggahan otomatis, dan teks ditampilkan untuk salin manual bila browser menolak clipboard. Di v5.15.0: preset seri Video Pendek bisa diunduh sebagai file kecil tersendiri (tanpa naskah/gambar/suara) dan diimpor di perangkat lain dengan pemeriksaan isi — nama yang bentrok diberi penanda, tidak menimpa diam-diam — plus pengingat jadwal seri yang tersimpan bersama preset dan tampil di halaman Video Pendek (catatan di aplikasi, bukan notifikasi). Di v5.14.0: tombol "Pakai Pengaturan Render Ini" di riwayat render memakai lagi ukuran video, caption, dan musik dari render terpilih. Di v5.13.0: preset seri bernama di halaman Video Pendek (ukuran video, musik latar, posisi/ukuran caption, pola judul, dan nomor episode berikutnya tersimpan dengan nama pilihanmu di browser ini dan ikut file resep JSON; gambar/suara rekamanmu tidak ikut preset) plus penanda nomor episode otomatis pada judul yang hanya aktif bila kamu menyalakannya dan naik sendiri setelah render berhasil. Di v5.12.0: tombol "Buat Video Berikutnya dengan Pengaturan Sama" di halaman Video Pendek (gambar, suara/musik, posisi/ukuran caption, ukuran video, dan judul dipertahankan; hanya naskah dan caption yang dikosongkan) plus panel "Hasil Render Terakhir" — sepuluh render terakhir tersimpan di browser perangkat ini dan bisa diunduh/diperiksa ulang tanpa render lagi. Di v5.11.0: setelah perbaikan satu klik, hasil perbaikan langsung diukur ulang dan ditampilkan perbandingan sebelum/sesudahnya bahasa awam (mis. suara sangat pelan -> wajar, lengkap dengan angka dB terukur), plus pratinjau penempatan caption di Langkah 1 Video Pendek yang berubah mengikuti pilihan posisi/ukuran sebelum render. Di v5.10.0: hasil Periksa Hasil
> kini bisa diperbaiki satu klik di halaman yang sama (suara terlalu
> pelan/nyaris pecah dirapikan volumenya ke level standar platform,
> hening panjang di awal/akhir dipotong ujungnya saja — aturan tetap,
> bukan AI, file asli tidak diubah), dan teks caption Video Pendek
> punya pilihan posisi (atas/tengah/bawah) + ukuran
> (kecil/sedang/besar) yang tersimpan di resep; resep lama tetap
> terbuka dengan tampilan yang sama seperti sebelumnya. Di v5.9.0: teks caption tiap adegan
> Video Pendek bisa diubah sebelum render (teks itulah yang tampil;
> dikosongkan berarti tanpa teks), dan hasil render bisa langsung
> diperiksa di halaman yang sama lewat tombol "Periksa Hasilnya"
> (durasi, ukuran, level suara, jeda hening, bagian hitam — aturan
> tetap, bukan AI). Resep lama tetap bisa dibuka. Di v5.8.0: hasil tool naskah bisa
> dikirim satu klik ke alur Video Pendek (tanpa salin-tempel), dan
> Video Pendek punya musik latar dari generator musik lokal (suasana,
> tempo, volume yang otomatis mengecil di bawah suara utama, pratinjau;
> aturan teori musik, dilabeli bukan AI). Di v5.7.0 (belajar dari proyek serupa,
> lihat [docs/BELAJAR_DARI_PROYEK_SERUPA.md](docs/BELAJAR_DARI_PROYEK_SERUPA.md)):
> alur terpandu **Video Pendek dari Naskah & Gambarmu** dengan daftar
> periksa sebelum render, panel **Kesiapan perangkatmu** per bagian,
> **Antrean Banyak File** di Media Lab, **Edit Gambar Cepat** langsung
> di browser tanpa mesin aplikasi, dan **Periksa Hasil Sebelum Posting**.
> Yang belum (AI stem, generasi gambar)
> ditandai jujur — tidak ada tombol palsu, tidak ada hasil AI karangan.
> Lihat [docs/PLANNING.md](docs/PLANNING.md),
> [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), dan
> [docs/PANDUAN_PENGGUNA.md](docs/PANDUAN_PENGGUNA.md), dan
> [docs/ROSTER.md](docs/ROSTER.md) (97 AI Skill per studio).

## Prinsip

- **Open-source first** — edisi lokal berarsitektur Rp0: tidak ada API berbayar atau
  langganan yang wajib. Edisi publik final kelak membiayai dirinya (kuota/paket),
  belum live.
- **Privasi sadar edisi** — edisi lokal local-first: model/media di perangkat Anda,
  data di SQLite lokal. Edisi publik kelak menyimpan data di server dan mengirim
  brief ke provider terpusat; teks aplikasi membedakan keduanya apa adanya.
- **Satu Skill khusus per tool** — instruksi, workflow, batasan, dan izin tersendiri
  (folder [`skills/`](skills/)), bukan satu prompt generik.
- **Skill deklaratif & aman** — skill berisi manifest YAML + instruksi Markdown, tanpa kode
  yang bisa dieksekusi; semua skill divalidasi sebelum berjalan.
- **Jujur soal batas** — jika model AI belum terpasang, aplikasi menampilkan prompt yang
  sudah dirender + panduan pemasangan, bukan hasil palsu. Utilitas rule-based dilabeli
  sebagai rule-based, bukan AI.

## Studio & tools

| Studio | Tools | Contoh |
| --- | ---: | --- |
| AI Creator Studio | 17 | Hook, Script, Caption, Content Calendar, SEO Optimizer |
| AI Clipper Studio | 15 | Auto Clipper, Viral Moment, Subtitle, Smart Crop, Vertical Converter |
| AI Affiliate Studio | 15 | Copywriting, Review jujur, CTA, Campaign Planner |
| AI Music Studio | 16 | Songwriter, Lyrics, Chord Assistant, Stem Separation |
| AI Design Studio | 18 | Logo SVG, Palet Warna, Thumbnail, Background Remover |
| Writing & Productivity | 16 | Summarizer, Translator, Mind Map, Task Planner |

Mode eksekusi tiap tool ditandai di UI: **Lokal tanpa model** (7 utilitas deterministik yang
langsung bekerja), **Model AI** (66 tools; Ollama/API sendiri di lokal, terpusat berkuota di fondasi publik), **Pipeline media** (24 tools;
Media Lab nyata untuk probe/konversi, transkripsi & subtitle Whisper, auto-clipper
berskor transparan, caption burn-in, smart crop wajah, hapus latar, OCR, BPM,
label pembicara, vokal/instrumental klasik, PDF Assistant, dan analisis
hening/adegan — semua diproses di perangkat Anda).

## Cara menjalankan (Mode A — lokal, direkomendasikan)

**Cara termudah:** klik dua kali `mulai.bat` (Windows) atau jalankan
`./mulai.sh` (macOS/Linux). Skrip menyiapkan semuanya sekali jalan lalu
membuka aplikasi di browser. Prasyarat tetap Python 3.11+ dan Node.js 20+;
skrip akan memberi tahu tautan unduh gratisnya bila belum terpasang.

### Cara manual

Prasyarat: Python 3.11+, Node.js 20+, dan (untuk fitur media) FFmpeg.
Ollama opsional tapi disarankan untuk tools berbasis model.

```bash
# 1) Backend (terminal pertama)
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --port 8000
# API docs interaktif: http://localhost:8000/docs

# 2) Frontend (terminal kedua)
cd frontend
npm install
npm run dev
# Buka http://localhost:5173

# 3) Opsional — fitur media AI lokal (Whisper, U2Net, OCR, OpenCV)
.venv/bin/pip install -r requirements-media.txt
# Model Whisper terunduh sekali saat pertama dipakai (default "base" ±145 MB),
# lalu berjalan offline. Ganti ukuran via ACE_WHISPER_MODEL=tiny|small|medium.

# 4) Model AI lokal (sekali pasang, gratis)
#    Pasang Ollama dari https://ollama.com, lalu:
ollama pull llama3.2:3b    # ringan, RAM ±4 GB
ollama pull llama3.1:8b    # kualitas lebih baik, RAM ±8 GB
```

Di Windows, ganti `.venv/bin/` dengan `.venv\Scripts\`.

### Docker (alternatif)

```bash
docker compose up --build
# Frontend: http://localhost:5173 · Backend: http://localhost:8000
```

Ollama tetap berjalan di host Anda; backend container mengaksesnya via
`host.docker.internal`. Di Linux, tambahkan `--add-host` bila perlu (lihat komentar di
`docker-compose.yml`).

### Mode B — web

Frontend adalah situs statis (`npm run build` → `frontend/dist`) yang bisa di-host gratis
di GitHub Pages / Cloudflare Pages / Vercel / Netlify. Hosting gratis umumnya **tidak**
menjalankan model AI berat, jadi backend + Ollama tetap di komputer/server Anda sendiri;
arahkan frontend dengan `VITE_API_URL=https://backend-anda.example` saat build.
Periksa batas & ketentuan free tier penyedia sebelum mengandalkan mereka.

## Konfigurasi

Semua via environment variable backend (lihat `backend/app/config.py`):

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `ACE_EDITION` | `local` | `local` = edisi privat di perangkat sendiri. `public` = fondasi layanan terpusat (belum siap deploy publik); konfigurasi tidak aman ditolak saat mulai |
| `ACE_DATA_DIR` | `./data` | SQLite, upload sementara |
| `ACE_ALLOW_LOCAL_REGISTRATION` | _(kosong)_ | Edisi lokal: registrasi tertutup setelah akun pertama (v5.62.0, live); isi `1` hanya bila memang membuka pendaftaran akun lokal baru |
| `ACE_SKILLS_DIR` | `./skills` | Folder skill |
| `OLLAMA_URL` | `http://localhost:11434` | Alamat Ollama lokal |
| `ACE_DEFAULT_MODEL` | _(model pertama)_ | Model Ollama default |
| `ACE_MAX_UPLOAD_MB` | `200` | Batas unggahan media |
| `ACE_CORS_ORIGINS` | `localhost:5173` | Origin frontend yang diizinkan. Mode publik wajib diisi eksplisit dengan origin HTTPS (HTTP hanya loopback untuk uji) |
| `ACE_SESSION_SECRET` / `ACE_OPERATOR_SECRET` | _(kosong)_ | Wajib mode publik, masing-masing min. 32 karakter dan harus berbeda; jangan pakai contoh |
| `ACE_OPERATOR_USERNAMES` | _(kosong)_ | Wajib mode publik: username operator yang hanya bisa didaftarkan dengan `ACE_OPERATOR_SECRET` |
| `ACE_PUBLIC_DAILY_AI_REQUESTS` / `ACE_PUBLIC_DAILY_AI_UNITS` / `ACE_PUBLIC_DAILY_BUDGET_UNITS` | `20` / `60000` / `300000` | Jatah AI harian per pengguna dan pemutus anggaran global (unit perkiraan, bukan janji gratis tanpa batas) |
| `ACE_PUBLIC_AI_MAX_INPUT_CHARS` / `ACE_PUBLIC_AI_MAX_OUTPUT_TOKENS` | `24000` / `2048` | Batas masukan/keluaran AI publik |
| `ACE_EXTERNAL_BASE_URL` / `ACE_EXTERNAL_MODEL` / `ACE_EXTERNAL_API_KEY` | _(kosong)_ | Provider OpenAI-compatible **opsional** untuk pengguna teknis; mengalahkan simpanan halaman Pengaturan. Di mode lokal pengguna biasa cukup pasang kunci (mis. Gemini) dari Pengaturan — tersimpan hanya di folder data mesin lokal, tidak ikut cadangan, tidak pernah ditampilkan lagi. Di mode publik ketiganya wajib dari environment/secret server operator dan tidak bisa diubah pengguna |

## Struktur proyek

```
├── frontend/          React + TypeScript + Vite (CSS design system, dark/light)
├── backend/           FastAPI + Pydantic + SQLite (stdlib)
│   └── app/           main · skills (Skill Engine) · providers (Ollama) ·
│                      local_tools (utilitas deterministik) · media (FFmpeg/Pillow) · db
├── skills/            97 skill deklaratif (skill.yaml + SKILL.md per tool)
├── shared/tools.json  Katalog tools — satu sumber kebenaran frontend & backend
├── scripts/           generate_catalog.py — regenerasi katalog + skill
├── docs/              PLANNING · ARCHITECTURE · SECURITY
└── .github/           CI, template issue/PR
```

Menambah tool baru: tambahkan entri di `scripts/generate_catalog.py`, jalankan
`python3 scripts/generate_catalog.py`, lalu sesuaikan `SKILL.md` yang dihasilkan.

## Pengujian

```bash
cd backend && .venv/bin/pip install -r requirements-dev.txt && .venv/bin/python -m pytest
cd frontend && npm run build
```

## Keamanan & privasi

Lihat [docs/SECURITY.md](docs/SECURITY.md). Ringkasnya: skill tidak bisa menjalankan kode,
input pengguna dipagari sebagai data (anti prompt-injection), unggahan divalidasi tipe &
ukuran, API key tidak pernah dikembalikan ke frontend. Autentikasi multi-pengguna
opsional sudah ada dan keamanan lokal bersama diperketat di v5.62.0 (live), tetapi itu
bukan sertifikasi: jangan ekspos backend lokal ke internet publik; layanan publik
tinggal pakai belum live.

## Lisensi

Kode proyek ini berlisensi [MIT](LICENSE). Dependency, model AI, dan aset pihak ketiga
mengikuti lisensi masing-masing — periksa lisensi model (mis. Llama, Qwen) sebelum
penggunaan komersial. Kontribusi disambut: lihat [CONTRIBUTING.md](CONTRIBUTING.md).
