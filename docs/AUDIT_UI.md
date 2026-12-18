# Audit UI — lantai kualitas

Terinspirasi Hallmark (Nutlope/hallmark, MIT; dipelajari 2026-12-18,
konten ditulis ulang oleh Muse, bukan salinan).

## Lantai (tidak boleh dilanggar)
- Kontras teks cukup di tema gelap & terang
- Fokus keyboard selalu terlihat (:focus-visible)
- Hormati prefers-reduced-motion
- Tidak mengarang fakta/angka di tampilan
- Tata letak HP tidak rusak; menu bisa ditutup (Escape)
- Tidak ada tombol mati / fitur palsu

## Refleks yang dihindari (ciri "AI slop")
- Label kapital ber-tracking di atas setiap judul
- Satu kata berwarna di judul besar sebagai satu-satunya aksen
- Halaman penuh bingkai kosong / hanya foto
- Formulir yang bilang terima kasih tanpa mengirim apa pun
- Pesan teknis membingungkan (mis. "jalankan uvicorn")

## Status audit 2026-12-18
- Fokus keyboard: ada. Reduced motion: ditambahkan v4.8.0.
- Pesan mesin: bahasa awam sejak v4.7.0.
- Berikutnya: periksa kontras muted di tema terang, lebar HP 360px.
