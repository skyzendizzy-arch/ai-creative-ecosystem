# Proposal: Tanya Dokumenku paham sinonim & kata awam id/en

> Dasar persetujuan: Sky memilih "Unggah v5.47.0 sekarang, lalu
> lanjut penyempurnaan berikutnya" (2026-12-20 10:07 WIB) —
> mandat prioritas rutin yang diserahkan ke Muse. Ini
> penyempurnaan satu panel yang tidak mengubah perilaku inti
> (gerbang kejujuran, sumber selalu tampil, dokumen tidak
> disimpan tetap sama), jadi delta singkat ini dicatat jujur
> sebagai catatan keputusan, bukan gerbang persetujuan baru.

## Kenapa

Batas jujur v5.47.0 yang paling terasa: pencarian potongan
mengenali kata persis, bukan makna — pengguna yang bertanya
"berapa duitnya?" atau "what is the price?" pada dokumen
berkata "seharga" dinyatakan tidak ditemukan, padahal jawabannya
ada. Itu bertabrakan dengan arah inti Sky: tool memahami bahasa
penggunanya (santai, singkatan, campuran Indonesia-Inggris),
bukan sebaliknya.

## Apa yang berubah

- Pencarian potongan Tanya Dokumenku memperluas kata pertanyaan
  dengan kelompok sinonim/kata awam/singkatan id/en dua arah
  (duit↔harga↔price, tgl↔tanggal↔date, tempat↔alamat↔address,
  dst.), aturan tetap berlabel bukan AI, tanpa dependency baru.
- Kata persis tetap berbobot lebih tinggi daripada sinonim;
  gerbang kejujuran (cakupan konsep pertanyaan) tidak dilonggarkan.
- Sumber menampilkan kata dokumen yang cocok, supaya pengguna
  melihat kenapa potongan itu dipilih.
- Teks batas jujur di UI diperbarui: mengenali kata + sinonim
  umum id/en, tetap bukan makna.
- Spec tersentuh: `openspec/specs/tanya-dokumenku/`.

## Yang sengaja tidak dikerjakan

- Database vektor/embedding/model makna (berat, di luar Rp0
  ringan) dan tanya banyak dokumen sekaligus (increment lain).
- Item yang dilewati Sky tidak disentuh.

## Risiko dan batas jujur

- Sinonim bisa mencocokkan potongan yang sebenarnya tidak
  menjawab; dimitigasi bobot sinonim lebih rendah + gerbang
  cakupan yang sama + sumber selalu tampil untuk diperiksa.
- Kamus terbatas: kata di luar kamus tetap harus mirip isi
  dokumen; dinyatakan di UI.
