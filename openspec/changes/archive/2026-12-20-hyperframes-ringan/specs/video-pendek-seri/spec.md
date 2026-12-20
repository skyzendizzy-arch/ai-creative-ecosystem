# Delta Spec: video-pendek-seri

## ADDED Requirements

### Requirement: Gaya teks adegan bergerak, aturan tetap bukan AI
Pengguna HARUS bisa memilih gaya teks caption per video — Diam,
Muncul perlahan, Bergeser naik, atau Sorot kata per kata — dan
render lokal HARUS menerapkan gaya itu di setiap adegan. Gaya
adalah template/aturan tetap dan HARUS dilabeli bukan AI. Sistem
TIDAK BOLEH membutuhkan dependency baru berat (Chrome headless,
Node, layanan cloud) untuk gaya ini.

#### Scenario: Memilih Sorot kata per kata
- WHEN pengguna memilih gaya Sorot kata per kata lalu merender
- THEN tiap adegan menyorot kata secara berurutan selama adegan tampil, dan file hasil valid dengan dimensi/durasi sesuai pilihan

#### Scenario: Gaya tidak dikenal
- WHEN permintaan render membawa gaya teks di luar empat pilihan
- THEN render ditolak dengan pesan bahasa awam yang menyebut pilihan yang tersedia

### Requirement: Gaya tersimpan dan kompatibel mundur
Gaya teks HARUS ikut resep JSON, preset seri, dan pengaturan render
riwayat. Resep/preset lama tanpa gaya HARUS tetap terbuka sebagai
Diam, sama seperti tampilan aslinya.

#### Scenario: Membuka resep lama
- WHEN pengguna membuka resep dari sebelum gaya teks ada
- THEN resep terbuka normal dengan gaya Diam dan pengaturan lain tidak berubah
