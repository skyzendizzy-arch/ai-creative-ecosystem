# Kesiapan Publik Katalog — AI Creative Ecosystem

> Dokumen ini dihasilkan terprogram oleh `scripts/inventory_public_readiness.py` dari `shared/tools.json` dan `backend/app/media.py`. Jangan sunting hitungan/tabelnya manual; jalankan ulang script setelah katalog atau operasi media berubah.

## Ringkasan jujur

- Total katalog: **97 tool**.
- **66 tool AI terpusat**: siap di edisi publik lewat AI gateway dan kuota harian.
- **7 tool browser**: siap di edisi publik, berjalan langsung di browser dengan aturan tetap, bukan AI, tanpa API/model/kunci dan tanpa memotong jatah AI.
- **24 tool media**: belum tersedia di edisi publik. Tool ini tidak ditampilkan sebagai siap pakai dan tidak mempunyai tombol jalankan palsu; jalurnya tetap edisi lokal sampai worker media antrean lulus gerbang Fase 3.
- Total yang benar-benar siap ditawarkan di katalog publik saat ini: **73 dari 97 tool**.

## Media Lab

Kode media memuat **56 operasi konversi** yang dapat dihitung langsung (40 `OPERATIONS` + 16 `IMAGE_OPS`). Kemampuan khusus/panel lain yang selama ini disebut dalam total Media Lab **belum diinventarisasi satu per satu untuk kesiapan publik**, jadi tidak diberi label siap, beta, browser, server ringan, atau worker secara tebakan. Semuanya tetap hanya lokal di edisi publik sampai inventaris dan gerbang worker selesai.

## Inventaris 97 tool

| Tool | Studio | Mode katalog | Jalur publik | Kesiapan awal |
|---|---|---|---|---|
| AI Content Idea Generator (`creator-content-idea-generator`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Script Writer (`creator-script-writer`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Story Generator (`creator-story-generator`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Hook Generator (`creator-hook-generator`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Caption Generator (`creator-caption-generator`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Hashtag Generator (`creator-hashtag-generator`) | AI Creator Studio | `local` | Browser | Siap publik di browser, aturan tetap bukan AI |
| AI Content Planner (`creator-content-planner`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Social Media Post Generator (`creator-social-media-post-generator`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI SEO Content Optimizer (`creator-seo-content-optimizer`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI YouTube Description Generator (`creator-youtube-description-generator`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Content Repurposing (`creator-content-repurposing`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Content Calendar (`creator-content-calendar`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Video Script Generator (`creator-video-script-generator`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Blog Writer (`creator-blog-writer`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Article Rewriter (`creator-article-rewriter`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Content Analyzer (`creator-content-analyzer`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Automatic Video Clipper (`clipper-automatic-video-clipper`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Viral Moment Detector (`clipper-viral-moment-detector`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Long Video to Short Video (`clipper-long-video-to-short-video`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| AI Subtitle Generator (`clipper-subtitle-generator`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Automatic Caption Synchronization (`clipper-automatic-caption-synchronization`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Silence Remover (`clipper-silence-remover`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Speaker Detection (`clipper-speaker-detection`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Scene Detection (`clipper-scene-detection`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Face Tracking (`clipper-face-tracking`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Vertical Video Converter (`clipper-vertical-video-converter`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Smart Crop (`clipper-smart-crop`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Highlight Extractor (`clipper-highlight-extractor`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Video Transcription (`clipper-video-transcription`) | AI Clipper Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Clip Title Generator (`clipper-clip-title-generator`) | AI Clipper Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Clip Description Generator (`clipper-clip-description-generator`) | AI Clipper Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Product Description Generator (`affiliate-product-description-generator`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Affiliate Copywriting (`affiliate-affiliate-copywriting`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Product Review Writer (`affiliate-product-review-writer`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Promotional Script Generator (`affiliate-promotional-script-generator`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Sales Hook Generator (`affiliate-sales-hook-generator`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| CTA Generator (`affiliate-cta-generator`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Product Comparison Generator (`affiliate-product-comparison-generator`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Affiliate Caption Generator (`affiliate-affiliate-caption-generator`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Marketing Angle Generator (`affiliate-marketing-angle-generator`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Audience Persona Generator (`affiliate-audience-persona-generator`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Campaign Planner (`affiliate-campaign-planner`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Landing Page Copy Generator (`affiliate-landing-page-copy-generator`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Product Research Assistant (`affiliate-product-research-assistant`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Affiliate Content Calendar (`affiliate-affiliate-content-calendar`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Conversion Copy Analyzer (`affiliate-conversion-copy-analyzer`) | AI Affiliate Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Songwriter (`music-songwriter`) | AI Music Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Lyrics Generator (`music-lyrics-generator`) | AI Music Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Song Structure Generator (`music-song-structure-generator`) | AI Music Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Chord Progression Assistant (`music-chord-progression-assistant`) | AI Music Studio | `local` | Browser | Siap publik di browser, aturan tetap bukan AI |
| Melody Composition Assistant (`music-melody-composition-assistant`) | AI Music Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Music Theory Assistant (`music-music-theory-assistant`) | AI Music Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Genre Analyzer (`music-genre-analyzer`) | AI Music Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Song Title Generator (`music-song-title-generator`) | AI Music Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Rhyme Assistant (`music-rhyme-assistant`) | AI Music Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| BPM Analyzer (`music-bpm-analyzer`) | AI Music Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Audio Transcription (`music-audio-transcription`) | AI Music Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Vocal Separation (`music-vocal-separation`) | AI Music Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Instrument Separation (`music-instrument-separation`) | AI Music Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Audio Converter (`music-audio-converter`) | AI Music Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Audio Editor (`music-audio-editor`) | AI Music Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Music Prompt Generator (`music-music-prompt-generator`) | AI Music Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Logo Concept Generator (`design-logo-concept-generator`) | AI Design Studio | `local` | Browser | Siap publik di browser, aturan tetap bukan AI |
| Brand Identity Assistant (`design-brand-identity-assistant`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Color Palette Generator (`design-color-palette-generator`) | AI Design Studio | `local` | Browser | Siap publik di browser, aturan tetap bukan AI |
| Typography Assistant (`design-typography-assistant`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Poster Designer (`design-poster-designer`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Thumbnail Designer (`design-thumbnail-designer`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Social Media Design (`design-social-media-design`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Banner Designer (`design-banner-designer`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Icon Generator (`design-icon-generator`) | AI Design Studio | `local` | Browser | Siap publik di browser, aturan tetap bukan AI |
| SVG Generator (`design-svg-generator`) | AI Design Studio | `local` | Browser | Siap publik di browser, aturan tetap bukan AI |
| Layout Assistant (`design-layout-assistant`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Image Background Remover (`design-image-background-remover`) | AI Design Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Image Upscaler (`design-image-upscaler`) | AI Design Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Image Converter (`design-image-converter`) | AI Design Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Image Compressor (`design-image-compressor`) | AI Design Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| Prompt Generator (`design-prompt-generator`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Design Critic (`design-design-critic`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Visual Content Planner (`design-visual-content-planner`) | AI Design Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Document Writer (`writing-document-writer`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Summarizer (`writing-summarizer`) | Writing & Productivity Studio | `local` | Browser | Siap publik di browser, aturan tetap bukan AI |
| AI Translator (`writing-translator`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Grammar Assistant (`writing-grammar-assistant`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Research Assistant (`writing-research-assistant`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Brainstorming (`writing-brainstorming`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Mind Map (`writing-mind-map`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Note Organizer (`writing-note-organizer`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI PDF Assistant (`writing-pdf-assistant`) | Writing & Productivity Studio | `media` | Media/worker | Belum tersedia publik; hanya lokal sampai worker beta lulus |
| AI Email Writer (`writing-email-writer`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Task Planner (`writing-task-planner`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| AI Knowledge Assistant (`writing-knowledge-assistant`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Ambil Wawasan (`writing-ambil-wawasan`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Bedah Klaim (`writing-bedah-klaim`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Nilai Kontenku (`creator-nilai-kontenku`) | AI Creator Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Perbaiki Tulisanku (`writing-perbaiki-tulisanku`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |
| Perbaiki Promptku (`writing-perbaiki-promptku`) | Writing & Productivity Studio | `llm` | AI terpusat | Siap publik lewat gateway + kuota |

## Batas klaim

- "Siap publik" di dokumen ini berarti jalur eksekusinya nyata di fondasi lokal; layanan publiknya sendiri belum live/deploy.
- Tool AI terpusat tetap bergantung pada provider, kuota, dan pagu biaya operator; bukan gratis tanpa batas.
- Tool browser menghasilkan output aturan tetap dan harus selalu dilabeli bukan AI.
- Tool media yang belum tersedia boleh disebut sebagai kelompok "segera/worker beta" hanya tanpa tombol jalankan dan tanpa janji tanggal.
