// Antarmuka dua bahasa: Bahasa Indonesia dan English (keputusan pemilik,
// 2026-12-19). Bahasa tersimpan di localStorage 'ace-lang'; pilihan lama
// di luar dua bahasa ini jatuh dengan aman ke Bahasa Indonesia.
import { EN_TEXT, EN_PATTERNS } from './i18n-en';

export type Lang = 'id' | 'en';
export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'en', label: 'English' },
];
export function currentLang(): Lang {
  const saved = localStorage.getItem('ace-lang');
  if (saved === 'id' || saved === 'en') return saved;
  if (saved) localStorage.setItem('ace-lang', 'id');
  // Kunjungan pertama: ikuti bahasa browser bila Indonesia/English.
  for (const pref of navigator.languages ?? [navigator.language]) {
    const code = pref.toLowerCase().split('-')[0];
    if (code === 'id' || code === 'en') return code;
  }
  return 'id';
}
const dict: Record<Lang, Record<string, string>> = {
  id: {
    home: 'Beranda', allTools: 'Semua Tools', others: 'Lainnya',
    workflow: 'Workflow Otomatis', instructions: 'Instruksi Tool',
    mediaLab: 'Media Lab', projects: 'Proyek Saya', history: 'Riwayat',
    models: 'Model AI', settings: 'Pengaturan', guide: 'Panduan',
    backendOn: 'Mesin aplikasi menyala', backendCheck: 'Memeriksa mesin aplikasi…',
    backendOff: 'Mesin aplikasi belum menyala',
    heroTitle: 'Mau menyelesaikan apa hari ini?',
    heroSub: 'Pilih hasil yang kamu butuhkan.',
    heroText: 'Tool untuk konten, klip video, affiliate, musik, desain, dan tulisan — masing-masing dengan instruksi AI khusus. Edisi lokal berjalan di perangkatmu; edisi publik memakai AI terpusat dengan jatah harian.',
    exploreBtn: 'Jelajahi Tools', setupBtn: 'Siapkan Model AI Lokal',
    startNeed: 'Mulai dari kebutuhanmu', mostNeeded: 'Paling sering dibutuhkan',
    continueWork: 'Lanjutkan pekerjaanmu', studio: 'Studio',
    recentTools: 'Tool terakhir dipakai',
    favTools: '⭐ Tool favoritku',
    noModelTools: 'Langsung bisa dipakai — tanpa model AI',
    quickUtils: 'Utilitas cepat', searchTools: 'Cari 97 tools…',
    makeResult: 'Buat Hasilnya', making: 'Sedang dibuat…',
    mediaIntro: 'Ubah video, audio, dan gambar langsung di perangkat Anda — tanpa unggah ke internet, tanpa biaya. Caranya 3 langkah:',
    language: 'Bahasa antarmuka',
  },
  en: {
    home: 'Home', allTools: 'All Tools', others: 'More',
    workflow: 'Auto Workflow', instructions: 'Tool Instructions',
    mediaLab: 'Media Lab', projects: 'My Projects', history: 'History',
    models: 'AI Models', settings: 'Settings', guide: 'Guide',
    backendOn: 'App engine is running', backendCheck: 'Checking the app engine…',
    backendOff: 'App engine is not running yet',
    heroTitle: 'What do you want to get done today?',
    heroSub: 'Pick the result you need.',
    heroText: 'Tools for content, video clips, affiliate work, music, design, and writing — each with its own AI instructions. The local edition runs on your device; the public edition uses central AI with a daily allowance.',
    exploreBtn: 'Explore Tools', setupBtn: 'Set Up Local AI Model',
    startNeed: 'Start from your need', mostNeeded: 'Most needed',
    continueWork: 'Continue your work', studio: 'Studios',
    recentTools: 'Recently used tools',
    favTools: '⭐ My favorite tools',
    noModelTools: 'Ready to use — no AI model needed',
    quickUtils: 'Quick utilities', searchTools: 'Search 97 tools…',
    makeResult: 'Create Result', making: 'Creating…',
    mediaIntro: 'Transform video, audio, and images right on your device — no uploads, no cost. Three steps:',
    language: 'Interface language',
  },
};
export function t(key: string): string {
  return dict[currentLang()][key] ?? dict.id[key] ?? key;
}

// Label operasi Media Lab per bahasa (fallback: label bawaan Indonesia).
const OP_LABELS: Partial<Record<Lang, Record<string, string>>> = {
  en: {
    'vertical-9-16': 'Video → vertical 9:16 (1080×1920)',
    'square-1-1': 'Video → square 1:1 (1080×1080)',
    'landscape-16-9': 'Video → landscape 16:9 (1920×1080)',
    'extract-audio-mp3': 'Extract audio → MP3',
    'audio-to-wav': 'Audio → WAV',
    'thumbnail-jpg': 'First frame thumbnail → JPG',
    'compress-video': 'Compress video (H.264 CRF 28)',
    'silence-remove-audio': 'Remove silent gaps → MP3',
    'normalize-loudness-mp3': 'Normalize audio loudness to -14 LUFS → MP3',
    'normalize-loudness-video': 'Normalize video loudness to -14 LUFS → MP4',
    'gif-from-video': 'Video → animated GIF (first 10s, 480px)',
    'contact-sheet-jpg': 'Contact sheet 12 frames → JPG',
    'speed-2x': 'Speed up video 2x (pitch kept)',
    'speed-05x': 'Slow down video 0.5x (pitch kept)',
    'audio-fade-mp3': 'Audio fade in/out → MP3',
    'rotate-90': 'Rotate video 90°',
    'rotate-270': 'Rotate video 270°',
    'mirror-video': 'Mirror video horizontally',
    'waveform-png': 'Audio waveform → PNG',
    'spectrogram-png': 'Audio spectrogram → PNG',
    'denoise-audio-mp3': 'Reduce audio noise → MP3 (classical FFT)',
    'denoise-video': 'Reduce video audio noise → MP4 (classical FFT)',
    'voice-clarity-mp3': 'Clarify speech → MP3 (EQ+compression)',
    'loop-3x': 'Loop clip 3×',
    'boomerang': 'Boomerang forward-backward (no audio)',
    'grade-vivid': 'Color grade: vivid',
    'grade-warm': 'Color grade: warm',
    'grade-cool': 'Color grade: cool',
    'grade-bw': 'Color grade: cinematic black & white',
    'grade-vintage': 'Color grade: vintage film',
    'strip-metadata': 'Strip video metadata (privacy)',
    'strip-metadata-audio': 'Strip audio metadata → MP3',
    'image-strip-metadata': 'Strip image metadata/EXIF → JPG',
    'image-resize-1080': 'Resize image 1080×1080 (square feed)',
    'image-resize-story': 'Resize image 1080×1920 (story/reels)',
    'image-resize-thumb': 'Resize image 1280×720 (YouTube thumbnail)',
    'video-sharpen': 'Sharpen video (classical filter)',
    'video-blur': 'Blur video (hide background)',
    'video-reverse': 'Reverse video + audio',
    'pitch-up': 'Raise pitch +3 semitones → MP3',
    'pitch-down': 'Lower pitch −3 semitones → MP3',
    'audio-reverb': 'Add vocal reverb → MP3',
    'vocal-center-mp3': 'Center vocals → MP3 (classical)',
    'instrumental-side-mp3': 'Reduce center vocals → instrumental MP3 (classical)',
    'image-convert-png': 'Image → PNG',
    'image-convert-jpg': 'Image → JPG',
    'image-compress': 'Compress image → JPG quality 55',
    'image-upscale-2x': 'Upscale image 2× (Lanczos, not AI)',
    'image-upscale-4x': 'Upscale image 4× (Lanczos, not AI)',
    'image-grayscale': 'Black & white image → JPG',
    'image-sepia': 'Sepia vintage image → JPG',
    'image-vivid': 'More vivid image → JPG',
    'image-blur-bg-square': 'Square image, blurred background → JPG',
    'image-flip-horizontal': 'Mirror image horizontally → JPG',
    'image-flip-vertical': 'Flip image vertically → JPG',
    'image-rotate-90': 'Rotate image 90° clockwise → JPG',
  },
};
export function opLabel(value: string, fallback: string): string {
  return OP_LABELS[currentLang()]?.[value] ?? fallback;
}

// Tagline studio per bahasa (fallback: tagline katalog Indonesia).
const STUDIO_TAGLINES: Partial<Record<Lang, Record<string, string>>> = {
  en: {
    creator: 'Ideas, scripts, hooks, and content calendars for every platform.',
    clipper: 'Turn long videos into vertical clips, processed locally with FFmpeg.',
    affiliate: 'Honest affiliate copywriting based on product facts, ready to convert.',
    music: 'Songwriting, music theory, and open-source audio processing.',
    design: 'Brand identity, palettes, typography, and editable visual assets.',
    writing: 'Documents, summaries, translation, and work planning with local AI.',
  },
};
export function studioTagline(id: string, fallback: string): string {
  return STUDIO_TAGLINES[currentLang()]?.[id] ?? fallback;
}

// Chip kebutuhan di Beranda per bahasa (fallback Indonesia).
const CHIP_LABELS: Partial<Record<Lang, Record<string, string>>> = {
  en: { content: '🎬 Make content & captions', media: '✂️ Cut / convert video & images', affiliate: '🛒 Sell & affiliate', music: '🎵 Music & lyrics', design: '🎨 Design & logos', writing: '✍️ Writing & documents' },
};
export function chipLabel(id: string, fallback: string): string {
  return CHIP_LABELS[currentLang()]?.[id] ?? fallback;
}

// Pintasan "paling sering dibutuhkan" per bahasa.
const SHORTCUT_LABELS: Partial<Record<Lang, Record<string, string>>> = {
  en: { hook: '🪝 Video opening hook', caption: '💬 Post caption', hashtag: '#️⃣ Hashtags', subtitle: '🎞️ Auto subtitles', logo: '🎨 Logo concept', palette: '🌈 Color palette' },
};
export function shortcutLabel(id: string, fallback: string): string {
  return SHORTCUT_LABELS[currentLang()]?.[id] ?? fallback;
}

// Banner pengguna baru per bahasa: [judul, isi, tombol].
const FIRST_RUN: Partial<Record<Lang, [string, string, string]>> = {
  en: ['First time here?', 'You can already use Media Lab and the no-model tools right away. For AI writing tools, install the free "AI brain" once —', 'see the step-by-step guide →'],
};
export function firstRunBanner(): [string, string, string] {
  return FIRST_RUN[currentLang()] ?? ['Baru pertama kali?',
    'Kamu sudah bisa langsung memakai Media Lab dan tools tanpa model. Untuk tools yang menulis dengan AI, pasang "otak AI" gratis sekali saja —',
    'lihat panduan langkah demi langkah →'];
}

// Teks halaman dalam per bahasa (v5.24.0): teks Indonesia di UI adalah
// sumber kebenaran; saat English dipilih, L() mencari terjemahannya di
// i18n-en.ts (kunci = teks Indonesia persis, spasi dinormalkan). Bila
// tidak ada terjemahan, teks Indonesia tampil apa adanya — tidak pernah
// kosong atau karangan. Pesan mesin aplikasi yang memuat angka/nama
// diterjemahkan lewat pola EN_PATTERNS.
export function L(idText: string): string {
  if (currentLang() !== 'en' || !idText) return idText;
  const key = idText.replace(/\s+/g, ' ').trim();
  const hit = EN_TEXT[idText] ?? EN_TEXT[key];
  if (hit !== undefined) {
    // Pertahankan spasi tepi fragmen (mis. " fragmen " di tengah kalimat).
    const lead = /^\s/.test(idText) && !/^\s/.test(hit) ? ' ' : '';
    const trail = /\s$/.test(idText) && !/\s$/.test(hit) ? ' ' : '';
    return lead + hit + trail;
  }
  for (const [pattern, replacement] of EN_PATTERNS) {
    if (pattern.test(idText)) return idText.replace(pattern, replacement);
  }
  return idText;
}

/** L() untuk kalimat berparameter: Lf('Halo {0}', nama). */
export function Lf(idText: string, ...args: (string | number)[]): string {
  return L(idText).replace(/\{(\d+)\}/g,
    (_, i: string) => String(args[Number(i)] ?? ''));
}

/** Deskripsi/deliverable tool katalog per bahasa (fallback Indonesia). */
export function toolDescription(tool: { description: string; description_en?: string }): string {
  return currentLang() === 'en' && tool.description_en ? tool.description_en : tool.description;
}
export function toolDeliverable(tool: { deliverable: string; deliverable_en?: string }): string {
  return currentLang() === 'en' && tool.deliverable_en ? tool.deliverable_en : tool.deliverable;
}
