# OpenSpec Versi Ringan — Cara Pakai

Dokumen internal pengembang (Bahasa Indonesia sederhana; teks
antarmuka aplikasi tetap id/en). Pola ini diadaptasi dari OpenSpec
(Fission-AI, lisensi MIT) dengan tulisan sendiri — tidak ada kode
atau teks yang disalin, dan CLI OpenSpec **tidak** dipasang.
Catatan belajarnya ada di
[`docs/BELAJAR_DARI_PROYEK_SERUPA.md`](../docs/BELAJAR_DARI_PROYEK_SERUPA.md)
bagian 10.

Tujuannya satu: perilaku aplikasi yang sudah nyata tertulis ringkas
di satu tempat, dan perubahan besar disepakati dulu sebelum kode
ditulis — supaya tidak ada fitur karangan dan batas jujur tidak
hilang di tengah jalan.

## Dua folder, dua peran

- `openspec/specs/<kemampuan>/spec.md` — **spec hidup**: perilaku
  aplikasi *saat ini*. Ditulis sebagai Requirement (sistem HARUS /
  TIDAK BOLEH …) + Scenario (WHEN … THEN …). Ini sumber kebenaran
  perilaku; kalau kode dan spec berbeda, salah satunya harus
  diperbaiki di rilis yang sama.
- `openspec/changes/<nama-perubahan>/` — **usulan perubahan** yang
  belum/tidak lagi berjalan: `proposal.md` (kenapa + apa yang
  berubah), `specs/<kemampuan>/spec.md` (delta: requirement yang
  ditambah/diubah/dihapus), `tasks.md` (daftar kerja + verifikasi),
  dan `design.md` bila perlu (keputusan teknis; opsional).

Spec hidup saat ini (v5.52.0): paham-bahasa-pengguna,
panel-kalimat-bebas, tool-ai-skill-model-lokal, media-lab,
video-pendek-seri, riwayat, workflow-terjadwal, belajar-dari-pola,
konteksku, tanya-dokumenku,
percakapan-beranda.

## Kapan delta wajib, kapan tidak

**Wajib** menulis `changes/<nama>/` dulu bila perubahan:

- besar atau berisiko: menyentuh banyak halaman, perilaku inti
  (mis. cara tool AI berjalan, data pengguna, jadwal), atau prinsip
  produk (kejujuran hasil, label bukan AI, Rp0/local-first);
- menambah kemampuan baru yang belum ada spec-nya;
- mengubah/menghapus perilaku yang sudah tertulis di spec hidup.

**Tidak wajib** (rilis mikro seperti biasa, cukup CHANGELOG):
perbaikan bug kecil, penambahan kata kamus sinonim, penyesuaian
teks, atau penyempurnaan satu panel yang tidak mengubah perilaku
inti. Bila ragu, tulis delta singkat — lima menit menulis lebih
murah daripada perilaku yang berubah diam-diam.

## Alur kerja perubahan besar

1. **Explore** — pelajari dulu: baca spec hidup terkait, kode, dan
   tes yang ada. Jangan mengarang perilaku.
2. **Propose** — salin `changes/_template/` menjadi
   `changes/<nama-perubahan>/`, isi proposal + delta spec + tasks.
   Delta memakai judul `## ADDED Requirements`,
   `## MODIFIED Requirements`, atau `## REMOVED Requirements`.
3. **Review / gerbang setuju Sky** — untuk perubahan besar, proposal
   ditunjukkan ke Sky dan kode **tidak** ditulis sebelum Sky setuju.
   Keputusan teknis/rutin tetap boleh jalan seperti biasa; yang
   digerbang adalah arah dan perilaku barunya.
4. **Apply** — kerjakan tasks satu per satu, centang yang selesai,
   jalankan build + tes yang relevan, dan sebutkan hasil verifikasi
   persis di laporan.
5. **Archive** — setelah rilis: gabungkan delta ke spec hidup
   (`specs/<kemampuan>/spec.md`), lalu pindahkan folder perubahan ke
   `changes/archive/<tanggal>-<nama-perubahan>/`. Spec hidup harus
   selalu menggambarkan perilaku terbaru; folder archive adalah
   riwayat keputusannya.

Contoh archive yang sudah ada:
`changes/archive/2026-12-20-belajar-dari-pola-contoh-retrospektif/`
— ditulis sesudah fiturnya rilis (v5.43.0), dilabeli jujur sebagai
contoh retrospektif, bukan proposal yang mendahului kode; dan
`changes/archive/2026-12-20-fabric-ringan/` — delta pertama yang
benar-benar mendahului kode (disetujui Sky 2026-12-20, rilis
v5.45.0); `2026-12-20-hyperframes-ringan/` (v5.46.0); dan
`2026-12-20-ai-engineering-hub-ringan/` (v5.47.0); dan
`2026-12-20-tanya-dokumenku-sinonim/` (v5.48.0, delta singkat
penyempurnaan satu panel atas mandat lanjut Sky); dan
`2026-12-20-tanya-dokumenku-simpan-browser/` (v5.49.0, delta
wajib karena mengubah requirement privasi "dokumen tidak
disimpan" menjadi simpan opt-in di browser, atas mandat berdiri
Sky; bawaan tetap tidak disimpan); dan
`2026-12-20-belajar-kendali-penuh/` (v5.50.0, delta singkat
mengubah perilaku matikan/lupakan saran Belajar dari caramu
menjadi bisa dinyalakan/ditampilkan lagi, atas mandat lanjut
Sky); dan `2026-12-20-pasang-api-gemini-pengaturan/` (v5.51.0,
delta wajib karena menyentuh kredensial + perilaku provider,
disetujui Sky sebelum kode: pasang kunci Gemini/layanan
kompatibel dari Pengaturan, kunci tidak bocor ke frontend/
cadangan, environment mengalahkan simpanan, tes koneksi nyata,
Tanya Dokumenku tetap lokal); dan
`2026-12-20-ui-chat-tema-pratinjau-media/` (v5.52.0 lokal,
disetujui Sky 2026-12-20 malam: UI premium, chat Beranda,
tema/foto sendiri, pratinjau hasil media).

## Aturan menulis spec

- Satu requirement = satu perilaku yang bisa diuji. Sebut bukti
  nyatanya (file kode, tes, atau dokumen) di kepala spec.
- Batas jujur adalah requirement juga: tulis apa yang sistem TIDAK
  BOLEH lakukan/diklaim (panel hanya mengarahkan, jadwal hanya saat
  mesin menyala, tanpa model tampil prompt + panduan, dst.).
- Jangan menulis perilaku yang belum ada seolah sudah berjalan.
  Rencana masa depan tempatnya di proposal, bukan spec hidup.
- Item yang dilewati Sky tetap dilewati; spec tidak boleh
  menghidupkannya kembali diam-diam.
