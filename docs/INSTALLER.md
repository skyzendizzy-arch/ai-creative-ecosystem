# Installer Desktop

Selain peluncur satu klik (`mulai.bat` / `mulai.sh`), proyek ini bisa
dibungkus menjadi aplikasi desktop satu folder dengan PyInstaller:
backend + frontend terbangun + katalog + 92 skill dalam satu binary.
Data pengguna disimpan di `~/.ai-creative-ecosystem/data`.
Ollama dan FFmpeg tetap opsional dan dideteksi saat runtime.

## Cara mendapatkan binary

1. **GitHub Release (disarankan)** — workflow `.github/workflows/release.yml`
   membangun binary Windows/macOS/Linux secara gratis di runner GitHub
   setiap tag versi `v*` dan melampirkannya ke Release.
2. **Build sendiri**
   - Windows: klik dua kali `packaging/build-installer.bat`
     → folder `dist/AI-Creative-Ecosystem/` (zip untuk dibagikan)
   - macOS/Linux: `./packaging/build-installer.sh`
     → folder `dist/AI-Creative-Ecosystem/`

## Catatan jujur

- Binary belum ditandatangani (code signing berbayar), jadi Windows
  SmartScreen/macOS Gatekeeper mungkin menampilkan peringatan
  "aplikasi tidak dikenal" — pengguna memilih "Run anyway"/"Open".
- Fitur media opsional (transkripsi Whisper, hapus latar, OCR) tidak
  termasuk dalam binary inti agar ukuran tetap wajar; gunakan instalasi
  sumber + `requirements-media.txt` untuk fitur tersebut.
- Binary harus dibangun di OS target masing-masing (tidak bisa membuat
  .exe dari Linux); karena itu workflow CI membangun di tiga OS.
