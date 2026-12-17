## Ringkasan

Jelaskan perubahan ini: apa yang diubah dan mengapa.

## Jenis Perubahan

- [ ] Fitur baru
- [ ] Perbaikan bug
- [ ] Skill baru / perbaikan skill
- [ ] Dokumentasi
- [ ] Refaktor (tanpa perubahan perilaku)
- [ ] Pengujian / CI
- [ ] Lainnya: …

## Phase dan Modul Terkait

- Phase roadmap (lihat `docs/PLANNING.md`): …
- Modul / studio / skill yang terdampak: …

## Cara Menguji

Langkah konkret untuk memverifikasi perubahan ini:

1. …
2. …

Hasil pengujian lokal:

- [ ] Backend: `python -m pytest` lolos
- [ ] Frontend: `npm run build` lolos
- [ ] Skill (bila relevan) lolos validasi registry

## Daftar Periksa Prinsip Proyek

- [ ] Tidak ada dependensi inti berbayar dan tidak ada API berbayar yang
      menjadi wajib.
- [ ] Tidak ada konten pengguna yang dikirim ke layanan eksternal secara
      bawaan (local-first & privacy-first terjaga).
- [ ] Tidak ada tombol simulasi atau hasil palsu; fitur belum selesai
      ditandai belum tersedia beserta phase-nya.
- [ ] Utilitas deterministik dilabeli rule-based, bukan AI.
- [ ] Tidak ada benchmark, batas free tier, atau klaim lisensi yang
      dikarang; tidak ada janji gratis tanpa batas.
- [ ] Dependensi/model/aset baru (bila ada) sudah diperiksa lisensinya dan
      disebutkan di bawah.
- [ ] Skill (bila ada) bersifat deklaratif, permission seminimal mungkin,
      dan instruksinya khusus untuk tool tersebut.
- [ ] Dokumentasi modul terkait diperbarui pada PR ini.
- [ ] `CHANGELOG.md` diperbarui bila perubahan ini penting bagi pengguna.
- [ ] Tidak ada rahasia (API key/token) atau data pribadi dalam perubahan
      ini.

## Dependensi / Lisensi Baru

Sebutkan dependensi, model, atau aset baru beserta lisensinya dan alasan
pemilihannya. Tulis "Tidak ada" bila tidak ada.

## Dampak Keamanan

Jelaskan dampak perubahan ini terhadap keamanan/privasi, terutama bila
menyentuh validasi skill, permission, penanganan berkas, atau provider.
Tulis "Tidak ada" bila tidak ada. Kerentanan yang ditemukan dilaporkan
secara privat sesuai `docs/SECURITY.md`, bukan di PR publik.

## Tangkapan Layar (bila perubahan UI)

Lampirkan tangkapan layar sebelum/sesudah, termasuk dark dan light mode
bila relevan.
