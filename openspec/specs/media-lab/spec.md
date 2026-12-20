# Media Lab

> Spec hidup perilaku saat ini (v5.43.0, ditulis v5.44.0). Bahasa
> Indonesia sederhana karena ini dokumen internal pengembang, bukan
> teks antarmuka (antarmuka tetap id/en).
> Tujuan: olahan file nyata secara lokal (FFmpeg dan kawan-kawan), tanpa file meninggalkan perangkat.
> Bukti: `backend/app/media.py`, `docs/AUDIT_TOOLS.md` (87 operasi: 56 konversi + 31 khusus), panel Media Lab di `frontend/src/App.tsx`.

## Requirements

### Requirement: Operasi menghasilkan file nyata atau gagal jujur
Tiap operasi HARUS menghasilkan file hasil nyata dari file pengguna,
atau gagal dengan pesan awam yang menyebut sebab dan langkah
berikutnya; sistem TIDAK BOLEH memberi file kosong/placeholder
seolah berhasil.

#### Scenario: Konversi file contoh
- WHEN pengguna menjalankan operasi konversi pada file yang valid
- THEN file hasil terunduh dan berisi hasil olahan sebenarnya

#### Scenario: Komponen opsional belum terpasang
- WHEN operasi butuh komponen opsional (mis. transkripsi/hapus latar) yang belum ada
- THEN panel menyatakan apa adanya komponen itu belum terpasang, bukan berpura-pura berjalan

### Requirement: Batas fitur khusus dinyatakan di tempatnya
Fitur aturan tetap HARUS menyatakan batasnya: usulan klip bukan
prediksi viral AI, generator musik adalah sintesis prosedural bukan
model AI, label pembicara adalah estimasi pitch bukan diarization
AI, watermark adalah teks nama/@username bukan gambar logo.

#### Scenario: Usulan klip otomatis
- WHEN pengguna meminta klip terbaik dari video panjang
- THEN usulan tampil dengan skor + alasan transparan dan label bukan prediksi viral

### Requirement: Antrean banyak file jujur soal umurnya
Antrean Banyak File HARUS memproses berurutan dengan status per file
(menunggu/proses/selesai/gagal), hasil selesai tetap bisa diunduh,
dan sisa bisa dibatalkan. Antrean hidup di halaman: bila halaman
ditutup, pekerjaan yang belum jalan TIDAK dilanjutkan, dan itu
dinyatakan apa adanya.

#### Scenario: Batalkan sisa antrean
- WHEN pengguna membatalkan antrean di tengah jalan
- THEN file yang sudah selesai tetap bisa diunduh dan sisanya berhenti

### Requirement: Hasil Media Lab ditampilkan di aplikasi
Hasil operasi utama Media Lab yang berupa video, audio, atau foto
HARUS ditampilkan di panel Hasil Media Terakhir di samping unduhan
alur lama: video/audio dengan pemutar controls tanpa autoplay,
foto sebagai pratinjau besar yang bisa dibuka ukuran penuh.
Antrean batch dan hasil perbaikan HARUS menyediakan pratinjau yang
sama. Format yang tidak bisa diputar browser dijelaskan apa
adanya dan file tetap bisa diunduh.
