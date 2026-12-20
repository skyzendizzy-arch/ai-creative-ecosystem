# Percakapan Beranda, Tema, dan Pratinjau Hasil

> Spec hidup perilaku saat ini (v5.52.0 lokal). Bahasa Indonesia
> sederhana karena ini dokumen internal pengembang, bukan teks
> antarmuka (antarmuka tetap id/en).
> Tujuan: Beranda dimulai dari percakapan kebutuhan pengguna, tema
> bisa dipilih sendiri, dan hasil media bisa diperiksa di aplikasi.
> Bukti: `frontend/src/home-chat.tsx`,
> `frontend/src/theme-customizer.tsx`,
> `frontend/src/media-preview.tsx`, `POST /api/chat`.

## Requirements

### Requirement: Chat menjawab jujur sesuai model yang tersedia
Bila Ollama lokal atau provider eksternal yang sengaja dipasang
pengguna tersedia, chat HARUS menjawab lewat backend lokal dengan
konteks terbatas dan menyebut layanan/model yang menjawab. Bila
provider eksternal dipakai, UI HARUS menyatakan pesan dikirim ke
layanan internet itu. Bila tidak ada model, sistem TIDAK BOLEH
mengarang balasan AI; balasan aturan tetap berlabel bukan AI,
saran tool/pertanyaan penjelas, dan tombol nyata harus tetap ada.
Kunci API TIDAK BOLEH tampil atau dikirim ke frontend. Potongan
Tanya Dokumenku TIDAK BOLEH ikut chat umum ke provider eksternal.

#### Scenario: Tidak ada model
- WHEN pengguna mengirim kebutuhan dan tidak ada model siap
- THEN balasan berlabel aturan tetap bukan AI dan kartu tool yang
  relevan tetap bisa diklik

### Requirement: Riwayat chat dan tema hanya lokal di browser
Riwayat chat, pilihan tema, dan foto latar HARUS hanya disimpan di
browser pengguna. Foto HARUS diproses/diperkecil di browser, tidak
diunggah, dan tidak ikut cadangan data. UI HARUS menyatakan data
hilang bila data browser dibersihkan/ganti perangkat dan dapat
dilihat pemakai browser bersama. Pengguna HARUS bisa menghapus
percakapan, menghapus foto, dan kembali ke tema bawaan.

#### Scenario: Memasang foto latar
- WHEN pengguna memilih gambar yang valid
- THEN foto tampil sebagai latar dengan penutup/blur yang bisa
  diatur dan tetap ada setelah refresh browser yang sama

### Requirement: Hasil media bisa diperiksa di aplikasi
Hasil video/audio yang wajar HARUS ditampilkan dengan pemutar
controls tanpa autoplay; hasil foto HARUS ditampilkan sebagai
pratinjau besar yang bisa dibuka ukuran penuh. Tombol unduh dan
alur lama HARUS dipertahankan. Riwayat render Video Pendek HARUS
punya tombol Putar/Lihat dari blob tersimpan tanpa render ulang;
menutup pemutar membersihkan object URL. Format yang tidak bisa
diputar browser HARUS dijelaskan dengan bahasa awam dan unduhan
tetap tersedia.

#### Scenario: Memutar riwayat render
- WHEN pengguna mengklik Putar/Lihat pada Hasil Render Terakhir
- THEN pemutar video inline tampil dengan controls dan bisa ditutup
