# Desain

- Backend menyimpan profil produk, paket, dan kejadian validasi dengan
  `owner_id`; edisi publik menyaring pemilik dari sesi, edisi lokal
  mempertahankan perilaku satu mesin.
- Hook dan paket memakai jalur model yang sudah ada: Ollama/provider
  pilihan pengguna di lokal, AI gateway berkuota di publik.
- Model wajib mengembalikan JSON terstruktur. Hook harus tepat tiga
  dan berbeda. Output tidak valid tidak diganti karangan.
- Tanpa model, UI menampilkan prompt siap salin dan kerangka manual.
- Pemeriksaan klaim deterministik berlabel bukan AI. Ia menandai
  harga, angka, stok, diskon, spesifikasi, dan manfaat yang tidak
  tertelusur ke fakta/pengalaman/harga pengguna.
- Pengukuran hanya atas persetujuan eksplisit dan hanya menyimpan
  jenis kejadian/durasi; tidak ada telemetri eksternal.

- UI memakai satu fokus dan satu aksi utama per layar:
  Produk → Hook → Paket siap posting. Navigasi global disembunyikan
  selama alur, contoh hasil terlihat sejak awal, detail opsional
  progressive disclosure, hook berupa kartu radio tanpa input
  duplikat, dan hasil berupa pratinjau siap posting dengan sunting
  kontekstual.
