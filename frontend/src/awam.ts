// Memahami bahasa pengguna (v5.26.0, diperluas v5.27.0–v5.29.0): pengguna paham perintah di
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
  // v5.28.0: kata sehari-hari untuk kebutuhan file/media.
  kegedean: ['kompres', 'compress', 'kecil'], kebesaran: ['kompres', 'kecil'],
  dikecilin: ['kompres', 'compress', 'kecil'], ngecilin: ['kompres', 'kecil'],
  dikecilkan: ['kompres', 'kecil'], shrink: ['kompres', 'compress'],
  berisik: ['noise', 'denoise'], kresek: ['noise', 'denoise'],
  dengung: ['noise', 'denoise'], sensor: ['blur'], buramin: ['blur'],
  privasi: ['metadata'], kebalik: ['putar', 'rotate', 'balik'],
  terbalik: ['putar', 'rotate'],
  pelan: ['volume', 'lambat'], kekecilan: ['volume', 'besar'],
  pecah: ['tajam', 'sharpen'], burik: ['tajam', 'sharpen'],
  jadul: ['vintage', 'sepia'], lawas: ['vintage', 'sepia'],
  itemputih: ['hitam', 'putih', 'grayscale'], bw: ['hitam', 'putih'],
  diulang: ['loop', 'ulang'], muter: ['loop', 'putar'],
  mundur: ['reverse', 'balik'], dibalik: ['reverse', 'balik'],
  vokal: ['vocal', 'suara'], minusone: ['instrumental'],
  karaoke: ['instrumental', 'vokal'], gema: ['reverb'],
  cempreng: ['nada', 'pitch'], berat: ['nada', 'pitch'],
  persegi: ['square', '1:1'], kotak: ['square', 'persegi'],
  melebar: ['landscape', 'horizontal'], tiduran: ['landscape', 'horizontal'],
  ambil: ['ekstrak', 'extract'], pisahin: ['pisah', 'split', 'ekstrak'],
  suaranya: ['audio', 'suara'], lagunya: ['audio', 'musik'],
  fotonya: ['gambar', 'image'], vidionya: ['video'],
  // v5.29.0: kata sehari-hari panel khusus Media Lab.
  dihilangin: ['hapus', 'remove'], latarnya: ['latar', 'background'],
  backgroundnya: ['background', 'latar'], transparan: ['latar', 'background'],
  rapat: ['transkrip', 'transcription'], rapatku: ['transkrip', 'transcription'],
  transkripsi: ['transkrip', 'transcription'], transcribe: ['transkrip'],
  watermark: ['watermark', 'tanda', 'air'],
  // v5.40.0: kata umum kebutuhan samar + istilah sosmed sehari-hari.
  ngonten: ['konten', 'content', 'posting'],
  sosmed: ['sosial', 'media', 'posting'], medsos: ['sosial', 'media', 'posting'],
  branding: ['brand', 'merek', 'logo'],
  viral: ['hook', 'fyp'], promosi: ['jualan', 'promo', 'promosi'],
  wa: ['whatsapp'], watsap: ['whatsapp', 'wa'], wasap: ['whatsapp', 'wa'],
  // v5.45.0: kategori extract/analyze/rate/improve/meta (Fabric ringan).
  intisari: ['wawasan', 'intisari'], wawasan: ['intisari', 'wawasan'],
  klaim: ['klaim', 'bedah'], cek: ['bedah', 'klaim', 'cek'],
  captionku: ['caption', 'nilai', 'kontenku'],
  kontenku: ['nilai', 'kontenku', 'konten'],
  promptku: ['prompt', 'perbaiki'], tulisanku: ['tulisanku', 'tulisan', 'perbaiki'],
  rapikan: ['perbaiki', 'rapikan'], nilaiin: ['nilai', 'kontenku'],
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
      'sell online', 'jual produk', 'promosi produk', 'promosiin produk',
      'jualan di wa', 'jualan di whatsapp', 'jualan lewat wa',
      'jualan lewat whatsapp', 'jualan via wa', 'sell on whatsapp',
      'deskripsi produk', 'product description'],
    words: ['jualan', 'dagang', 'olshop', 'affiliate', 'afiliate', 'affiliasi',
      'lapak', 'jualin', 'selling', 'sell', 'promosi', 'promosiin', 'promo',
      'promote', 'promotion', 'marketing', 'tiktok', 'ig', 'instagram',
      'whatsapp', 'wa'],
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
    words: ['lagu', 'lirik', 'nyanyi', 'song', 'lyrics', 'musik', 'music'],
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
  { phrases: ['bikin hasteg', 'hashtag buat', 'hashtag ig',
      'hashtag tiktok', 'hashtag instagram', 'hasteg ig'],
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
  { phrases: ['konten viral', 'video viral', 'vidio viral', 'biar fyp',
      'masuk fyp', 'pengen fyp'],
    words: ['viral'],
    tools: [
      ['creator-hook-generator',
        'Kalimat pembuka dan ide hook untuk kontenmu — tidak ada tool yang bisa menjanjikan viral atau FYP.',
        'Opening lines and hook ideas for your content — no tool can promise going viral or FYP.'],
      ['creator-content-idea-generator',
        'Ide konten dari topik dan penonton yang kamu tuju.',
        'Content ideas from your topic and audience.'],
    ] },
  { phrases: ['video pendek', 'vidio pendek', 'short video', 'konten video',
      'video promosi', 'promosi video', 'video tiktok', 'vidio tiktok',
      'video reels', 'bikin reels'],
    words: ['reels', 'shorts'],
    tools: [
      ['creator-video-script-generator',
        'Naskah video pendek dari idemu, siap direkam.',
        'A short-video script from your idea, ready to record.'],
      ['creator-hook-generator',
        'Kalimat pembuka yang membuat penonton betah menonton.',
        'Opening lines that keep viewers watching.'],
      ['clipper-long-video-to-short-video',
        'Kalau bahanmu video panjang: diarahkan jadi klip pendek siap posting.',
        'If your material is a long video: turn it into short clips ready to post.'],
    ] },
  { phrases: ['bingung mau bikin konten', 'ide konten', 'content ideas',
      'kehabisan ide', 'mau bikin konten apa', 'ide ngonten',
      'bingung ngonten'],
    words: ['bingung', 'ide', 'konten', 'ngonten', 'content'],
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
  { phrases: ['bikin logo', 'logo buat', 'make a logo', 'logo usaha', 'logo toko',
      'branding usaha', 'branding toko', 'identitas merek', 'brand identity'],
    words: ['logo', 'lambang', 'merek', 'branding', 'brand'],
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
  { phrases: ['bikin email', 'email buat', 'email kantor',
      'email kerja', 'write an email', 'surat lamaran'],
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
  { phrases: ['artikel blog', 'bikin artikel', 'write a blog', 'blog article',
      'tulisan blog'],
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
  // v5.45.0: kategori kosong ala Fabric versi ringan — ambil
  // wawasan (extract), bedah klaim (analyze), nilai konten (rate),
  // perbaiki tulisan/prompt (improve/meta). Tulisan sendiri.
  { phrases: ['ambil intisari', 'intisari artikel', 'ambil wawasan',
      'wawasan dari', 'poin penting dari', 'insight dari',
      'extract insights', 'key insights'],
    words: ['intisari', 'wawasan', 'insight'],
    tools: [
      ['writing-ambil-wawasan',
        'Ambil intisari dan wawasan terpenting dari teksmu, lengkap kutipan pendukungnya.',
        'Pull the key insights from your text, with supporting quotes.'],
      ['writing-summarizer',
        'Kalau cukup ringkasan kalimat terpenting: langsung di perangkatmu.',
        'If a key-sentence summary is enough: right on your device.'],
    ] },
  { phrases: ['cek klaim', 'bedah klaim', 'klaim ini bener',
      'klaim ini benar', 'bener ga klaim', 'benar tidak klaim',
      'check this claim', 'cek kebenaran'],
    words: ['klaim'],
    tools: [
      ['writing-bedah-klaim',
        'Bedah klaimnya: mana yang didukung bahanmu, mana yang belum terverifikasi — tanpa mengarang vonis.',
        'Break down the claims: what your material supports, what is unverified — no invented verdicts.'],
    ] },
  { phrases: ['nilai caption', 'nilai konten', 'kasih nilai',
      'nilaiin konten', 'nilaiin caption', 'rate my',
      'seberapa bagus konten', 'seberapa bagus caption'],
    words: ['captionku', 'kontenku', 'nilaiin'],
    tools: [
      ['creator-nilai-kontenku',
        'Nilai kontenmu per aspek dengan alasan dan perbaikan prioritas — penilaian model, bukan jaminan viral.',
        'Rate your content per aspect with reasons and priority fixes — a model judgment, not a viral guarantee.'],
      ['creator-content-analyzer',
        'Analisis lebih dalam soal hook, struktur, dan retensi kontenmu.',
        'A deeper analysis of your hook, structure, and retention.'],
    ] },
  { phrases: ['rapikan tulisan', 'rapikan tulisanku',
      'perbaiki tulisanku', 'polish my writing', 'improve my writing'],
    words: ['tulisanku'],
    tools: [
      ['writing-perbaiki-tulisanku',
        'Rapikan tulisanmu supaya jelas dan enak dibaca, maksud dan faktanya tetap punyamu.',
        'Polish your writing so it reads clearly, keeping your meaning and facts.'],
      ['writing-grammar-assistant',
        'Kalau fokusnya ejaan dan tata bahasa saja.',
        'If the focus is spelling and grammar only.'],
    ] },
  { phrases: ['rapikan prompt', 'perbaiki prompt', 'promptku',
      'improve my prompt', 'prompt yang bagus'],
    words: ['promptku'],
    tools: [
      ['writing-perbaiki-promptku',
        'Rapikan prompt AI-mu: tujuan, bahan, batasan, dan bentuk hasil dibuat jelas.',
        'Improve your AI prompt: goal, material, limits, and output shape made clear.'],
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
    // Satu kata pengguna hanya dihitung sekali per kelompok niat,
    // supaya typo yang mirip dua kata penanda ("jualann" mirip
    // "jualan" dan "jualin") tidak menggelembungkan skor (v5.40.0).
    const usedTokens = new Set<number>();
    for (const word of intent.words) {
      const hit = tokens.findIndex((t, i) => !usedTokens.has(i)
        && (t === word
          || (word.length >= 5 && t.length >= 4
            && editDistance(word, t) <= 1)));
      if (hit >= 0) { score += 1; usedTokens.add(hit); }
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

/* ---------- Dua kebutuhan dalam satu kalimat (v5.28.0) ----------
 * "mau jualan di tiktok sekalian bikin lagu ultah" berisi dua
 * kebutuhan. Kalimat dipecah pada kata penghubung yang jelas
 * (sekalian, terus, lalu, dan juga, plus, and also, ...), tiap
 * potongan disarankan sendiri dan diberi label potongan kalimat
 * pengguna. Bila pecahan tidak menghasilkan saran, kalimat utuh
 * tetap dipakai — tidak ada kebutuhan yang hilang diam-diam. */

export interface ToolSuggestionGroup {
  label: string; // potongan kalimat pengguna sendiri
  suggestions: ToolSuggestion[];
}

const NEED_CONNECTORS = [
  'sekalian', 'sekaligus', 'dan juga', 'terus juga', 'abis itu',
  'habis itu', 'setelah itu', 'and also', 'also i want', 'plus',
  'terus', 'trus', 'lalu', 'kemudian', ';',
];


/* Pemecahan TANPA kata penghubung (v5.29.0): "jualan tiktok lagu
 * ultah", "bikin caption jualan bikin lagu ultah", "sell on tiktok
 * birthday song". Aman-aturan: hanya pecah bila kedua sisi punya
 * kata kepala kebutuhan yang kuat dari keluarga berbeda, saran
 * kedua sisi terbaca, dan batasnya bukan kata tujuan ("buat ultah
 * pacar" adalah tujuan kebutuhan pertama, bukan kebutuhan kedua).
 * Keluarga yang lazim jadi satu kebutuhan (caption untuk jualan,
 * hashtag untuk caption, akor untuk lagu) tidak dipecah kecuali
 * ada kata kerja pembuat yang diulang ("bikin caption ... bikin
 * hashtag ..."). Bila ragu, kalimat utuh tetap dipakai. */
const HEAD_FAMILIES: Record<string, string> = {
  jualan: 'selling', dagang: 'selling', olshop: 'selling',
  sell: 'selling', selling: 'selling', affiliate: 'selling',
  afiliate: 'selling', lapak: 'selling',
  lagu: 'song', lirik: 'song', song: 'song', lyrics: 'song',
  nyanyi: 'song',
  caption: 'caption', kapsyen: 'caption', kepsyen: 'caption',
  hashtag: 'hashtag', hasteg: 'hashtag', hastag: 'hashtag',
  klip: 'clip', clip: 'clip', clips: 'clip', cuplikan: 'clip',
  logo: 'logo', lambang: 'logo',
  poster: 'poster', thumbnail: 'poster', spanduk: 'poster',
  banner: 'poster', sampul: 'poster',
  email: 'email', surel: 'email',
  cerita: 'story', dongeng: 'story', story: 'story', puisi: 'story',
  artikel: 'article', blog: 'article', karangan: 'article',
  subtitle: 'subtitle', subtitel: 'subtitle',
  akor: 'chord', chord: 'chord', gitar: 'chord',
  warna: 'color', palet: 'color', palette: 'color', pastel: 'color',
  naskah: 'script', skrip: 'script', script: 'script',
  hook: 'hook', review: 'review', ulasan: 'review',
  terjemahin: 'translate', terjemah: 'translate', translate: 'translate',
  ringkas: 'summarize', rangkum: 'summarize', summarize: 'summarize',
  bekgron: 'background',
};
const RELATED_FAMILIES = new Set([
  'caption|selling', 'hashtag|selling', 'caption|hashtag',
  'hook|selling', 'caption|hook', 'logo|selling', 'poster|selling',
  'chord|song', 'color|logo', 'color|poster', 'clip|script',
  'clip|subtitle', 'clip|poster', 'article|summarize',
  'article|translate', 'email|translate', 'review|selling',
]);
const ACTION_VERBS = new Set([
  'bikin', 'bikinin', 'buat', 'buatin', 'membuat', 'make', 'write',
  'create', 'generate',
]);
const PURPOSE_WORDS = new Set([
  'buat', 'untuk', 'for', 'di', 'ke', 'dari', 'at', 'on', 'in', 'to',
]);
const PLATFORM_WORDS = new Set([
  'tiktok', 'ig', 'instagram', 'youtube', 'reels', 'shorts', 'fb',
  'facebook', 'wa', 'whatsapp', 'watsap', 'wasap', 'whatsap',
]);

function familiesOf(tokens: string[]): Set<string> {
  const fams = new Set<string>();
  for (const t of tokens) {
    const fam = HEAD_FAMILIES[t];
    if (fam) fams.add(fam);
  }
  return fams;
}

function dedupeGroups(groups: ToolSuggestionGroup[]): ToolSuggestionGroup[] {
  const seen = new Set<string>();
  for (const group of groups) {
    group.suggestions = group.suggestions.filter((s) => {
      if (seen.has(s.toolId)) return false;
      seen.add(s.toolId);
      return true;
    });
  }
  return groups.filter((g) => g.suggestions.length > 0);
}

function splitWithoutConnector(
  sentence: string, validToolIds: Set<string>): ToolSuggestionGroup[] | null {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  if (words.length < 3) return null;
  const tokens = words.map((w) => casualTokens(w)[0] ?? '');
  let best: { score: number; groups: ToolSuggestionGroup[] } | null = null;
  for (let i = 1; i < words.length; i += 1) {
    const leftTokens = tokens.slice(0, i);
    const rightTokens = tokens.slice(i);
    // Batas kata tujuan/preposisi: sisi kanan adalah tujuan atau
    // keterangan kebutuhan kiri ("jualan ... buat ultah pacar").
    if (PURPOSE_WORDS.has(leftTokens[leftTokens.length - 1])) continue;
    if (ACTION_VERBS.has(leftTokens[leftTokens.length - 1])) continue;
    if (PURPOSE_WORDS.has(rightTokens[0]) && rightTokens[0] !== 'buat') continue;
    if (PLATFORM_WORDS.has(rightTokens[0])) continue;
    // "buat lagu ..." = kata kerja; "buat ultah ..." = tujuan.
    if (rightTokens[0] === 'buat' && !HEAD_FAMILIES[rightTokens[1] ?? '']) continue;
    const leftFams = familiesOf(leftTokens);
    const rightFams = familiesOf(rightTokens);
    if (leftFams.size === 0 || rightFams.size === 0) continue;
    if ([...leftFams].some((f) => rightFams.has(f))) continue;
    const repeatedVerb = ACTION_VERBS.has(rightTokens[0]);
    const related = [...leftFams].some((a) => [...rightFams].some((b) =>
      RELATED_FAMILIES.has([a, b].sort().join('|'))));
    if (related && !repeatedVerb) continue;
    const leftLabel = words.slice(0, i).join(' ');
    const rightLabel = words.slice(i).join(' ');
    const leftSug = suggestTools(leftLabel, validToolIds);
    const rightSug = suggestTools(rightLabel, validToolIds);
    if (!leftSug.length || !rightSug.length) continue;
    if (leftSug[0].toolId === rightSug[0].toolId) continue;
    const minTop = Math.min(leftSug[0].score, rightSug[0].score);
    const maxTop = Math.max(leftSug[0].score, rightSug[0].score);
    // Kedua sisi harus terbaca kuat; minimal satu sisi frasa kuat.
    if (minTop < 10 || maxTop < 20) continue;
    let score = minTop * 2 + leftSug[0].score + rightSug[0].score;
    if (repeatedVerb) score += 20;
    if (HEAD_FAMILIES[rightTokens[0]]) score += 15;
    if (!best || score > best.score) {
      best = { score, groups: [
        { label: leftLabel, suggestions: leftSug },
        { label: rightLabel, suggestions: rightSug },
      ] };
    }
  }
  if (!best) return null;
  const groups = dedupeGroups(best.groups);
  return groups.length >= 2 ? groups : null;
}

/* Tiga/empat/lima/enam/tujuh kebutuhan (v5.30.0/v5.31.0/v5.35.0/
 * v5.37.0/v5.38.0): "jualan tiktok lagu ultah caption ig" dipisah
 * tiga kelompok, "jualan tiktok lagu ultah caption ig logo toko"
 * empat kelompok, "... email kantor" lima kelompok,
 * "... artikel blog" enam kelompok, dan "... palet warna" tujuh
 * kelompok, hanya bila semua
 * potongan sama-sama kuat (skor teratas tiap potongan >= 20),
 * keluarga kebutuhannya berbeda semua, dan batasnya lolos
 * pengaman yang sama seperti pemecahan dua kebutuhan. Keluarga
 * terkait hanya boleh bila potongan berikutnya diawali kata
 * kerja pembuat yang diulang. Bila ragu sedikit saja, tidak
 * dipecah. */
function splitManyWithoutConnector(
  sentence: string, validToolIds: Set<string>,
  count: number): ToolSuggestionGroup[] | null {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  if (words.length < count * 2) return null;
  const tokens = words.map((w) => casualTokens(w)[0] ?? '');
  const boundaryOk = (i: number): boolean => {
    const leftLast = tokens[i - 1];
    const rightFirst = tokens[i];
    if (PURPOSE_WORDS.has(leftLast) || ACTION_VERBS.has(leftLast)) return false;
    if (PLATFORM_WORDS.has(rightFirst)) return false;
    if (PURPOSE_WORDS.has(rightFirst) && rightFirst !== 'buat') return false;
    if (rightFirst === 'buat' && !HEAD_FAMILIES[tokens[i + 1] ?? '']) return false;
    return true;
  };
  let best: { score: number; groups: ToolSuggestionGroup[] } | null = null;
  // Semua kombinasi batas: potongan minimal 2 kata, kecuali
  // potongan terakhir boleh 2 kata juga ("logo toko").
  const bounds: number[][] = [];
  const choose = (start: number, left: number, acc: number[]) => {
    if (left === 0) { bounds.push([...acc]); return; }
    for (let i = start; i <= words.length - 2 * (left + 1) + 2; i += 1) {
      if (i - (acc[acc.length - 1] ?? 0) < 2) continue;
      if (!boundaryOk(i)) continue;
      acc.push(i); choose(i + 2, left - 1, acc); acc.pop();
    }
  };
  choose(2, count - 1, []);
  for (const cuts of bounds) {
    const edges = [0, ...cuts, words.length];
    const segments = edges.slice(0, -1).map((a, k) => words.slice(a, edges[k + 1]));
    const segTokens = edges.slice(0, -1).map((a, k) => tokens.slice(a, edges[k + 1]));
    const segFams = segTokens.map(familiesOf);
    if (segFams.some((f) => f.size === 0)) continue;
    let clash = false;
    for (let a = 0; a < count && !clash; a += 1) {
      for (let b = a + 1; b < count; b += 1) {
        if ([...segFams[a]].some((f) => segFams[b].has(f))) clash = true;
        // Keluarga terkait hanya menghalangi potongan yang
        // bersebelahan (caption untuk jualan); kebutuhan lain
        // yang terpisah kebutuhan lain di tengah tetap berdiri
        // sendiri ("jualan tiktok lagu ultah caption ig").
        const related = b === a + 1 && [...segFams[a]].some((x) =>
          [...segFams[b]].some((y) =>
            RELATED_FAMILIES.has([x, y].sort().join('|'))));
        if (related && !ACTION_VERBS.has(segTokens[b][0])) clash = true;
      }
    }
    if (clash) continue;
    const groups = segments.map((seg) => ({
      label: seg.join(' '),
      suggestions: suggestTools(seg.join(' '), validToolIds),
    }));
    if (groups.some((g) => !g.suggestions.length)) continue;
    const tops = groups.map((g) => g.suggestions[0]);
    if (new Set(tops.map((t) => t.toolId)).size < count) continue;
    if (Math.min(...tops.map((t) => t.score)) < 20) continue;
    const score = tops.reduce((sum, t) => sum + t.score, 0)
      + Math.min(...tops.map((t) => t.score)) * 2;
    if (!best || score > best.score) best = { score, groups };
  }
  if (!best) return null;
  const groups = dedupeGroups(best.groups);
  return groups.length >= count ? groups : null;
}

export function suggestToolGroups(
  sentence: string, validToolIds: Set<string>): ToolSuggestionGroup[] {
  let parts = [sentence];
  for (const connector of NEED_CONNECTORS) {
    const next: string[] = [];
    for (const part of parts) {
      const pattern = connector === ';'
        ? /;/
        : new RegExp(`\\b${connector.replace(/ /g, '\\s+')}\\b`, 'i');
      next.push(...part.split(pattern));
    }
    parts = next;
  }
  const cleaned = parts.map((p) => p.trim().replace(/^[,.\s]+|[,.\s]+$/g, ''))
    .filter((p) => p.length >= 3);
  if (cleaned.length >= 2) {
    // Tiap potongan penghubung masih boleh berisi beberapa
    // kebutuhan tanpa penghubung ("jualan tiktok sekalian lagu
    // ultah caption ig" -> tiga kelompok; potongan berisi enam
    // kebutuhan + satu kebutuhan lain -> tujuh kelompok), dengan
    // pengaman yang sama.
    const groups: ToolSuggestionGroup[] = [];
    for (const label of cleaned) {
      const sub = splitManyWithoutConnector(label, validToolIds, 6)
        ?? splitManyWithoutConnector(label, validToolIds, 5)
        ?? splitManyWithoutConnector(label, validToolIds, 4)
        ?? splitManyWithoutConnector(label, validToolIds, 3)
        ?? splitWithoutConnector(label, validToolIds);
      if (sub) groups.push(...sub);
      else {
        const suggestions = suggestTools(label, validToolIds);
        if (suggestions.length) groups.push({ label, suggestions });
      }
    }
    if (groups.length >= 2) {
      // Tool yang sama tidak diulang di kelompok berikutnya.
      return dedupeGroups(groups);
    }
  }
  const seven = splitManyWithoutConnector(sentence, validToolIds, 7);
  if (seven) return seven;
  const six = splitManyWithoutConnector(sentence, validToolIds, 6);
  if (six) return six;
  const five = splitManyWithoutConnector(sentence, validToolIds, 5);
  if (five) return five;
  const four = splitManyWithoutConnector(sentence, validToolIds, 4);
  if (four) return four;
  const three = splitManyWithoutConnector(sentence, validToolIds, 3);
  if (three) return three;
  const juxtaposed = splitWithoutConnector(sentence, validToolIds);
  if (juxtaposed) return juxtaposed;
  const whole = suggestTools(sentence, validToolIds);
  return whole.length ? [{ label: sentence.trim(), suggestions: whole }] : [];
}

/* ---------- Pertanyaan penjelas untuk kalimat samar (v5.40.0) ----------
 * "mau bikin konten", "bantuin dong buat sosmed", "pengen
 * promosi", "buat usaha kecilku": maksudnya terbaca sebagian,
 * tetapi bentuk kebutuhannya belum jelas. Daripada saran lemah
 * atau jalan buntu, aplikasi bertanya singkat dengan pilihan
 * yang bisa diklik; tiap pilihan adalah kebutuhan nyata yang
 * sudah didukung saran tool, dan kliknya menggabungkan kata
 * pengguna yang sudah ada dengan kata pilihan itu ("pengen
 * promosi" + video pendek -> saran video promosi). Aturan tetap
 * (bukan AI). Kalimat yang sudah jelas tidak diganggu: saran
 * kuat (frasa penanda), dua kebutuhan atau lebih, atau kata
 * kebutuhan yang spesifik (caption, logo, lagu, ...) langsung
 * disarankan seperti sebelumnya. */

export interface ClarifyChoice {
  key: string;
  labelId: string;
  labelEn: string;
  // Kata kebutuhan nyata yang digabungkan ke kalimat pengguna.
  query: string;
}

export interface NeedClarification {
  choices: ClarifyChoice[];
}

const CLARIFY_CHOICES: ClarifyChoice[] = [
  { key: 'selling', labelId: 'Jualan / promosi produk',
    labelEn: 'Sell / promote a product', query: 'jualan promosi produk' },
  { key: 'video', labelId: 'Konten video pendek',
    labelEn: 'Short video content', query: 'video pendek' },
  { key: 'caption', labelId: 'Caption & hashtag',
    labelEn: 'Caption & hashtags', query: 'bikin caption hashtag' },
  { key: 'music', labelId: 'Lagu / musik',
    labelEn: 'Song / music', query: 'bikin lagu' },
  { key: 'design', labelId: 'Logo & desain',
    labelEn: 'Logo & design', query: 'bikin logo' },
  { key: 'writing', labelId: 'Tulisan / email',
    labelEn: 'Writing / email', query: 'email kantor artikel blog' },
];

// Kata umum yang bentuk kebutuhannya belum jelas.
const VAGUE_MARKERS = [
  'konten', 'kontenku', 'ngonten', 'sosmed', 'sosmedku', 'medsos',
  'promosi', 'promosiin', 'promo', 'usaha', 'usahaku', 'bisnis',
  'bisnisku', 'umkm', 'iklan', 'desain', 'design', 'tulisan',
  'posting', 'postingan', 'viral', 'video', 'vidio', 'toko', 'tokoku',
  'content', 'social', 'promote', 'promotion', 'marketing', 'business',
];
// Jualan tanpa platform/produk yang jelas juga samar; platform
// atau produk yang disebut membuatnya cukup jelas.
const VAGUE_SELLING_MARKERS = [
  'jualan', 'jualanku', 'dagang', 'jualin', 'olshop', 'olshopku',
  'lapak', 'sell', 'selling',
];
// Kata kebutuhan spesifik: kalimatnya sudah jelas, jangan ditanya.
const SPECIFIC_NEED_WORDS = [
  'caption', 'kapsyen', 'kepsyen', 'hashtag', 'hasteg', 'hastag',
  'logo', 'lambang', 'merek', 'branding', 'brand', 'lagu', 'lirik',
  'musik', 'music', 'song', 'lyrics', 'email', 'surel', 'artikel',
  'blog', 'klip', 'clip', 'poster', 'thumbnail', 'spanduk', 'banner',
  'naskah', 'skrip', 'script', 'subtitle', 'subtitel', 'akor', 'chord',
  'gitar', 'cerita', 'dongeng', 'story', 'puisi', 'pantun', 'review',
  'ulasan', 'hook', 'fyp', 'palet', 'palette', 'warna', 'ringkas',
  'rangkum', 'summarize', 'terjemahin', 'translate', 'grammar',
  'ultah', 'pacar', 'galau', 'tempo', 'bpm', 'sampul', 'brosur',
];

// Kalimat sangat samar yang hanya meminta bantuan tanpa menyebut
// kebutuhan apa pun (v5.42.0): "bantuin dong", "tolong dong",
// "bingung nih mau mulai dari mana", "gimana ya", English
// "help me please" / "where do I start". Pengguna seperti ini
// justru paling butuh ditanya pilihannya, bukan hanya diberi
// contoh kalimat. Kata "tolong" saja tidak dihitung (itu awalan
// sopan biasa, mis. "tolong bikin caption" sudah jelas dan
// dijaga pemeriksaan kata spesifik/saran kuat di bawah).
const HELP_SEEKING_WORDS = [
  'bantuin', 'bantu', 'bantuan', 'tolongin', 'bingung', 'help',
  'stuck', 'confused',
];
const HELP_SEEKING_PHRASES = [
  'tolong dong', 'gimana ya', 'gimana dong', 'mulai dari mana',
  'dari mana mulai', 'nggak tau', 'gak tau', 'ga tau',
  'nggak tahu', 'gak tahu', 'tidak tahu', 'belum tahu',
  'help me', 'need help', 'where do i start',
  'how do i start', 'what should i do', 'not sure',
  'don t know', 'do not know', 'no idea',
];

function isHelpSeeking(tokens: string[]): boolean {
  if (HELP_SEEKING_WORDS.some((w) => wordHit(w, tokens))) return true;
  const joined = ` ${tokens.join(' ')} `;
  return HELP_SEEKING_PHRASES.some((ph) => joined.includes(` ${ph} `));
}

/**
 * Apakah kalimat kebutuhan pengguna masih samar sehingga perlu
 * pertanyaan penjelas? Mengembalikan pilihan yang bisa diklik
 * (yang paling relevan didahulukan), atau null bila kalimatnya
 * sudah jelas / sama sekali belum terbaca (yang terakhir tetap
 * diberi contoh kalimat oleh UI, bukan pertanyaan). Kalimat
 * sangat samar yang hanya meminta bantuan ("bantuin dong")
 * juga ditanya pilihannya sejak v5.42.0.
 */
export function clarifyNeed(
  sentence: string, validToolIds: Set<string>): NeedClarification | null {
  const tokens = casualTokens(sentence);
  if (tokens.length === 0) return null;
  const groups = suggestToolGroups(sentence, validToolIds);
  // Dua kebutuhan atau lebih sudah jelas bentuknya.
  if (groups.length >= 2) return null;
  // Saran kuat (frasa penanda atau dua kata penanda sekelompok).
  const top = groups[0]?.suggestions[0]?.score ?? 0;
  if (top >= 20) return null;
  // Kata kebutuhan spesifik disebut: langsung sarankan saja.
  if (SPECIFIC_NEED_WORDS.some((w) => wordHit(w, tokens))) return null;
  const vague = VAGUE_MARKERS.filter((w) => wordHit(w, tokens));
  const vagueSelling = VAGUE_SELLING_MARKERS.some((w) => wordHit(w, tokens));
  if (vague.length === 0) {
    if (vagueSelling) {
      const clearSelling = [...PLATFORM_WORDS, 'produk', 'product',
        'barang', 'online'].some((w) => tokens.includes(w));
      if (clearSelling) return null;
    } else if (!isHelpSeeking(tokens)) {
      return null;
    }
  }
  // Pilihan yang paling nyambung dengan kata pengguna didahulukan.
  let firstKey = 'selling';
  if (vague.some((w) => ['konten', 'kontenku', 'ngonten', 'sosmed',
    'sosmedku', 'medsos', 'posting', 'postingan', 'viral', 'video',
    'vidio', 'content', 'social'].includes(w))) firstKey = 'video';
  else if (vague.some((w) => w === 'desain' || w === 'design')) {
    firstKey = 'design';
  } else if (vague.includes('tulisan')) firstKey = 'writing';
  const choices = [...CLARIFY_CHOICES].sort((a, b) =>
    (a.key === firstKey ? -1 : 0) - (b.key === firstKey ? -1 : 0));
  return { choices };
}

/* ---------- Saran operasi Media Lab dari kalimat bebas (v5.28.0, panel khusus v5.29.0) --
 * Pengguna menceritakan file-nya mau diapakan ("vidio ku kegedean
 * mau dikecilin", "suara rekamanku berisik banget", "foto ini mau
 * dibikin tegak buat story") dan aplikasi menyarankan operasi
 * Media Lab yang benar, bisa diklik untuk langsung memilihnya.
 * Aturan tetap (bukan AI), sama seperti saran tool. */

export interface MediaOpSuggestion {
  opId: string;
  reasonId: string;
  reasonEn: string;
  score: number;
}

interface OpIntent {
  phrases: string[];
  words: string[];
  ops: [string, string, string][]; // opId, alasan id, alasan en
}

const OP_INTENTS: OpIntent[] = [
  { phrases: ['kegedean', 'mau dikecilin', 'ukuran file', 'file terlalu besar',
      'too big', 'shrink my video', 'make it smaller', 'dikecilin dong',
      'ngecilin vidio', 'ngecilin video'],
    words: ['kegedean', 'kebesaran', 'dikecilin', 'ngecilin', 'shrink'],
    ops: [
      ['compress-video',
        'Kompres video supaya ukuran file-nya jauh lebih kecil.',
        'Compress the video so the file gets much smaller.'],
      ['image-compress',
        'Kalau file-nya gambar: kompres gambar jadi JPG yang lebih ringan.',
        'If it is an image: compress it into a lighter JPG.'],
    ] },
  { phrases: ['foto kegedean', 'gambar kegedean', 'kecilin foto',
      'kecilin gambar', 'shrink my photo', 'shrink my image'],
    words: [],
    ops: [
      ['image-compress',
        'Kompres gambar jadi JPG yang lebih ringan.',
        'Compress the image into a lighter JPG.'],
    ] },
  { phrases: ['dibikin tegak', 'bikin tegak', 'buat story', 'buat reels',
      'buat tiktok', 'make it vertical', 'for tiktok', 'for reels',
      'vidio tegak', 'video tegak', 'tegakin vidio'],
    words: ['tegak', 'tegakin', 'vertikal', 'vertical'],
    ops: [
      ['vertical-9-16',
        'Ubah video jadi vertikal 9:16 untuk TikTok/Reels/Shorts.',
        'Turn the video vertical 9:16 for TikTok/Reels/Shorts.'],
      ['image-resize-story',
        'Kalau file-nya gambar: ukuran story/reels 1080×1920.',
        'If it is an image: story/reels size 1080×1920.'],
    ] },
  { phrases: ['buat feed', 'jadi persegi', 'bikin kotak', 'make it square'],
    words: ['persegi', 'kotak'],
    ops: [
      ['square-1-1',
        'Ubah video jadi persegi 1:1 untuk feed.',
        'Turn the video square 1:1 for the feed.'],
      ['image-resize-1080',
        'Kalau file-nya gambar: persegi 1080×1080 untuk feed.',
        'If it is an image: square 1080×1080 for the feed.'],
    ] },
  { phrases: ['buat youtube', 'jadi lebar', 'make it landscape', 'layar lebar'],
    words: ['landscape', 'melebar', 'tiduran'],
    ops: [
      ['landscape-16-9',
        'Ubah video jadi landscape 16:9 untuk YouTube.',
        'Turn the video landscape 16:9 for YouTube.'],
      ['image-resize-thumb',
        'Kalau file-nya gambar: ukuran thumbnail YouTube 1280×720.',
        'If it is an image: YouTube thumbnail size 1280×720.'],
    ] },
  { phrases: ['ambil suaranya', 'ambil audionya', 'jadi mp3', 'extract audio',
      'pisahin suara', 'suara dari vidio', 'suara dari video'],
    words: ['ekstrak'],
    ops: [
      ['extract-audio-mp3',
        'Ambil suara dari video jadi file MP3.',
        'Extract the audio from the video as an MP3 file.'],
    ] },
  { phrases: ['jadi gif', 'bikin gif', 'make a gif'],
    words: ['gif'],
    ops: [
      ['gif-from-video',
        'Ubah potongan video jadi GIF animasi.',
        'Turn a piece of the video into an animated GIF.'],
    ] },
  { phrases: ['dicepetin', 'dipercepat', 'lebih cepat', 'speed up',
      'kecepetan lambat', 'terlalu lambat'],
    words: ['cepetin'],
    ops: [
      ['speed-2x',
        'Percepat video 2×, nada suara tetap wajar.',
        'Speed the video up 2× while keeping the pitch natural.'],
    ] },
  { phrases: ['dilambatin', 'diperlambat', 'lebih lambat', 'slow down',
      'terlalu cepat', 'kecepatan'],
    words: ['lambatin'],
    ops: [
      ['speed-05x',
        'Perlambat video jadi 0.5×, nada suara tetap wajar.',
        'Slow the video down to 0.5× while keeping the pitch natural.'],
    ] },
  { phrases: ['vidio miring', 'video miring', 'kebalik', 'terbalik',
      'rotate my video', 'diputar', 'putar vidio', 'putar video'],
    words: ['miring', 'kebalik', 'terbalik'],
    ops: [
      ['rotate-90',
        'Putar video 90° — memperbaiki video HP yang miring.',
        'Rotate the video 90° — fixes sideways phone videos.'],
      ['rotate-270',
        'Atau putar 270° bila arah miringnya sebaliknya.',
        'Or rotate 270° if it leans the other way.'],
      ['image-rotate-90',
        'Kalau file-nya gambar: putar gambar 90°.',
        'If it is an image: rotate the image 90°.'],
    ] },
  { phrases: ['flip selfie', 'cerminkan', 'mirror my', 'kebalik kanan kiri'],
    words: ['cermin', 'mirror'],
    ops: [
      ['mirror-video',
        'Cerminkan video horizontal (flip selfie).',
        'Mirror the video horizontally (selfie flip).'],
      ['image-flip-horizontal',
        'Kalau file-nya gambar: cerminkan gambar horizontal.',
        'If it is an image: mirror the image horizontally.'],
    ] },
  { phrases: ['suara kecil', 'suaranya kecil', 'kekecilan', 'terlalu pelan',
      'gedein suara', 'naikin volume', 'volume kecil', 'too quiet',
      'make it louder'],
    words: ['kekecilan'],
    ops: [
      ['normalize-loudness-video',
        'Rapikan volume video ke standar platform (-14 LUFS).',
        'Bring the video volume to the platform standard (-14 LUFS).'],
      ['normalize-loudness-mp3',
        'Kalau file-nya audio: rapikan volume ke -14 LUFS.',
        'If it is audio: bring the volume to -14 LUFS.'],
    ] },
  { phrases: ['jeda hening', 'banyak diamnya', 'heningnya dibuang',
      'remove silence', 'buang hening'],
    words: ['hening', 'bisu'],
    ops: [
      ['silence-remove-audio',
        'Buang jeda hening dari audio.',
        'Remove the silent gaps from the audio.'],
    ] },
  { phrases: ['berisik banget', 'suara berisik', 'banyak noise', 'kresek',
      'remove noise', 'dengung', 'noise-nya'],
    words: ['berisik', 'kresek', 'dengung', 'noise'],
    ops: [
      ['denoise-audio-mp3',
        'Kurangi noise audio (saringan klasik, bukan AI).',
        'Reduce audio noise (classic filtering, not AI).'],
      ['denoise-video',
        'Kalau file-nya video: kurangi noise suaranya.',
        'If it is a video: reduce its audio noise.'],
      ['voice-clarity-mp3',
        'Atau jernihkan suara bicara sekalian.',
        'Or clarify the speaking voice as well.'],
    ] },
  { phrases: ['suara kurang jelas', 'jernihin suara', 'biar jelas suaranya',
      'make voice clearer'],
    words: ['jernihin'],
    ops: [
      ['voice-clarity-mp3',
        'Jernihkan suara bicara (EQ + kompresi + normalisasi).',
        'Clarify the speaking voice (EQ + compression + normalization).'],
    ] },
  { phrases: ['ambil thumbnail', 'gambar sampul', 'frame pertama',
      'get a thumbnail'],
    words: ['thumbnail'],
    ops: [
      ['thumbnail-jpg',
        'Ambil frame pertama video jadi gambar JPG.',
        'Grab the first video frame as a JPG image.'],
    ] },
  { phrases: ['sensor latar', 'buramin latar', 'blur latar', 'blur background',
      'sensor wajah'],
    words: ['sensor', 'buramin'],
    ops: [
      ['video-blur',
        'Blur video untuk menyensor latar/wajah.',
        'Blur the video to censor background/faces.'],
      ['image-blur-bg-square',
        'Kalau file-nya gambar: persegi dengan latar blur.',
        'If it is an image: square with a blurred background.'],
    ] },
  { phrases: ['hitam putih', 'black and white', 'item putih'],
    words: ['bw', 'itemputih'],
    ops: [
      ['grade-bw',
        'Video jadi hitam-putih sinematik.',
        'Make the video cinematic black-and-white.'],
      ['image-grayscale',
        'Kalau file-nya gambar: gambar hitam-putih.',
        'If it is an image: black-and-white image.'],
    ] },
  { phrases: ['warna menyala', 'lebih hidup warnanya', 'warna pucat',
      'more vivid'],
    words: ['vivid'],
    ops: [
      ['grade-vivid',
        'Warna video lebih menyala (vivid).',
        'Make the video colors pop (vivid).'],
      ['image-vivid',
        'Kalau file-nya gambar: warna + kontras + tajam.',
        'If it is an image: color + contrast + sharpness.'],
    ] },
  { phrases: ['gaya jadul', 'kesan lawas', 'vintage look', 'film lama'],
    words: ['jadul', 'lawas', 'vintage', 'sepia'],
    ops: [
      ['grade-vintage',
        'Video berkesan film vintage.',
        'Give the video a vintage film look.'],
      ['image-sepia',
        'Kalau file-nya gambar: sepia vintage.',
        'If it is an image: vintage sepia.'],
    ] },
  { phrases: ['hapus metadata', 'buang lokasi', 'privasi file',
      'remove metadata', 'ada gps'],
    words: ['metadata', 'privasi', 'exif'],
    ops: [
      ['strip-metadata',
        'Hapus metadata video (GPS/perangkat) demi privasi.',
        'Strip video metadata (GPS/device) for privacy.'],
      ['image-strip-metadata',
        'Kalau file-nya gambar: hapus metadata/EXIF gambar.',
        'If it is an image: strip image metadata/EXIF.'],
      ['strip-metadata-audio',
        'Kalau file-nya audio: hapus metadata audio.',
        'If it is audio: strip audio metadata.'],
    ] },
  { phrases: ['gambar pecah', 'vidio burik', 'video burik', 'kurang tajam',
      'pertajam', 'sharpen'],
    words: ['burik', 'pecah'],
    ops: [
      ['video-sharpen',
        'Pertajam video dengan saringan klasik.',
        'Sharpen the video with a classic filter.'],
      ['image-upscale-2x',
        'Kalau file-nya gambar: perbesar 2× (Lanczos, bukan AI).',
        'If it is an image: enlarge 2× (Lanczos, not AI).'],
    ] },
  { phrases: ['perbesar gambar', 'gedein gambar', 'upscale'],
    words: ['upscale'],
    ops: [
      ['image-upscale-2x',
        'Perbesar gambar 2× (Lanczos, bukan AI).',
        'Enlarge the image 2× (Lanczos, not AI).'],
      ['image-upscale-4x',
        'Atau perbesar 4×.',
        'Or enlarge it 4×.'],
    ] },
  { phrases: ['diulang ulang', 'diulang-ulang', 'bikin loop', 'muter terus'],
    words: ['loop', 'diulang'],
    ops: [
      ['loop-3x',
        'Ulangi klip 3× untuk loop pendek sosmed.',
        'Repeat the clip 3× for a short social loop.'],
      ['boomerang',
        'Atau boomerang maju-mundur.',
        'Or a forward-backward boomerang.'],
    ] },
  { phrases: ['jalan mundur', 'dibalik urutannya', 'reverse video'],
    words: ['mundur'],
    ops: [
      ['video-reverse',
        'Balik urutan video + audio (reverse).',
        'Reverse the video + audio.'],
    ] },
  { phrases: ['hilangin vokal', 'buang vokal', 'jadi karaoke', 'minus one',
      'remove vocals'],
    words: ['karaoke', 'minusone'],
    ops: [
      ['instrumental-side-mp3',
        'Kurangi vokal tengah jadi instrumental (klasik, bukan AI).',
        'Reduce the center vocal into an instrumental (classic, not AI).'],
    ] },
  { phrases: ['ambil vokalnya', 'vokalnya saja', 'isolate vocals'],
    words: [],
    ops: [
      ['vocal-center-mp3',
        'Ambil vokal tengah stereo (klasik, bukan AI).',
        'Extract the stereo center vocal (classic, not AI).'],
    ] },
  { phrases: ['kasih gema', 'tambah reverb', 'suara bergema'],
    words: ['gema', 'reverb'],
    ops: [
      ['audio-reverb',
        'Tambah reverb vokal.',
        'Add vocal reverb.'],
    ] },
  { phrases: ['nada cempreng', 'turunin nada', 'naikin nada', 'pitch'],
    words: ['cempreng'],
    ops: [
      ['pitch-down',
        'Turunkan nada audio −3 semitone.',
        'Lower the audio pitch by 3 semitones.'],
      ['pitch-up',
        'Atau naikkan nada +3 semitone.',
        'Or raise the pitch by 3 semitones.'],
    ] },
  { phrases: ['gambar gelombang', 'waveform buat', 'buat podcast'],
    words: ['waveform'],
    ops: [
      ['waveform-png',
        'Gambar waveform audio untuk posting podcast/musik.',
        'An audio waveform image for podcast/music posts.'],
    ] },
  { phrases: ['jadi png', 'ke png', 'convert to png'],
    words: [],
    ops: [
      ['image-convert-png',
        'Ubah gambar jadi PNG.',
        'Convert the image to PNG.'],
    ] },
  { phrases: ['jadi jpg', 'ke jpg', 'convert to jpg'],
    words: [],
    ops: [
      ['image-convert-jpg',
        'Ubah gambar jadi JPG.',
        'Convert the image to JPG.'],
    ] },
  { phrases: ['jadi wav', 'ke wav'],
    words: ['wav'],
    ops: [
      ['audio-to-wav',
        'Ubah audio jadi WAV.',
        'Convert the audio to WAV.'],
    ] },
  // v5.30.0: panel khusus lain — PDF, OCR, meme, slideshow/kolase,
  // kartu kutipan, gabung/potong video, auto-clipper, smart crop,
  // generator musik, bakar caption, BPM. Klik saran menggeser +
  // menyorot + memfokuskan panel/bagiannya di App.tsx.
  { phrases: ['ringkas pdf', 'pdf mau diringkas', 'ambil teks pdf',
      'isi pdf', 'baca pdf', 'pdf jadi teks', 'extract pdf',
      'summarize my pdf', 'pdf summary', 'ringkasin pdf'],
    words: ['pdf'],
    ops: [
      ['panel:pdf',
        'Buka panel PDF Assistant Lokal — teks per halaman diekstrak dan diringkas di perangkatmu.',
        'Open the Local PDF Assistant panel — text per page is extracted and summarized on your device.'],
    ] },
  { phrases: ['tulisan di screenshot', 'screenshot jadi teks',
      'ambil tulisan', 'tulisan di foto', 'tulisan di gambar',
      'teks dari gambar', 'teks dari foto', 'foto dokumen',
      'scan dokumen', 'read text from', 'text from image',
      'text from photo', 'screenshot text', 'tulisannya diambil',
      'tulisannya mau diambil', 'tulisan mau diambil'],
    words: ['ocr', 'screenshot'],
    ops: [
      ['panel:ocr',
        'Buka panel OCR Gambar Lokal — tulisan di gambar/screenshot diambil jadi teks di perangkatmu.',
        'Open the Local Image OCR panel — writing in an image/screenshot becomes text on your device.'],
    ] },
  { phrases: ['bikin meme', 'jadi meme', 'make a meme', 'teks meme',
      'meme dari foto', 'meme lucu'],
    words: ['meme'],
    ops: [
      ['panel:meme',
        'Buka bagian Teks Meme — tulis teks atas/bawah untuk fotomu.',
        'Open the Meme Text section — add top/bottom text to your photo.'],
    ] },
  { phrases: ['jadi slideshow', 'foto jadi vidio', 'foto jadi video',
      'slideshow foto', 'photos into a video', 'make a slideshow',
      'foto-foto jadi', 'slaidso'],
    words: ['slideshow'],
    ops: [
      ['panel:slideshow',
        'Buka bagian Slideshow — beberapa gambar jadi video dengan zoom halus + crossfade.',
        'Open the Slideshow section — several images become a video with smooth zoom + crossfade.'],
    ] },
  { phrases: ['bikin kolase', 'kolase foto', 'make a collage',
      'photo collage', 'gabungin foto', 'foto digabung'],
    words: ['kolase', 'collage'],
    ops: [
      ['panel:collage',
        'Buka bagian Kolase Grid — beberapa gambar digabung jadi satu grid.',
        'Open the Collage Grid section — several images combined into one grid.'],
    ] },
  { phrases: ['kartu kutipan', 'quote card', 'kutipan jadi gambar',
      'kata mutiara jadi gambar', 'bikin kutipan'],
    words: ['kutipan'],
    ops: [
      ['panel:quote-card',
        'Buka bagian Kartu Kutipan 1080×1080 — teks kutipanmu jadi gambar persegi.',
        'Open the Quote Card 1080×1080 section — your quote text becomes a square image.'],
    ] },
  { phrases: ['gabungin vidio', 'gabungin video', 'gabung dua vidio',
      'gabung dua video', 'sambung vidio', 'sambung video',
      'merge videos', 'join videos', 'vidio digabung', 'video digabung',
      'gabungin dua', 'gabung dua', 'jadi satu vidio', 'jadi satu video',
      'merge two videos', 'join two videos'],
    words: [],
    ops: [
      ['panel:merge-video',
        'Buka bagian Gabung Video — file utama digabung dengan video kedua (hasil 720p).',
        'Open the Merge Video section — the main file is merged with a second video (720p result).'],
    ] },
  { phrases: ['potong dari detik', 'potong segmen', 'ambil bagian vidio',
      'ambil bagian video', 'cut from second', 'trim my video',
      'potong bagian', 'motong bagian', 'potong vidio dari',
      'potong video dari', 'dari detik'],
    words: ['trim'],
    ops: [
      ['panel:trim-segment',
        'Buka bagian Potong Segmen — tentukan detik mulai–selesai yang mau diambil.',
        'Open the Cut Segment section — set the start–end seconds to keep.'],
    ] },
  { phrases: ['cariin klip', 'klip terbaik', 'momen seru', 'best clips',
      'find clips', 'klip otomatis', 'auto clipper', 'auto-clipper'],
    words: [],
    ops: [
      ['panel:auto-clipper',
        'Buka panel Auto-Clipper — usulan klip 15–60 detik terbaik dari videomu, alasannya ditampilkan (aturan tetap, bukan prediksi viral AI).',
        'Open the Auto-Clipper panel — suggested best 15–60 second clips from your video, with reasons shown (fixed rules, not AI viral prediction).'],
    ] },
  { phrases: ['crop ngikutin wajah', 'ngikutin muka', 'follow my face',
      'crop wajah', 'smart crop', 'wajah tetap di tengah'],
    words: [],
    ops: [
      ['panel:smart-crop',
        'Buka panel Smart Crop Wajah — crop vertikal 9:16 mengikuti posisi wajah (deteksi klasik, bukan AI).',
        'Open the Face Smart Crop panel — vertical 9:16 crop following the face (classic detection, not AI).'],
    ] },
  { phrases: ['buatin musik', 'bikin backing track', 'musik bebas lisensi',
      'generate music', 'make background music', 'musik instrumental buat',
      'bikin musik latar sendiri'],
    words: [],
    ops: [
      ['panel:music-generator',
        'Buka panel Generator Musik Lokal — backing track dibuat di perangkatmu dari aturan teori musik (sintesis prosedural, bukan model AI).',
        'Open the Local Music Generator panel — a backing track made on your device from music-theory rules (procedural synthesis, not an AI model).'],
    ] },
  { phrases: ['caption nempel', 'subtitle nempel', 'bakar subtitle',
      'burn subtitles', 'caption permanen', 'subtitle permanen'],
    words: [],
    ops: [
      ['panel:burn-caption',
        'Buka bagian Caption Burn-in — subtitle SRT dibakar ke piksel video agar tampil di semua platform.',
        'Open the Caption Burn-in section — SRT subtitles are burned into the video pixels so they show on every platform.'],
    ] },
  { phrases: ['tempo lagu ini berapa', 'cek bpm', 'detect bpm',
      'berapa bpm', 'bpm lagu ini'],
    words: [],
    ops: [
      ['panel:bpm',
        'Buka bagian BPM Analyzer — tempo audio dideteksi lokal (estimasi klasik, bukan AI).',
        'Open the BPM Analyzer section — audio tempo detected locally (classic estimate, not AI).'],
    ] },
  // v5.29.0: operasi berpanel sendiri — saran membuka panelnya
  // (id 'panel:...' diarahkan App.tsx dengan scroll + fokus).
  { phrases: ['jadi tulisan', 'jadi teks', 'rekaman rapat', 'rapatku mau',
      'omongan jadi', 'suara jadi teks', 'ketikin rekaman',
      'speech to text', 'audio to text', 'voice to text',
      'meeting recording', 'recording into text', 'transcribe my',
      'transkripsi rekaman', 'rekaman jadi'],
    words: ['transkripsi', 'transkrip', 'transcribe', 'transcription'],
    ops: [
      ['panel:transcription',
        'Buka panel Transkripsi & Subtitle Lokal — omongan di rekamanmu diubah jadi teks di perangkatmu.',
        'Open the Local Transcription & Subtitles panel — speech in your recording becomes text on your device.'],
    ] },
  { phrases: ['hapus latar', 'hilangin latar', 'latarnya dihilangin',
      'latarnya mau dihilangin', 'latarnya hilangin',
      'backgroundnya dihilangin', 'hapus background',
      'hilangin background', 'remove background',
      'remove the background', 'jadi transparan', 'latarnya dibuang',
      'background remover'],
    words: ['bekgron'],
    ops: [
      ['panel:remove-background',
        'Buka panel Hapus Latar Gambar Lokal — latar fotomu jadi PNG transparan di perangkatmu.',
        'Open the Local Image Background Remover panel — your photo background becomes a transparent PNG on your device.'],
    ] },
  { phrases: ['tanda air', 'kasih watermark', 'tambah watermark',
      'add a watermark', 'watermark my video', 'logo di videoku',
      'logo di video', 'nama di video', 'username di video',
      'kasih logo di'],
    words: ['watermark'],
    ops: [
      ['panel:watermark',
        'Buka bagian Watermark teks — tulis nama/@username yang mau tampil di videomu (teks, bukan gambar logo).',
        'Open the text Watermark section — type the name/@username to show on your video (text, not a logo image).'],
    ] },
  // v5.31.0: bagian Media Lab tersisa — antrean banyak file,
  // periksa hasil, PiP, ekstrak frame, sebelum/sesudah, audiogram,
  // label pembicara, geser subtitle, potong per menit, musik
  // latar campur/ganti, cek info file, plus operasi daftar yang
  // belum punya niat (contact sheet, spektrogram, fade, balik
  // gambar vertikal). Klik saran memfokuskan bagiannya di App.tsx.
  { phrases: ['banyak file sekaligus', 'file banyak', 'proses banyak',
      'sekaligus banyak', 'batch process', 'many files at once',
      'semua file ini', 'antrean file', 'antrian file'],
    words: ['antrean', 'antrian', 'batch'],
    ops: [
      ['panel:batch-queue',
        'Buka panel Antrean Banyak File — pilih semuanya sekaligus, dikerjakan satu per satu memakai operasi terpilih di atas.',
        'Open the Batch Queue panel — pick them all at once; they are processed one by one with the operation selected above.'],
    ] },
  { phrases: ['periksa hasil', 'cek hasil', 'cek vidio sebelum posting',
      'cek video sebelum posting', 'siap posting belum',
      'check my video before posting', 'review my video',
      'periksa file hasil', 'hasilnya bagus belum'],
    words: [],
    ops: [
      ['panel:review-result',
        'Buka panel Periksa Hasil Sebelum Posting — durasi, ukuran gambar, level suara, jeda hening, dan bagian hitam diukur dari file aslinya (aturan tetap, bukan AI).',
        'Open the Check Result Before Posting panel — duration, picture size, volume level, silent gaps, and black parts measured from the actual file (fixed rules, not AI).'],
    ] },
  { phrases: ['video kecil di pojok', 'vidio kecil di pojok',
      'tampilan di pojok', 'picture in picture', 'video di pojok',
      'vidio di pojok', 'kamera kecil di pojok', 'muka di pojok'],
    words: ['pip'],
    ops: [
      ['panel:pip',
        'Buka bagian PiP — video kedua tampil kecil di pojok video utama (kedua file harus video).',
        'Open the PiP section — the second video shows small in the corner of the main video (both files must be videos).'],
    ] },
  { phrases: ['ekstrak frame', 'ambil frame', 'frame jadi gambar',
      'semua frame', 'extract frames', 'frames as images',
      'gambar dari vidio', 'gambar dari video'],
    words: [],
    ops: [
      ['panel:extract-frames',
        'Buka bagian Ekstrak Frame — frame video diambil jadi gambar-gambar JPG dalam satu ZIP.',
        'Open the Extract Frames section — video frames become JPG images in one ZIP.'],
    ] },
  { phrases: ['sebelum sesudah', 'before after', 'before and after',
      'bandingin dua gambar', 'dua gambar berdampingan',
      'hasil edit dibandingin'],
    words: [],
    ops: [
      ['panel:before-after',
        'Buka bagian Sebelum/Sesudah — dua gambar disandingkan jadi satu gambar perbandingan.',
        'Open the Before/After section — two images side by side in one comparison image.'],
    ] },
  { phrases: ['audiogram', 'audio jadi vidio', 'audio jadi video',
      'podcast jadi vidio', 'podcast jadi video', 'suara jadi vidio',
      'audio to video'],
    words: ['audiogram'],
    ops: [
      ['panel:audiogram',
        'Buka bagian Audiogram — audio + gambar jadi video dengan gelombang suara bergerak.',
        'Open the Audiogram section — audio + image become a video with a moving sound wave.'],
    ] },
  { phrases: ['label pembicara', 'siapa yang ngomong', 'siapa yang bicara',
      'bedain suara orang', 'speaker labels', 'who is speaking',
      'tandai pembicara', 'pembicaranya siapa'],
    words: ['pembicara'],
    ops: [
      ['panel:speaker-labels',
        'Buka bagian Label Pembicara — transkripsi ditandai per pembicara dari estimasi pitch suara (bukan diarization AI; terbaik bila suara pembicara berbeda jelas).',
        'Open the Speaker Labels section — the transcript is marked per speaker from voice-pitch estimation (not AI diarization; best when voices clearly differ).'],
    ] },
  { phrases: ['geser subtitle', 'subtitle telat', 'subtitle kecepatan',
      'subtitle tidak sinkron', 'subtitle nggak sinkron',
      'shift subtitles', 'subtitles out of sync', 'subtitle maju',
      'subtitle mundur'],
    words: [],
    ops: [
      ['panel:shift-subtitle',
        'Buka bagian Geser Waktu Subtitle — semua waktu SRT digeser maju/mundur sekian detik, hasil SRT+VTT.',
        'Open the Shift Subtitle Timing section — all SRT times shifted forward/back by seconds, SRT+VTT result.'],
    ] },
  { phrases: ['potong per menit', 'potong tiap menit',
      'split every minute', 'jadi potongan menit', 'per 60 detik'],
    words: [],
    ops: [
      ['panel:split-60',
        'Buka bagian Potong per 60 Detik — video dipotong jadi potongan-potongan 1 menit dalam satu ZIP.',
        'Open the Split Every 60 Seconds section — the video is cut into 1-minute pieces in one ZIP.'],
    ] },
  { phrases: ['tambah musik latar', 'kasih musik latar',
      'musik latar buat vidio', 'musik latar buat video',
      'ganti suara vidio', 'ganti suara video', 'add background music',
      'replace the audio', 'suara vidio diganti'],
    words: [],
    ops: [
      ['panel:background-music',
        'Buka bagian Musik Latar — file utama video, file kedua musik: dicampur pelan atau suara diganti total.',
        'Open the Background Music section — main file is the video, second file the music: mixed softly or audio replaced entirely.'],
    ] },
  { phrases: ['cek info file', 'info file ini', 'detail file',
      'durasi vidio ini berapa', 'durasi video ini berapa',
      'resolusi vidio ini', 'check file info', 'how long is my video'],
    words: ['probe'],
    ops: [
      ['panel:probe',
        'Buka tombol Probe Media di panel atas — durasi, resolusi, dan detail file ditampilkan.',
        'Open the Probe Media button in the top panel — duration, resolution, and file details are shown.'],
    ] },
  { phrases: ['contact sheet', 'lembar kontak', '12 frame',
      'pratinjau isi vidio', 'pratinjau isi video'],
    words: [],
    ops: [
      ['contact-sheet-jpg',
        'Contact sheet 12 frame untuk tinjauan visual cepat isi video.',
        'A 12-frame contact sheet for a quick visual review of the video.'],
    ] },
  { phrases: ['spektrogram', 'spectrogram', 'gambar frekuensi'],
    words: ['spektrogram', 'spectrogram'],
    ops: [
      ['spectrogram-png',
        'Gambar spektrogram audio jadi PNG.',
        'An audio spectrogram image as PNG.'],
    ] },
  { phrases: ['fade in', 'fade out', 'suara memudar', 'memudar di akhir',
      'awal akhir memudar'],
    words: ['fade'],
    ops: [
      ['audio-fade-mp3',
        'Fade in/out audio (2 detik masuk, 3 detik keluar).',
        'Audio fade in/out (2 seconds in, 3 seconds out).'],
    ] },
  { phrases: ['balik gambar', 'gambar kebalik atas bawah',
      'flip image vertically', 'atas bawah gambar'],
    words: [],
    ops: [
      ['image-flip-vertical',
        'Balik gambar vertikal (atas-bawah).',
        'Flip the image vertically (top-bottom).'],
    ] },
];

/**
 * Sarankan operasi Media Lab dari kalimat bebas pengguna. Skor
 * sama seperti saran tool; maksimal 3, kosong bila tidak terbaca.
 */
export function suggestMediaOps(
  sentence: string, validOpIds: Set<string>): MediaOpSuggestion[] {
  const tokens = casualTokens(sentence);
  if (tokens.length === 0) return [];
  const joined = ` ${tokens.join(' ')} `;
  const byOp = new Map<string, MediaOpSuggestion>();
  for (const intent of OP_INTENTS) {
    let score = 0;
    for (const phrase of intent.phrases) {
      if (joined.includes(` ${phrase} `) || joined.includes(phrase)) score += 3;
    }
    for (const word of intent.words) {
      if (wordHit(word, tokens)) score += 1;
    }
    if (score === 0) continue;
    intent.ops.forEach(([opId, reasonId, reasonEn], i) => {
      if (!validOpIds.has(opId)) return;
      const s = score * 10 - i;
      const prev = byOp.get(opId);
      if (!prev || s > prev.score) {
        byOp.set(opId, { opId, reasonId, reasonEn, score: s });
      }
    });
  }
  return [...byOp.values()].sort((a, b) => b.score - a.score).slice(0, 3);
}

/* ---------- Saran bagian Video Pendek dari kalimat bebas (v5.32.0) --
 * Halaman Video Pendek punya banyak panel (preset seri, ringkasan,
 * cadangan, Langkah 1–3, riwayat render). Pengguna menceritakan
 * keinginannya apa adanya ("mau bikin seri tiktok tiap hari",
 * "captionnya pengen di atas", "cadangin data seriku") dan aplikasi
 * menyarankan bagian yang benar, bisa diklik untuk menggeser,
 * menyorot, dan memfokuskannya. Aturan tetap (bukan AI). */

export interface ShortVideoSuggestion {
  sectionId: string;
  reasonId: string;
  reasonEn: string;
  score: number;
}

interface ShortVideoIntent {
  phrases: string[];
  words: string[];
  sections: [string, string, string][]; // sectionId, alasan id, alasan en
}

const SHORT_VIDEO_INTENTS: ShortVideoIntent[] = [
  { phrases: ['seri tiap hari', 'seri harian', 'bikin seri', 'buat seri',
      'pengaturan seri', 'simpan pengaturan', 'jadwal seri',
      'posting tiap hari', 'daily series', 'make a series',
      'series settings', 'save my settings'],
    words: ['preset', 'seri'],
    sections: [
      ['sv-preset',
        'Buka panel Preset Seri — simpan ukuran video, musik, caption, pola judul, dan jadwal serimu sekali, dipakai tiap episode.',
        'Open the Series Preset panel — save your video size, music, captions, title pattern, and schedule once, reused every episode.'],
    ] },
  { phrases: ['sudah berapa episode', 'berapa episode', 'posisi seriku',
      'ringkasan seri', 'episode berikutnya nomor', 'how many episodes',
      'series summary', 'next episode number'],
    words: ['ringkasan'],
    sections: [
      ['sv-ringkasan',
        'Buka panel Ringkasan Seri — berapa episode sudah/belum diposting dan episode berikutnya nomor berapa.',
        'Open the Series Summary panel — how many episodes are posted or not, and what the next episode number is.'],
    ] },
  { phrases: ['cadangin', 'cadangkan', 'backup data', 'cadangan seri',
      'pindah perangkat', 'ganti browser', 'data seriku hilang',
      'back up my series', 'backup my data', 'move to another device'],
    words: ['cadangan', 'backup'],
    sections: [
      ['sv-cadangan',
        'Buka panel Cadangan Seri — unduh satu file berisi preset, resep, dan catatan episode, atau impor kembali di perangkat lain.',
        'Open the Series Backup panel — download one file with presets, recipe, and episode notes, or import it back on another device.'],
    ] },
  { phrases: ['caption di atas', 'captionnya di atas', 'captionnya pengen di atas',
      'caption pengen di atas', 'caption di tengah',
      'caption lebih besar', 'caption lebih kecil', 'posisi caption',
      'ukuran caption', 'ubah caption', 'ganti caption', 'teks bergerak',
      'caption bergerak', 'kata per kata', 'sorot kata', 'teks muncul',
      'gaya teks', 'animated caption', 'word by word', 'tulis naskah',
      'naskahku', 'judul video', 'nomor episode', 'captions on top',
      'caption position', 'bigger captions', 'write the script',
      'my script', 'video title'],
    words: ['caption', 'captionnya', 'naskah', 'judul'],
    sections: [
      ['sv-langkah1',
        'Buka Langkah 1 — judul, nomor episode, naskah per adegan, teks caption tiap adegan, serta posisi, ukuran, dan gaya gerak caption.',
        'Open Step 1 — title, episode number, script per scene, each scene caption text, and caption position, size, and motion style.'],
    ] },
  { phrases: ['musik latar', 'musik yg santai', 'musik yang santai',
      'kasih musik', 'tambah musik', 'ganti gambar', 'pilih gambar',
      'suara rekamanku', 'rekaman suara', 'background music',
      'chill music', 'add music', 'choose images', 'my voice recording'],
    words: ['musik', 'gambar', 'suara'],
    sections: [
      ['sv-langkah2',
        'Buka Langkah 2 — gambar tiap adegan, suara rekamanmu, dan musik latar lokal (suasana, tempo, volume).',
        'Open Step 2 — scene images, your voice recording, and local background music (mood, tempo, volume).'],
    ] },
  { phrases: ['buat videonya', 'render sekarang', 'periksa dulu',
      'cek sebelum buat', 'siap posting', 'salin caption',
      'make the video', 'render now', 'check before', 'ready to post',
      'copy caption'],
    words: ['render'],
    sections: [
      ['sv-langkah3',
        'Buka Langkah 3 — periksa daftar singkatnya, buat videonya, lalu periksa hasil dan daftar Siap Posting.',
        'Open Step 3 — go through the short checklist, make the video, then review the result and the Ready to Post list.'],
    ] },
  { phrases: ['udah kuposting', 'sudah kuposting', 'sudah diposting',
      'episode kemarin', 'render kemarin', 'unduh lagi', 'video kemarin',
      'riwayat render', 'tandai posting', 'already posted',
      'yesterday episode', 'download again', 'render history'],
    words: ['riwayat', 'diposting'],
    sections: [
      ['sv-hasil',
        'Buka panel Hasil Render Terakhir — unduh/periksa ulang render lama, salin teks postingnya, dan tandai episode yang sudah diposting.',
        'Open the Recent Renders panel — download or re-check old renders, copy their post text, and mark episodes as posted.'],
    ] },
];

/**
 * Sarankan bagian halaman Video Pendek dari kalimat bebas pengguna.
 * Skor sama seperti saran Media Lab; maksimal 3, kosong bila tidak
 * terbaca.
 */
export function suggestShortVideoSections(
  sentence: string): ShortVideoSuggestion[] {
  const tokens = casualTokens(sentence);
  if (tokens.length === 0) return [];
  const joined = ` ${tokens.join(' ')} `;
  const bySection = new Map<string, ShortVideoSuggestion>();
  for (const intent of SHORT_VIDEO_INTENTS) {
    let score = 0;
    for (const phrase of intent.phrases) {
      if (joined.includes(` ${phrase} `) || joined.includes(phrase)) score += 3;
    }
    for (const word of intent.words) {
      if (wordHit(word, tokens)) score += 1;
    }
    if (score === 0) continue;
    intent.sections.forEach(([sectionId, reasonId, reasonEn], i) => {
      const s = score * 10 - i;
      const prev = bySection.get(sectionId);
      if (!prev || s > prev.score) {
        bySection.set(sectionId, { sectionId, reasonId, reasonEn, score: s });
      }
    });
  }
  return [...bySection.values()].sort((a, b) => b.score - a.score).slice(0, 3);
}

/* ---------- Saran bagian Proyek Saya / Riwayat / Workflow (v5.34.0) --
 * Panel kalimat bebas yang sama seperti Video Pendek (v5.32.0) kini
 * di tiga halaman lain yang belum punya. Saran hanya menunjuk
 * bagian/aksi yang benar-benar ada di tiap halaman (diperiksa dari
 * isi halamannya): Proyek Saya = contoh proyek, kotak cari + daftar,
 * panel editor (judul/tag/isi + ekspor), unduh langsung dari
 * daftar per proyek (v5.36.0), hapus per proyek; Riwayat =
 * kotak cari (nama tool / kata dari hasil), saringan per studio
 * (v5.35.0, termasuk kelompok studio tidak tercatat untuk entri
 * lama), hapus terpilih/semua dengan konfirmasi jumlah, daftar
 * dengan Buka Tool + Hapus per baris; Workflow Otomatis = contoh alur, buat alur
 * sendiri, jalankan alur, jadwalkan, antrean terjadwal, mode manual.
 * Panel hanya mengarahkan — aksi tetap dilakukan pengguna sendiri.
 * Aturan tetap (bukan AI). */

export type PageKind = 'projects' | 'history' | 'workflow';

export interface PageSectionSuggestion {
  sectionId: string;
  reasonId: string;
  reasonEn: string;
  score: number;
}

interface PageSectionIntent {
  phrases: string[];
  words: string[];
  sections: [string, string, string][]; // sectionId, alasan id, alasan en
}

const PAGE_INTENTS: Record<PageKind, PageSectionIntent[]> = {
  projects: [
    { phrases: ['hapus proyek', 'buang proyek', 'delete project',
        'delete a project', 'delete an old', 'remove my project'],
      words: ['hapus', 'delete', 'dihapus'],
      sections: [
        ['proj-daftar',
          'Buka daftar proyekmu — tombol Hapus ada di tiap baris proyek. Periksa judulnya dulu, karena proyek langsung terhapus saat tombol itu diklik.',
          'Open your project list — each project row has a Delete button. Check the title first, because the project is deleted right away when you click it.'],
      ] },
    { phrases: ['unduh proyek', 'download proyek', 'ekspor proyek',
        'export project', 'download my project', 'cadangin proyek',
        'backup proyek', 'simpan jadi pdf', 'jadi pdf', 'jadi word',
        'format pdf', 'as pdf'],
      words: ['ekspor', 'export', 'unduh', 'download', 'cadangan',
        'backup', 'pdf', 'docx', 'donlod', 'donlot', 'cadangin'],
      sections: [
        ['proj-unduh',
          'Buka tombol Unduh di daftar proyek — klik Unduh pada proyekmu lalu pilih formatnya (.md/.txt/.json/.docx/.pdf), tidak perlu membuka proyeknya dulu.',
          'Open the Download button in the project list — click Download on your project, then pick a format (.md/.txt/.json/.docx/.pdf); no need to open the project first.'],
      ] },
    { phrases: ['edit proyek', 'edit judul', 'ubah isi', 'ubah judul',
        'ganti judul', 'tambah tag', 'kasih tag', 'edit my project',
        'change the title', 'add tags'],
      words: ['edit', 'judul', 'tag'],
      sections: [
        ['proj-editor',
          'Buka panel editor — klik Buka pada proyekmu di daftar, lalu ubah judul, tag, dan isinya di sini; perubahan tersimpan otomatis.',
          'Open the editor panel — click Open on your project in the list, then change its title, tags, and content here; changes save automatically.'],
      ] },
    { phrases: ['proyek baru', 'mulai proyek', 'bikin proyek baru',
        'dari contoh', 'pakai template', 'template proyek',
        'new project', 'start a project', 'project template',
        'from a template'],
      words: ['template', 'contoh'],
      sections: [
        ['proj-contoh',
          'Buka contoh proyek di atas — klik nama contohnya dan proyek baru langsung dibuat dari contoh itu, tinggal kamu ubah isinya.',
          'Open the project examples above — click an example name and a new project is created from it right away, ready for you to edit.'],
      ] },
    { phrases: ['proyek lamaku', 'proyekku yg kemarin', 'cari proyek',
        'buka proyek', 'proyek tersimpan', 'kerjaanku kemarin',
        'hasilku kemarin', 'find my project', 'open my saved project',
        'my old project', 'saved projects', 'where is my project'],
      words: ['cari', 'tersimpan', 'kemarin'],
      sections: [
        ['proj-cari',
          'Buka kotak cari proyek — ketik judul, isi, studio, atau tag-nya, lalu klik Buka pada proyek yang kamu cari di daftar bawahnya.',
          'Open the project search box — type its title, content, studio, or tag, then click Open on the project you want in the list below.'],
      ] },
  ],
  history: [
    { phrases: ['hapus riwayat', 'hapus semua riwayat',
        'hapus riwayatku', 'riwayatku mau dibersihin',
        'bersihin riwayat', 'bersihkan riwayat', 'clear history',
        'clear my history', 'delete history', 'delete all history',
        'delete my history', 'remove my history', 'hapus hasil lama',
        'hapus yang dipilih', 'delete selected'],
      words: ['hapus', 'delete', 'bersihin', 'dibersihin',
        'dibersihkan', 'bersihkan', 'dihapus'],
      sections: [
        ['hist-hapus',
          'Buka tombol hapus riwayat — centang riwayat yang mau dibuang lalu klik Hapus yang dipilih, atau klik Hapus semua riwayat; sebelum terhapus aplikasi meminta konfirmasi dan menyebut jumlahnya, jadi tidak ada yang terhapus tanpa kamu setujui.',
          'Open the history delete buttons — tick the entries you want gone and click Delete selected, or click Delete all history; before anything is deleted the app asks for confirmation and states how many, so nothing is deleted without your approval.'],
      ] },
    // Saringan per studio (v5.35.0): klik saran langsung memasang
    // saringan studio itu (aman, tombol Semua mengembalikannya).
    ...([
      ['creator', 'Creator', 'Creator',
        ['riwayat creator', 'riwayat kreator', 'riwayat konten',
         'creator aja', 'kreator aja', 'konten aja',
         'creator history', 'content history', 'only creator']],
      ['clipper', 'Clipper', 'Clipper',
        ['riwayat clipper', 'riwayat klip', 'clipper aja',
         'klip aja', 'clipper history', 'clip history',
         'only clipper', 'only clips']],
      ['affiliate', 'Affiliate', 'Affiliate',
        ['riwayat affiliate', 'riwayat afiliasi', 'affiliate aja',
         'afiliasi aja', 'affiliate history', 'only affiliate']],
      ['music', 'Musik', 'Music',
        ['riwayat musik', 'riwayat lagu', 'musik aja', 'lagu aja',
         'yang musik', 'music history', 'only music', 'music only']],
      ['design', 'Desain', 'Design',
        ['riwayat desain', 'riwayat design', 'desain aja',
         'yang desain', 'design history', 'only design']],
      ['writing', 'Writing & Productivity', 'Writing & Productivity',
        ['riwayat tulisan', 'riwayat writing', 'tulisan aja',
         'yang tulisan', 'writing history', 'only writing']],
    ] as [string, string, string, string[]][]).map(
      ([studioId, labelId, labelEn, phrases]): PageSectionIntent => ({
        phrases, words: [],
        sections: [[`hist-studio-${studioId}`,
          `Tampilkan riwayat ${labelId} saja — klik saran ini dan saringan studio langsung dipasang ke ${labelId}; klik tombol Semua untuk melihat lagi semuanya.`,
          `Show ${labelEn} history only — click this suggestion and the studio filter is set to ${labelEn} right away; click the All button to see everything again.`]],
      })),
    { phrases: ['saring per studio', 'saring riwayat',
        'saring studio', 'filter riwayat', 'per studio',
        'filter by studio', 'filter history'],
      words: ['saring', 'filter'],
      sections: [
        ['hist-studio',
          'Buka saringan studio — klik nama studionya (Creator, Clipper, Affiliate, Musik, Desain, atau Writing) dan daftar riwayat langsung menyaring studio itu saja.',
          'Open the studio filter — click a studio name (Creator, Clipper, Affiliate, Music, Design, or Writing) and the history list filters to that studio only.'],
      ] },
    { phrases: ['buka lagi toolnya', 'pakai lagi tool', 'buka toolnya',
        'lihat hasil lama', 'open that tool again',
        'use that tool again', 'see old results'],
      words: [],
      sections: [
        ['hist-daftar',
          'Buka daftar riwayat — tiap baris hasil lama punya tombol Buka Tool untuk memakai tool itu lagi.',
          'Open the history list — every old result row has an Open Tool button to use that tool again.'],
      ] },
    { phrases: ['hasil kemarin', 'hasil lamaku', 'cari riwayat',
        'hasil yang kemarin', 'kerjaan kemarin', 'find my old result',
        'search history', 'search my history', 'yesterday result',
        'old results'],
      words: ['cari', 'kemarin', 'lama'],
      sections: [
        ['hist-cari',
          'Buka kotak cari riwayat — ketik nama tool atau kata dari hasilnya, daftar di bawah langsung menyaring yang cocok.',
          'Open the history search box — type a tool name or a word from its result, and the list below filters to matches right away.'],
      ] },
  ],
  workflow: [
    { phrases: ['contoh alur', 'alur siap pakai', 'template workflow',
        'contoh workflow', 'ready made workflow', 'workflow template',
        'example workflow'],
      words: ['template', 'contoh', 'runbook'],
      sections: [
        ['wf-contoh',
          'Buka contoh alur siap pakai — klik Pakai pada contoh yang cocok, langkah-langkahnya langsung terisi dan tinggal kamu simpan.',
          'Open the ready-made workflow examples — click Use on one that fits, its steps fill in right away and you just save it.'],
      ] },
    { phrases: ['buat alur sendiri', 'bikin workflow',
        'buat workflow baru', 'rangkai tool', 'susun langkah',
        'alur otomatis baru', 'make my own workflow',
        'create a workflow', 'create my own workflow',
        'build a workflow', 'chain tools'],
      words: ['rangkai', 'susun'],
      sections: [
        ['wf-buat',
          'Buka pembuat alur sendiri — beri nama, tambah langkah tool satu per satu dari atas ke bawah, lalu klik Simpan Alur Ini.',
          'Open the build-your-own workflow area — name it, add tool steps one by one from top to bottom, then click Save This Workflow.'],
      ] },
    { phrases: ['jadwalkan alur', 'jalan otomatis tiap hari',
        'otomatis tiap', 'jadwal workflow', 'schedule workflow',
        'run automatically', 'automatically every day',
        'every day automatically'],
      words: ['jadwalkan', 'jadwal', 'schedule', 'otomatis',
        'automatically', 'jadwalin', 'dijadwalin'],
      sections: [
        ['wf-jadwal',
          'Klik tombol Jadwalkan — ada di contoh alur siap pakai, di pembuat alur (Simpan & Jadwalkan), dan di daftar alur tersimpan; pilih seberapa sering ia berjalan sendiri (mis. tiap hari) lalu konfirmasi. Belum punya alur tersimpan pun bisa, dan jadwal yang sudah jalan tampil di Antrean terjadwal.',
          'Click the Schedule button — it is on the ready-made workflow examples, in the workflow builder (Save & Schedule), and in your saved workflow list; choose how often it runs on its own (e.g. every day), then confirm. You do not need a saved workflow first, and running schedules show in the Scheduled queue.'],
      ] },
    { phrases: ['lihat antrean', 'antrean terjadwal',
        'jadwal yang jalan', 'jeda jadwal', 'matikan jadwal',
        'pause schedule', 'scheduled queue', 'see my schedules',
        'see my scheduled'],
      words: ['antrean', 'jeda', 'pause'],
      sections: [
        ['wf-antrean',
          'Buka Antrean terjadwal — jadwal yang sedang jalan tampil di sini lengkap dengan kapan berikutnya, dan bisa dijeda, diaktifkan lagi, atau dihapus.',
          'Open the Scheduled queue — running schedules show here with their next run time, and can be paused, resumed, or deleted.'],
      ] },
    { phrases: ['setujui tiap langkah', 'periksa tiap langkah',
        'approve each step', 'manual mode', 'mode manual'],
      words: ['manual', 'setujui'],
      sections: [
        ['wf-manual',
          'Buka bagian Jalankan alur — pilih Cara menjalankan: Manual, lalu tiap langkah berhenti dulu untuk kamu periksa dan setujui sebelum lanjut.',
          'Open the Run workflow area — choose Run mode: Manual, then each step pauses for you to check and approve before continuing.'],
      ] },
    { phrases: ['hapus alur', 'hapus workflow', 'delete workflow',
        'remove workflow'],
      words: ['hapus', 'delete', 'dihapus'],
      sections: [
        ['wf-hapus',
          'Buka daftar alur tersimpan — tombol Hapus ada di tiap alur; jadwal yang sudah jalan dihapus dari Antrean terjadwal di bawahnya.',
          'Open your saved workflow list — each workflow has a Delete button; running schedules are removed from the Scheduled queue below.'],
      ] },
    { phrases: ['jalankan alur', 'jalanin workflow', 'run workflow',
        'run my workflow', 'mulai alurnya', 'eksekusi alur'],
      words: ['jalankan', 'jalanin', 'run'],
      sections: [
        ['wf-jalankan',
          'Buka bagian Jalankan alur — ceritakan kebutuhanmu sebagai bahan langkah pertama, lalu klik Jalankan pada alur tersimpanmu.',
          'Open the Run workflow area — describe what you need as the first step material, then click Run on your saved workflow.'],
      ] },
  ],
};

/**
 * Sarankan bagian halaman Proyek Saya / Riwayat / Workflow Otomatis
 * dari kalimat bebas pengguna. Skor sama seperti saran Video Pendek;
 * maksimal 3, kosong bila tidak terbaca.
 */
export function suggestPageSections(
  page: PageKind, sentence: string): PageSectionSuggestion[] {
  const tokens = casualTokens(sentence);
  if (tokens.length === 0) return [];
  const joined = ` ${tokens.join(' ')} `;
  const bySection = new Map<string, PageSectionSuggestion>();
  for (const intent of PAGE_INTENTS[page]) {
    let score = 0;
    for (const phrase of intent.phrases) {
      if (joined.includes(` ${phrase} `) || joined.includes(phrase)) score += 3;
    }
    for (const word of intent.words) {
      if (wordHit(word, tokens)) score += 1;
    }
    if (score === 0) continue;
    intent.sections.forEach(([sectionId, reasonId, reasonEn], i) => {
      const s = score * 10 - i;
      const prev = bySection.get(sectionId);
      if (!prev || s > prev.score) {
        bySection.set(sectionId, { sectionId, reasonId, reasonEn, score: s });
      }
    });
  }
  return [...bySection.values()].sort((a, b) => b.score - a.score).slice(0, 3);
}

/* ---------- Pertanyaan penjelas panel halaman lain (v5.41.0) --
 * Pola pertanyaan penjelas Beranda (v5.40.0) dibawa ke panel
 * kalimat bebas Media Lab, Video Pendek, Proyek Saya, Riwayat,
 * dan Workflow Otomatis: kalimat yang maksudnya terbaca sebagian
 * tetapi bentuk kebutuhannya belum jelas ("fileku mau diapakan
 * ya", "proyekku gimana", "alurku dong") ditanya dulu dengan
 * pilihan kontekstual halaman itu yang bisa diklik, bukan jalan
 * buntu. Klik pilihan menggabungkan kata pengguna apa adanya
 * dengan kata pilihan itu lalu saran dicarikan untuk gabungannya.
 * Kalimat yang sudah jelas (frasa penanda terbaca) tidak
 * diganggu; kalimat yang sama sekali belum terbaca tetap diberi
 * contoh kalimat oleh UI. Kalimat sangat samar yang hanya
 * meminta bantuan ("bantuin dong", "help me") juga ditanya
 * pilihan kontekstual halamannya sejak v5.42.0. Aturan tetap
 * (bukan AI). */

export type PanelKind = 'media' | 'shortvideo' | PageKind;

interface PanelClarifySpec {
  vague: string[];
  specific: string[];
  choices: ClarifyChoice[];
}

const PANEL_CLARIFY: Record<PanelKind, PanelClarifySpec> = {
  media: {
    vague: ['file', 'fileku', 'video', 'vidio', 'foto', 'gambar',
      'suara', 'audio', 'rekaman', 'rekamanku', 'pdf', 'media',
      'photo', 'picture', 'image', 'recording'],
    specific: ['kegedean', 'dikecilin', 'ngecilin', 'berisik',
      'tegak', 'vertikal', 'vertical', 'kompres', 'compress',
      'noise', 'background', 'latar', 'transkripsi', 'subtitle',
      'watermark', 'meme', 'ocr', 'gif', 'mp3', 'shrink',
      'kresek', 'sensor', 'karaoke', 'gema', 'persegi', 'kotak'],
    choices: [
      { key: 'shrink', labelId: 'Kecilkan ukuran file-nya',
        labelEn: 'Make the file smaller',
        query: 'vidio ku kegedean mau dikecilin' },
      { key: 'vertical', labelId: 'Bikin tegak buat story/reels',
        labelEn: 'Make it vertical for story/reels',
        query: 'foto ini mau dibikin tegak buat story' },
      { key: 'removebg', labelId: 'Hilangkan latar foto',
        labelEn: 'Remove the photo background',
        query: 'foto produkku latarnya mau dihilangin' },
      { key: 'transcribe', labelId: 'Rekaman jadi tulisan',
        labelEn: 'Turn a recording into text',
        query: 'rekaman rapatku mau jadi tulisan' },
      { key: 'denoise', labelId: 'Bersihkan suara yang berisik',
        labelEn: 'Clean up noisy audio',
        query: 'suara rekamanku berisik banget' },
      { key: 'check', labelId: 'Cek dulu sebelum posting',
        labelEn: 'Check it before posting',
        query: 'cek vidio sebelum posting dong' },
    ],
  },
  shortvideo: {
    vague: ['video', 'vidio', 'videoku', 'vidioku', 'seri',
      'seriku', 'episode', 'konten',
      'series', 'content'],
    specific: ['caption', 'naskah', 'musik', 'music', 'cadangan',
      'backup', 'preset', 'ringkasan', 'render', 'diposting',
      'judul', 'gambar', 'suara', 'posting'],
    choices: [
      { key: 'series', labelId: 'Bikin seri tiap hari',
        labelEn: 'Make a daily series',
        query: 'mau bikin seri tiktok tiap hari' },
      { key: 'script', labelId: 'Tulis naskah & atur caption',
        labelEn: 'Write the script & set captions',
        query: 'captionnya pengen di atas' },
      { key: 'music', labelId: 'Kasih musik latar santai',
        labelEn: 'Add calm background music',
        query: 'musik latar yg santai' },
      { key: 'backup', labelId: 'Cadangkan data seriku',
        labelEn: 'Back up my series data',
        query: 'cadangin data seriku' },
      { key: 'posted', labelId: 'Episode kemarin sudah kuposting',
        labelEn: "Yesterday's episode is already posted",
        query: 'episode kemarin udah kuposting' },
      { key: 'render', labelId: 'Buat videonya sekarang',
        labelEn: 'Make the video now',
        query: 'buat videonya render sekarang' },
    ],
  },
  projects: {
    vague: ['proyek', 'proyekku', 'project', 'kerjaanku',
      'kerjaan'],
    specific: ['unduh', 'download', 'ekspor', 'export', 'hapus',
      'delete', 'edit', 'template', 'contoh', 'cari', 'pdf',
      'docx', 'tag', 'judul', 'donlod', 'cadangin', 'backup'],
    choices: [
      { key: 'find', labelId: 'Cari proyek lamaku',
        labelEn: 'Find my old project',
        query: 'proyek lamaku mana ya' },
      { key: 'download', labelId: 'Unduh proyekku jadi PDF',
        labelEn: 'Download my project as PDF',
        query: 'mau unduh proyekku jadi pdf' },
      { key: 'template', labelId: 'Mulai dari contoh proyek',
        labelEn: 'Start from a project example',
        query: 'mulai proyek baru dari contoh' },
      { key: 'edit', labelId: 'Edit judul / isi proyek',
        labelEn: 'Edit the project title / content',
        query: 'edit judul proyekku' },
      { key: 'delete', labelId: 'Hapus proyek yang lama',
        labelEn: 'Delete an old project',
        query: 'hapus proyek yang lama' },
    ],
  },
  history: {
    vague: ['riwayat', 'riwayatku', 'hasil', 'hasilku', 'history',
      'result', 'results'],
    specific: ['hapus', 'delete', 'bersihin', 'dibersihin',
      'saring', 'filter', 'musik', 'lagu', 'desain', 'creator',
      'clipper', 'affiliate', 'tulisan', 'cari', 'studio'],
    choices: [
      { key: 'find', labelId: 'Cari hasil kemarin',
        labelEn: "Find yesterday's result",
        query: 'hasil kemarin mana ya' },
      { key: 'music', labelId: 'Riwayat musik saja',
        labelEn: 'Music history only',
        query: 'riwayat musik aja' },
      { key: 'filter', labelId: 'Saring per studio',
        labelEn: 'Filter by studio',
        query: 'saring per studio' },
      { key: 'reuse', labelId: 'Buka lagi tool-nya',
        labelEn: 'Open that tool again',
        query: 'buka lagi toolnya' },
      { key: 'clear', labelId: 'Bersihkan riwayatku',
        labelEn: 'Clear my history',
        query: 'riwayatku mau dibersihin' },
    ],
  },
  workflow: {
    vague: ['alur', 'alurku', 'workflow', 'otomatis', 'langkah',
      'automatically'],
    specific: ['jadwal', 'jadwalkan', 'jadwalin', 'schedule',
      'antrean', 'manual', 'setujui', 'contoh', 'template',
      'hapus', 'delete', 'jalankan', 'jalanin', 'runbook'],
    choices: [
      { key: 'schedule', labelId: 'Jalan otomatis tiap hari',
        labelEn: 'Run automatically every day',
        query: 'mau alurku jalan otomatis tiap hari' },
      { key: 'example', labelId: 'Contoh alur siap pakai',
        labelEn: 'Ready-made workflow example',
        query: 'contoh alur siap pakai dong' },
      { key: 'build', labelId: 'Bikin alur sendiri',
        labelEn: 'Build my own workflow',
        query: 'bikin workflow sendiri' },
      { key: 'run', labelId: 'Jalankan alurku',
        labelEn: 'Run my workflow',
        query: 'jalankan alurku' },
      { key: 'queue', labelId: 'Lihat antrean terjadwal',
        labelEn: 'See the scheduled queue',
        query: 'lihat antrean terjadwal' },
      { key: 'manual', labelId: 'Setujui tiap langkah dulu',
        labelEn: 'Approve each step first',
        query: 'pengen setujui tiap langkah dulu' },
    ],
  },
};

/**
 * Apakah kalimat di panel halaman ini masih samar sehingga perlu
 * pertanyaan penjelas? topScore adalah skor saran teratas panel
 * itu (frasa penanda = 30, kata penanda = 10); saran kuat tidak
 * diganggu. Mengembalikan pilihan kontekstual halaman, atau null
 * bila kalimatnya sudah jelas / sama sekali belum terbaca.
 */
export function clarifyPanel(
  kind: PanelKind, sentence: string,
  topScore: number): NeedClarification | null {
  if (topScore >= 30) return null;
  const tokens = casualTokens(sentence);
  if (tokens.length === 0) return null;
  const spec = PANEL_CLARIFY[kind];
  if (spec.specific.some((w) => wordHit(w, tokens))) return null;
  if (!spec.vague.some((w) => wordHit(w, tokens))
    && !isHelpSeeking(tokens)) return null;
  return { choices: spec.choices };
}

/* ---------- Tanya Dokumenku dari kalimat bebas (v5.47.0) ----------
 * "tanya dokumenku", "chat sama pdfku", "ask my document": halaman
 * Tanya Dokumenku bukan tool katalog, jadi Beranda menyarankannya
 * sebagai kartu halaman tersendiri di samping saran tool. Aturan
 * tetap (bukan AI); panel hanya mengarahkan. */
const DOC_QA_PHRASES = [
  'tanya dokumen', 'tanya dokumenku', 'tanya pdf', 'tanya pdfku',
  'chat sama pdf', 'chat dengan pdf', 'chat sama dokumen',
  'chat dengan dokumen', 'ngobrol sama dokumen', 'tanya isi dokumen',
  'tanya isi pdf', 'jawab dari dokumen', 'jawab dari pdf',
  'ask my document', 'ask my pdf', 'chat with my document',
  'chat with my pdf', 'ask the document', 'ask the pdf',
  'questions about my document', 'tanya file word', 'tanya docx',
];

export function wantsDocQa(sentence: string): boolean {
  const tokens = casualTokens(sentence);
  if (tokens.length === 0) return false;
  const joined = ` ${tokens.join(' ')} `;
  if (DOC_QA_PHRASES.some((p) => joined.includes(p))) return true;
  const docWord = ['dokumenku', 'pdfku', 'dokumen', 'pdf', 'docx']
    .some((w) => wordHit(w, tokens));
  const askWord = ['tanya', 'bertanya', 'chat', 'ask', 'ngobrol']
    .some((w) => wordHit(w, tokens));
  return docWord && askWord;
}

/* ---------- Pasang API Gemini dari kalimat bebas (v5.51.0) ----------
 * "pasang api gemini", "pakai gemini", "use gemini": bukan tool
 * katalog, jadi Beranda menyarankannya sebagai kartu menuju
 * Pengaturan bagian "Model AI dari internet (opsional)". Aturan
 * tetap (bukan AI); panel hanya mengarahkan, tidak memasang kunci
 * apa pun sendiri. */
const EXTERNAL_PROVIDER_PHRASES = [
  'pasang api', 'pasang gemini', 'pakai gemini', 'pake gemini',
  'gunakan gemini', 'tambah api', 'tambahkan api', 'api gemini',
  'kunci api', 'api key', 'use gemini', 'add gemini',
  'install gemini', 'set up gemini', 'setup gemini',
  'connect gemini', 'add api key', 'use an api key',
];

export function wantsExternalProvider(sentence: string): boolean {
  const tokens = casualTokens(sentence);
  if (tokens.length === 0) return false;
  const joined = ` ${tokens.join(' ')} `;
  if (EXTERNAL_PROVIDER_PHRASES.some((p) => joined.includes(p))) return true;
  const gemini = wordHit('gemini', tokens);
  const act = ['pasang', 'pakai', 'pake', 'tambah', 'tambahkan',
    'gunakan', 'coba', 'use', 'add', 'install', 'connect']
    .some((w) => wordHit(w, tokens));
  return gemini && act;
}
