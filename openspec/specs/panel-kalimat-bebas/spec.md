# Panel Kalimat Bebas

> Spec hidup perilaku saat ini (v5.45.0, ditulis v5.44.0). Bahasa
> Indonesia sederhana karena ini dokumen internal pengembang, bukan
> teks antarmuka (antarmuka tetap id/en).
> Tujuan: pengguna menceritakan kebutuhan apa adanya dan diarahkan ke tool/bagian halaman yang benar.
> Bukti: `frontend/src/awam.ts` (`suggestTools`, `suggestMediaOps`, `suggestPageSections`, `clarifyNeed`, `clarifyPanel`, `isHelpSeeking`), E2E panel Beranda/Media Lab/Video Pendek/Proyek Saya/Riwayat/Workflow.

## Requirements

### Requirement: Panel ada di halaman utama
Panel kalimat bebas HARUS tersedia di Beranda, Media Lab, Video
Pendek, Proyek Saya, Riwayat, dan Workflow Otomatis (id/en), dan
klik saran HARUS menggeser, menyorot, dan memfokuskan bagian yang benar.

#### Scenario: Kalimat jelas langsung disarankan
- WHEN pengguna menulis "vidio ku kegedean mau dikecilin" di Media Lab
- THEN saran kompres video tampil dan bisa diklik untuk memilih operasinya, tanpa pertanyaan penjelas

### Requirement: Kalimat samar ditanya, bukan jalan buntu
Kalimat yang maksudnya terbaca sebagian ("mau bikin konten",
"fileku mau diapakan ya") dan kalimat sangat samar yang hanya
meminta bantuan ("bantuin dong", "help me please") HARUS memunculkan
pertanyaan "Biar sarannya pas, kamu mau yang mana?" dengan pilihan
bisa diklik; klik pilihan menggabungkan kata pengguna apa adanya
(kotak kalimat ikut terisi, bisa diedit) lalu saran dicarikan.

#### Scenario: Minta bantuan saja
- WHEN pengguna menulis "bantuin dong" di Beranda
- THEN enam pilihan umum tampil; klik satu pilihan menghasilkan saran tool untuk gabungannya

#### Scenario: Tak terbaca sama sekali
- WHEN pengguna menulis "asdf qwer zxcv"
- THEN contoh kalimat yang bisa diklik tampil, bukan pertanyaan penjelas dan bukan jalan buntu

### Requirement: Panel hanya mengarahkan
Panel TIDAK BOLEH menjalankan aksi yang mengubah data sendiri
(menghapus, mengekspor, menjadwalkan). Pengecualian aman yang
dinyatakan: saran studio di Riwayat memasang saringannya, yang bisa
dibatalkan dengan tombol Semua.

#### Scenario: Minta hapus riwayat
- WHEN pengguna menulis "riwayatku mau dibersihin"
- THEN panel mengarahkan dan memfokuskan tombol hapus yang nyata; penghapusan tetap atas klik dan konfirmasi pengguna

### Requirement: Batas pertanyaan penjelas
Pertanyaan penjelas hanya menawarkan bentuk kebutuhan umum halaman
itu, dan gabungan kata apa adanya bisa tetap memuat kelompok
kebutuhan asal di samping kelompok pilihan; batas ini HARUS
dinyatakan, bukan disembunyikan.

### Requirement: Kata awam kategori tool baru dikenali
Panel Beranda dan pencarian HARUS mengenali kata awam tool
kategori extract/analyze/rate/improve/meta — "ambil intisari
artikel ini" → Ambil Wawasan, "cek klaim ini bener ga" → Bedah
Klaim, "nilai captionku" → Nilai Kontenku, "rapikan tulisanku" →
Perbaiki Tulisanku, "rapikan promptku" → Perbaiki Promptku —
dengan aturan tetap berlabel bukan AI; panel tetap hanya
mengarahkan.
