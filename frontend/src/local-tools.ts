// Executor aturan tetap di browser untuk 7 tool lokal.
//
// Ini port setara backend/app/local_tools.py: hasil, pemahaman bahasa
// awam, validasi ringan, dan label "bukan AI" dijaga oleh fixture
// bersama di shared/local-tool-fixtures.json. Tool ini tidak memanggil
// API, model, atau kunci apa pun dan tidak memotong jatah AI publik.

export type BrowserToolInputs = Record<string, string>;

const STOPWORDS = new Set(`yang dan di ke dari untuk dengan adalah ini itu pada tidak akan atau juga
saya anda kami kita mereka dia bisa ada dalam sebagai oleh karena saat sudah lebih sangat
the a an and or of to in for with on is are be this that it as at by from your you we
yg biar dong nih kak min tolong bikinin buatin bikin buat pengen pengin mau aja
tolongin coba gimana cara please want need make hasteg hastag hashtag caption kapsyen`.split(/\s+/));

const isEnglish = (inputs: BrowserToolInputs) =>
  String(inputs.language ?? '').trim().toLowerCase() === 'english';

const label = (inputs: BrowserToolInputs) => isEnglish(inputs)
  ? '_Generated locally on your device with fixed rules (rule-based), not an AI model._'
  : '_Dihasilkan lokal di perangkatmu dengan aturan tetap (rule-based), bukan model AI._';

// Python round(): ties-to-even. Dipakai supaya output browser persis
// sama dengan backend, termasuk warna dan kontras.
function pyRound(value: number, digits = 0): number {
  const factor = 10 ** digits;
  const scaled = value * factor;
  const floor = Math.floor(scaled);
  const diff = scaled - floor;
  let rounded: number;
  if (Math.abs(diff - 0.5) < 1e-12) {
    rounded = floor % 2 === 0 ? floor : floor + 1;
  } else {
    rounded = Math.round(scaled);
  }
  return rounded / factor;
}

function keywords(text: string, limit = 24): string[] {
  const words = (text.toLowerCase().match(/[a-zA-ZÀ-ÿ][a-zA-ZÀ-ÿ0-9]{2,}/g) ?? [])
    .map((word) => word.replace(/\d+$/, ''));
  const counts = new Map<string, number>();
  for (const word of words) {
    if (!STOPWORDS.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  // Counter.most_common Python mempertahankan urutan pertama untuk seri.
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

function hashtags(inputs: BrowserToolInputs): string {
  const brief = String(inputs.brief ?? '');
  const kws = keywords(brief).length
    ? keywords(brief)
    : keywords(String(inputs.audience ?? ''));
  const en = isEnglish(inputs);
  if (!kws.length) {
    return en
      ? 'Enter a more specific topic/keyword to generate hashtags.'
      : 'Masukkan topik/kata kunci yang lebih spesifik untuk menghasilkan hashtag.';
  }
  const broad = kws.slice(0, 5).map((word) => `#${word}`);
  const suffixes = en ? ['tips', 'community'] : ['tips', 'indonesia'];
  const niche = kws.slice(0, 5)
    .flatMap((word) => suffixes
      .filter((suffix) => !word.endsWith(suffix))
      .map((suffix) => `#${word}${suffix}`))
    .slice(0, 8);
  const combos: string[] = [];
  for (let i = 0; i + 1 < kws.length && combos.length < 6; i += 2) {
    combos.push(`#${kws[i]}${kws[i + 1][0].toUpperCase()}${kws[i + 1].slice(1)}`);
  }
  if (en) {
    return `## Main hashtags (broad)\n${broad.join(' ')}\n\n`
      + `## Niche & community hashtags\n${niche.join(' ')}\n\n`
      + `## Keyword combinations\n${combos.join(' ')}\n\n`
      + '## How many to use\n- TikTok: 3-5 most relevant hashtags\n'
      + '- Instagram: 5-10 mixed broad + niche hashtags\n'
      + '- YouTube Shorts: 3 hashtags in the title/description\n\n'
      + `${label(inputs)} Check each hashtag before posting.`;
  }
  return `## Hashtag utama (luas)\n${broad.join(' ')}\n\n`
    + `## Hashtag niche & komunitas\n${niche.join(' ')}\n\n`
    + `## Kombinasi kata kunci\n${combos.join(' ')}\n\n`
    + '## Rekomendasi jumlah\n- TikTok: 3-5 hashtag paling relevan\n'
    + '- Instagram: 5-10 hashtag campuran luas + niche\n'
    + '- YouTube Shorts: 3 hashtag di judul/deskripsi\n\n'
    + `${label(inputs)} Periksa relevansi tiap hashtag sebelum posting.`;
}

// MD5 murni untuk seed deterministik yang sama dengan hashlib Python.
// Hanya dipakai memilih warna/pola, bukan untuk keamanan.
function md5Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLength = bytes.length * 8;
  const paddedLength = Math.floor((bytes.length + 9 + 63) / 64) * 64;
  const data = new Uint8Array(paddedLength);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(paddedLength - 8, bitLength >>> 0, true);
  view.setUint32(paddedLength - 4, Math.floor(bitLength / 2 ** 32), true);

  const shifts = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const constants = Array.from({ length: 64 }, (_, i) =>
    Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  const rotate = (value: number, amount: number) =>
    ((value << amount) | (value >>> (32 - amount))) >>> 0;

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  for (let offset = 0; offset < paddedLength; offset += 64) {
    const words = Array.from({ length: 16 }, (_, i) =>
      view.getUint32(offset + i * 4, true));
    let a = a0; let b = b0; let c = c0; let d = d0;
    for (let i = 0; i < 64; i += 1) {
      let f: number;
      let g: number;
      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }
      const next = (b + rotate(
        (a + f + constants[i] + words[g]) >>> 0, shifts[i])) >>> 0;
      a = d; d = c; c = b; b = next;
    }
    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }
  return [a0, b0, c0, d0].map((word) =>
    [0, 8, 16, 24].map((shift) =>
      ((word >>> shift) & 0xff).toString(16).padStart(2, '0')).join('')).join('');
}

function hlsToRgb(hue: number, lightness: number, saturation: number):
[number, number, number] {
  const h = ((hue % 1) + 1) % 1;
  if (saturation === 0) return [lightness, lightness, lightness];
  const m2 = lightness <= 0.5
    ? lightness * (1 + saturation)
    : lightness + saturation - lightness * saturation;
  const m1 = 2 * lightness - m2;
  const channel = (value: number) => {
    let v = value;
    if (v < 0) v += 1;
    if (v > 1) v -= 1;
    if (v < 1 / 6) return m1 + (m2 - m1) * v * 6;
    if (v < 0.5) return m2;
    if (v < 2 / 3) return m1 + (m2 - m1) * (2 / 3 - v) * 6;
    return m1;
  };
  return [channel(h + 1 / 3), channel(h), channel(h - 1 / 3)];
}

function rgbToHls(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (min + max) / 2;
  if (min === max) return [0, lightness, 0];
  const saturation = lightness <= 0.5
    ? (max - min) / (max + min)
    : (max - min) / (2 - max - min);
  const rc = (max - r) / (max - min);
  const gc = (max - g) / (max - min);
  const bc = (max - b) / (max - min);
  let hue: number;
  if (r === max) hue = bc - gc;
  else if (g === max) hue = 2 + rc - bc;
  else hue = 4 + gc - rc;
  hue = (hue / 6) % 1;
  if (hue < 0) hue += 1;
  return [hue, lightness, saturation];
}

function hslHex(hue: number, saturation: number, lightness: number): string {
  const [r, g, b] = hlsToRgb(hue, lightness, saturation);
  return `#${[r, g, b].map((value) =>
    pyRound(value * 255).toString(16).toUpperCase().padStart(2, '0')).join('')}`;
}

function contrast(hexColor: string): number {
  const hex = hexColor.replace(/^#/, '');
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  return pyRound(1.05 / (lum + 0.05), 2);
}

const COLOR_WORDS: [RegExp, number, number, number, string, string][] = [
  [/\b(?:merah muda|pink)\b/, 330, 0.65, 0.72, 'merah muda', 'pink'],
  [/\b(?:merah|red)\b/, 0, 0.72, 0.5, 'merah', 'red'],
  [/\b(?:jingga|oranye|orange)\b/, 28, 0.85, 0.55, 'jingga', 'orange'],
  [/\b(?:kuning|yellow)\b/, 48, 0.9, 0.55, 'kuning', 'yellow'],
  [/\b(?:emas|gold|keemasan)\b/, 45, 0.75, 0.5, 'emas', 'gold'],
  [/\b(?:hijau|green)\b/, 130, 0.5, 0.42, 'hijau', 'green'],
  [/\b(?:tosca|teal|toska)\b/, 174, 0.6, 0.42, 'tosca', 'teal'],
  [/\b(?:dongker|navy)\b/, 222, 0.65, 0.3, 'biru dongker', 'navy blue'],
  [/\b(?:biru|blue)\b/, 212, 0.7, 0.52, 'biru', 'blue'],
  [/\b(?:ungu|purple|violet)\b/, 268, 0.55, 0.55, 'ungu', 'purple'],
  [/\b(?:cokelat|coklat|brown)\b/, 25, 0.5, 0.35, 'cokelat', 'brown'],
  [/\b(?:hitam|black)\b/, 0, 0.08, 0.14, 'hitam', 'black'],
  [/\b(?:putih|white)\b/, 0, 0.05, 0.95, 'putih', 'white'],
  [/\b(?:abu|grey|gray)\b/, 220, 0.08, 0.55, 'abu-abu', 'grey'],
];
const MOOD_WORDS: [RegExp, number, number, string, string][] = [
  [/\b(?:pastel|lembut|soft)\b/, 0.38, 0.78, 'pastel/lembut', 'pastel/soft'],
  [/\b(?:tenang|adem|sejuk|calm|cool)\b/, 0.42, 0.55, 'tenang/sejuk', 'calm/cool'],
  [/\b(?:hangat|warm)\b/, 0.68, 0.55, 'hangat', 'warm'],
  [/\b(?:ceria|semangat|cheerful|bright|cerah)\b/, 0.85, 0.58, 'ceria/cerah', 'cheerful/bright'],
  [/\b(?:gelap|dark|misterius)\b/, 0.55, 0.32, 'gelap', 'dark'],
  [/\b(?:elegan|mewah|elegant|luxury)\b/, 0.45, 0.42, 'elegan', 'elegant'],
  [/\b(?:bumi|earthy|alami|natural)\b/, 0.42, 0.45, 'warna bumi/alami', 'earthy/natural'],
  [/\b(?:neon|mencolok|bold|berani)\b/, 0.95, 0.55, 'berani/mencolok', 'bold'],
];

function palette(inputs: BrowserToolInputs): string {
  const brief = String(inputs.brief ?? '');
  const en = isEnglish(inputs);
  const match = brief.match(/#([0-9a-fA-F]{6})/);
  const understood: string[] = [];
  let hue: number;
  let sat: number;
  let light: number;
  if (match) {
    const hex = match[1];
    const [r, g, b] = [0, 2, 4].map((i) =>
      parseInt(hex.slice(i, i + 2), 16) / 255);
    [hue, light, sat] = rgbToHls(r, g, b);
  } else {
    const low = brief.toLowerCase();
    const color = COLOR_WORDS.find(([pattern]) => pattern.test(low));
    const moods = MOOD_WORDS.filter(([pattern]) => pattern.test(low));
    const mood = moods[moods.length - 1];
    if (color) {
      hue = color[1] / 360;
      sat = color[2];
      light = color[3];
      understood.push(en ? color[5] : color[4]);
    } else {
      hue = parseInt(md5Hex(brief).slice(0, 4), 16) / 0xffff;
      sat = 0.65;
      light = 0.5;
    }
    if (mood) {
      sat = mood[1];
      light = mood[2];
      understood.push(...moods.map((item) => en ? item[4] : item[3]));
      if (!color && /tenang|adem|sejuk|calm|cool/.test(low)) hue = 195 / 360;
      if (!color && /hangat|warm|ceria|semangat|cheerful/.test(low)) hue = 32 / 360;
      if (!color && /elegan|mewah|elegant|luxury/.test(low)) hue = 45 / 360;
      if (!color && /bumi|earthy|alami|natural/.test(low)) hue = 28 / 360;
    }
  }
  const roleNames = en
    ? ['Primary', 'Secondary (analogous)', 'Accent (complementary)',
      'Dark neutral', 'Light neutral']
    : ['Primer', 'Sekunder (analog)', 'Aksen (komplementer)',
      'Netral gelap', 'Netral terang'];
  const roles: [string, number, number, number][] = [
    [roleNames[0], hue, sat, match ? light : 0.5],
    [roleNames[1], hue + 1 / 12, sat * 0.85, 0.55],
    [roleNames[2], hue + 0.5, sat, 0.55],
    [roleNames[3], hue, sat * 0.25, 0.16],
    [roleNames[4], hue, sat * 0.18, 0.94],
  ];
  const rows = roles.map(([name, h, s, l]) => {
    const hex = hslHex(h, s, l);
    return `| ${name} | \`${hex}\` | ${pyRound(((h % 1) + 1) % 1 * 360)}°, `
      + `${pyRound(s * 100)}%, ${pyRound(l * 100)}% | ${contrast(hex)}:1 vs `
      + `${en ? 'white' : 'putih'} |`;
  }).join('\n');
  const swatches = roles.map(([, h, s, l]) => hslHex(h, s, l)).join(' ');
  const note = understood.length
    ? `${en ? '_I understand you mean: ' : '_Saya pahami maksudmu: '}`
      + `${understood.join(', ')}._\n\n`
    : '';
  if (en) {
    return `## Color palette\n\n${note}\`${swatches}\`\n\n`
      + `| Role | HEX | HSL | Contrast |\n|---|---|---|---|\n${rows}\n\n`
      + 'Use Primary for main elements, Accent sparingly for calls to action, '
      + 'Dark neutral for text on Light neutral. Aim for text contrast of at least 4.5:1 (WCAG AA).\n\n'
      + label(inputs);
  }
  return `## Palet warna\n\n${note}\`${swatches}\`\n\n`
    + `| Peran | HEX | HSL | Kontras |\n|---|---|---|---|\n${rows}\n\n`
    + 'Gunakan Primer untuk elemen utama, Aksen hemat untuk CTA, '
    + 'Netral gelap untuk teks di atas Netral terang. Target kontras teks ≥ 4.5:1 (WCAG AA).\n\n'
    + label(inputs);
}

const KEYS: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6,
  G: 7, Ab: 8, A: 9, Bb: 10, B: 11,
};
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
type Progression = [string, [number, string][], string];
const PROGRESSIONS: Progression[] = [
  ['Pop ceria', [[0, ''], [7, ''], [9, 'm'], [5, '']], 'I–V–vi–IV'],
  ['Emosional', [[9, 'm'], [5, ''], [0, ''], [7, '']], 'vi–IV–I–V'],
  ['Jazz santai', [[2, 'm7'], [7, '7'], [0, 'maj7'], [9, 'm7']], 'ii–V–I–vi'],
  ['Melankolis', [[9, 'm'], [4, 'm'], [5, ''], [7, '']], 'vi–iii–IV–V'],
  ['Anthemic', [[0, ''], [5, ''], [9, 'm'], [7, '']], 'I–IV–vi–V'],
];
const MINOR_PROGRESSIONS: Progression[] = [
  ['Pop minor', [[0, 'm'], [8, ''], [3, ''], [10, '']], 'i–VI–III–VII'],
  ['Emosional minor', [[0, 'm'], [5, 'm'], [8, ''], [7, '']], 'i–iv–VI–V'],
  ['Melankolis minor', [[0, 'm'], [10, ''], [8, ''], [10, '']], 'i–VII–VI–VII'],
  ['Folk minor', [[0, 'm'], [3, ''], [10, ''], [0, 'm']], 'i–III–VII–i'],
];
const MINOR_LABELS_EN: Record<string, string> = {
  'Pop minor': 'Minor pop', 'Emosional minor': 'Emotional minor',
  'Melankolis minor': 'Melancholy minor', 'Folk minor': 'Minor folk',
};
const LABELS_EN: Record<string, string> = {
  'Pop ceria': 'Cheerful pop', Emosional: 'Emotional',
  'Jazz santai': 'Relaxed jazz', Melankolis: 'Melancholy',
  Anthemic: 'Anthemic',
};
const SOLFEGE: Record<string, string> = {
  do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B', ti: 'B',
};
const KRES_MOL: Record<string, string> = {
  cis: 'C#', dis: 'Eb', fis: 'F#', gis: 'Ab', ais: 'Bb', des: 'Db',
  es: 'Eb', ges: 'F#', as: 'Ab', bes: 'Bb',
};
const CHORD_MOODS: [RegExp, string[], string, string][] = [
  [/\b(?:galau|sedih|patah hati|sad|melankolis)\b/,
    ['Melankolis minor', 'Emosional minor', 'Melankolis', 'Emosional'],
    'suasana galau/sedih', 'a sad/galau mood'],
  [/\b(?:ceria|semangat|happy|cheerful|gembira)\b/,
    ['Pop ceria', 'Anthemic', 'Pop minor'], 'suasana ceria', 'a cheerful mood'],
  [/\b(?:santai|akustik|acoustic|chill|jazz)\b/,
    ['Jazz santai', 'Folk minor', 'Pop ceria'],
    'gaya santai/akustik', 'a relaxed/acoustic style'],
  [/\b(?:romantis|romantic|pacar|cinta)\b/,
    ['Emosional', 'Pop ceria', 'Emosional minor'],
    'suasana romantis', 'a romantic mood'],
];

function parseKey(brief: string): [string, boolean, string | null] {
  const low = brief.toLowerCase();
  let match = low.match(
    /\b(cis|dis|fis|gis|ais|des|ges|bes|es|as|do|re|mi|fa|sol|la|si|ti)\s*-?\s*(minor|min|mayor|major|m)?\b/);
  if (match && (match[2]
      || /(kunci|nada dasar|key of)\s*$/.test(low.slice(0, match.index)))) {
    const name = KRES_MOL[match[1]] ?? SOLFEGE[match[1]];
    return [name, ['minor', 'min', 'm'].includes(match[2] ?? ''),
      match[0].trim()];
  }
  match = brief.match(/\b(C#|Db|Eb|F#|Ab|Bb|[A-Ga-g])\s*-?\s*(minor|min|mayor|major)\b/)
    ?? brief.match(/\b(C#|Db|Eb|F#|Ab|Bb|[A-G])(m|min)\b/)
    ?? brief.match(/(?:kunci|nada dasar|key of)\s+(C#|Db|Eb|F#|Ab|Bb|[A-Ga-g])\b/i)
    ?? brief.match(/\b(C#|Db|Eb|F#|Ab|Bb|[A-G])\b/);
  if (!match) return ['C', false, null];
  const rawRoot = match[1];
  const root = rawRoot.length > 1
    ? rawRoot[0].toUpperCase() + rawRoot.slice(1)
    : rawRoot.toUpperCase();
  return [root, ['minor', 'min', 'm'].includes(match[2] ?? ''),
    match[0].trim()];
}

function chords(inputs: BrowserToolInputs): string {
  const brief = String(inputs.brief ?? '');
  const en = isEnglish(inputs);
  const [rootName, isMinor, heard] = parseKey(brief);
  const root = KEYS[rootName];
  const progs = [...(isMinor ? MINOR_PROGRESSIONS : PROGRESSIONS)];
  let heardMood: string | null = null;
  for (const [pattern, firstLabels, labelId, labelEn] of CHORD_MOODS) {
    if (pattern.test(brief.toLowerCase())) {
      heardMood = en ? labelEn : labelId;
      progs.sort((a, b) => {
        const ai = firstLabels.indexOf(a[0]);
        const bi = firstLabels.indexOf(b[0]);
        return (ai < 0 ? firstLabels.length : ai)
          - (bi < 0 ? firstLabels.length : bi);
      });
      break;
    }
  }
  const keyLabel = `${rootName} ${isMinor ? 'minor' : en ? 'major' : 'mayor'}`;
  const lines = [en
    ? `## Chord progressions in the key of ${keyLabel}\n`
    : `## Progresi akor dalam kunci ${keyLabel}\n`];
  if (heard || heardMood) {
    const bits: string[] = [];
    if (heard) bits.push(`"${heard}" = ${keyLabel}`);
    if (heardMood) bits.push(heardMood);
    lines.push(`${en ? '_I understand you mean: ' : '_Saya pahami maksudmu: '}`
      + `${bits.join(', ')}._\n`);
  }
  for (const [name, prog, roman] of progs) {
    const chordNames = prog
      .map(([step, suffix]) => NAMES[(root + step) % 12] + suffix).join(' – ');
    const shown = en
      ? (isMinor ? MINOR_LABELS_EN[name] ?? name : LABELS_EN[name] ?? name)
      : name;
    lines.push(`- **${shown}** (${roman}): ${chordNames}`);
  }
  lines.push(en
    ? `\nPlay each chord for 1 bar in 4/4, or 2 beats at a faster tempo. To transpose, shift every chord by the same interval.\n\n${label(inputs)}`
    : `\nMainkan tiap akor 1 bar pada 4/4, atau 2 ketukan untuk tempo cepat. Transposisi: geser semua akor dengan interval yang sama.\n\n${label(inputs)}`);
  return lines.join('\n');
}

function summarize(inputs: BrowserToolInputs): string {
  const text = String(inputs.brief ?? '').trim();
  const sentences = text.split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 25);
  const en = isEnglish(inputs);
  if (sentences.length < 3) {
    return en
      ? 'The text is too short to summarize by picking key sentences. Please provide at least a few paragraphs.'
      : 'Teks terlalu pendek untuk diringkas secara ekstraktif. Berikan minimal beberapa paragraf.';
  }
  const freq = new Map(keywords(text, 200).map((word) => [word, 1]));
  const scored = sentences.map((sentence, index) => ({
    score: keywords(sentence, 50)
      .reduce((sum, word) => sum + (freq.get(word) ?? 0), 0)
      / Math.max(sentence.split(/\s+/).filter(Boolean).length, 1),
    index,
    sentence,
  })).sort((a, b) => b.score - a.score || b.index - a.index);
  const low = text.toLowerCase();
  let want: number;
  if (/\b(?:singkat|pendek|sependek|brief|short)\b/.test(low)) {
    want = Math.max(2, Math.floor(sentences.length / 6));
  } else if (/\b(?:detail|panjang|lengkap|mendalam|detailed)\b/.test(low)) {
    want = Math.max(4, Math.floor(sentences.length / 3));
  } else {
    want = Math.max(3, Math.floor(sentences.length / 4));
  }
  const keep = scored.slice(0, want).sort((a, b) => a.index - b.index);
  const body = keep.map(({ sentence }) => `- ${sentence}`).join('\n');
  const keywordText = keywords(text, 10).join(', ');
  if (en) {
    return `## Summary (key sentences)\n\n${body}\n\n**Keywords:** ${keywordText}\n\n`
      + `_The most important sentences were picked from your original text (${keep.length} of ${sentences.length} sentences)._\n\n`
      + label(inputs);
  }
  return `## Ringkasan ekstraktif\n\n${body}\n\n**Kata kunci:** ${keywordText}\n\n`
    + `_Kalimat terpenting dipilih dari teks asli (${keep.length} dari ${sentences.length} kalimat)._\n\n`
    + label(inputs);
}

function initials(text: string): string {
  const words = text.match(/[A-Za-z0-9]+/g) ?? [];
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join('') || 'A';
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

function logoSvg(inputs: BrowserToolInputs): string {
  const brief = String(inputs.brief ?? 'Brand');
  const hue = parseInt(md5Hex(brief).slice(0, 4), 16) / 0xffff;
  const c1 = hslHex(hue, 0.7, 0.5);
  const c2 = hslHex(hue + 1 / 12, 0.7, 0.45);
  const words = (brief.match(/[A-Za-z0-9]+/g) ?? []).slice(0, 3);
  let rawName = words.join(' ');
  while (rawName.length > 28 && rawName.includes(' ')) {
    rawName = rawName.slice(0, rawName.lastIndexOf(' '));
  }
  const name = escapeHtml(rawName.slice(0, 28) || 'Brand');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 160" width="480" height="160">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
  </linearGradient></defs>
  <rect x="10" y="10" width="140" height="140" rx="32" fill="url(#g)"/>
  <text x="80" y="102" font-family="Inter, Arial, sans-serif" font-size="64" font-weight="700"
        fill="#ffffff" text-anchor="middle">${escapeHtml(initials(brief))}</text>
  <text x="175" y="92" font-family="Inter, Arial, sans-serif" font-size="40" font-weight="700"
        fill="#111827">${name}</text>
</svg>`;
  if (isEnglish(inputs)) {
    return `## Logo concept (editable SVG)\n\n\`\`\`svg\n${svg}\n\`\`\`\n\n`
      + `Colors: \`${c1}\` → \`${c2}\`. Save the SVG block above as an \`.svg\` file, `
      + `then edit it in Inkscape/Figma. This is a simple geometric starting concept.\n\n${label(inputs)}`;
  }
  return `## Konsep logo (SVG, bisa diedit)\n\n\`\`\`svg\n${svg}\n\`\`\`\n\n`
    + `Warna: \`${c1}\` → \`${c2}\`. Simpan blok SVG di atas sebagai file \`.svg\`, `
    + `lalu edit di Inkscape/Figma. Ini konsep awal geometris sederhana.\n\n${label(inputs)}`;
}

function iconSvg(inputs: BrowserToolInputs): string {
  const brief = String(inputs.brief ?? '').toLowerCase();
  const shapes: [RegExp, string][] = [
    [/bintang|star/, '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/>'],
    [/hati|love|heart/, '<path d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4c.9-1.3 2.3-2.4 4.3-2.4 3.4 0 5.3 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" transform="scale(.92) translate(1,0)"/>'],
    [/musik|music|nada/, '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'],
    [/kamera|camera|foto/, '<rect x="2" y="6" width="20" height="14" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 6l1.5-3h5L16 6"/>'],
    [/play|video/, '<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z"/>'],
    [/daun|leaf|tanaman/, '<path d="M5 19C5 10 12 4 20 4c0 8-6 15-15 15z"/><path d="M5 19c3-6 7-10 12-12"/>'],
    [/api|fire|semangat/, '<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5 2 1 3.5 3 3.5 5.5A6.5 6.5 0 0 1 5.5 13C5.5 8 11 6.5 12 3z"/>'],
    [/petir|listrik|lightning/, '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>'],
    [/matahari|sun/, '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2"/>'],
    [/bulan|moon|malam/, '<path d="M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z"/>'],
    [/awan|cloud/, '<path d="M7 18a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 10a4 4 0 0 1-1 8z"/>'],
    [/keranjang|belanja|cart|toko|jualan/, '<path d="M3 4h2l2.5 12h11L21 8H7"/><circle cx="10" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/>'],
    [/rumah|home/, '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>'],
    [/telepon|phone|hubungi/, '<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>'],
    [/centang|check|selesai/, '<path d="M4 12.5l5 5L20 6.5"/>'],
  ];
  const body = shapes.find(([pattern]) => pattern.test(brief))?.[1]
    ?? '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240" '
    + 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
    + `stroke-linejoin="round">${body}</svg>`;
  if (isEnglish(inputs)) {
    return `## SVG icon\n\n\`\`\`svg\n${svg}\n\`\`\`\n\n`
      + `A 24×24 stroke icon; change \`currentColor\` and \`stroke-width\` as needed.\n\n${label(inputs)}`;
  }
  return `## Ikon SVG\n\n\`\`\`svg\n${svg}\n\`\`\`\n\n`
    + `Ikon garis 24×24; ubah \`currentColor\` dan \`stroke-width\` sesuai kebutuhan.\n\n${label(inputs)}`;
}

function svgPattern(inputs: BrowserToolInputs): string {
  const brief = String(inputs.brief ?? 'pattern');
  const seed = parseInt(md5Hex(brief).slice(0, 8), 16);
  const hue = (seed % 360) / 360;
  const cells: string[] = [];
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const value = Math.sin(seed + row * 12.9898 + col * 78.233) * 43758.5453;
      const frac = value - Math.floor(value);
      if (frac > 0.45) {
        const color = hslHex(hue + frac * 0.12, 0.65, 0.35 + frac * 0.35);
        cells.push(`<circle cx="${col * 50 + 25}" cy="${row * 50 + 25}" `
          + `r="${pyRound(8 + frac * 14)}" fill="${color}" opacity="0.85"/>`);
      }
    }
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">'
    + `<rect width="400" height="400" fill="${hslHex(hue, 0.4, 0.96)}"/>`
    + `${cells.join('')}</svg>`;
  if (isEnglish(inputs)) {
    return `## Generative SVG illustration/pattern\n\n\`\`\`svg\n${svg}\n\`\`\`\n\n`
      + 'The pattern is deterministic: the same brief always makes the same pattern. '
      + `Edit its colors/shapes in Inkscape.\n\n${label(inputs)}`;
  }
  return `## Ilustrasi/pola SVG generatif\n\n\`\`\`svg\n${svg}\n\`\`\`\n\n`
    + 'Pola yang sama selalu dihasilkan dari brief yang sama. '
    + `Edit warna/bentuknya di Inkscape.\n\n${label(inputs)}`;
}

export const BROWSER_TOOL_IDS = [
  'creator-hashtag-generator',
  'design-color-palette-generator',
  'music-chord-progression-assistant',
  'writing-summarizer',
  'design-logo-concept-generator',
  'design-icon-generator',
  'design-svg-generator',
] as const;

const EXECUTORS: Record<string, (inputs: BrowserToolInputs) => string> = {
  'creator-hashtag-generator': hashtags,
  'design-color-palette-generator': palette,
  'music-chord-progression-assistant': chords,
  'writing-summarizer': summarize,
  'design-logo-concept-generator': logoSvg,
  'design-icon-generator': iconSvg,
  'design-svg-generator': svgPattern,
};

export function isBrowserTool(toolId: string): boolean {
  return toolId in EXECUTORS;
}

export function runBrowserTool(
  toolId: string, inputs: BrowserToolInputs,
): string {
  const executor = EXECUTORS[toolId];
  if (!executor) throw new Error(`Tool browser tidak dikenal: ${toolId}`);
  return executor(inputs);
}
