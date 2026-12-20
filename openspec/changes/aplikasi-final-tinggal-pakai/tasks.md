# Tasks: Aplikasi final tinggal pakai

> Sky menyetujui mulai fondasi aplikasi publik pada 2026-12-21.
> Fondasi lokal v5.53.0 dan katalog publik jujur + 7 tool browser
> v5.54.0 sudah dikerjakan; layanan publik belum live dan Fase 1
> belum selesai seluruhnya.

## Fase 0 — Keputusan dan pagar pengaman

- [ ] Sky menyetujui/mengubah proposal, pagu biaya uji, pemilik akun
      layanan, cara masuk, retensi, privasi Tanya Dokumenku, dan pola
      peluncuran awal.
- [ ] Inventarisasi kesiapan 97 tool dan kemampuan Media Lab satu per
      satu: browser, server ringan, worker, AI terpusat, beta, tunda,
      atau hanya lokal.
  - [x] 97 tool terinventarisasi terprogram di
        `docs/KESIAPAN_PUBLIK.md`: 66 AI terpusat + 7 browser siap
        katalog publik, 24 media belum tersedia/worker beta.
  - [x] 56 operasi konversi Media Lab terhitung langsung dari kode;
        kemampuan khusus/panel lain belum diinventarisasi satu per
        satu dan tetap hanya lokal, tanpa label kesiapan tebakan.
- [ ] Tulis model ancaman, draf privasi/syarat layanan, rencana
      insiden, dan kriteria final terukur.

## Fase 1 — Fondasi layanan internal

- [x] Pisahkan konfigurasi mode lokal dan mode publik secara eksplisit
      (`ACE_EDITION=local|public`, default lokal, publik fail-closed).
- [x] Tambahkan kepemilikan data inti (`owner_id` proyek, riwayat,
      workflow, jadwal) dan migrasi kompatibel; data lama tanpa
      pemilik tidak terlihat pengguna publik.
- [ ] PostgreSQL, migrasi berversi produksi, dan object storage
      untuk mode publik.
- [x] Pendaftar pertama publik bukan admin; operator hanya dari
      konfigurasi server-side eksplisit.
- [ ] Auth publik ramah awam (email magic link), sesi cookie aman,
      pemulihan akun, dan hapus akun.
- [x] Batasi route inti menurut pemilik; matikan backup/restore
      global, ubah skill global, ubah provider, info mesin, media
      sinkron, dan Tanya Dokumenku di mode publik.
- [x] Buat kuota harian, buku besar pemakaian tanpa isi pribadi,
      AI gateway chat/tool/workflow, batas masukan/keluaran, dan
      pemutus anggaran global.
- [ ] Batas laju per akun/IP persisten dan anti-penyalahgunaan
      pendaftaran.
- [x] Pindahkan 7 tool lokal ke browser dengan fixture kesetaraan
      16 kasus dan label bukan AI; katalog/pencarian/saran/favorit/
      terakhir dipakai/workflow publik tidak menawarkan 24 tool media
      sebagai siap. Kemampuan ringan lain tetap pekerjaan terpisah.
- [ ] Tambahkan observability, audit admin, backup terjadwal, dan
      latihan restore.
- [x] Tes: isolasi pengguna A/B, admin tidak lahir dari pendaftar
      pertama, route global ditolak, kuota habis dan pemutus
      anggaran tidak memanggil provider, buku besar tanpa brief/kunci.
- [ ] Tes hapus data per pengguna dan restore layanan publik.

## Fase 2 — MVP publik terbatas

- [ ] PWA satu alamat dengan deep link, ikon final, pembaruan
      terkendali, halaman offline/status, dan pemeriksaan HP 360px.
- [ ] Beranda percakapan, pencarian kebutuhan, proyek, riwayat,
      ekspor, dan hapus data per akun.
- [ ] Buka tool AI teks bertahap setelah evaluasi kualitas, biaya,
      keamanan prompt, dan batas fakta/affiliate.
- [ ] Sediakan kemampuan browser/server ringan yang lulus uji dan
      nyatakan kuota sebelum pekerjaan mahal.
- [ ] Uji pengguna awam mencapai hasil pertama dari HP tanpa Ollama,
      zip, terminal, atau kunci API.

## Fase 3 — Worker media beta

- [ ] Unggahan langsung ke object storage dengan validasi isi dan
      batas ukuran/jumlah.
- [ ] Antrean tahan restart, progres, batal, retry terbatas, sandbox,
      batas sumber daya, dan penghapusan otomatis.
- [ ] Buka operasi media bernilai tinggi secara bertahap, lalu Video
      Pendek terbatas, transkripsi, OCR, hapus latar, dan smart crop
      setelah biaya/kualitas/lisensi terukur.
- [ ] Tes: tutup halaman, worker restart, file jahat/besar, kuota
      menit render, kegagalan tidak memotong kuota diam-diam.

## Fase 4 — Publik umum

- [ ] Uji beban, uji keamanan, peninjauan dependensi, latihan insiden,
      dan latihan pemulihan bencana.
- [ ] Operasionalkan privasi, syarat layanan, laporan penyalahgunaan,
      dukungan, halaman status, dan penghapusan data.
- [ ] Rilis bertahap, feature flag, rollback, migrasi aman, dan
      pemberitahuan pembaruan PWA.
- [ ] Putuskan freemium hanya setelah biaya satuan dan retensi
      pengguna diketahui.

## Penutup perubahan

- [x] Perbarui teks pengguna id/en dan label bukan AI untuk katalog
      publik/browser increment ini.
- [x] Build frontend bersih + tes backend/E2E relevan increment
      katalog publik/browser lolos.
- [ ] Gabungkan delta ke spec hidup, pindahkan folder ini ke
      `changes/archive/<tanggal>-aplikasi-final-tinggal-pakai/`.
- [x] CHANGELOG + versi diperbarui untuk v5.54.0 lokal; laporan
      menyebut verifikasi
      persis, biaya yang disetujui, dan batas jujurnya.
