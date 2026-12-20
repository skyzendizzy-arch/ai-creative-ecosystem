# Design: Aplikasi final tinggal pakai

> Keputusan teknis usulan. Belum diterapkan dan belum memilih vendor.
> Pemilihan vendor, akun, domain, dan pagu biaya membutuhkan
> persetujuan Sky.

## Keputusan utama

1. **PWA dulu, bukan APK.** Satu alamat untuk HP dan komputer,
   dapat dipasang ke layar utama, dan pembaruan tidak menunggu toko
   aplikasi.
2. **Tiga edisi yang jujur.** Publik Tinggal Pakai untuk kemudahan,
   Lokal Privat untuk privasi/offline sebagian, dan Self-host untuk
   operator lain. Kemampuan tiap edisi boleh berbeda asalkan
   dinyatakan sebelum pengguna memulai.
3. **Browser dulu.** Katalog, pencarian kebutuhan, tema, Konteksku
   lokal, 7 tool aturan tetap, edit gambar ringan, subtitle, QR, dan
   pencarian potongan dokumen ditargetkan berjalan di browser.
4. **API modular multi-pengguna.** FastAPI yang ada berevolusi, bukan
   dibuka apa adanya. Mode publik memakai PostgreSQL, kepemilikan data
   per pengguna, migrasi berversi, dan otorisasi per tindakan.
5. **Worker terpisah.** FFmpeg, Whisper, rembg, OCR, OpenCV, render,
   dan batch berjalan melalui antrean tahan restart dengan sandbox
   serta batas sumber daya.
6. **AI gateway terpusat.** Semua panggilan model publik melewati satu
   pintu untuk pilihan model, batas token, kuota/kredit, pencatatan
   biaya, timeout, dan pemutus anggaran.
7. **Object storage untuk file.** Unggahan dan hasil tidak disimpan di
   disk API; tautan berumur pendek, masa simpan otomatis, dan kuota
   penyimpanan diterapkan.
8. **Identitas ramah awam.** Tamu terbatas untuk mencoba, email magic
   link untuk akun, passkey sebagai pilihan, sesi cookie aman, dan
   admin operator terpisah dengan MFA/passkey.

## Pembagian kemampuan

Hitungan katalog dari `shared/tools.json` berdasarkan
`execution_mode`: 97 tool = 66 `llm`, 7 `local`, 24 `media`.

| Kelas | Kemampuan |
| --- | --- |
| Browser | UI/PWA, katalog, pencarian/saran awam, tema, favorit, Konteksku lokal, 7 tool lokal, edit gambar ringan, geser subtitle, QR, ekspor teks, pencarian potongan dokumen |
| Server ringan | akun, proyek, riwayat, workflow/jadwal metadata, kuota, prompt skill, ekspor dokumen kecil, metadata file, notifikasi status |
| Worker | FFmpeg, Video Pendek, transkripsi, hapus latar, OCR, smart crop/face tracking, label pembicara, batch media |
| AI terpusat | 66 tool LLM, chat AI, langkah workflow LLM, jawaban dokumen hanya dengan keputusan privasi eksplisit |

Media Lab disebut 87 operasi: 56 konversi yang terverifikasi dari
40 `media.OPERATIONS` + 16 `media.IMAGE_OPS`, ditambah kemampuan
khusus/panel. Kemampuan khusus harus diinventarisasi satu per satu
sebelum diberi label siap publik.

## Data dan keamanan

- Semua data milik pengguna mempunyai `owner_id`; query server selalu
  menyaring pemilik dan tidak percaya ID dari klien.
- Skill bawaan adalah data sistem. Perubahan skill pengguna, bila
  kelak ada, adalah salinan milik pengguna.
- Backup/restore seluruh database hanya untuk operator, bukan
  pengguna biasa. Pengguna mendapat ekspor dan hapus data miliknya.
- Kunci penyedia berada di secret manager server, tidak di frontend,
  database biasa, log, riwayat, ekspor, atau backup pengguna.
- Unggahan divalidasi menurut isi, codec, durasi, resolusi, jumlah
  file, dan ukuran; worker berjalan dengan batas CPU/memori/waktu.
- Log tidak memuat isi pribadi secara bawaan. Audit admin, metrik,
  alert, dashboard biaya/antrean, backup terenkripsi, dan latihan
  restore wajib sebelum publik umum.

## Biaya dan kuota

Biaya dihitung dari infrastruktur tetap + token AI + menit worker +
storage/bandwidth + email/domain/pemantauan + pembayaran/pajak/
dukungan. Pengguna melihat kredit/jatah sederhana; operator melihat
biaya uang.

- Uji Rp0 hanya untuk browser dan kelompok sangat terbatas dalam
  free tier yang syaratnya mengizinkan.
- MVP publik memakai biaya operasional kecil dengan pagu keras.
- Freemium hanya setelah biaya satuan dan nilai produk terbukti.
- Kunci API gratis pribadi tidak dipakai untuk publik karena kuota,
  syarat, atribusi penyalahgunaan, privasi, dan risiko penutupan akun.

## Alternatif yang ditolak

- **Backend lokal dibuka ke internet:** tidak aman dan data belum
  terisolasi.
- **HP bergantung komputer pengguna:** tidak memenuhi arahan Sky.
- **Semua di browser:** media berat dan model umum tidak realistis di
  HP awam.
- **Semua di server:** biaya dan risiko privasi lebih besar daripada
  perlu.
- **APK dulu:** menambah distribusi dan pemeliharaan sebelum kebutuhan
  native terbukti.
- **Gratis tanpa batas:** tidak jujur secara biaya dan mudah
  disalahgunakan.
