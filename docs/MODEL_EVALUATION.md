# Evaluasi Model — Keputusan Jujur per Fitur Berat

Dokumen ini mencatat kenapa fitur berat tertentu memakai pendekatan
klasik/ringan, dan syarat sebelum versi AI-nya boleh diklaim tersedia.
Prinsip: tidak ada tombol palsu; label UI harus sesuai metode nyata.

## Stem separation (vokal/instrumental)

| Opsi | Ukuran/beban | Lisensi | Keputusan |
| --- | --- | --- | --- |
| Mid/side stereo (FFmpeg) | 0 MB, instan | FFmpeg LGPL/GPL | **Dipakai sekarang**, dilabeli "klasik, bukan AI" |
| Demucs (Meta) | PyTorch ±800 MB–2 GB, model ±80–300 MB, CPU lambat | MIT | Opsional masa depan di `requirements-media.txt` terpisah; hanya untuk pengguna RAM ≥8 GB |
| Spleeter (Deezer) | TensorFlow besar, kurang terawat | MIT | Ditolak: beban + perawatan |
| UVR / MDX-Net ONNX | Model ±50–170 MB, ONNX Runtime | Bervariasi per model | Kandidat terbaik berikutnya: evaluasi lisensi tiap model sebelum bundel |

Syarat klaim "AI stem separation": model benar-benar berjalan lokal,
lisensi model jelas untuk distribusi, dan UI menyebut nama modelnya.

## Generasi gambar/audio

Belum tersedia dan tidak diklaim. Stable Diffusion/Flux lokal butuh
GPU atau CPU sangat lambat + model multi-GB; MusicGen serupa. Jalur
jujur saat ini: prompt generator + SVG/Canvas generatif deterministik.
Versi AI hanya masuk bila ada model kecil berlisensi jelas yang layak
di RAM 8 GB CPU.

## Diarization pembicara

Yang ada: estimasi pitch klasik (dilabeli estimasi). Neural diarization
(pyannote) butuh PyTorch + model gated di Hugging Face (perlu akun &
persetujuan lisensi) — bertentangan dengan prinsip Rp0 tanpa akun wajib.
Alternatif masa depan: embedding speaker ONNX kecil bila lisensinya bersih.

## Upscaler gambar

Yang ada: Lanczos klasik (dilabeli bukan AI). Real-ESRGAN ONNX
(±65 MB) adalah kandidat opsional berikutnya dengan pola yang sama
seperti U2Net/RapidOCR: unduh sekali, lalu offline.
