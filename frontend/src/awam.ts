// Memahami bahasa pengguna (v5.26.0, diperluas v5.27.0): pengguna paham perintah di
// aplikasi, tetapi belum tentu menuliskan keinginannya dengan kata
// baku. Modul ini aturan tetap (bukan AI): pencarian memahami kata
// santai, singkatan, campuran Indonesia-Inggris, dan salah ketik
// ringan; pemeriksa brief mengenali kelengkapan cerita pengguna
// tanpa mengarang isi apa pun. Lihat docs/BAHASA_PENGGUNA.md.

const STOPWORDS = new Set([
  'mau', 'pengen', 'pengin', 'ingin', 'tolong', 'dong', 'ya', 'nih',
  'aku', 'saya', 'untuk', 'di', 'ke', 'dari', 'yang', 'yg', 'dan',
  'atau', 'ini', 'itu', 'ada', 'bisa', 'please', 'want', 'need',
  'make', 'me', 'a', 'the', 'for', 'to', 'my', 'i',
  // Kata niat: "bikin vidio pendek" maksudnya video pendeknya.
  'bikin', 'bikinin', 'buat', 'buatin', 'membuat', 'create',
  'generate', 'tolongin', 'coba', 'gimana', 'cara',
]);

// Kata santai/singkatan pengguna -> kata yang dipakai katalog.
const SYNONYMS: Record<string, string[]> = {
  bikin: ['buat', 'membuat', 'generator', 'generate', 'create'],
  bikinin: ['buat', 'membuat', 'generator', 'generate'],
  buat: ['bikin', 'membuat', 'generator', 'generate', 'create'],
  vidio: ['video', 'youtube'], vedio: ['video'], pilem: ['video', 'film'],
  potong: ['clip', 'klip', 'trim', 'cut', 'memotong'],
  motong: ['potong', 'clip', 'klip', 'trim'],
  cut: ['potong', 'clip', 'klip'],
  hilangin: ['hapus', 'remove', 'menghapus'],
  ngilangin: ['hapus', 'remove'],
  hapus: ['remove', 'menghapus'],
  background: ['latar', 'bg'], bekgron: ['background', 'latar'],
  latar: ['background'],
  ig: ['instagram', 'caption', 'posting', 'reels'],
  insta: ['instagram', 'caption', 'posting'],
  tt: ['tiktok', 'caption', 'posting', 'short'],
  tiktok: ['caption', 'posting', 'short', 'video'],
  kapsyen: ['caption'], kepsyen: ['caption'],
  hasteg: ['hashtag'], hastag: ['hashtag'], hestek: ['hashtag'],
  lagu: ['musik', 'music', 'song'], musik: ['music', 'lagu'],
  gambar: ['image', 'foto', 'photo', 'picture'],
  foto: ['gambar', 'image', 'photo'],
  tulisan: ['naskah', 'script', 'teks', 'text', 'menulis'],
  naskah: ['script', 'skrip', 'tulisan'],
  skrip: ['script', 'naskah'],
  jualan: ['affiliate', 'promosi', 'jualan', 'selling', 'promo'],
  afiliate: ['affiliate'], affiliasi: ['affiliate'],
  warna: ['color', 'palet', 'palette'],
  palet: ['palette', 'warna'],
  ringkas: ['ringkasan', 'rangkum', 'summary', 'summarize'],
  rangkum: ['ringkasan', 'summary'],
  subtitel: ['subtitle'], sub: ['subtitle'],
  suara: ['audio', 'voice', 'sound'],
  pendek: ['short', 'shorts', 'pendek'],
  cepet: ['cepat', 'fast'], gede: ['besar', 'big'],
  kecilin: ['kompres', 'compress', 'kecil'],
  kompres: ['compress', 'kecil'],
  gabung: ['merge', 'menggabungkan', 'join'],
  pisah: ['split', 'memisahkan'],
  ubah: ['convert', 'konversi', 'mengubah'],
  ganti: ['convert', 'ubah'],
  tegak: ['vertikal', 'vertical'], berdiri: ['vertikal', 'vertical'],
  miring: ['putar', 'rotate'],
  putar: ['rotate', 'memutar'],
  ceria: ['ceria', 'happy', 'cheerful'],
  lucu: ['funny', 'humor', 'lucu'],
  jual: ['jualan', 'promosi', 'selling'],
  produk: ['product', 'barang'],
  cerita: ['story', 'kisah'],
  puisi: ['poem', 'poetry'],
  email: ['surel', 'mail'],
  poster: ['poster', 'flyer'],
  iklan: ['ads', 'promosi', 'advertising'],
  // v5.27.0: contoh tulisan awam nyata tambahan.
  ultah: ['ulang', 'tahun', 'birthday', 'tema', 'lagu'], ulangtahun: ['ulang', 'tahun'],
  pacar: ['romantis', 'love'], galau: ['sedih', 'emosional', 'sad'],
  nendang: ['hook', 'viral'], fyp: ['viral', 'tiktok'],
  dagang: ['jualan', 'affiliate', 'promosi'], olshop: ['jualan', 'affiliate', 'toko'],
  lapak: ['jualan', 'toko'], jualin: ['jualan', 'promosi'],
  promosiin: ['promosi', 'jualan'], nawarin: ['promosi', 'jualan'],
  sambung: ['gabung', 'merge'], gabungin: ['gabung', 'merge'],
  buram: ['gambar', 'image'], jernihin: ['gambar', 'image'],
  terjemahin: ['terjemah', 'translate', 'translator'],
  rangkumin: ['ringkasan', 'summary', 'summarizer'],
  ringkasin: ['ringkasan', 'summary'],
  akor: ['chord', 'kunci'], kunci: ['chord', 'akor', 'key'],
  gitar: ['chord', 'akor', 'musik'], nada: ['musik', 'melody', 'melodi'],
  lirik: ['lyrics', 'lagu'], nyanyi: ['lagu', 'musik', 'song'],
  dengerin: ['audio', 'musik'], rekaman: ['audio', 'suara'],
  sampul: ['thumbnail', 'cover', 'poster', 'youtube'],
  spanduk: ['banner', 'poster'], brosur: ['poster', 'flyer', 'banner'],
  lambang: ['logo', 'icon', 'ikon'], merek: ['brand', 'logo'],
  surat: ['email', 'surel'], surel: ['email'],
  karangan: ['artikel', 'blog', 'tulisan'], dongeng: ['cerita', 'story'],
  sajak: ['puisi', 'poem'], pantun: ['puisi', 'rima', 'rhyme'],
  rima: ['rhyme', 'puisi'], judul: ['title'],
  bahan: ['brief', 'topik'], topik: ['topic', 'ide', 'idea'],
  bingung: ['ide', 'idea', 'brainstorming'],
  jadwal: ['planner', 'rencana', 'plan'], rencana: ['planner', 'plan'],
  tugas: ['task', 'planner'], catatan: ['note', 'notes'],
  dokumen: ['document', 'pdf'], berkas: ['file', 'dokumen'],
  cepetin: ['cepat', 'speed'], lambatin: ['lambat', 'slow'],
  gedein: ['besar', 'suara', 'volume'], kecilinsuara: ['volume'],
  bisu: ['hening', 'silence', 'suara'], hening: ['silence', 'hening'],
  tegakin: ['vertikal', 'vertical'], lebarin: ['landscape', 'horizontal'],
  potongin: ['potong', 'clip', 'klip'], motongin: ['potong', 'clip'],
  klip: ['clip', 'potong'], cuplikan: ['clip', 'klip', 'highlight'],
  momen: ['highlight', 'viral'], seru: ['viral', 'highlight'],
  wajah: ['face', 'tracking'], muka: ['face', 'wajah'],
  ngomong: ['suara', 'transkrip', 'transcription'],
  ketikin: ['transkrip', 'transcription', 'teks'],
  transkrip: ['transcription', 'teks'],
  ejaan: ['grammar', 'tata', 'bahasa'], typo: ['grammar'],
  betulin: ['perbaiki', 'grammar', 'rewrite'], perbaiki: ['rewrite', 'grammar'],
  ubahin: ['ubah', 'convert', 'rewrite'], gantiin: ['ganti', 'convert'],
  pastel: ['warna', 'palet', 'palette'], dongker: ['warna', 'palet'],
  tosca: ['warna', 'palet'], jingga: ['warna', 'palet'],
  tempo: ['bpm', 'musik'], ketukan: ['bpm', 'tempo'],
  genre: ['genre', 'musik'], aliran: ['genre', 'musik'],
  artikel: ['artikel', 'article', 'teks', 'blog'],
};

export function normalizeWords(text: string): string[] {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter(Boolean);
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 },
    (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

function tokenMatches(token: string, haystack: Set<string>): boolean {
  if (haystack.has(token)) return true;
  for (const alt of SYNONYMS[token] ?? []) {
    if (haystack.has(alt)) return true;
  }
  for (const word of haystack) {
    if (token.length >= 4 && word.startsWith(token)) return true;
    if (word.length >= 4 && token.startsWith(word)) return true;
    // Salah ketik ringan: 1 huruf untuk kata sedang, 2 untuk panjang.
    const limit = token.length >= 8 ? 2 : token.length >= 5 ? 1 : 0;
    if (limit > 0 && editDistance(token, word) <= limit) return true;
  }
  return false;
}

/**
 * Apakah tulisan pengguna (santai, singkatan, typo ringan, campur
 * Inggris) cocok dengan teks katalog? Setiap kata berarti harus
 * ketemu; kata pengisi ("mau", "tolong", "dong") diabaikan.
 */
export function matchesAwam(query: string, haystackText: string): boolean {
  const tokens = normalizeWords(query)
    .filter((t) => !STOPWORDS.has(t));
  if (tokens.length === 0) return true;
  const haystack = new Set(normalizeWords(haystackText));
  return tokens.every((t) => tokenMatches(t, haystack));
}

/* ---------- Pemeriksa kelengkapan brief (aturan tetap) ---------- */

export interface BriefCheck {
  key: 'audience' | 'style' | 'goal' | 'platform' | 'length';
  found: boolean;
}

const BRIEF_SIGNALS: Record<BriefCheck['key'], string[]> = {
  audience: ['untuk', 'buat', 'target', 'pemula', 'ibu', 'anak',
    'pekerja', 'kantoran', 'pelajar', 'mahasiswa', 'penonton',
    'pembaca', 'pelanggan', 'customer', 'audience', 'beginner',
    'remaja', 'dewasa', 'keluarga', 'umkm', 'bisnis'],
  style: ['gaya', 'santai', 'lucu', 'formal', 'ceria', 'serius',
    'minimalis', 'elegan', 'hangat', 'ramah', 'sopan', 'style',
    'funny', 'casual', 'tone', 'nuansa', 'vibe', 'sedih', 'semangat',
    'motivasi', 'horor', 'romantis'],
  goal: ['tujuan', 'supaya', 'biar', 'agar', 'jualan', 'promosi',
    'simpan', 'klik', 'beli', 'daftar', 'subscribe', 'follow',
    'goal', 'sell', 'promo', 'mengajak', 'meyakinkan', 'edukasi'],
  platform: ['tiktok', 'ig', 'instagram', 'youtube', 'shorts',
    'reels', 'wa', 'whatsapp', 'facebook', 'fb', 'twitter', 'x',
    'threads', 'spotify', 'podcast'],
  length: ['detik', 'menit', 'kata', 'paragraf', 'halaman',
    'durasi', 'second', 'minute', 'words', 'panjang', 'singkat',
    'pendek', '30', '60'],
};

/**
 * Periksa apakah cerita pengguna sudah menyebut untuk siapa, gaya,
 * tujuan, platform, dan panjang/durasi. Hanya mengenali kata
 * penanda — tidak menulis ulang dan tidak mengarang isi brief.
 */
export function analyzeBrief(text: string): BriefCheck[] {
  // "lucu2", "masak2", "30dtk": angka ekor gaya tulisan santai
  // dibuang supaya kata dasarnya tetap terbaca.
  const words = new Set(normalizeWords(text)
    .map((w) => w.replace(/\d+$/, '')).filter(Boolean));
  // Angka berdiri sendiri ("30 detik", "200 kata"), bukan angka
  // ekor gaya santai seperti "lucu2".
  const hasNumber = /(^|\s)\d+(\s|$)/.test(text);
  return (Object.keys(BRIEF_SIGNALS) as BriefCheck['key'][]).map(
    (key) => ({
      key,
      found: BRIEF_SIGNALS[key].some((w) => words.has(w))
        || (key === 'length' && hasNumber),
    }));
}

/* ---------- Saran tool dari kalimat kebutuhan bebas (v5.27.0) ----------
 * Pengguna menulis kebutuhannya apa adanya ("aku mau jualan di
 * tiktok", "pengen bikin lagu buat ultah pacar", "vidio panjangku
 * mau dipotong jadi klip") dan aplikasi menyarankan tool yang
 * relevan. Ini aturan tetap (bukan AI): kelompok kata penanda niat
 * dicocokkan dengan kalimat pengguna, termasuk singkatan, salah
 * ketik ringan, dan campuran Indonesia-Inggris. Bila tidak ada
 * yang terbaca, hasilnya kosong dan UI memberi contoh kalimat —
 * bukan jalan buntu. Tool yang dilewati pemilik tidak disarankan. */

export interface ToolSuggestion {
  toolId: string;
  reasonId: string;
  reasonEn: string;
  score: number;
}

interface Intent {
  // Frasa/kata penanda; frasa berbobot lebih besar dari kata tunggal.
  phrases: string[];
  words: string[];
  tools: [string, string, string][]; // toolId, alasan id, alasan en
}

const INTENTS: Intent[] = [
  { phrases: ['jualan di tiktok', 'jualan di ig', 'jualan online', 'sell on tiktok',
      'sell online', 'jual produk', 'promosi produk', 'promosiin produk'],
    words: ['jualan', 'dagang', 'olshop', 'affiliate', 'afiliate', 'affiliasi',
      'lapak', 'jualin', 'selling', 'sell'],
    tools: [
      ['affiliate-affiliate-caption-generator',
        'Caption jualan yang siap posting untuk produkmu.',
        'Ready-to-post selling captions for your product.'],
      ['affiliate-product-description-generator',
        'Deskripsi produk dari fakta yang kamu tulis sendiri.',
        'Product descriptions from facts you provide yourself.'],
      ['affiliate-sales-hook-generator',
        'Kalimat pembuka yang membuat orang berhenti scroll dan mau beli.',
        'Opening lines that stop the scroll and invite buying.'],
    ] },
  { phrases: ['ultah pacar', 'ulang tahun pacar', 'lagu buat pacar',
      'song for my girlfriend', 'song for my boyfriend', 'birthday song',
      'lagu ultah', 'lagu ulang tahun'],
    words: ['ultah', 'pacar', 'galau'],
    tools: [
      ['music-lyrics-generator',
        'Lirik lagu dari ceritamu — untuk ultah, pacar, atau suasana apa pun.',
        'Song lyrics from your story — for a birthday, a partner, any mood.'],
      ['music-songwriter',
        'Lagu utuh: lirik plus arahan melodi dan struktur.',
        'A complete song: lyrics plus melody and structure direction.'],
      ['music-song-title-generator',
        'Judul lagu yang pas untuk lagumu.',
        'A fitting title for your song.'],
    ] },
  { phrases: ['bikin lagu', 'buat lagu', 'make a song', 'write a song',
      'bikin lirik', 'buat lirik'],
    words: ['lagu', 'lirik', 'nyanyi', 'song', 'lyrics'],
    tools: [
      ['music-lyrics-generator',
        'Lirik lagu dari tema dan suasana yang kamu ceritakan.',
        'Song lyrics from the theme and mood you describe.'],
      ['music-songwriter',
        'Lagu utuh: lirik plus arahan melodi dan struktur.',
        'A complete song: lyrics plus melody and structure direction.'],
      ['music-music-prompt-generator',
        'Prompt siap pakai untuk generator musik AI lain.',
        'A ready prompt for other AI music generators.'],
    ] },
  { phrases: ['kunci gitar', 'progresi akor', 'chord progression',
      'akor lagu', 'kunci lagu'],
    words: ['akor', 'chord', 'gitar', 'kunci'],
    tools: [
      ['music-chord-progression-assistant',
        'Progresi akor langsung di perangkatmu — tulis saja "la minor" atau "Am".',
        'Chord progressions right on your device — just write "A minor" or "Am".'],
      ['music-music-theory-assistant',
        'Penjelasan teori musik dengan bahasa sederhana.',
        'Music theory explained in plain language.'],
    ] },
  { phrases: ['potong jadi klip', 'dipotong jadi klip', 'vidio panjang',
      'video panjang', 'cut into clips', 'long video', 'jadi klip pendek',
      'potong video', 'motong vidio', 'potong vidio'],
    words: ['klip', 'cuplikan', 'clip', 'clips', 'potongin', 'motongin'],
    tools: [
      ['clipper-long-video-to-short-video',
        'Video panjangmu diarahkan jadi klip pendek siap posting.',
        'Turn your long video into short clips ready to post.'],
      ['clipper-automatic-video-clipper',
        'Potong bagian terbaik video jadi klip-klip pendek.',
        'Cut the best parts of a video into short clips.'],
      ['clipper-highlight-extractor',
        'Temukan momen paling seru dari video panjangmu.',
        'Find the most exciting moments in your long video.'],
    ] },
  { phrases: ['caption ig', 'caption tiktok', 'caption buat', 'bikin caption',
      'write a caption'],
    words: ['caption', 'kapsyen', 'kepsyen'],
    tools: [
      ['creator-caption-generator',
        'Caption posting dari ceritamu, gaya santai pun diterima.',
        'Post captions from your story, casual wording welcome.'],
      ['creator-hashtag-generator',
        'Hashtag langsung jadi di perangkatmu, tanpa model AI.',
        'Hashtags made right on your device, no AI model needed.'],
    ] },
  { phrases: ['bikin hasteg', 'hashtag buat'],
    words: ['hashtag', 'hasteg', 'hastag', 'hestek'],
    tools: [
      ['creator-hashtag-generator',
        'Hashtag langsung jadi di perangkatmu, tanpa model AI.',
        'Hashtags made right on your device, no AI model needed.'],
    ] },
  { phrases: ['kalimat pembuka', 'hook buat', 'pembuka video', 'opening line'],
    words: ['hook', 'nendang', 'fyp'],
    tools: [
      ['creator-hook-generator',
        'Kalimat pembuka yang membuat penonton betah menonton.',
        'Opening lines that keep viewers watching.'],
    ] },
  { phrases: ['bingung mau bikin konten', 'ide konten', 'content ideas',
      'kehabisan ide', 'mau bikin konten apa'],
    words: ['bingung', 'ide', 'konten'],
    tools: [
      ['creator-content-idea-generator',
        'Ide konten dari topik dan penonton yang kamu tuju.',
        'Content ideas from your topic and audience.'],
      ['creator-content-planner',
        'Rencana konten supaya postingmu teratur.',
        'A content plan so your posts stay organized.'],
    ] },
  { phrases: ['naskah video', 'skrip video', 'video script', 'naskah vidio'],
    words: ['naskah', 'skrip', 'script'],
    tools: [
      ['creator-video-script-generator',
        'Naskah video lengkap dari idemu.',
        'A complete video script from your idea.'],
      ['creator-script-writer',
        'Skrip untuk berbagai kebutuhan dari bahanmu.',
        'Scripts for many needs from your material.'],
    ] },
  { phrases: ['hapus background', 'hilangin background', 'remove background',
      'background foto', 'latar foto'],
    words: ['bekgron'],
    tools: [
      ['design-image-background-remover',
        'Hapus latar foto langsung di perangkatmu.',
        'Remove photo backgrounds right on your device.'],
    ] },
  { phrases: ['bikin logo', 'logo buat', 'make a logo', 'logo usaha', 'logo toko'],
    words: ['logo', 'lambang', 'merek'],
    tools: [
      ['design-logo-concept-generator',
        'Konsep logo SVG langsung jadi, bisa diedit lagi.',
        'An editable SVG logo concept, made instantly.'],
      ['design-brand-identity-assistant',
        'Identitas merek: warna, huruf, dan gaya visual.',
        'Brand identity: colors, type, and visual style.'],
    ] },
  { phrases: ['warna yang cocok', 'palet warna', 'color palette',
      'kombinasi warna', 'warna pastel', 'warna buat'],
    words: ['palet', 'pastel', 'dongker', 'tosca'],
    tools: [
      ['design-color-palette-generator',
        'Palet warna langsung jadi — sebut saja "biru pastel" atau "hangat".',
        'A color palette instantly — just say "pastel blue" or "warm".'],
    ] },
  { phrases: ['bikin poster', 'poster buat', 'thumbnail youtube', 'sampul video'],
    words: ['poster', 'thumbnail', 'spanduk', 'brosur', 'banner', 'sampul'],
    tools: [
      ['design-poster-designer',
        'Konsep poster dari acara dan gayamu.',
        'Poster concepts from your event and style.'],
      ['design-thumbnail-designer',
        'Thumbnail yang mengundang klik.',
        'Thumbnails that invite clicks.'],
    ] },
  { phrases: ['ringkas artikel', 'rangkum artikel', 'summarize this',
      'ringkasin teks', 'rangkumin teks', 'teks panjang'],
    words: ['ringkas', 'rangkum', 'rangkumin', 'ringkasin', 'summarize'],
    tools: [
      ['writing-summarizer',
        'Ringkasan kalimat terpenting, langsung di perangkatmu.',
        'A key-sentence summary, right on your device.'],
    ] },
  { phrases: ['terjemahin ke', 'translate to', 'ke bahasa inggris',
      'ke bahasa indonesia', 'into english', 'into indonesian'],
    words: ['terjemahin', 'terjemah', 'translate', 'translator'],
    tools: [
      ['writing-translator',
        'Terjemahan Indonesia–English yang menjaga maksudmu.',
        'Indonesian–English translation that keeps your meaning.'],
    ] },
  { phrases: ['bikin email', 'email buat', 'write an email', 'surat lamaran'],
    words: ['email', 'surel', 'surat'],
    tools: [
      ['writing-email-writer',
        'Email rapi dari maksud yang kamu tulis apa adanya.',
        'A polished email from your plainly written intent.'],
    ] },
  { phrases: ['subtitle video', 'bikin subtitle', 'add subtitles',
      'teks di video', 'caption otomatis'],
    words: ['subtitle', 'subtitel'],
    tools: [
      ['clipper-subtitle-generator',
        'Subtitle dari suara di videomu.',
        'Subtitles from the speech in your video.'],
      ['clipper-video-transcription',
        'Ubah omongan di video jadi teks.',
        'Turn speech in a video into text.'],
    ] },
  { phrases: ['review produk', 'ulasan produk', 'product review'],
    words: ['review', 'ulasan'],
    tools: [
      ['affiliate-product-review-writer',
        'Ulasan produk dari pengalaman dan fakta yang kamu tulis.',
        'Product reviews from your own experience and facts.'],
    ] },
  { phrases: ['bikin cerita', 'write a story', 'cerita pendek', 'dongeng buat'],
    words: ['cerita', 'dongeng', 'story', 'puisi', 'sajak', 'pantun'],
    tools: [
      ['creator-story-generator',
        'Cerita dari ide dan tokoh yang kamu bayangkan.',
        'Stories from your idea and characters.'],
      ['music-rhyme-assistant',
        'Bantu cari rima untuk puisi atau lirikmu.',
        'Help finding rhymes for your poem or lyrics.'],
    ] },
  { phrases: ['artikel blog', 'bikin artikel', 'write a blog', 'tulisan blog'],
    words: ['blog', 'artikel', 'karangan'],
    tools: [
      ['creator-blog-writer',
        'Artikel blog utuh dari topikmu.',
        'A complete blog article from your topic.'],
      ['creator-seo-content-optimizer',
        'Supaya tulisanmu lebih mudah ditemukan di pencarian.',
        'So your writing is easier to find in search.'],
    ] },
  { phrases: ['perbaiki tulisan', 'betulin tulisan', 'cek grammar',
      'fix my writing', 'tata bahasa'],
    words: ['grammar', 'ejaan', 'betulin'],
    tools: [
      ['writing-grammar-assistant',
        'Perbaiki ejaan dan tata bahasa tulisanmu.',
        'Fix spelling and grammar in your writing.'],
      ['creator-article-rewriter',
        'Tulis ulang dengan gaya berbeda, maksud tetap sama.',
        'Rewrite in a different style, same meaning.'],
    ] },
  { phrases: ['kecilkan foto', 'kecilin foto', 'compress image',
      'foto kegedean', 'file kegedean'],
    words: ['kompres'],
    tools: [
      ['design-image-compressor',
        'Kecilkan ukuran file gambar di perangkatmu.',
        'Shrink image file sizes on your device.'],
    ] },
  { phrases: ['judul lagu', 'song title'],
    words: [],
    tools: [
      ['music-song-title-generator',
        'Judul lagu yang pas untuk lagumu.',
        'A fitting title for your song.'],
    ] },
  { phrases: ['tempo lagu', 'bpm lagu'],
    words: ['bpm', 'tempo', 'ketukan'],
    tools: [
      ['music-bpm-analyzer',
        'Ukur tempo (BPM) dari file lagumu.',
        'Measure the tempo (BPM) of your song file.'],
    ] },
];

function casualTokens(text: string): string[] {
  // "lucu2", "masak2": angka ekor gaya santai dibuang.
  return normalizeWords(text).map((w) => w.replace(/\d+$/, '')).filter(Boolean);
}

function wordHit(word: string, tokens: string[]): boolean {
  if (tokens.includes(word)) return true;
  // Salah ketik ringan pada kata penanda yang cukup panjang.
  if (word.length < 5) return false;
  return tokens.some((t) => t.length >= 4 && editDistance(word, t) <= 1);
}

/**
 * Sarankan tool dari kalimat kebutuhan bebas pengguna. Skor dari
 * frasa penanda (bobot 3) dan kata penanda (bobot 1); hasil
 * diurutkan, tanpa duplikat, maksimal 4. Kosong bila tidak terbaca.
 */
export function suggestTools(sentence: string, validToolIds: Set<string>): ToolSuggestion[] {
  const tokens = casualTokens(sentence);
  if (tokens.length === 0) return [];
  const joined = ` ${tokens.join(' ')} `;
  const byTool = new Map<string, ToolSuggestion>();
  for (const intent of INTENTS) {
    let score = 0;
    for (const phrase of intent.phrases) {
      if (joined.includes(` ${phrase} `) || joined.includes(phrase)) score += 3;
    }
    for (const word of intent.words) {
      if (wordHit(word, tokens)) score += 1;
    }
    if (score === 0) continue;
    intent.tools.forEach(([toolId, reasonId, reasonEn], i) => {
      if (!validToolIds.has(toolId)) return;
      // Tool pertama dalam kelompok paling relevan untuk niat itu.
      const s = score * 10 - i;
      const prev = byTool.get(toolId);
      if (!prev || s > prev.score) {
        byTool.set(toolId, { toolId, reasonId, reasonEn, score: s });
      }
    });
  }
  return [...byTool.values()].sort((a, b) => b.score - a.score).slice(0, 4);
}
