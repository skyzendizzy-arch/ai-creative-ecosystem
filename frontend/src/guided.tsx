// Guided flows added in v5.7.0 after studying similar open-source
// projects (see docs/BELAJAR_DARI_PROYEK_SERUPA.md). All code here is
// original: topic-to-video guidance, an approval checklist before
// rendering, a device-readiness panel, browser-only image editing,
// a sequential batch queue, and a pre-publish quality check.
// Everything runs locally; rule-based helpers are labelled as not AI.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { api, apiUrl, downloadName, fetchPlain, getToken } from './api';
import { L, Lf, currentLang } from './i18n';
import { makeMediaResult, mediaKind, MediaPreview,
  type MediaResult } from './media-preview';
import { clarifyPanel, suggestShortVideoSections,
  type ClarifyChoice, type NeedClarification,
  type ShortVideoSuggestion } from './awam';

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function errorText(resp: Response, fallback: string): Promise<string> {
  const data = await resp.json().catch(() => ({})) as { detail?: unknown };
  return typeof data.detail === 'string' ? L(data.detail) : fallback;
}

/* ---------- Kesiapan perangkat (diagnostik per bagian) ---------- */

interface ReadinessPart {
  key: string; name: string; ready: boolean;
  detail: string; next_step: string;
}
interface Readiness {
  ram_gb: number | null; disk_free_gb: number | null;
  parts: ReadinessPart[]; ready_count: number; total_count: number;
}

// Instruksi media untuk pemula selalu jalur sekali klik. Teks lama
// dari mesin aplikasi yang masih menyebut perintah terminal/situs
// unduhan tidak ditampilkan apa adanya; diganti arahan yang sama
// dengan next_step baru (pasang-media.bat), bahasa awam id/en.
const PASANG_MEDIA = 'Klik dua kali pasang-media.bat di folder aplikasi, tunggu sampai selesai, lalu nyalakan ulang aplikasi. Tidak perlu restart komputer.';
function readinessText(text: string): string {
  if (!/pip install|ffmpeg\.org/i.test(text)) return L(text);
  const head = text.split(/[.:]/)[0].trim();
  if (!head || head === 'Opsional' || /ffmpeg/i.test(head)) {
    return L(PASANG_MEDIA);
  }
  return `${L(`${head}.`)} ${L(PASANG_MEDIA)}`;
}

export function ReadinessPanel() {
  const [data, setData] = useState<Readiness | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    api<Readiness>('/api/readiness').then(setData)
      .catch(() => setOffline(true));
  }, []);
  if (offline) {
    return (
      <div className="panel">
        <h3>{L('Kesiapan perangkatmu')}</h3>
        <p className="muted">{L('Mesin aplikasi belum menyala, jadi kesiapan perangkat belum bisa diperiksa. Kamu tetap bisa menjelajahi tools dan memakai Edit Gambar Cepat di bawah — itu jalan langsung di browser tanpa mesin aplikasi.')}</p>
      </div>
    );
  }
  if (!data) return null;
  return (
    <div className="panel">
      <h3>{L('Kesiapan perangkatmu')}{' '}
        <span className="mode-badge local">
          {data.ready_count}{L(' dari ')}{data.total_count}{L(' bagian siap')}</span></h3>
      <p className="muted small">{L('Diperiksa langsung di perangkat ini barusan')}{data.ram_gb ? ` · RAM ${data.ram_gb} GB` : ''}
        {data.disk_free_gb ? Lf(' · ruang kosong {0} GB', data.disk_free_gb) : ''}{L('. Bagian yang belum siap tidak menghalangi bagian lain.')}</p>
      <div className="list">
        {data.parts.map((p) => (
          <div key={p.key} className="list-row">
            <span aria-hidden>{p.ready ? '✅' : '⬜'}</span>
            <div className="grow">
              <strong>{L(p.name)}</strong>
              <div className="muted small">{readinessText(p.detail)}</div>
              {!p.ready && p.next_step &&
                <div className="small">{L('Langkah berikutnya: ')}{readinessText(p.next_step)}</div>}
            </div>
            <span className={`mode-badge ${p.ready ? 'local' : 'media'}`}>
              {p.ready ? L('siap') : L('belum')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Edit gambar cepat di browser (tanpa mesin, bukan AI) ---------- */

const IMAGE_SIZES: Record<string, [number, number] | null> = {
  asli: null,
  persegi: [1080, 1080],
  vertikal: [1080, 1920],
  thumbnail: [1280, 720],
};
const IMAGE_FILTERS: Record<string, string> = {
  asli: 'none',
  hidup: 'saturate(1.35) contrast(1.08)',
  hangat: 'sepia(0.35) saturate(1.2)',
  hitamputih: 'grayscale(1) contrast(1.05)',
};

export function BrowserImageStudio() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [size, setSize] = useState('persegi');
  const [filter, setFilter] = useState('asli');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const pick = (file: File | null) => {
    setError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(L('File itu bukan gambar. Pilih gambar JPG, PNG, atau WebP.'));
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError(L('Gambarnya lebih dari 20 MB. Kecilkan dulu, misalnya lewat Media Lab.'));
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setImg(image);
    image.onerror = () => setError(L('Gambar tidak bisa dibaca browser ini.'));
    image.src = url;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const target = IMAGE_SIZES[size];
    const w = target ? target[0] : Math.min(img.naturalWidth, 1920);
    const h = target ? target[1]
      : Math.round(img.naturalHeight * (w / img.naturalWidth));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.filter = IMAGE_FILTERS[filter];
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.filter = 'none';
    const caption = text.trim();
    if (caption) {
      const fontSize = Math.max(28, Math.round(w * 0.045));
      ctx.font = `bold ${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      const words = caption.split(/\s+/);
      const lines: string[] = [];
      let current = '';
      for (const word of words) {
        const trial = `${current} ${word}`.trim();
        if (ctx.measureText(trial).width <= w * 0.86) current = trial;
        else { lines.push(current); current = word; }
      }
      if (current) lines.push(current);
      const shown = lines.slice(0, 4);
      const lineH = fontSize * 1.3;
      const bandH = lineH * shown.length + fontSize;
      ctx.fillStyle = 'rgba(10,10,16,0.72)';
      ctx.fillRect(w * 0.04, h - bandH - h * 0.04, w * 0.92, bandH);
      ctx.fillStyle = '#ffffff';
      shown.forEach((line, i) => {
        ctx.fillText(line, w / 2,
          h - bandH - h * 0.04 + fontSize * 0.9 + i * lineH);
      });
    }
  }, [img, size, filter, text]);

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ace-gambar.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <div className="panel">
      <h3>{L('Edit Gambar Cepat — langsung di browser')}</h3>
      <p className="muted">{L('Ubah ukuran, beri sentuhan warna, dan tambah teks pada gambarmu')}<strong>{L('tanpa mesin aplikasi dan tanpa AI')}</strong>{L('— gambar tidak pernah meninggalkan browser ini. Cocok saat kamu baru membuka alamat webnya.')}</p>
      {error && <p className="error">{error}</p>}
      <label className="field"><span>{L('Gambar milikmu')}</span>
        <input type="file" accept="image/*"
               onChange={(e) => pick(e.target.files?.[0] ?? null)} /></label>
      <div className="actions wrap">
        <label className="field grow"><span>{L('Ukuran hasil')}</span>
          <select value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="persegi">{L('Persegi 1080×1080 (feed)')}</option>
            <option value="vertikal">{L('Vertikal 1080×1920 (story/reels)')}</option>
            <option value="thumbnail">{L('Thumbnail 1280×720 (YouTube)')}</option>
            <option value="asli">{L('Ukuran asli')}</option>
          </select></label>
        <label className="field grow"><span>{L('Sentuhan warna (bukan AI)')}</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="asli">{L('Asli')}</option>
            <option value="hidup">{L('Lebih hidup')}</option>
            <option value="hangat">{L('Hangat')}</option>
            <option value="hitamputih">{L('Hitam-putih')}</option>
          </select></label>
      </div>
      <label className="field"><span>{L('Teks di gambar (boleh kosong)')}</span>
        <input value={text} onChange={(e) => setText(e.target.value)}
               placeholder={L('Mis. Promo minggu ini — cek syaratnya ya')} /></label>
      {img && (
        <>
          <canvas ref={canvasRef}
                  style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 12 }} />
          <div className="actions wrap">
            <button className="btn" onClick={() => {
              canvasRef.current?.toBlob((blob) => {
                if (!blob) return;
                const url = URL.createObjectURL(blob);
                window.open(url, '_blank', 'noopener,noreferrer');
                window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
              }, 'image/png');
            }}>{L('Lihat ukuran penuh')}</button>
            <button className="btn primary" onClick={download}>{L('Unduh Gambar PNG')}</button>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- Alur terpandu: Video Pendek dari naskah & gambarmu ---------- */

export function splitScenesPreview(script: string): string[] {
  const text = script.trim();
  if (!text) return [];
  let lines = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  if (lines.length === 1) {
    lines = lines[0].split(/(?<=[.!?…])\s+/).map((s) => s.trim()).filter(Boolean);
  }
  const scenes: string[] = [];
  for (const line of lines) {
    if (scenes.length && scenes[scenes.length - 1].split(/\s+/).length < 4) {
      scenes[scenes.length - 1] += ` ${line}`;
    } else scenes.push(line);
  }
  return scenes.slice(0, 12);
}

const sceneSeconds = (scene: string) =>
  Math.max(2.5, Math.min(8, scene.split(/\s+/).length / 2.2 + 0.8));

/**
 * Turn a script tool's real output into plain scene lines for the
 * short-video flow. Rule-based cleanup only (not AI): markdown marks are
 * stripped, headings become the title, table rows keep their narration /
 * on-screen-text column, and stage directions (visual, transition,
 * duration) are dropped. The words themselves are never rewritten.
 */
export function extractScriptForShortVideo(
  output: string,
): { title: string; script: string } {
  const clean = (s: string) => s
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .trim();
  let title = '';
  const lines: string[] = [];
  let tableNarrationCol = -1;
  for (const raw of output.split(/\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('```')) continue;
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (heading) {
      if (!title) title = clean(heading[1]).slice(0, 60);
      continue;
    }
    if (line.startsWith('|')) {
      const cells = line.split('|').slice(1, -1).map((c) => clean(c));
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      const headerIdx = cells.findIndex((c) =>
        /narasi|teks di layar|dialog|suara|voice/i.test(c));
      if (headerIdx >= 0 && cells.some((c) =>
        /detik|visual|adegan|scene/i.test(c))) {
        tableNarrationCol = headerIdx;
        continue;
      }
      const picked = tableNarrationCol >= 0 && cells[tableNarrationCol]
        ? cells[tableNarrationCol]
        : cells.reduce((a, b) => (b.length > a.length ? b : a), '');
      if (picked && !/^\d+([.:]\d+)?\s*(detik|s)?$/i.test(picked)) {
        lines.push(picked);
      }
      continue;
    }
    let text = clean(line.replace(/^[-*+]\s+/, '')
      .replace(/^\d+[.)]\s+/, '').replace(/^>\s?/, ''));
    // Drop stage directions; keep the spoken/on-screen words.
    if (/^(visual|arahan visual|transisi|durasi|musik|suasana|catatan)\s*:/i
      .test(text)) continue;
    text = text.replace(
      /^(narasi|teks di layar|dialog|suara|voice ?over|naskah)\s*:\s*/i, '');
    if (text) lines.push(text);
  }
  return { title, script: lines.join('\n').slice(0, 5000) };
}

export interface MusicChoice {
  style: string; tempo: string; volume: number; seed: number;
}

const MUSIC_STYLES: Record<string, { label: string; bpm: number }> = {
  pop: { label: 'Pop ceria', bpm: 112 },
  lofi: { label: 'Lo-fi santai', bpm: 76 },
  cinematic: { label: 'Sinematik', bpm: 84 },
  energetic: { label: 'Enerjik', bpm: 132 },
};
const MUSIC_TEMPOS: Record<string, number> = {
  pelan: 0.85, sedang: 1.0, cepat: 1.15,
};

interface Recipe {
  title: string; script: string; aspect: string;
  music?: MusicChoice | null;
  captions?: string[];
  captionPosition?: string;
  captionSize?: string;
  // Moving caption text style (v5.46.0). Older recipes have no
  // captionStyle and open as 'diam', exactly as they looked.
  captionStyle?: string;
  preset?: SeriesPreset | null;
}

/** Moving caption text styles: fixed templates, not AI. */
export const CAPTION_STYLES = ['diam', 'muncul', 'naik', 'kata'] as const;

export function sanitizeCaptionStyle(raw: unknown): string {
  return typeof raw === 'string'
    && (CAPTION_STYLES as readonly string[]).includes(raw) ? raw : 'diam';
}

/**
 * A named series preset: the settings a daily-series creator reuses
 * (video size, background music, caption placement/size, title
 * pattern, next episode number). Presets live in this browser's
 * local storage and also travel inside the recipe JSON, so they can
 * be restored after browser data is cleared. The user's own images
 * and voice recording are NOT part of a preset — the UI says so.
 */
export interface SeriesPreset {
  name: string;
  aspect: string;
  music: MusicChoice | null;
  captionPosition: string;
  captionSize: string;
  captionStyle: string;
  titlePattern: string;
  episodeEnabled: boolean;
  episodeNext: number;
  // Free-text rhythm note ("tiap hari", "besok pagi", ...). It is a
  // reminder shown inside this page only — not a notification that
  // rings outside the app. Older presets have no scheduleNote.
  scheduleNote?: string;
}

const PRESET_STORAGE_KEY = 'ace-video-pendek-preset-seri';

export function sanitizePreset(raw: unknown): SeriesPreset | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<SeriesPreset>;
  if (typeof p.name !== 'string' || !p.name.trim()) return null;
  const m = p.music;
  const music: MusicChoice | null = m && MUSIC_STYLES[m.style]
    && MUSIC_TEMPOS[m.tempo]
    ? {
      style: m.style, tempo: m.tempo,
      volume: Math.max(0, Math.min(80,
        Number.isFinite(m.volume) ? m.volume : 25)),
      seed: Number.isFinite(m.seed) ? m.seed : 42,
    }
    : null;
  return {
    name: p.name.trim().slice(0, 60),
    aspect: ['9:16', '1:1', '16:9'].includes(p.aspect ?? '')
      ? (p.aspect as string) : '9:16',
    music,
    captionPosition: ['atas', 'tengah', 'bawah']
      .includes(p.captionPosition ?? '')
      ? (p.captionPosition as string) : 'bawah',
    captionSize: ['kecil', 'sedang', 'besar'].includes(p.captionSize ?? '')
      ? (p.captionSize as string) : 'sedang',
    captionStyle: sanitizeCaptionStyle(p.captionStyle),
    titlePattern: typeof p.titlePattern === 'string'
      ? p.titlePattern.slice(0, 80) : '',
    episodeEnabled: p.episodeEnabled === true,
    episodeNext: Number.isFinite(p.episodeNext)
      ? Math.max(1, Math.min(9999, Math.round(p.episodeNext as number)))
      : 1,
    scheduleNote: typeof p.scheduleNote === 'string'
      ? p.scheduleNote.trim().slice(0, 120) : '',
  };
}

function loadPresets(): SeriesPreset[] {
  try {
    const raw = JSON.parse(
      localStorage.getItem(PRESET_STORAGE_KEY) ?? '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.map(sanitizePreset).filter(
      (p): p is SeriesPreset => p !== null).slice(0, 20);
  } catch {
    return [];
  }
}

function storePresets(presets: SeriesPreset[]): boolean {
  try {
    localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(presets));
    return true;
  } catch {
    return false;
  }
}

/**
 * Mark of the last one-file series backup downloaded (or imported)
 * in this browser: when, and a fingerprint of what it contained.
 * The page compares it with the series data as it is now and
 * reminds the user — inside this page only, never as a
 * notification outside the app — when presets, episode records,
 * or posted markers have changed since, so they do not forget to
 * back up before browser data is cleared.
 */
const BACKUP_MARK_KEY = 'ace-video-pendek-cadangan-terakhir';

interface BackupMark {
  at: number; presets: number; episodes: number; posted: number;
  fingerprint: string;
}

function seriesFingerprint(presets: SeriesPreset[],
  history: RenderHistoryItem[]): string {
  return JSON.stringify([
    presets.map((p) => [p.name, p.episodeNext, p.scheduleNote ?? '']),
    history.map((h) => [h.title, h.createdAt, h.postedAt ?? 0,
      h.presetName ?? '']),
  ]);
}

function loadBackupMark(): BackupMark | null {
  try {
    const raw = JSON.parse(
      localStorage.getItem(BACKUP_MARK_KEY) ?? 'null') as
      Partial<BackupMark> | null;
    if (!raw || !Number.isFinite(raw.at)
      || typeof raw.fingerprint !== 'string') return null;
    return {
      at: raw.at as number,
      presets: Number(raw.presets) || 0,
      episodes: Number(raw.episodes) || 0,
      posted: Number(raw.posted) || 0,
      fingerprint: raw.fingerprint,
    };
  } catch {
    return null;
  }
}

function storeBackupMark(mark: BackupMark): void {
  try {
    localStorage.setItem(BACKUP_MARK_KEY, JSON.stringify(mark));
  } catch { /* reminder simply stays; nothing else breaks */ }
}

/**
 * Placement preview for the caption band, shown in Langkah 1 before
 * rendering. It is only a placement sketch on a plain frame — the
 * real video uses the user's own images — and it moves/resizes the
 * moment the position or size choice changes.
 */
export function CaptionPreview({ caption, title, position, size,
  aspect, style = 'diam' }: {
  caption: string; title: string; position: string; size: string;
  aspect: string; style?: string;
}) {
  const isExample = !caption.trim();
  const text = isExample ? L('Contoh teks caption') : caption;
  // Word-by-word preview: cycle the amber highlight through the
  // words so the user sees the motion before rendering. The real
  // render splits each scene's time evenly across its words.
  const words = text.split(/\s+/).filter(Boolean);
  const [litWord, setLitWord] = useState(0);
  useEffect(() => {
    if (style !== 'kata' || words.length < 2) return;
    setLitWord(0);
    const timer = window.setInterval(
      () => setLitWord((w) => (w + 1) % words.length), 450);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [style, text]);
  const fontSize = size === 'kecil' ? 11 : size === 'besar' ? 18 : 14;
  const bandStyle: CSSProperties = {
    position: 'absolute', left: 8, right: 8, textAlign: 'center',
    background: 'rgba(0,0,0,0.65)', color: '#fff', borderRadius: 8,
    padding: '6px 8px', fontSize, lineHeight: 1.3, fontWeight: 600,
    ...(position === 'atas'
      ? { top: title.trim() ? 44 : 12 }
      : position === 'tengah'
        ? { top: '50%', transform: 'translateY(-50%)' }
        : { bottom: 14 }),
  };
  return (
    <div>
      <div data-testid="caption-preview" data-position={position}
           data-size={size} data-style={style}
           style={{
             position: 'relative', width: aspect === '16:9' ? 240 : 160,
             aspectRatio: aspect.replace(':', ' / '),
             background: 'linear-gradient(160deg, #3b2d6b, #14586b)',
             borderRadius: 12, overflow: 'hidden', flexShrink: 0,
           }}>
        {title.trim() && (
          <div style={{
            position: 'absolute', top: 10, left: 8, right: 8,
            textAlign: 'center', color: '#fff', fontWeight: 700,
            fontSize: 15, textShadow: '0 1px 4px rgba(0,0,0,0.6)',
          }}>{title}</div>
        )}
        <div key={style} data-testid="caption-preview-band"
             className={style === 'muncul' ? 'caption-anim-muncul'
               : style === 'naik' ? 'caption-anim-naik' : undefined}
             style={bandStyle}>
          {style === 'kata'
            ? words.map((word, i) => (
              <span key={i} style={i === litWord
                ? { color: '#ffd166' } : undefined}>
                {word}{i < words.length - 1 ? ' ' : ''}
              </span>))
            : text}
        </div>
      </div>
      <p className="muted small" style={{ maxWidth: 240 }}>{L('Pratinjau penempatan caption')}{isExample ? L(' (teks contoh)') : ''}{L(' — ini hanya sketsa posisi & ukuran teksnya; video hasil memakai gambarmu sendiri.')}</p>
    </div>
  );
}

/* ---------- Riwayat hasil render (tersimpan di browser ini) ---------- */

interface RenderSettings {
  aspect: string; captionPosition: string; captionSize: string;
  captionStyle?: string;
  music: MusicChoice | null;
}

interface RenderHistoryItem {
  id: string; title: string; createdAt: number; aspect: string;
  blob: Blob;
  // Settings captured at render time (from v5.14.0). Older history
  // items do not have this; the UI says so instead of guessing.
  settings?: RenderSettings;
  // Posting text (final title + scene captions) captured at render
  // time (from v5.17.0), so old episodes can be copied again from
  // the history. Older items do not have it; the UI says so.
  postingText?: string;
  // When the user marked this episode as posted. This is the user's
  // own note in this browser — nothing checks any platform.
  postedAt?: number;
  // Series preset that was active at render time (from v5.20.0), so
  // the history can be filtered per series. Older items do not have
  // it; they group under "tanpa preset" instead of being guessed.
  presetName?: string;
  // Restored from a downloaded series summary file (from v5.21.0):
  // the text record (title, series, posted marker) came back, but
  // the video file itself did not — the UI says so and offers no
  // download/review buttons for it. blob is empty for these.
  recordOnly?: boolean;
}

/** One episode text record restored from a summary or backup file:
 * title, series, posted marker — never the video file itself. */
interface ImportedEpisode {
  title: string; createdAt: number; postedAt?: number;
  presetName?: string; postingText?: string;
}

/** The exact text copied for posting: final title, blank line, then
 * each non-empty scene caption in order. */
function buildPostingText(title: string, captions: string[]): string {
  const lines = captions.map((c) => c.trim()).filter(Boolean);
  return [title.trim(), '', ...lines].join('\n').trim();
}

const HISTORY_LIMIT = 10;

function openHistoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('ace-video-pendek', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('renders', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function historyTx<T>(mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openHistoryDb().then((db) => new Promise<T>((resolve, reject) => {
    const tx = db.transaction('renders', mode);
    const req = run(tx.objectStore('renders'));
    let result: T;
    req.onsuccess = () => { result = req.result; };
    req.onerror = () => reject(req.error);
    // Resolve only once the transaction commits, so a saved item is
    // really on disk before the UI calls it recorded.
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  }));
}

/**
 * Render history lives in this browser's own storage (IndexedDB) on
 * this device — no server, no upload. It survives page reloads, but
 * clearing browser data or switching browsers removes it, which the
 * UI says plainly. Only the newest few renders are kept.
 */
async function loadRenderHistory(): Promise<RenderHistoryItem[]> {
  return (await loadRenderHistoryAll()).slice(0, HISTORY_LIMIT);
}

async function saveRenderHistory(item: RenderHistoryItem): Promise<boolean> {
  try {
    await historyTx('readwrite', (store) => store.put(item));
    const all = await loadRenderHistoryAll();
    // When over the limit, restored text records go first so an
    // import never pushes a real video file out of the history:
    // keep the newest real renders first, then newest records.
    const keep = [...all].sort((a, b) =>
      Number(a.recordOnly ?? false) - Number(b.recordOnly ?? false)
      || b.createdAt - a.createdAt).slice(0, HISTORY_LIMIT);
    const keepIds = new Set(keep.map((h) => h.id));
    const excess = all.filter((h) => !keepIds.has(h.id));
    for (const old of excess) {
      await historyTx('readwrite', (store) => store.delete(old.id));
    }
    return true;
  } catch {
    return false;
  }
}

async function loadRenderHistoryAll(): Promise<RenderHistoryItem[]> {
  const items = await historyTx<RenderHistoryItem[]>('readonly',
    (store) => store.getAll() as IDBRequest<RenderHistoryItem[]>);
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

async function deleteRenderHistory(id: string): Promise<void> {
  try {
    await historyTx('readwrite', (store) => store.delete(id));
  } catch { /* already gone from the list on screen */ }
}

function fmtFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export function ShortVideoPage({ goToTool, initialScript = '',
  initialTitle = '', fromToolName = '' }: {
  goToTool: (id: string) => void;
  initialScript?: string; initialTitle?: string; fromToolName?: string;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [script, setScript] = useState(initialScript);
  const [aspect, setAspect] = useState('9:16');
  const [images, setImages] = useState<File[]>([]);
  const [audio, setAudio] = useState<File | null>(null);
  const [musicStyle, setMusicStyle] = useState('none');
  const [musicTempo, setMusicTempo] = useState('sedang');
  const [musicVolume, setMusicVolume] = useState(25);
  const [musicSeed, setMusicSeed] = useState(42);
  const [musicPreviewUrl, setMusicPreviewUrl] = useState('');
  const [musicBusy, setMusicBusy] = useState(false);
  const [checks, setChecks] = useState([false, false, false]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [captionEdits, setCaptionEdits] = useState<Record<number, string>>({});
  const [captionPosition, setCaptionPosition] = useState('bawah');
  const [captionSize, setCaptionSize] = useState('sedang');
  const [captionStyle, setCaptionStyle] = useState('diam');
  const [fixedLines, setFixedLines] = useState<string[]>([]);
  const [saved, setSaved] = useState('');
  const [history, setHistory] = useState<RenderHistoryItem[]>([]);
  const [historyPersistent, setHistoryPersistent] = useState(true);
  const [historyReviews, setHistoryReviews] =
    useState<Record<string, Review>>({});
  const [historyBusy, setHistoryBusy] = useState('');
  const [historyPreview, setHistoryPreview] =
    useState<{ itemId: string; result: MediaResult } | null>(null);
  const historyPreviewRef = useRef<MediaResult | null>(null);
  // '' = semua seri, '__none__' = render tanpa preset, otherwise a
  // preset name. The list and the series summary follow this filter.
  const [historyFilter, setHistoryFilter] = useState('');
  const [summaryImportNote, setSummaryImportNote] = useState('');
  const [backupNote, setBackupNote] = useState('');
  const [backupMark, setBackupMark] = useState<BackupMark | null>(null);
  const [seriesNote, setSeriesNote] = useState('');
  const [presets, setPresets] = useState<SeriesPreset[]>([]);
  const [activePresetName, setActivePresetName] = useState('');
  const [presetNameInput, setPresetNameInput] = useState('');
  const [presetNote, setPresetNote] = useState('');
  const [scheduleNote, setScheduleNote] = useState('');
  const [episodeEnabled, setEpisodeEnabled] = useState(false);
  const [episodeNext, setEpisodeNext] = useState(1);
  // Snapshot of what was actually rendered, for the posting
  // checklist: final title (with episode number), scene captions,
  // and the series schedule reminder at render time. It is taken
  // before the episode counter advances, so it names this episode.
  const [posting, setPosting] = useState<{
    title: string; captions: string[]; scheduleNote: string;
    presetName: string;
  } | null>(null);
  const [copyNote, setCopyNote] = useState('');
  const [copyFallback, setCopyFallback] = useState('');
  const [historyCopyNote, setHistoryCopyNote] =
    useState<{ id: string; note: string } | null>(null);
  const [historyCopyFallback, setHistoryCopyFallback] =
    useState<{ id: string; text: string } | null>(null);
  const scriptRef = useRef<HTMLTextAreaElement>(null);
  // Panel kalimat bebas (v5.32.0): pengguna menceritakan keinginannya
  // apa adanya, aplikasi menyarankan bagian halaman yang benar.
  const [svSentence, setSvSentence] = useState('');
  const [svSuggestions, setSvSuggestions] =
    useState<ShortVideoSuggestion[] | null>(null);
  const [svClarify, setSvClarify] =
    useState<NeedClarification | null>(null);
  // Kalimat samar ditanya dulu (v5.41.0, pola Beranda v5.40.0).
  const findSv = (text: string) => {
    const found = suggestShortVideoSections(text);
    setSvSuggestions(found);
    setSvClarify(clarifyPanel('shortvideo', text, found[0]?.score ?? 0));
  };
  const chooseSv = (choice: ClarifyChoice) => {
    const combined = `${svSentence.trim()} ${choice.query}`.trim();
    setSvSentence(combined);
    setSvSuggestions(suggestShortVideoSections(combined));
    setSvClarify(null);
  };
  const [focusedSection, setFocusedSection] = useState('');
  const openSectionSuggestion = (sectionId: string) => {
    setFocusedSection(sectionId);
    document.getElementById(sectionId)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      document.getElementById(sectionId)?.focus();
    }, 350);
  };

  useEffect(() => () => {
    if (historyPreviewRef.current) {
      URL.revokeObjectURL(historyPreviewRef.current.url);
    }
  }, []);

  useEffect(() => {
    loadRenderHistory().then(setHistory)
      .catch(() => setHistoryPersistent(false));
    setPresets(loadPresets());
    setBackupMark(loadBackupMark());
  }, []);

  // The title that actually lands on the video. The episode marker is
  // only added when the user turned the pattern on — their title is
  // never changed behind their back.
  const finalTitle = episodeEnabled
    ? `${title.trim() || activePresetName || L('Seri Video Pendek')}`
      + ` — Episode ${episodeNext}`
    : title;

  const currentPreset = (name: string): SeriesPreset => ({
    name,
    aspect,
    music: musicStyle === 'none' ? null : {
      style: musicStyle, tempo: musicTempo,
      volume: musicVolume, seed: musicSeed,
    },
    captionPosition,
    captionSize,
    captionStyle,
    titlePattern: title,
    episodeEnabled,
    episodeNext,
    scheduleNote: scheduleNote.trim().slice(0, 120),
  });

  // Most recent render that looks like it belongs to this series
  // (its title carries the preset name or title pattern), so the
  // schedule reminder can say when the last episode was made.
  const lastSeriesRender = (preset: SeriesPreset) => history.find(
    (h) => (preset.titlePattern
      && h.title.includes(preset.titlePattern))
      || h.title.includes(preset.name));

  const upsertPreset = (preset: SeriesPreset,
    base: SeriesPreset[] = presets): SeriesPreset[] => {
    const next = [preset,
      ...base.filter((p) => p.name !== preset.name)].slice(0, 20);
    setPresets(next);
    if (!storePresets(next)) {
      setPresetNote(L('Browser ini menolak menyimpan preset, jadi preset ')
        + L('hanya hidup selama halaman ini terbuka. Unduh resep (JSON) ')
        + L('supaya pengaturan serimu tetap bisa dipulihkan.'));
    }
    return next;
  };

  const applyPreset = (preset: SeriesPreset) => {
    setAspect(preset.aspect);
    if (preset.music) {
      setMusicStyle(preset.music.style);
      setMusicTempo(preset.music.tempo);
      setMusicVolume(preset.music.volume);
      setMusicSeed(preset.music.seed);
    } else {
      setMusicStyle('none');
    }
    setCaptionPosition(preset.captionPosition);
    setCaptionSize(preset.captionSize);
    setCaptionStyle(sanitizeCaptionStyle(preset.captionStyle));
    if (preset.titlePattern) setTitle(preset.titlePattern);
    setEpisodeEnabled(preset.episodeEnabled);
    setEpisodeNext(preset.episodeNext);
    setScheduleNote(preset.scheduleNote ?? '');
    setActivePresetName(preset.name);
    setPresetNameInput(preset.name);
    const last = lastSeriesRender(preset);
    setPresetNote(Lf('Preset “{0}” diterapkan: ukuran video, ', preset.name)
      + L('musik latar, posisi & ukuran caption, pola judul, dan nomor ')
      + L('episode berikutnya sudah seperti saat preset disimpan. ')
      + L('Gambar dan suara rekamanmu tidak ikut preset — pilih lagi ')
      + L('di Langkah 2 bila perlu.')
      + (preset.scheduleNote
        ? Lf(' Pengingat jadwal serimu: {0}.', preset.scheduleNote)
        : '')
      + (last
        ? L(' Episode terakhir dari seri ini dibuat ')
          + `${new Date(last.createdAt).toLocaleString(currentLang() === 'en' ? 'en-US' : 'id-ID')} `
          + `(“${last.title}”).`
        : ''));
  };

  const savePreset = () => {
    const name = (presetNameInput.trim() || activePresetName).slice(0, 60);
    if (!name) {
      setPresetNote(L('Beri nama dulu untuk preset serimu, misalnya ')
        + L('“Seri Tips Harian”, lalu klik Simpan Preset.'));
      return;
    }
    upsertPreset(currentPreset(name));
    setActivePresetName(name);
    setPresetNameInput(name);
    setPresetNote(Lf('Preset “{0}” tersimpan di browser perangkat ini. ', name)
      + L('Preset juga ikut file resep (JSON) bila kamu mengunduhnya, ')
      + L('jadi bisa dipulihkan setelah data browser dibersihkan. ')
      + L('Gambar dan suara rekamanmu tidak ikut preset.'));
  };

  const renamePreset = () => {
    const newName = presetNameInput.trim().slice(0, 60);
    if (!activePresetName || !newName || newName === activePresetName) {
      setPresetNote(L('Pilih preset dulu, tulis nama barunya, lalu klik ')
        + L('Ganti Nama.'));
      return;
    }
    const base = presets.filter((p) => p.name !== activePresetName);
    upsertPreset(currentPreset(newName), base);
    setActivePresetName(newName);
    setPresetNote(Lf('Preset diganti namanya menjadi “{0}” ', newName)
      + L('dengan pengaturan yang sedang tampil.'));
  };

  const deletePreset = () => {
    if (!activePresetName) return;
    const next = presets.filter((p) => p.name !== activePresetName);
    setPresets(next);
    storePresets(next);
    setPresetNote(Lf('Preset “{0}” dihapus dari browser ini. ', activePresetName)
      + L('Pengaturan yang sedang tampil tidak berubah.'));
    setActivePresetName('');
    setPresetNameInput('');
  };

  /**
   * Download just the preset as a small JSON file — no script, no
   * images, no voice — so it can move to another device. It carries
   * the settings currently on screen under the preset name shown.
   */
  const downloadPresetFile = () => {
    const name = (presetNameInput.trim() || activePresetName).slice(0, 60);
    if (!name) {
      setPresetNote(L('Beri nama dulu untuk preset serimu, lalu klik ')
        + L('Unduh File Preset.'));
      return;
    }
    const payload = {
      kind: 'ace-preset-seri', version: 1, preset: currentPreset(name),
    };
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'seri';
    const url = URL.createObjectURL(new Blob(
      [JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `preset-seri-${slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setPresetNote(Lf('File preset “{0}” diunduh. Isinya hanya ', name)
      + L('pengaturan seri (tanpa naskah, gambar, dan suara), jadi ')
      + L('aman dipindah ke perangkat lain lalu diimpor di sana.'));
  };

  /**
   * Import a preset file from another device. The file is checked
   * before anything changes; a wrong file gets a plain-language
   * explanation. If the name is already taken here, the imported
   * preset gets a clear marker instead of overwriting silently.
   */
  const importPresetFile = async (file: File | null) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as {
        preset?: unknown;
      };
      const candidate = sanitizePreset(
        parsed && typeof parsed === 'object' && 'preset' in parsed
          ? parsed.preset : parsed);
      if (!candidate) {
        throw new Error(L('isi preset tidak ditemukan'));
      }
      let name = candidate.name;
      if (presets.some((p) => p.name === name)) {
        let n = 1;
        let marked = `${name}${L(' (impor)')}`.slice(0, 60);
        while (presets.some((p) => p.name === marked)) {
          n += 1;
          marked = `${name} (impor ${n})`.slice(0, 60);
        }
        name = marked;
      }
      const imported = { ...candidate, name };
      upsertPreset(imported);
      applyPreset(imported);
      setPresetNote(Lf('Preset “{0}” berhasil diimpor, tersimpan di ', name)
        + L('browser ini, dan langsung diterapkan.')
        + (name !== candidate.name
          ? Lf(' Namanya diberi penanda karena “{0}” ', candidate.name)
            + L('sudah ada di sini — preset lamamu tidak ditimpa.')
          : '')
        + (imported.scheduleNote
          ? Lf(' Pengingat jadwal serimu: {0}.', imported.scheduleNote)
          : ''));
    } catch {
      setPresetNote(L('File itu tidak bisa dibaca sebagai preset seri. ')
        + L('Pastikan file-nya adalah file preset yang diunduh dari ')
        + L('tombol Unduh File Preset (bukan file resep atau file lain), ')
        + L('lalu coba lagi. Pengaturanmu tidak berubah.'));
    }
  };

  const addToHistory = async (blob: Blob, suffix = '',
    titleOverride?: string, postingText?: string) => {
    const item: RenderHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: ((titleOverride ?? title).trim()
        || L('Video pendek tanpa judul')) + suffix,
      createdAt: Date.now(), aspect, blob,
      ...(postingText ? { postingText } : {}),
      ...(activePresetName ? { presetName: activePresetName } : {}),
      settings: {
        aspect, captionPosition, captionSize, captionStyle,
        music: musicStyle === 'none' ? null : {
          style: musicStyle, tempo: musicTempo,
          volume: musicVolume, seed: musicSeed,
        },
      },
    };
    setHistory((prev) => [item, ...prev].slice(0, HISTORY_LIMIT));
    if (!await saveRenderHistory(item)) setHistoryPersistent(false);
  };

  /**
   * Next video, same setup: images, voice recording, background
   * music, caption placement/size, video size, and title stay; only
   * the script and its derived captions are cleared, so a daily
   * series creator goes straight to writing the next script. The
   * approval checklist resets because it approves the new script,
   * and past renders stay in the history below.
   */
  const nextVideoSameSettings = () => {
    setScript('');
    setCaptionEdits({});
    setChecks([false, false, false]);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl('');
    setResultBlob(null);
    setReview(null);
    setPosting(null);
    setCopyNote('');
    setCopyFallback('');
    setFixedLines([]);
    setSaved('');
    setError('');
    setSeriesNote(L('Siap untuk video berikutnya: gambar, suara/musik, ')
      + L('posisi & ukuran caption, ukuran video, dan judul dipertahankan. ')
      + L('Naskah dan caption dikosongkan, dan tiga pemeriksaan di ')
      + L('Langkah 3 perlu dicentang lagi untuk naskah baru. Hasil render ')
      + L('sebelumnya tetap ada di riwayat di bawah.'));
    scriptRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    scriptRef.current?.focus();
  };

  const reviewHistoryItem = async (item: RenderHistoryItem) => {
    setHistoryBusy(item.id); setError('');
    try {
      const form = new FormData();
      form.append('file', item.blob, 'ace-video-pendek.mp4');
      const resp = await fetchPlain(apiUrl('/api/media/review'), {
        method: 'POST', body: form, headers: authHeaders(),
      });
      if (!resp.ok) throw new Error(await errorText(resp,
        L('Pemeriksaan gagal. Pastikan mesin aplikasi menyala, lalu coba lagi.')));
      const data = await resp.json() as Review;
      setHistoryReviews((prev) => ({ ...prev, [item.id]: data }));
    } catch (e) {
      setError(e instanceof Error ? e.message
        : L('Mesin aplikasi belum menyala, jadi hasil belum bisa diperiksa.'));
    } finally { setHistoryBusy(''); }
  };

  const closeHistoryPreview = () => {
    if (historyPreviewRef.current) {
      URL.revokeObjectURL(historyPreviewRef.current.url);
      historyPreviewRef.current = null;
    }
    setHistoryPreview(null);
  };

  const toggleHistoryPreview = (item: RenderHistoryItem) => {
    if (historyPreview?.itemId === item.id) {
      closeHistoryPreview();
      return;
    }
    if (historyPreviewRef.current) {
      URL.revokeObjectURL(historyPreviewRef.current.url);
    }
    const result = makeMediaResult(item.blob, 'ace-video-pendek.mp4',
      item.title || L('Video hasil render'));
    historyPreviewRef.current = result;
    setHistoryPreview({ itemId: item.id, result });
  };

  const downloadHistoryItem = (item: RenderHistoryItem) => {
    const url = URL.createObjectURL(item.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ace-video-pendek.mp4';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const removeHistoryItem = async (item: RenderHistoryItem) => {
    if (historyPreview?.itemId === item.id) closeHistoryPreview();
    setHistory((prev) => prev.filter((h) => h.id !== item.id));
    await deleteRenderHistory(item.id);
  };

  const applyHistorySettings = (item: RenderHistoryItem) => {
    const st = item.settings;
    if (!st) return;
    setAspect(st.aspect);
    setCaptionPosition(st.captionPosition);
    setCaptionSize(st.captionSize);
    setCaptionStyle(sanitizeCaptionStyle(st.captionStyle));
    if (st.music && MUSIC_STYLES[st.music.style]
      && MUSIC_TEMPOS[st.music.tempo]) {
      setMusicStyle(st.music.style);
      setMusicTempo(st.music.tempo);
      setMusicVolume(st.music.volume);
      setMusicSeed(st.music.seed);
    } else {
      setMusicStyle('none');
    }
    setSeriesNote(Lf('Pengaturan dari render “{0}” dipakai lagi: ', item.title)
      + Lf('ukuran {0}, caption {1} ', st.aspect, L(st.captionPosition))
      + `(${L(st.captionSize)})`
      + (st.music
        ? Lf(', musik {0}.', L(MUSIC_STYLES[st.music.style]?.label ?? st.music.style))
        : L(', tanpa musik latar.'))
      + L(' Naskah, gambar, dan suara yang sedang tampil tidak diubah.'));
    scriptRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const scenes = splitScenesPreview(script);
  // On-screen caption per scene: the script line, unless the user
  // edited it. Editing a caption never changes the script or timing.
  const captions = scenes.map((scene, i) => captionEdits[i] ?? scene);
  const captionsEdited = scenes.some(
    (scene, i) => captionEdits[i] !== undefined && captionEdits[i] !== scene);
  const totalSeconds = scenes.reduce((sum, s) => sum + sceneSeconds(s), 0);
  const ready = images.length > 0 && scenes.length > 0 && checks.every(Boolean);

  const render = async () => {
    setBusy(true); setError(''); setSaved('');
    try {
      const form = new FormData();
      images.forEach((f) => form.append('files', f));
      form.append('script', script);
      form.append('captions_json', JSON.stringify(captions));
      form.append('caption_position', captionPosition);
      form.append('caption_size', captionSize);
      form.append('text_style', captionStyle);
      form.append('aspect', aspect);
      form.append('title', finalTitle);
      if (audio) form.append('audio', audio);
      if (musicStyle !== 'none') {
        form.append('music_style', musicStyle);
        form.append('music_tempo', musicTempo);
        form.append('music_volume', String(musicVolume));
        form.append('music_seed', String(musicSeed));
      }
      const resp = await fetchPlain(apiUrl('/api/media/short-video'), {
        method: 'POST', body: form, headers: authHeaders(),
      });
      if (!resp.ok) throw new Error(await errorText(resp,
        L('Video gagal dibuat. Pastikan mesin aplikasi menyala, lalu coba lagi.')));
      const blob = await resp.blob();
      setResultUrl(URL.createObjectURL(blob));
      setResultBlob(blob);
      setReview(null);
      setPosting({
        title: finalTitle,
        captions: [...captions],
        scheduleNote: scheduleNote.trim(),
        presetName: activePresetName,
      });
      setCopyNote('');
      setCopyFallback('');
      setFixedLines([]);
      setSeriesNote('');
      await addToHistory(blob, '', finalTitle,
        buildPostingText(finalTitle, captions));
      // The episode counter only moves after a render really
      // succeeded, and the active preset remembers the next number.
      if (episodeEnabled) {
        const next = Math.min(9999, episodeNext + 1);
        setEpisodeNext(next);
        if (activePresetName) {
          upsertPreset({ ...currentPreset(activePresetName),
            episodeNext: next });
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message
        : L('Mesin aplikasi belum menyala, jadi video belum bisa dibuat. Nyalakan lewat file mulai di folder proyek.'));
    } finally { setBusy(false); }
  };

  const reviewResult = async () => {
    if (!resultBlob) return;
    setReviewBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('file', resultBlob, 'ace-video-pendek.mp4');
      const resp = await fetchPlain(apiUrl('/api/media/review'), {
        method: 'POST', body: form, headers: authHeaders(),
      });
      if (!resp.ok) throw new Error(await errorText(resp,
        L('Pemeriksaan gagal. Pastikan mesin aplikasi menyala, lalu coba lagi.')));
      setReview(await resp.json() as Review);
    } catch (e) {
      setError(e instanceof Error ? e.message
        : L('Mesin aplikasi belum menyala, jadi hasil belum bisa diperiksa.'));
    } finally { setReviewBusy(false); }
  };

  // Copy this episode's final title + scene captions, ready to
  // paste into the posting app. Nothing is uploaded anywhere; if
  // the browser refuses clipboard access, the text is shown so it
  // can be copied by hand instead of pretending it worked.
  const copyPostingText = async () => {
    if (!posting) return;
    const text = buildPostingText(posting.title, posting.captions);
    try {
      await navigator.clipboard.writeText(text);
      setCopyFallback('');
      setCopyNote(L('Judul + caption tersalin. Tempelkan di aplikasi ')
        + L('postingmu — videonya sendiri tetap kamu unggah sendiri, ')
        + L('tidak ada unggahan otomatis dari sini.'));
    } catch {
      setCopyFallback(text);
      setCopyNote(L('Browser ini menolak salin otomatis, jadi teksnya ')
        + L('ditampilkan di bawah — salin manual dari kotak itu.'));
    }
  };

  /** Copy an old episode's saved posting text from the history. */
  const copyHistoryPostingText = async (item: RenderHistoryItem) => {
    if (!item.postingText) return;
    try {
      await navigator.clipboard.writeText(item.postingText);
      setHistoryCopyFallback(null);
      setHistoryCopyNote({ id: item.id,
        note: L('Judul + caption episode ini tersalin dari riwayat. ')
          + L('Tempelkan di aplikasi postingmu.') });
    } catch {
      setHistoryCopyFallback({ id: item.id, text: item.postingText });
      setHistoryCopyNote({ id: item.id,
        note: L('Browser ini menolak salin otomatis, jadi teksnya ')
          + L('ditampilkan di bawah — salin manual dari kotak itu.') });
    }
  };

  /**
   * Mark (or unmark) an episode as posted. This is only the user's
   * own note, saved with the history in this browser — the app does
   * not check or post to any platform.
   */
  const togglePosted = async (item: RenderHistoryItem) => {
    const updated: RenderHistoryItem = item.postedAt
      ? { ...item, postedAt: undefined }
      : { ...item, postedAt: Date.now() };
    // Save first, then show it: what is on screen is really recorded.
    if (!await saveRenderHistory(updated)) setHistoryPersistent(false);
    setHistory((prev) => prev.map(
      (h) => (h.id === item.id ? updated : h)));
  };

  const saveProject = async () => {
    try {
      await api('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim() || L('Video pendek tanpa judul'),
          studio: 'creator', tool_id: '',
          content: script, inputs: {}, tags: ['video-pendek'],
        }),
      });
      setSaved(L('Naskah tersimpan di Proyek Saya.'));
    } catch {
      setSaved(L('Belum bisa menyimpan — mesin aplikasi belum menyala.'));
    }
  };

  const previewMusic = async () => {
    if (musicStyle === 'none') return;
    setMusicBusy(true); setError('');
    try {
      const bpm = Math.round(MUSIC_STYLES[musicStyle].bpm
        * MUSIC_TEMPOS[musicTempo]);
      const resp = await fetchPlain(apiUrl('/api/media/generate-music'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ style: musicStyle, bpm, bars: 4,
                               seed: musicSeed }),
      });
      if (!resp.ok) throw new Error(await errorText(resp,
        L('Contoh musik gagal dibuat. Pastikan mesin aplikasi menyala.')));
      const blob = await resp.blob();
      if (musicPreviewUrl) URL.revokeObjectURL(musicPreviewUrl);
      setMusicPreviewUrl(URL.createObjectURL(blob));
    } catch (e) {
      setError(e instanceof Error ? e.message
        : L('Mesin aplikasi belum menyala, jadi musik belum bisa dibuat. Nyalakan lewat file mulai di folder proyek.'));
    } finally { setMusicBusy(false); }
  };

  const currentRecipe = (): Recipe => ({
    title, script, aspect, captions, captionPosition, captionSize,
    captionStyle,
    music: musicStyle === 'none' ? null : {
      style: musicStyle, tempo: musicTempo,
      volume: musicVolume, seed: musicSeed,
    },
    // The series preset rides along in the recipe file, so the
    // setup can be restored even after browser data is cleared.
    preset: currentPreset(
      (presetNameInput.trim() || activePresetName
        || L('Seri Video Pendek Saya')).slice(0, 60)),
  });

  const exportRecipe = () => {
    const recipe = currentRecipe();
    const url = URL.createObjectURL(new Blob(
      [JSON.stringify(recipe, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resep-video-pendek.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  /**
   * Apply a recipe object to the page. Returns false when there is
   * no usable script in it. With restorePreset, a preset carried by
   * the recipe is restored into this browser (plain recipe import);
   * the one-file backup merges presets itself first, so it turns
   * that off to avoid overwriting a same-named preset.
   */
  const applyRecipe = (parsed: Partial<Recipe>,
    restorePreset: boolean): boolean => {
      if (typeof parsed.script !== 'string' || !parsed.script.trim()) {
        return false;
      }
      setTitle(typeof parsed.title === 'string' ? parsed.title.slice(0, 80) : '');
      setScript(parsed.script.slice(0, 5000));
      // Recipes from before editable captions have no captions field —
      // they open with captions exactly as the script lines.
      if (Array.isArray(parsed.captions)
          && parsed.captions.every((c) => typeof c === 'string')) {
        const edits: Record<number, string> = {};
        parsed.captions.slice(0, 12).forEach((c, i) => {
          edits[i] = c.slice(0, 280);
        });
        setCaptionEdits(edits);
      } else {
        setCaptionEdits({});
      }
      setAspect(['9:16', '1:1', '16:9'].includes(parsed.aspect ?? '')
        ? (parsed.aspect as string) : '9:16');
      // Recipes from before caption placement existed open with the
      // same look they always had: bawah + sedang.
      setCaptionPosition(['atas', 'tengah', 'bawah']
        .includes(parsed.captionPosition ?? '')
        ? (parsed.captionPosition as string) : 'bawah');
      setCaptionSize(['kecil', 'sedang', 'besar']
        .includes(parsed.captionSize ?? '')
        ? (parsed.captionSize as string) : 'sedang');
      // Recipes from before moving text styles open as Diam.
      setCaptionStyle(sanitizeCaptionStyle(parsed.captionStyle));
      // Recipes from before background music existed have no music
      // field — they open with L('tanpa musik'), exactly as they were.
      const m = parsed.music;
      if (m && MUSIC_STYLES[m.style] && MUSIC_TEMPOS[m.tempo]) {
        setMusicStyle(m.style);
        setMusicTempo(m.tempo);
        setMusicVolume(Math.max(0, Math.min(80,
          Number.isFinite(m.volume) ? m.volume : 25)));
        setMusicSeed(Number.isFinite(m.seed) ? m.seed : 42);
      } else {
        setMusicStyle('none');
      }
      // Recipes from before series presets have no preset field —
      // they open exactly as before. A recipe that carries a preset
      // restores it into this browser and applies its episode setup.
      const preset = restorePreset ? sanitizePreset(parsed.preset) : null;
      if (preset) {
        upsertPreset(preset, loadPresets());
        setActivePresetName(preset.name);
        setPresetNameInput(preset.name);
        setEpisodeEnabled(preset.episodeEnabled);
        setEpisodeNext(preset.episodeNext);
        setPresetNote(Lf('Preset seri “{0}” dari file resep ', preset.name)
          + L('sudah dipulihkan dan tersimpan di browser ini. Gambar dan ')
          + L('suara rekamanmu tidak ikut resep — pilih lagi di Langkah 2.'));
      }
      setError('');
      return true;
  };

  const importRecipe = async (file: File | null) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<Recipe>;
      if (!applyRecipe(parsed, true)) {
        throw new Error(L('isi naskah tidak ditemukan'));
      }
    } catch {
      setError(L('File resep itu tidak terbaca. Pakai file resep yang diunduh dari halaman ini.'));
    }
  };

  // One-screen series summary, counted only from what is really
  // stored in this browser: the render history (last renders) and
  // the user's own posted markers. When a preset is active, only
  // renders whose title matches that series are counted; otherwise
  // every render in the history is counted and labelled as such.
  const activePreset = presets.find((p) => p.name === activePresetName);
  // History filter per series/preset. Options come only from what
  // is really in the history: preset names recorded at render time,
  // plus "tanpa preset" when some render has none recorded.
  const historyPresetNames = [...new Set(
    history.map((h) => h.presetName).filter(Boolean))] as string[];
  const historyHasNoPreset = history.some((h) => !h.presetName);
  const filteredHistory = historyFilter === ''
    ? history
    : history.filter((h) => historyFilter === '__none__'
        ? !h.presetName
        : h.presetName === historyFilter);
  // The summary follows the filter when one is picked; otherwise it
  // counts the active preset's series, or every render when no
  // preset is active.
  const summaryItems = historyFilter !== ''
    ? filteredHistory
    : activePreset
      ? history.filter((h) => h.presetName === activePreset.name
          || (activePreset.titlePattern
            && h.title.includes(activePreset.titlePattern))
          || h.title.includes(activePreset.name))
      : history;
  const summaryPosted = summaryItems.filter((h) => h.postedAt).length;
  const summaryUnposted = summaryItems.length - summaryPosted;
  const summarySeriesName = historyFilter === '__none__'
    ? 'Render tanpa preset seri'
    : historyFilter !== ''
      ? historyFilter
      : activePreset
        ? activePreset.name
        : 'Semua render di riwayat browser ini';

  /**
   * Download the series summary as a plain text file, so the record
   * survives clearing browser data. It is built only from the real
   * history in this browser, and the file itself states that limit.
   */
  const downloadSummaryText = () => {
    const lines = [
      `Ringkasan Seri — ${summarySeriesName}`,
      `Dibuat: ${new Date().toLocaleString('id-ID')}`,
      '',
      `Sudah diposting: ${summaryPosted} episode`,
      `Belum diposting: ${summaryUnposted} episode`,
      `Total render tercatat: ${summaryItems.length}`,
      ...(episodeEnabled
        ? [`Episode berikutnya: Episode ${episodeNext}`] : []),
      ...(scheduleNote.trim()
        ? [`Pengingat jadwal: ${scheduleNote.trim()}`] : []),
      '',
      'Daftar episode (terbaru dulu):',
      ...summaryItems.map((h) => `- ${h.title} — `
        + (h.postedAt
          ? `sudah diposting (ditandai `
            + `${new Date(h.postedAt).toLocaleString('id-ID')})`
          : 'belum diposting')
        + ` · dibuat ${new Date(h.createdAt).toLocaleString('id-ID')}`),
      '',
      'Catatan: ringkasan ini dihitung dari riwayat render dan tanda',
      'postingmu sendiri di browser perangkat ini. Riwayat hanya',
      'menyimpan render terakhir, jadi ringkasan ini hanya sejauh',
      'data itu — episode yang lebih lama dari riwayat tidak ikut',
      'terhitung. Tanda posting adalah catatanmu sendiri; aplikasi',
      'tidak memeriksa atau memposting ke platform mana pun.',
      '',
      '--- Data impor kembali (dibaca aplikasi, jangan diubah) ---',
      'ACE-RINGKASAN-SERI/1',
      JSON.stringify({
        seri: summarySeriesName,
        episodeBerikutnya: episodeEnabled ? episodeNext : null,
        pengingat: scheduleNote.trim() || null,
      }),
      ...summaryItems.map((h) => JSON.stringify({
        judul: h.title,
        sudahDiposting: Boolean(h.postedAt),
        dibuat: new Date(h.createdAt).toISOString(),
        ditandai: h.postedAt ? new Date(h.postedAt).toISOString() : null,
        preset: h.presetName ?? null,
        teksPosting: h.postingText ?? null,
      })),
    ];
    const blob = new Blob([lines.join('\n') + '\n'],
      { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ringkasan-seri.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  /**
   * Import a downloaded series summary back, restoring the episode
   * records and posted markers after browser data was cleared.
   * Only the text record returns — never the video file — and the
   * UI says so. New files carry a structured block; the plain
   * v5.20.0 format is parsed from its readable lines. A wrong or
   * damaged file changes nothing. Episodes already in the history
   * (same title and creation time) are not duplicated; a posted
   * marker from the file only fills in a missing one.
   */
  const importSummaryText = async (file: File | null) => {
    if (!file) return;
    const fail = () => setSummaryImportNote(
      L('File itu bukan ringkasan seri yang terbaca, jadi tidak ada ')
      + L('yang diubah. Pakai file “ringkasan-seri.txt” yang diunduh ')
      + L('dari tombol Unduh Ringkasan Seri di panel ini.'));
    let text: string;
    try {
      text = await file.text();
    } catch {
      fail();
      return;
    }
    const episodes: ImportedEpisode[] = [];
    let seriesName = '';
    const marker = text.indexOf('ACE-RINGKASAN-SERI/1');
    if (marker >= 0) {
      const jsonLines = text.slice(marker).split('\n').slice(1)
        .map((l) => l.trim()).filter(Boolean);
      try {
        const head = JSON.parse(jsonLines[0]) as { seri?: unknown };
        if (typeof head.seri === 'string') seriesName = head.seri;
        for (const line of jsonLines.slice(1)) {
          const e = JSON.parse(line) as Record<string, unknown>;
          const createdAt = Date.parse(String(e.dibuat ?? ''));
          if (typeof e.judul !== 'string' || !e.judul.trim()
            || Number.isNaN(createdAt)) throw new Error('bad line');
          const postedAt = e.sudahDiposting
            ? Date.parse(String(e.ditandai ?? '')) : NaN;
          episodes.push({
            title: e.judul.slice(0, 200),
            createdAt,
            postedAt: Number.isNaN(postedAt) ? undefined : postedAt,
            presetName: typeof e.preset === 'string' && e.preset
              ? e.preset.slice(0, 60) : undefined,
            postingText: typeof e.teksPosting === 'string' && e.teksPosting
              ? e.teksPosting.slice(0, 4000) : undefined,
          });
        }
      } catch {
        fail();
        return;
      }
    } else {
      // Plain v5.20.0 format: readable header + one line per episode.
      const headMatch = text.match(/^Ringkasan Seri — (.+)$/m);
      if (!headMatch) { fail(); return; }
      seriesName = headMatch[1].trim();
      const parseIdDate = (s: string): number => {
        const m = s.match(
          /(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2})[.:](\d{2})[.:](\d{2})/);
        if (!m) return NaN;
        return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]),
          Number(m[4]), Number(m[5]), Number(m[6])).getTime();
      };
      const preset = seriesName !== 'Semua render di riwayat browser ini'
        && seriesName !== 'Render tanpa preset seri'
        ? seriesName.slice(0, 60) : undefined;
      for (const line of text.split('\n')) {
        const m = line.match(/^- (.+) — (sudah diposting \(ditandai (.+?)\)|belum diposting) · dibuat (.+)$/);
        if (!m) continue;
        const createdAt = parseIdDate(m[4]);
        if (Number.isNaN(createdAt)) continue;
        const postedAt = m[3] ? parseIdDate(m[3]) : NaN;
        episodes.push({
          title: m[1].slice(0, 200),
          createdAt,
          postedAt: Number.isNaN(postedAt) ? undefined : postedAt,
          presetName: preset,
        });
      }
    }
    if (episodes.length === 0) { fail(); return; }
    const { restored, skipped, markerFilled } =
      await restoreEpisodes(episodes);
    setSummaryImportNote(
      Lf('Ringkasan seri{0} diimpor: ', seriesName ? ` “${seriesName}”` : '')
      + Lf('{0} catatan episode dipulihkan', restored)
      + (markerFilled
        ? Lf(', {0} tanda posting dilengkapi', markerFilled) : '')
      + (skipped
        ? Lf(', {0} episode yang sudah ada di riwayat dilewati ', skipped)
          + L('supaya tidak dobel') : '')
      + L('. Yang pulih hanya catatan teksnya — judul, seri, dan tanda ')
      + L('posting — bukan file videonya, jadi episode hasil impor ')
      + L('tidak bisa diunduh atau diperiksa ulang dari sini.'));
  };

  /**
   * Restore episode text records (from a summary or the one-file
   * backup) into the history. Episodes already present (same title
   * and creation time) are not duplicated; a posted marker from the
   * file only fills in a missing one. The video file itself never
   * comes back — restored items are recordOnly.
   */
  const restoreEpisodes = async (episodes: ImportedEpisode[]) => {
    const existing = await loadRenderHistoryAll().catch(() => history);
    const keyOf = (title: string, createdAt: number) =>
      `${title}|${Math.floor(createdAt / 1000)}`;
    const byKey = new Map(existing.map(
      (h) => [keyOf(h.title, h.createdAt), h]));
    let restored = 0;
    let skipped = 0;
    let markerFilled = 0;
    for (const ep of episodes.slice(0, HISTORY_LIMIT)) {
      const dup = byKey.get(keyOf(ep.title, ep.createdAt));
      if (dup) {
        if (ep.postedAt && !dup.postedAt) {
          await saveRenderHistory({ ...dup, postedAt: ep.postedAt });
          markerFilled += 1;
        } else {
          skipped += 1;
        }
        continue;
      }
      const item: RenderHistoryItem = {
        id: `impor-${ep.createdAt}-${restored}`,
        title: ep.title,
        createdAt: ep.createdAt,
        aspect: '',
        blob: new Blob([], { type: 'video/mp4' }),
        postedAt: ep.postedAt,
        presetName: ep.presetName,
        postingText: ep.postingText,
        recordOnly: true,
      };
      if (await saveRenderHistory(item)) restored += 1;
      else setHistoryPersistent(false);
    }
    setHistory(await loadRenderHistory().catch(() => history));
    return { restored, skipped, markerFilled };
  };

  /** Remember that the series data as it stands now is backed up,
   * so the reminder only returns when something changes again. */
  const markBackedUp = (presetList: SeriesPreset[],
    hist: RenderHistoryItem[]) => {
    const mark: BackupMark = {
      at: Date.now(),
      presets: presetList.length,
      episodes: hist.length,
      posted: hist.filter((h) => h.postedAt).length,
      fingerprint: seriesFingerprint(presetList, hist),
    };
    storeBackupMark(mark);
    setBackupMark(mark);
  };

  /**
   * One-file backup of everything series-related that lives in
   * this browser: every saved preset, the recipe currently on
   * screen, and the episode records (title, series, posted
   * marker, posting text). The user's images, voice recording,
   * and rendered video files are NOT in it — the UI and the file
   * itself say so.
   */
  const downloadSeriesBackup = () => {
    const recipe = currentRecipe();
    const backupPresets = presets.length > 0
      ? presets
      : [recipe.preset as SeriesPreset];
    const backup = {
      kind: 'ace-cadangan-seri',
      version: 1,
      dibuat: new Date().toISOString(),
      catatan: 'Cadangan data seri Video Pendek dari AI Creative '
        + 'Ecosystem: preset seri, resep saat ini, dan catatan '
        + 'episode (judul, seri, tanda posting, teks posting). '
        + 'Gambar, suara rekaman, dan file video hasil render '
        + 'TIDAK ikut cadangan ini. Impor kembali lewat tombol '
        + 'Impor Cadangan Seri di halaman Video Pendek.',
      presets: backupPresets,
      resep: recipe,
      episode: history.map((h) => ({
        judul: h.title,
        dibuat: new Date(h.createdAt).toISOString(),
        sudahDiposting: Boolean(h.postedAt),
        ditandai: h.postedAt ? new Date(h.postedAt).toISOString() : null,
        preset: h.presetName ?? null,
        teksPosting: h.postingText ?? null,
      })),
    };
    const url = URL.createObjectURL(new Blob(
      [JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cadangan-seri-video-pendek.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    markBackedUp(presets, history);
    setBackupNote(
      Lf('Cadangan satu file diunduh: {0} preset, ', backupPresets.length)
      + L('resep yang sedang tampil, dan ')
      + Lf('{0} catatan episode. Gambar, suara rekaman, ', history.length)
      + L('dan file video tidak ikut — simpan file videonya sendiri ')
      + L('bila masih dibutuhkan.'));
  };

  /**
   * Import the one-file backup on another device/browser. The
   * whole file is checked before anything changes; a wrong or
   * damaged file changes nothing. Same-named presets are kept
   * side by side with an "(impor)" marker, episodes already in
   * the history are skipped, and the result is summarized.
   */
  const importSeriesBackup = async (file: File | null) => {
    if (!file) return;
    const fail = () => setBackupNote(
      L('File itu bukan cadangan seri yang terbaca, jadi tidak ada ')
      + L('yang diubah. Pakai file “cadangan-seri-video-pendek.json” ')
      + L('yang diunduh dari tombol Unduh Cadangan Seri di panel ini.'));
    let parsed: {
      kind?: unknown; presets?: unknown; resep?: unknown;
      episode?: unknown;
    };
    try {
      parsed = JSON.parse(await file.text()) as typeof parsed;
    } catch {
      fail();
      return;
    }
    if (!parsed || typeof parsed !== 'object'
      || parsed.kind !== 'ace-cadangan-seri'
      || !Array.isArray(parsed.presets)
      || !Array.isArray(parsed.episode)
      || !parsed.resep || typeof parsed.resep !== 'object') {
      fail();
      return;
    }
    // Validate everything first; only then touch stored data.
    const incomingPresets: SeriesPreset[] = [];
    for (const raw of parsed.presets) {
      const preset = sanitizePreset(raw);
      if (!preset) { fail(); return; }
      incomingPresets.push(preset);
    }
    const episodes: ImportedEpisode[] = [];
    for (const raw of parsed.episode) {
      const e = raw as Record<string, unknown>;
      const createdAt = Date.parse(String(e?.dibuat ?? ''));
      if (!e || typeof e.judul !== 'string' || !e.judul.trim()
        || Number.isNaN(createdAt)) { fail(); return; }
      const postedAt = e.sudahDiposting
        ? Date.parse(String(e.ditandai ?? '')) : NaN;
      episodes.push({
        title: e.judul.slice(0, 200),
        createdAt,
        postedAt: Number.isNaN(postedAt) ? undefined : postedAt,
        presetName: typeof e.preset === 'string' && e.preset
          ? e.preset.slice(0, 60) : undefined,
        postingText: typeof e.teksPosting === 'string' && e.teksPosting
          ? e.teksPosting.slice(0, 4000) : undefined,
      });
    }
    const recipe = parsed.resep as Partial<Recipe>;
    // Merge presets without overwriting: a name that already exists
    // here gets a clear "(impor)" marker instead.
    const merged = [...presets];
    const renamedTo = new Map<string, string>();
    let presetsAdded = 0;
    let presetsRenamed = 0;
    let presetsSkipped = 0;
    for (const preset of incomingPresets) {
      if (merged.length >= 20) { presetsSkipped += 1; continue; }
      let name = preset.name;
      if (merged.some((p) => p.name === name)) {
        name = `${preset.name}${L(' (impor)')}`.slice(0, 60);
        let n = 2;
        while (merged.some((p) => p.name === name)) {
          name = `${preset.name} (impor ${n})`.slice(0, 60);
          n += 1;
        }
        presetsRenamed += 1;
      }
      renamedTo.set(preset.name, name);
      merged.push({ ...preset, name });
      presetsAdded += 1;
    }
    setPresets(merged);
    if (!storePresets(merged)) {
      setPresetNote(L('Browser ini menolak menyimpan preset, jadi ')
        + L('preset hasil impor hanya hidup selama halaman ini terbuka.'));
    }
    // The recipe on screen in the backup becomes the recipe here;
    // its preset was already merged above under its final name.
    const recipeApplied = applyRecipe(recipe, false);
    const recipePreset = sanitizePreset(recipe.preset);
    if (recipeApplied && recipePreset) {
      const finalName = renamedTo.get(recipePreset.name)
        ?? recipePreset.name;
      setActivePresetName(finalName);
      setPresetNameInput(finalName);
      setEpisodeEnabled(recipePreset.episodeEnabled);
      setEpisodeNext(recipePreset.episodeNext);
      setScheduleNote(recipePreset.scheduleNote ?? '');
    }
    const { restored, skipped, markerFilled } =
      await restoreEpisodes(episodes);
    // What just came back from the file counts as backed up; the
    // reminder returns only when the data changes again.
    markBackedUp(merged,
      await loadRenderHistory().catch(() => history));
    setBackupNote(
      Lf('Cadangan seri diimpor: {0} preset ditambahkan', presetsAdded)
      + (presetsRenamed
        ? Lf(' ({0} diberi penanda “(impor)” karena ', presetsRenamed)
          + L('namanya sudah ada di sini — preset lamamu tidak ditimpa)')
        : '')
      + (presetsSkipped
        ? Lf(', {0} preset dilewati karena batas 20 preset', presetsSkipped)
        : '')
      + (recipeApplied
        ? L(', resep dari cadangan diterapkan di Langkah 1–2')
        : L(', resep di cadangan kosong jadi tidak diterapkan'))
      + Lf(', {0} catatan episode dipulihkan', restored)
      + (markerFilled
        ? Lf(', {0} tanda posting dilengkapi', markerFilled) : '')
      + (skipped
        ? Lf(', {0} episode yang sudah ada di riwayat dilewati ', skipped)
          + L('supaya tidak dobel') : '')
      + L('. Gambar, suara rekaman, dan file video memang tidak ikut ')
      + L('cadangan — pilih gambar dan suaramu lagi di Langkah 2 ')
      + L('sebelum render berikutnya.'));
  };

  // Backup reminder: shown only when there is series data worth
  // keeping and it differs from the last backup downloaded or
  // imported in this browser. With no data at all it stays quiet.
  const postedCount = history.filter((h) => h.postedAt).length;
  const hasSeriesData = presets.length > 0 || history.length > 0;
  const backupStale = hasSeriesData && (!backupMark
    || backupMark.fingerprint
      !== seriesFingerprint(presets, history));
  const backupMarkDate = backupMark
    ? new Date(backupMark.at).toLocaleDateString(
      currentLang() === 'en' ? 'en-GB' : 'id-ID',
      { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  const checkLabels = [
    L('Saya sudah membaca naskahnya — tidak ada harga, spesifikasi, atau janji yang saya karang.'),
    L('Gambar dan suara yang saya pakai adalah milik saya atau saya berizin memakainya (musik latar dibuat di perangkat ini, jadi aman dipakai).'),
    L('Saya paham teks caption di video persis seperti yang saya periksa di Langkah 1 (dibagi per adegan dengan aturan tetap, bukan AI).'),
  ];

  return (
    <section>
      <h1 className="page-title">{L('Buat Video dari Naskah & Gambarmu')}</h1>
      <div className="banner info">
        <strong>{L('Ini pembuat video milik aplikasi sendiri.')}</strong>{' '}
        {L('Naskah, adegan, visual, caption, dan musik dirender menjadi video di perangkatmu. Ini bukan video generatif AI dari teks; fitur generatif itu belum tersedia karena membutuhkan model GPU atau penyedia khusus.')}
      </div>
      <p className="muted">{L('Satu alur terpandu: tulis naskah, pilih gambarmu, beri musik latar bila mau, periksa, lalu buat videonya — semua di perangkat ini, Rp0, tanpa footage stok dan tanpa suara buatan. Belum punya naskah?')}{' '}
        <button className="link-btn inline"
                onClick={() => goToTool('creator-video-script-generator')}>{L('Buat dulu dengan tool naskah video')}</button>{L(', lalu klik tombol “Kirim ke Video Pendek” di hasilnya — naskahnya langsung terisi di sini, tanpa salin-tempel.')}</p>
      {fromToolName && initialScript && (
        <div className="banner ok">{L('Naskah dari ')}{fromToolName}{L(' sudah terisi di Langkah 1. Periksa dan ubah seperlunya — kata-katanya persis hasil tool itu, hanya tanda formatnya yang dibersihkan.')}</div>
      )}
      {error && <div className="banner warn">{error}</div>}
      {seriesNote && <div className="banner ok">{seriesNote}</div>}
      <div className="actions wrap">
        <button className="btn primary" onClick={() => {
          document.getElementById('sv-langkah1')?.scrollIntoView({
            behavior: 'smooth', block: 'start' });
          window.setTimeout(() => scriptRef.current?.focus(), 350);
        }}>{L('Mulai Langkah 1 — Tulis Naskah')}</button>
        <span className="muted small">{L('Preset, ringkasan, dan cadangan seri ada di bawah untuk pemakaian berulang; pengguna baru bisa langsung mulai dari naskah.')}</span>
      </div>

      <div className="panel">
        <label className="field"><span>{L('🧭 Ceritakan maumu di halaman ini (mis. "mau bikin seri tiktok tiap hari")')}</span>
          <span className="actions wrap">
            <input className="grow" value={svSentence}
                   placeholder={L('Mis. captionnya pengen di atas…')}
                   onChange={(e) => setSvSentence(e.target.value)}
                   onKeyDown={(e) => { if (e.key === 'Enter') findSv(svSentence); }} />
            <button className="btn" onClick={() => findSv(svSentence)}>
              {L('Carikan bagiannya')}</button>
          </span></label>
        {svClarify && (
          <div className="clarify-box">
            <h4 className="clarify-question">
              {L('Biar sarannya pas, kamu mau yang mana?')}</h4>
            <p className="muted small">{L('Kalimatmu masih umum, jadi kami tanya dulu — klik salah satu, nanti kami carikan bagiannya. Pertanyaan ini dari aturan tetap, bukan AI.')}</p>
            <div className="filters clarify-choices">
              {svClarify.choices.map((choice) => (
                <button key={choice.key} className="chip"
                        onClick={() => chooseSv(choice)}>
                  {currentLang() === 'en' ? choice.labelEn : choice.labelId}
                </button>))}
            </div>
          </div>)}
        {svSuggestions !== null && svSuggestions.length > 0 && (
          <>
            {svClarify && (
              <p className="muted small clarify-first">
                {L('Atau langsung lihat saran awal ini:')}</p>)}
            <div className="filters">
              {svSuggestions.map((sg) => (
                <button key={sg.sectionId} className="chip"
                        onClick={() => openSectionSuggestion(sg.sectionId)}>
                  {currentLang() === 'en' ? sg.reasonEn : sg.reasonId}
                </button>))}
            </div>
            <p className="muted small">{L('Klik saran untuk langsung menuju bagian halamannya. Saran ini dari aturan tetap yang mengenali kata penanda kebutuhanmu — bukan AI.')}</p>
          </>)}
        {svSuggestions !== null && svSuggestions.length === 0 && !svClarify && (
          <>
            <p className="muted">{L('Belum terbaca maksudnya — coba ceritakan maumu, mis. salah satu contoh ini:')}</p>
            <div className="filters">
              {(currentLang() === 'en'
                ? ['I want a daily series', 'captions on top please',
                   'calm background music', 'back up my series',
                   'yesterday\'s episode is already posted']
                : ['mau bikin seri tiktok tiap hari', 'captionnya pengen di atas',
                   'musik latar yg santai', 'cadangin data seriku',
                   'episode kemarin udah kuposting']).map((ex) => (
                <button key={ex} className="chip" onClick={() => {
                  setSvSentence(ex);
                  findSv(ex);
                }}>{ex}</button>))}
            </div>
          </>)}
      </div>

      <div className={`panel${focusedSection === 'sv-preset' ? ' focused-panel' : ''}`}
           id="sv-preset" tabIndex={-1}>
        <h3>{L('Preset Seri — pengaturan sekali, dipakai tiap hari')}</h3>
        <p className="muted small">{L('Simpan pengaturan serimu dengan nama, misalnya “Seri Tips Harian”: ukuran video, musik latar, posisi & ukuran caption, pola judul, dan nomor episode berikutnya. Preset tersimpan di browser perangkat ini dan juga ikut file resep (JSON), jadi bisa dipulihkan setelah data browser dibersihkan. Preset juga bisa diunduh sebagai file kecil tersendiri untuk dipindah ke perangkat lain. Gambar dan suara rekamanmu tidak ikut preset.')}</p>
        <div className="actions wrap">
          <label className="field grow"><span>{L('Preset tersimpan')}</span>
            <select value={activePresetName}
                    onChange={(e) => {
                      const picked = presets.find(
                        (p) => p.name === e.target.value);
                      if (picked) applyPreset(picked);
                      else setActivePresetName('');
                    }}>
              <option value="">{L('— belum memilih preset —')}</option>
              {presets.map((p) => (
                <option key={p.name} value={p.name}>{p.name}</option>
              ))}
            </select></label>
          <label className="field grow"><span>{L('Nama preset')}</span>
            <input value={presetNameInput} maxLength={60}
                   onChange={(e) => setPresetNameInput(e.target.value)}
                   placeholder={L('Mis. Seri Tips Harian')} /></label>
          <label className="field grow"><span>{L('Pengingat jadwal seri (catatan di halaman ini, bukan notifikasi)')}</span>
            <input value={scheduleNote} maxLength={120}
                   onChange={(e) => setScheduleNote(e.target.value)}
                   placeholder={L('Mis. tiap hari, besok pagi, Senin & Kamis')} /></label>
        </div>
        <div className="actions wrap">
          <button className="btn small" onClick={savePreset}>{L('Simpan Preset')}</button>
          <button className="btn small" disabled={!activePresetName}
                  onClick={renamePreset}>{L('Ganti Nama')}</button>
          <button className="btn small" disabled={!activePresetName}
                  onClick={deletePreset}>{L('Hapus Preset')}</button>
          <button className="btn small" onClick={downloadPresetFile}>{L('Unduh File Preset')}</button>
          <label className="btn small file-btn">{L('Impor File Preset')}<input type="file" accept="application/json" hidden
                   onChange={(e) => {
                     importPresetFile(e.target.files?.[0] ?? null);
                     // Clear so picking the same file again still works.
                     e.target.value = '';
                   }} />
          </label>
          {presets.length === 0 && (
            <span className="muted small">{L('Belum ada preset — atur dulu Langkah 1–2 seperti yang kamu mau, beri nama, lalu simpan.')}</span>
          )}
        </div>
        {activePresetName && scheduleNote.trim() && (
          <p className="muted small">{L('Pengingat jadwal seri “')}{activePresetName}”: {scheduleNote.trim()}.
            {(() => {
              const active = presets.find(
                (p) => p.name === activePresetName);
              const last = active ? lastSeriesRender(active) : undefined;
              return last
                ? L(' Episode terakhir dibuat ')
                  + `${new Date(last.createdAt).toLocaleString(currentLang() === 'en' ? 'en-US' : 'id-ID')}.`
                : '';
            })()}
            {' '}{L('Pengingat ini hanya tampil di halaman ini — bukan notifikasi yang berbunyi di luar aplikasi.')}</p>
        )}
        {presetNote && <p className="muted small">{presetNote}</p>}
      </div>

      <div className={`panel${focusedSection === 'sv-ringkasan' ? ' focused-panel' : ''}`}
           id="sv-ringkasan" tabIndex={-1}>
        <h3>{L('Ringkasan Seri — posisi serimu sekilas')}</h3>
        {summaryItems.length === 0 ? (
          <p className="muted small">
            {historyFilter !== ''
              ? L('Tidak ada render yang cocok dengan saringan seri di ')
                + L('panel Hasil Render Terakhir di bawah. Ganti ')
                + L('saringannya ke “Semua seri” untuk melihat seluruh ')
                + L('riwayat, atau buat episode seri itu di Langkah 1–3.')
              : activePreset
                ? Lf('Belum ada episode seri “{0}” di ', activePreset.name)
                  + L('riwayat render browser ini. Buat episode pertamamu ')
                  + L('di Langkah 1–3 di bawah — setelah render, ')
                  + L('ringkasannya terisi sendiri dari riwayat itu.')
                : L('Belum ada render di riwayat browser ini. Buat video ')
                  + L('pertamamu di Langkah 1–3 di bawah — setelah render, ')
                  + L('ringkasannya terisi sendiri dari riwayat itu. ')
                  + L('Punya seri harian? Simpan preset di panel di atas ')
                  + L('supaya ringkasan ini khusus menghitung serimu.')}
          </p>
        ) : (
          <>
            <p className="small">
              {historyFilter === '__none__'
                ? L('Render tanpa preset seri: ')
                : historyFilter !== ''
                  ? Lf('Seri “{0}”: ', historyFilter)
                  : activePreset
                    ? Lf('Seri “{0}”: ', activePreset.name)
                    : L('Semua render di riwayat browser ini: ')}
              <strong>{summaryPosted}{L(' episode sudah diposting')}</strong>
              {' '}· <strong>{summaryUnposted}{L(' belum diposting')}</strong>
              {' '}{L('dari ')}{summaryItems.length}{L(' render tercatat.')}{episodeEnabled
                ? Lf(' Episode berikutnya: Episode {0}.', episodeNext)
                : L(' Nomor episode otomatis sedang mati — nyalakan di ')
                  + L('Langkah 1 bila mau judulmu ber-episode.')}
              {activePreset && scheduleNote.trim()
                ? Lf(' Pengingat jadwal: {0}.', scheduleNote.trim())
                : ''}
            </p>
            <p className="muted small">{L('Angka ini dihitung dari riwayat render dan tanda postingmu sendiri di browser ini — riwayat hanya menyimpan render terakhir, jadi ringkasan ini hanya sejauh data itu. Episode yang lebih lama dari riwayat tidak ikut terhitung, dan aplikasi tidak memeriksa platform mana pun.')}</p>
          </>
        )}
        <div className="actions wrap">
          {summaryItems.length > 0 && (
            <button className="btn small" onClick={downloadSummaryText}>{L('Unduh Ringkasan Seri (Teks)')}</button>
          )}
          <label className="btn small file-btn">{L('Impor Ringkasan Seri')}<input type="file" accept="text/plain,.txt" hidden
                   onChange={(e) => {
                     importSummaryText(e.target.files?.[0] ?? null);
                     e.target.value = '';
                   }} />
          </label>
          <span className="muted small">{L('Unduh file teks berisi posisi serimu dan daftar episodenya, lalu impor kembali di sini untuk memulihkan catatan episode dan tanda posting setelah data browser dibersihkan. Yang pulih hanya catatan teksnya, bukan file videonya.')}</span>
        </div>
        {summaryImportNote && (
          <p className="small" role="status">{summaryImportNote}</p>
        )}
      </div>

      <div className={`panel${focusedSection === 'sv-cadangan' ? ' focused-panel' : ''}`}
           id="sv-cadangan" tabIndex={-1}>
        <h3>{L('Cadangan Seri — satu file untuk semuanya')}</h3>
        <p className="muted small">{L('Unduh satu file berisi semua preset serimu, resep yang sedang tampil, dan catatan episode (judul, seri, tanda posting, teks posting). Di perangkat atau browser lain, impor file itu sekali dan semuanya pulih. Gambar, suara rekaman, dan file video hasil render tidak ikut cadangan ini — file videonya simpan sendiri. File preset, resep, dan ringkasan lama tetap bisa diimpor lewat tombolnya masing-masing.')}</p>
        {backupStale && (
          <div className="banner warn" role="status">
            <strong>{L('Pengingat cadangan: ')}</strong>
            {backupMark
              ? Lf('data serimu berubah sejak cadangan terakhir diunduh pada {0} — sekarang ada ', backupMarkDate)
              : L('data serimu belum pernah dicadangkan dari browser ini — sekarang ada ')}
            {Lf('{0} preset, {1} catatan episode, dan {2} tanda posting', presets.length, history.length, postedCount)}
            {L(' yang hanya tersimpan di browser ini. Unduh cadangannya sekarang supaya tidak hilang bila data browser dibersihkan. Pengingat ini hanya tampil di halaman ini, bukan notifikasi di luar aplikasi.')}
            {' '}
            <button className="btn small" onClick={downloadSeriesBackup}>{L('Unduh Cadangan Sekarang')}</button>
          </div>
        )}
        {!backupStale && backupMark && hasSeriesData && (
          <p className="muted small">{Lf('Cadangan terakhirmu diunduh pada {0} dan isinya masih sama dengan data seri sekarang — belum perlu cadangan baru.', backupMarkDate)}</p>
        )}
        <div className="actions wrap">
          <button className="btn small" onClick={downloadSeriesBackup}>{L('Unduh Cadangan Seri (Satu File)')}</button>
          <label className="btn small file-btn">{L('Impor Cadangan Seri')}<input type="file" accept="application/json" hidden
                   onChange={(e) => {
                     importSeriesBackup(e.target.files?.[0] ?? null);
                     e.target.value = '';
                   }} />
          </label>
        </div>
        {backupNote && (
          <p className="small" role="status">{backupNote}</p>
        )}
      </div>

      <div className={`panel${focusedSection === 'sv-langkah1' ? ' focused-panel' : ''}`}
           id="sv-langkah1" tabIndex={-1}>
        <h3>{L('Langkah 1 — Naskah')}</h3>
        <label className="field"><span>{L('Judul video (tampil di adegan pertama, boleh kosong)')}</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)}
                 placeholder={L('Mis. 3 Kesalahan Pemula')} /></label>
        <div className="actions wrap">
          <label className="field grow"><span>{L('Nomor episode otomatis pada judul')}</span>
            <select value={episodeEnabled ? 'nyala' : 'mati'}
                    onChange={(e) =>
                      setEpisodeEnabled(e.target.value === 'nyala')}>
              <option value="mati">{L('Mati — judul persis seperti kutulis')}</option>
              <option value="nyala">{L('Nyala — tambahkan “— Episode N”')}</option>
            </select></label>
          <label className="field grow"><span>{L('Nomor episode berikutnya (bisa diubah manual)')}</span>
            <input type="number" min={1} max={9999} value={episodeNext}
                   disabled={!episodeEnabled}
                   onChange={(e) => setEpisodeNext(Math.max(1,
                     Math.min(9999, Math.round(Number(e.target.value) || 1))))} />
          </label>
        </div>
        {episodeEnabled && (
          <p className="muted small">{L('Judul video berikutnya akan tampil sebagai “')}{finalTitle}{L('”. Nomornya naik sendiri setelah video berhasil dibuat, dan kamu bisa mengatur ulang angkanya kapan pun di kotak di atas.')}</p>
        )}
        <label className="field"><span>{L('Naskah — satu kalimat per baris, tiap baris jadi satu adegan')}</span>
          <textarea ref={scriptRef} rows={6} value={script}
                    onChange={(e) => setScript(e.target.value)}
                    placeholder={L('Halo, ini video pertamaku.\nHari ini kita bahas tiga hal sederhana.\nSimpan video ini supaya tidak lupa.')} /></label>
        {scenes.length > 0 && (
          <>
            <p className="muted small">{scenes.length}{L(' adegan · perkiraan durasi ±')}{totalSeconds.toFixed(0)}{L(' detik (aturan tetap dari jumlah kata, bukan AI). Teks caption tiap adegan bisa kamu ubah di bawah — teks itulah yang tampil di video, tanpa mengubah naskah dan durasinya. Kosongkan bila adegan itu tidak mau ada teksnya.')}</p>
            <ol className="steps">
              {scenes.map((s, i) => (
                <li key={i}>
                  <span className="mode-badge local">
                    ±{sceneSeconds(s).toFixed(1)} {L('dtk')}</span>
                  <label className="field"
                         style={{ marginTop: 6, width: 'min(640px, 100%)' }}>
                    <span>{L('Teks caption adegan ')}{i + 1}</span>
                    <input value={captions[i]} maxLength={280}
                           onChange={(e) => setCaptionEdits(
                             { ...captionEdits, [i]: e.target.value })} />
                  </label>
                </li>
              ))}
            </ol>
            {captionsEdited && (
              <div className="actions">
                <button className="btn small"
                        onClick={() => setCaptionEdits({})}>{L('Kembalikan Caption seperti Naskah')}</button>
              </div>
            )}
            <div className="actions wrap">
              <label className="field grow"><span>{L('Posisi teks caption')}</span>
                <select value={captionPosition}
                        onChange={(e) => setCaptionPosition(e.target.value)}>
                  <option value="bawah">{L('Di bawah (biasanya paling enak dibaca)')}</option>
                  <option value="tengah">{L('Di tengah')}</option>
                  <option value="atas">{L('Di atas')}</option>
                </select></label>
              <label className="field grow"><span>{L('Ukuran teks caption')}</span>
                <select value={captionSize}
                        onChange={(e) => setCaptionSize(e.target.value)}>
                  <option value="kecil">{L('Kecil')}</option>
                  <option value="sedang">{L('Sedang')}</option>
                  <option value="besar">{L('Besar (paling terbaca di HP)')}</option>
                </select></label>
              <label className="field grow"><span>{L('Gaya teks caption')}</span>
                <select value={captionStyle} data-testid="caption-style"
                        onChange={(e) => setCaptionStyle(e.target.value)}>
                  <option value="diam">{L('Diam (seperti biasa)')}</option>
                  <option value="muncul">{L('Muncul perlahan')}</option>
                  <option value="naik">{L('Bergeser naik')}</option>
                  <option value="kata">{L('Sorot kata per kata')}</option>
                </select></label>
              <CaptionPreview caption={captions.find((c) => c.trim()) ?? ''}
                title={finalTitle} position={captionPosition}
                size={captionSize} aspect={aspect} style={captionStyle} />
              <p className="muted small" style={{ flexBasis: '100%' }}>{L('Gaya teks adalah template gerakan tetap yang dirender di perangkatmu, bukan AI. Sorot kata per kata membagi waktu tiap adegan rata ke kata-katanya, jadi bukan mengikuti suara rekamanmu.')}</p>
            </div>
          </>
        )}
        <div className="actions wrap">
          <button className="btn small" disabled={!script.trim()}
                  onClick={exportRecipe}>{L('Unduh Resep (JSON)')}</button>
          <label className="btn small file-btn">{L('Buka Resep')}<input type="file" accept="application/json" hidden
                   onChange={(e) => {
                     importRecipe(e.target.files?.[0] ?? null);
                     e.target.value = '';
                   }} />
          </label>
          <button className="btn small" disabled={!script.trim()}
                  onClick={saveProject}>{L('Simpan Naskah ke Proyek Saya')}</button>
        </div>
        {saved && <p className="muted small">{saved}</p>}
      </div>

      <div className={`panel${focusedSection === 'sv-langkah2' ? ' focused-panel' : ''}`}
           id="sv-langkah2" tabIndex={-1}>
        <h3>{L('Langkah 2 — Gambar, suara & musik latar')}</h3>
        <label className="field"><span>{L('Gambar (1-12; kalau adegan lebih banyak, gambar dipakai bergiliran)')}</span>
          <input type="file" accept="image/*" multiple
                 onChange={(e) => setImages(
                   Array.from(e.target.files ?? []).slice(0, 12))} /></label>
        {images.length > 0 &&
          <p className="muted small">{images.length}{L(' gambar dipilih: ')}{images.map((f) => f.name).join(', ')}</p>}
        <label className="field"><span>{L('Suara utamamu / rekamanmu (boleh kosong)')}</span>
          <input type="file" accept="audio/*"
                 onChange={(e) => setAudio(e.target.files?.[0] ?? null)} /></label>
        <div className="actions wrap">
          <label className="field grow"><span>{L('Musik latar — dibuat di perangkat ini (aturan musik, bukan AI)')}</span>
            <select value={musicStyle}
                    onChange={(e) => setMusicStyle(e.target.value)}>
              <option value="none">{L('Tanpa musik latar')}</option>
              {Object.entries(MUSIC_STYLES).map(([id, s]) => (
                <option key={id} value={id}>{L(s.label)}</option>
              ))}
            </select></label>
          <label className="field grow"><span>{L('Tempo musik')}</span>
            <select value={musicTempo} disabled={musicStyle === 'none'}
                    onChange={(e) => setMusicTempo(e.target.value)}>
              <option value="pelan">{L('Pelan')}</option>
              <option value="sedang">{L('Sedang')}</option>
              <option value="cepat">{L('Cepat')}</option>
            </select></label>
        </div>
        {musicStyle !== 'none' && (
          <>
            <label className="field">
              <span>{L('Volume musik latar: ')}{musicVolume}{L('% — otomatis lebih pelan lagi saat suara utamamu terdengar')}</span>
              <input type="range" min={0} max={80} step={5}
                     value={musicVolume}
                     onChange={(e) => setMusicVolume(Number(e.target.value))} />
            </label>
            <div className="actions wrap">
              <button className="btn small" disabled={musicBusy}
                      onClick={previewMusic}>
                {musicBusy ? L('Sedang membuat contoh…')
                  : L('Dengarkan Contoh Musiknya')}</button>
              <button className="btn small"
                      onClick={() => setMusicSeed(musicSeed + 1)}>{L('Ganti Variasi Musik')}</button>
            </div>
            {musicPreviewUrl && (
              <audio className="media-preview-audio" controls
                     src={musicPreviewUrl} preload="metadata"
                     aria-label={L('Pemutar contoh musik latar')} />
            )}
            <p className="muted small">{L('Musiknya dirangkai dari aturan teori musik di perangkat ini — bukan AI, tanpa unduhan, dan aman dipakai untuk videomu. Di video akhir, musik menyesuaikan durasi dan memudar halus di akhir.')}</p>
          </>
        )}
        <label className="field"><span>{L('Ukuran video')}</span>
          <select value={aspect} onChange={(e) => setAspect(e.target.value)}>
            <option value="9:16">{L('Vertikal 9:16 — Shorts / Reels / TikTok')}</option>
            <option value="1:1">{L('Persegi 1:1 — feed')}</option>
            <option value="16:9">Landscape 16:9 — YouTube</option>
          </select></label>
      </div>

      <div className={`panel${focusedSection === 'sv-langkah3' ? ' focused-panel' : ''}`}
           id="sv-langkah3" tabIndex={-1}>
        <h3>{L('Langkah 3 — Periksa dulu, baru buat')}</h3>
        <p className="muted small">{L('Pemeriksaan singkat sebelum video dibuat, supaya tidak ada yang terlanjur salah:')}</p>
        {checkLabels.map((label, i) => (
          <label key={i} className="field" style={{ display: 'flex', gap: 10 }}>
            <input type="checkbox" checked={checks[i]}
                   onChange={(e) => setChecks(
                     checks.map((c, j) => (j === i ? e.target.checked : c)))} />
            <span>{label}</span>
          </label>
        ))}
        <div className="actions">
          <button className="btn primary" disabled={!ready || busy}
                  onClick={render}>
            {busy ? L('Sedang membuat video…') : L('Buat Videonya')}</button>
          {!ready && <span className="muted small">{L('Isi naskah, pilih gambar, dan centang tiga pemeriksaan di atas.')}</span>}
        </div>
        {resultUrl && (
          <>
            <video className="media-preview-video" src={resultUrl} controls
                   playsInline preload="metadata"
                   aria-label={L('Pemutar video hasil render')} />
            <div className="actions wrap">
              <a className="btn primary" href={resultUrl}
                 download="ace-video-pendek.mp4">{L('Unduh Video')}</a>
              <button className="btn" disabled={reviewBusy}
                      onClick={reviewResult}>
                {reviewBusy ? L('Sedang memeriksa…') : L('Periksa Hasilnya')}</button>
              <button className="btn" onClick={nextVideoSameSettings}>{L('Buat Video Berikutnya dengan Pengaturan Sama')}</button>
              <span className="muted small">{L('Periksa durasi, ukuran, level suara, jeda hening, dan bagian hitam sebelum posting — diukur dari file hasilmu, aturan tetap (bukan AI).')}</span>
            </div>
            <p className="muted small">{L('Membuat seri harian? Tombol “Buat Video Berikutnya dengan Pengaturan Sama” mempertahankan gambar, suara/musik, posisi & ukuran caption, ukuran video, dan judul — hanya naskah dan caption yang dikosongkan. Video ini tetap tersimpan di riwayat di bawah.')}</p>
            {fixedLines.length > 0 && (
              <div className="banner ok">
                <strong>{L('Sebelum → sesudah (diukur dari file-nya):')}</strong>
                {fixedLines.map((line) => <div key={line}>{line}</div>)}
                <div>{L('Hasil perbaikan sudah menggantikan video di atas — unduh bila sudah siap.')}</div>
              </div>
            )}
            {review && <ReviewResult review={review} />}
            {review && resultBlob && (
              <FixButtons review={review} source={resultBlob}
                sourceName="ace-video-pendek.mp4"
                onFixed={(blob, comparison, afterReview) => {
                  if (resultUrl) URL.revokeObjectURL(resultUrl);
                  setResultUrl(URL.createObjectURL(blob));
                  setResultBlob(blob);
                  setReview(afterReview);
                  setFixedLines(comparison);
                  void addToHistory(blob, L(' (diperbaiki)'),
                    posting?.title,
                    posting ? buildPostingText(posting.title,
                      posting.captions) : undefined);
                }} />
            )}
            {posting && (
              <div className="banner" style={{ marginTop: 14 }}>
                <strong>{L('Siap Posting — Daftar Periksa Episode Ini')}</strong>
                <div className="list" style={{ marginTop: 8 }}>
                  <div className="list-row">
                    <span aria-hidden>✅</span>
                    <div className="grow">{L('Video selesai dibuat')}<div className="muted small">{L('Judul final: “')}{posting.title || L('(tanpa judul)')}”</div>
                    </div>
                  </div>
                  <div className="list-row">
                    <span aria-hidden>{review ? '✅' : '⏳'}</span>
                    <div className="grow">
                      {review
                        ? <>{L('Sudah diperiksa — ')}{review.checks.some(
                            (c) => c.status === 'warn')
                            ? L('ada catatan perbaikan, detailnya ')
                              + L('di hasil Periksa Hasil di atas.')
                            : L('tidak ada peringatan, detailnya di hasil ')
                              + L('Periksa Hasil di atas.')}</>
                        : <>{L('Belum diperiksa — klik “Periksa Hasilnya” di atas supaya durasi, suara, jeda hening, dan bagian hitam terukur sebelum posting.')}</>}
                    </div>
                  </div>
                  <div className="list-row">
                    <span aria-hidden>📝</span>
                    <div className="grow">{L('Caption tiap adegan')}{posting.captions.map((c, i) => (
                        <div key={i} className="muted small">{L('Adegan')} {i + 1}: {c.trim()
                            ? `“${c.trim()}”` : L('(tanpa teks)')}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="list-row">
                    <span aria-hidden>🗓️</span>
                    <div className="grow">{L('Episode berikutnya')}<div className="muted small">
                        {posting.scheduleNote
                          ? Lf('Pengingat jadwal seri{0}: {1}',
                            posting.presetName ? ` “${posting.presetName}”` : '',
                            posting.scheduleNote)
                          : L('Belum ada pengingat jadwal untuk seri ini — ')
                            + L('isi kolom “Pengingat jadwal seri” di panel ')
                            + L('preset supaya ritmemu tercatat.')}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="actions wrap" style={{ marginTop: 10 }}>
                  <button className="btn primary" onClick={copyPostingText}>{L('Salin Caption + Judul')}</button>
                  <span className="muted small">{L('Menyalin judul final dan caption adegan berurutan, siap tempel ke aplikasi posting. Tidak ada unggahan otomatis — videonya tetap kamu posting sendiri.')}</span>
                </div>
                {copyNote && <p className="small" role="status">{copyNote}</p>}
                {copyFallback && (
                  <label className="field">
                    <span>{L('Teks judul + caption (salin manual)')}</span>
                    <textarea readOnly rows={6} value={copyFallback}
                      onFocus={(e) => e.target.select()} />
                  </label>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className={`panel${focusedSection === 'sv-hasil' ? ' focused-panel' : ''}`}
           id="sv-hasil" tabIndex={-1}>
        <h3>{L('Hasil Render Terakhir')}</h3>
        <p className="muted small">
          {historyPersistent
            ? L('Sepuluh render terakhirmu tersimpan di browser perangkat ')
              + L('ini, jadi tetap ada setelah halaman dimuat ulang dan bisa ')
              + L('diunduh atau diperiksa ulang tanpa render lagi. Riwayat ')
              + L('ini hilang bila data browser dibersihkan atau kamu ganti ')
              + L('browser/perangkat — unduh videonya untuk menyimpan ')
              + L('permanen.')
            : L('Browser ini tidak mengizinkan penyimpanan riwayat, jadi ')
              + L('daftar ini hanya hidup selama halaman ini terbuka. Unduh ')
              + L('videonya sebelum menutup halaman.')}
          {' '}{L('Teks posting (judul final + caption) tiap episode ikut tercatat di sini, dan kamu bisa menandai episode yang sudah diposting. Penanda itu catatanmu sendiri di browser ini — aplikasi tidak memeriksa atau memposting ke platform mana pun.')}</p>
        {history.length > 0 && (
          <div className="actions wrap">
            <label className="field grow"><span>{L('Saring riwayat per seri')}</span>
              <select value={historyFilter}
                      onChange={(e) => setHistoryFilter(e.target.value)}>
                <option value="">{L('Semua seri')}</option>
                {historyPresetNames.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
                {historyHasNoPreset && (
                  <option value="__none__">{L('Tanpa preset seri')}</option>
                )}
              </select></label>
            <span className="muted small">{L('Menampilkan')}{' '}{filteredHistory.length}{L(' dari ')}{history.length}{L(' render. Ringkasan Seri di atas mengikuti saringan ini. Render lama yang presetnya belum tercatat masuk kelompok “Tanpa preset seri”.')}</span>
          </div>
        )}
        {history.length === 0 ? (
          <p className="muted">{L('Belum ada hasil render. Buat video pertamamu di Langkah 3 — hasilnya otomatis tercatat di sini.')}</p>
        ) : filteredHistory.length === 0 ? (
          <div>
            <p className="muted">{L('Tidak ada render untuk saringan ini — mungkin rendernya sudah dihapus atau tergeser render yang lebih baru. Ganti saringan ke “Semua seri”, atau buat episode baru di Langkah 1–3.')}</p>
            <button className="btn small"
                    onClick={() => setHistoryFilter('')}>{L('Tampilkan Semua Seri')}</button>
          </div>
        ) : (
          <div className="list">
            {filteredHistory.map((item) => (
              <div key={item.id}>
                <div className="list-row">
                  <div className="grow">
                    <strong>{item.title}</strong>
                    <div className="muted small">
                      {new Date(item.createdAt).toLocaleString(currentLang() === 'en' ? 'en-US' : 'id-ID')}
                      {item.recordOnly
                        ? L(' · catatan hasil impor ringkasan — file ')
                          + L('videonya tidak ikut')
                        : ` · ${item.aspect} · `
                          + fmtFileSize(item.blob.size)}
                      {item.presetName
                        ? Lf(' · seri “{0}”', item.presetName) : ''}</div>
                  </div>
                  {!item.recordOnly && (
                    <>
                      <button className="btn small primary"
                              aria-expanded={historyPreview?.itemId === item.id}
                              onClick={() => toggleHistoryPreview(item)}>
                        {historyPreview?.itemId === item.id
                          ? L('Tutup Pemutar') : L('Putar / Lihat')}</button>
                      <button className="btn small"
                              onClick={() => downloadHistoryItem(item)}>{L('Unduh Lagi')}</button>
                      <button className="btn small"
                              disabled={historyBusy === item.id}
                              onClick={() => reviewHistoryItem(item)}>
                        {historyBusy === item.id
                          ? L('Sedang memeriksa…') : L('Periksa Ulang')}</button>
                    </>
                  )}
                  {item.settings ? (
                    <button className="btn small"
                            onClick={() => applyHistorySettings(item)}>{L('Pakai Pengaturan Render Ini')}</button>
                  ) : (
                    <span className="muted small">{item.recordOnly
                      ? L('Pengaturan render tidak ikut file ringkasan.')
                      : L('Pengaturan render lama ini belum tersimpan ')
                        + L('(mulai tercatat dari render berikutnya).')}</span>
                  )}
                  <button className="btn small"
                          onClick={() => removeHistoryItem(item)}>{L('Hapus')}</button>
                </div>
                <div className="actions wrap" style={{ marginTop: 6 }}>
                  <span className="small">
                    {item.postedAt
                      ? Lf('✅ Sudah diposting (kamu tandai {0})',
                        new Date(item.postedAt)
                          .toLocaleString(currentLang() === 'en' ? 'en-US' : 'id-ID'))
                      : L('⏳ Belum diposting')}
                  </span>
                  {item.postingText ? (
                    <button className="btn small"
                            onClick={() => copyHistoryPostingText(item)}>{L('Salin Caption + Judul')}</button>
                  ) : (
                    <span className="muted small">{item.recordOnly
                      ? L('Teks posting tidak ada di file ringkasan itu.')
                      : L('Teks posting render lama ini belum tersimpan ')
                        + L('(mulai tercatat dari render berikutnya).')}</span>
                  )}
                  <button className="btn small"
                          onClick={() => togglePosted(item)}>
                    {item.postedAt
                      ? L('Batalkan Tanda Posting')
                      : L('Tandai Sudah Diposting')}</button>
                </div>
                {historyCopyNote?.id === item.id && (
                  <p className="small" role="status">
                    {historyCopyNote.note}</p>
                )}
                {historyCopyFallback?.id === item.id && (
                  <label className="field">
                    <span>{L('Teks judul + caption (salin manual)')}</span>
                    <textarea readOnly rows={6}
                      value={historyCopyFallback.text}
                      onFocus={(e) => e.target.select()} />
                  </label>
                )}
                {historyPreview?.itemId === item.id && (
                  <MediaPreview result={historyPreview.result} compact
                                onClose={closeHistoryPreview} />
                )}
                {historyReviews[item.id] &&
                  <ReviewResult review={historyReviews[item.id]} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------- Antrean banyak file (satu antrean, berurutan) ---------- */

interface QueueItem {
  name: string; status: 'menunggu' | 'proses' | 'selesai' | 'gagal' | 'dibatalkan';
  url?: string; downloadName?: string; message?: string;
  mime?: string; size?: number;
}

export function BatchQueue({ operation, operationLabel, focused }: {
  operation: string; operationLabel: string; focused?: boolean;
}) {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [running, setRunning] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(-1);
  const cancelRef = useRef(false);
  const itemsRef = useRef<QueueItem[]>([]);
  useEffect(() => () => {
    itemsRef.current.forEach((item) => {
      if (item.url) URL.revokeObjectURL(item.url);
    });
  }, []);

  const run = async (files: File[]) => {
    if (!files.length || running) return;
    cancelRef.current = false;
    itemsRef.current.forEach((item) => {
      if (item.url) URL.revokeObjectURL(item.url);
    });
    setPreviewIndex(-1);
    setRunning(true);
    const queue: QueueItem[] = files.map((f) => ({
      name: f.name, status: 'menunggu',
    }));
    itemsRef.current = [...queue];
    itemsRef.current = [...queue];
    setItems([...queue]);
    for (let i = 0; i < files.length; i += 1) {
      if (cancelRef.current) {
        queue[i] = { ...queue[i], status: 'dibatalkan' };
        itemsRef.current = [...queue];
    setItems([...queue]);
        continue;
      }
      queue[i] = { ...queue[i], status: 'proses' };
      itemsRef.current = [...queue];
    setItems([...queue]);
      try {
        const form = new FormData();
        form.append('file', files[i]);
        form.append('operation', operation);
        const resp = await fetchPlain(apiUrl('/api/media/convert'), {
          method: 'POST', body: form, headers: authHeaders(),
        });
        if (!resp.ok) throw new Error(await errorText(resp, L('Gagal diproses.')));
        const blob = await resp.blob();
        const ext = (downloadName(resp, 'ace-hasil').split('.').pop() ?? 'bin');
        queue[i] = {
          ...queue[i], status: 'selesai',
          url: URL.createObjectURL(blob),
          downloadName: `ace-${operation}-${i + 1}.${ext}`,
          mime: blob.type, size: blob.size,
        };
      } catch (e) {
        queue[i] = {
          ...queue[i], status: 'gagal',
          message: e instanceof Error ? e.message : L('Gagal diproses.'),
        };
      }
      itemsRef.current = [...queue];
    setItems([...queue]);
    }
    setRunning(false);
  };

  return (
    <div className={`panel${focused ? ' focused-panel' : ''}`}
         id="media-panel-batch-queue" tabIndex={-1}>
      <h3>{L('Antrean Banyak File')}</h3>
      <p className="muted">{L('Punya banyak file dengan kebutuhan yang sama? Pilih semuanya sekaligus — antrean mengerjakannya satu per satu memakai operasi terpilih di atas (')}<strong>{operationLabel}</strong>{L('), jadi perangkat tidak keberatan. Kamu bisa membatalkan sisanya kapan pun; yang sudah selesai tetap bisa diunduh.')}</p>
      <div className="actions wrap">
        <label className="btn file-btn">{L('Pilih Banyak File & Masukkan Antrean')}<input type="file" accept="video/*,audio/*,image/*" multiple hidden
                 disabled={running}
                 onChange={(e) => run(Array.from(e.target.files ?? []).slice(0, 30))} />
        </label>
        {running && (
          <button className="btn" onClick={() => { cancelRef.current = true; }}>{L('Batalkan Sisanya')}</button>
        )}
      </div>
      {items.length > 0 && (
        <div className="list">
          {items.map((item, i) => (
            <div key={i} className="list-row">
              <div className="grow"><strong>{item.name}</strong>
                {item.message &&
                  <div className="muted small">{item.message}</div>}</div>
              <span className={`mode-badge ${item.status === 'selesai' ? 'local' : 'media'}`}>
                {L(item.status)}</span>
              {item.url && item.downloadName && (
                <>
                  <button className="btn small primary"
                          aria-expanded={previewIndex === i}
                          onClick={() => setPreviewIndex(
                            previewIndex === i ? -1 : i)}>
                    {previewIndex === i
                      ? L('Tutup pratinjau')
                      : mediaKind(item.mime ?? '', item.downloadName) === 'image'
                        ? L('Lihat hasil') : L('Putar / Lihat')}</button>
                  <a className="btn small" href={item.url}
                     download={item.downloadName}>{L('Unduh')}</a>
                </>
              )}
            </div>
          ))}
          {previewIndex >= 0 && items[previewIndex]?.url
            && items[previewIndex]?.downloadName && (
            <MediaPreview compact
              result={{
                id: `batch-${previewIndex}`,
                title: items[previewIndex].name,
                url: items[previewIndex].url as string,
                downloadName: items[previewIndex].downloadName as string,
                mime: items[previewIndex].mime ?? '',
                kind: mediaKind(items[previewIndex].mime ?? '',
                  items[previewIndex].downloadName as string),
                size: items[previewIndex].size ?? 0,
              }}
              onClose={() => setPreviewIndex(-1)} />
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Periksa hasil sebelum posting ---------- */

interface ReviewCheck {
  name: string; status: string; detail: string; saran: string;
  fix?: string;
}
interface ReviewMetrics {
  duration_seconds: number;
  mean_volume_db: number | null;
  peak_volume_db: number | null;
  silent_seconds: number | null;
}
interface Review {
  method: string; summary: string; checks: ReviewCheck[];
  metrics?: ReviewMetrics;
}

function fmtSeconds(v: number): string {
  const text = v.toFixed(1);
  return currentLang() === 'en' ? text : text.replace('.', ',');
}
function soundLabel(m?: ReviewMetrics): string {
  if (!m || m.mean_volume_db === null) return L('tidak terukur');
  const db = `${Math.round(m.mean_volume_db)} dB`;
  if (m.mean_volume_db < -35) return Lf('sangat pelan ({0})', db);
  if (m.peak_volume_db !== null && m.peak_volume_db > -0.5) {
    return Lf('nyaris pecah (puncak {0} dB)', currentLang() === 'en' ? m.peak_volume_db.toFixed(1) : m.peak_volume_db.toFixed(1).replace('.', ','));
  }
  return Lf('wajar ({0})', db);
}

/**
 * Honest before/after lines from the two real measurements: the
 * review that offered the repair and a fresh review of the repaired
 * file. Only the numbers that repair can change are shown.
 */
export function comparisonLines(before: Review, after: Review,
  fix: string): string[] {
  const b = before.metrics; const a = after.metrics;
  if (!b || !a) return [];
  const lines: string[] = [];
  if (fix === 'naikkan-volume' || fix === 'rapikan-volume') {
    lines.push(Lf('Suara: {0} → {1}', soundLabel(b), soundLabel(a)));
  }
  if (fix === 'potong-hening') {
    lines.push(Lf('Durasi: {0} detik → {1} detik setelah hening ujung dipotong',
      fmtSeconds(b.duration_seconds), fmtSeconds(a.duration_seconds)));
    if (b.silent_seconds !== null && a.silent_seconds !== null) {
      lines.push(Lf('Jeda hening: {0} detik → {1} detik',
        fmtSeconds(b.silent_seconds), fmtSeconds(a.silent_seconds)));
    }
  }
  if (fix !== 'potong-hening'
      && Math.abs(a.duration_seconds - b.duration_seconds) > 0.2) {
    lines.push(Lf('Durasi: {0} detik → {1} detik',
      fmtSeconds(b.duration_seconds), fmtSeconds(a.duration_seconds)));
  }
  return lines;
}

export function ReviewResult({ review }: { review: Review }) {
  return (
    <>
      <p><strong>{L(review.summary)}</strong>{' '}
        <span className="muted small">({L(review.method)})</span></p>
      <div className="list">
        {review.checks.map((c) => (
          <div key={c.name} className="list-row">
            <span aria-hidden>{c.status === 'ok' ? '✅' : c.status === 'warn' ? '⚠️' : 'ℹ️'}</span>
            <div className="grow"><strong>{L(c.name)}</strong>
              <div className="muted small">{L(c.detail)}</div>
              {c.saran && <div className="small">{L('Saran: ')}{L(c.saran)}</div>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}


const FIX_LABELS: Record<string, string> = {
  'naikkan-volume': L('Naikkan Volume & Buat Ulang'),
  'rapikan-volume': L('Rapikan Volume & Buat Ulang'),
  'potong-hening': L('Potong Hening di Awal/Akhir & Buat Ulang'),
};

/**
 * One-click repairs for the exact findings the review measured.
 * Each button runs a real local operation (loudness normalization /
 * trimming measured silent edges — rule-based, not AI) and hands the
 * repaired file back so it can be downloaded and re-checked in place.
 */
export function FixButtons({ review, source, sourceName, onFixed }: {
  review: Review;
  source: Blob;
  sourceName: string;
  onFixed: (blob: Blob, comparison: string[],
            afterReview: Review | null) => void;
}) {
  const [busyFix, setBusyFix] = useState('');
  const [error, setError] = useState('');
  const fixes = review.checks.filter((c) => c.fix && FIX_LABELS[c.fix]);
  if (!fixes.length) return null;

  const run = async (fix: string) => {
    setBusyFix(fix); setError('');
    try {
      const form = new FormData();
      form.append('file', source, sourceName);
      form.append('fix', fix);
      const resp = await fetchPlain(apiUrl('/api/media/fix'), {
        method: 'POST', body: form, headers: authHeaders(),
      });
      if (!resp.ok) throw new Error(await errorText(resp,
        L('Perbaikan gagal. Pastikan mesin aplikasi menyala, lalu coba lagi.')));
      const blob = await resp.blob();
      // Measure the repaired file right away so the before/after
      // comparison comes from real measurements, not a promise.
      let afterReview: Review | null = null;
      let comparison: string[] = [];
      try {
        const checkForm = new FormData();
        checkForm.append('file', blob, sourceName);
        const checkResp = await fetchPlain(apiUrl('/api/media/review'), {
          method: 'POST', body: checkForm, headers: authHeaders(),
        });
        if (!checkResp.ok) throw new Error(L('ukur ulang gagal'));
        afterReview = await checkResp.json() as Review;
        comparison = comparisonLines(review, afterReview, fix);
      } catch {
        comparison = [L('Perbaikan selesai, tapi pengukuran sesudahnya ')
          + L('gagal — klik Periksa Hasilnya untuk mengukur ulang.')];
      }
      onFixed(blob, comparison, afterReview);
    } catch (e) {
      setError(e instanceof Error ? e.message
        : L('Mesin aplikasi belum menyala, jadi perbaikan belum bisa dibuat.'));
    } finally { setBusyFix(''); }
  };

  return (
    <div style={{ marginTop: 10 }}>
      <p className="muted small">{L('Perbaikan satu klik untuk temuan di atas — dikerjakan di perangkat ini dengan aturan tetap (bukan AI), file aslimu tidak diubah:')}</p>
      <div className="actions wrap">
        {fixes.map((c) => (
          <button key={c.fix} className="btn primary"
                  disabled={busyFix !== ''}
                  onClick={() => run(c.fix as string)}>
            {busyFix === c.fix ? L('Sedang memperbaiki…')
              : FIX_LABELS[c.fix as string]}</button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export function ReviewPanel({ file, focused }:
    { file: File | null; focused?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [review, setReview] = useState<Review | null>(null);
  const [fixedUrl, setFixedUrl] = useState('');
  const [fixedBlob, setFixedBlob] = useState<Blob | null>(null);
  const [fixedLines, setFixedLines] = useState<string[]>([]);

  const run = async (override?: Blob) => {
    const target = override ?? file;
    if (!target) return;
    setBusy(true); setError(''); setReview(null);
    try {
      const form = new FormData();
      form.append('file', target, file?.name ?? 'hasil.mp4');
      const resp = await fetchPlain(apiUrl('/api/media/review'), {
        method: 'POST', body: form, headers: authHeaders(),
      });
      if (!resp.ok) throw new Error(await errorText(resp, L('Pemeriksaan gagal.')));
      setReview(await resp.json() as Review);
    } catch (e) {
      setError(e instanceof Error ? e.message
        : L('Mesin aplikasi belum menyala, jadi file belum bisa diperiksa.'));
    } finally { setBusy(false); }
  };

  return (
    <div className={`panel${focused ? ' focused-panel' : ''}`}
         id="media-panel-review-result" tabIndex={-1}>
      <h3>{L('Periksa Hasil Sebelum Posting')}</h3>
      <p className="muted">{L('Pilih file hasilmu di panel paling atas, lalu periksa di sini: durasi, ukuran gambar, level suara, jeda hening, dan bagian hitam — diukur dari file aslinya dengan aturan tetap (')}<strong>{L('bukan AI')}</strong>{L('), lengkap dengan saran perbaikannya.')}</p>
      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={busy || !file}
              onClick={() => run()}>
        {busy ? L('Sedang memeriksa…') : L('Periksa File Terpilih')}</button>
      {!file && <span className="muted small">{L(' Pilih file dulu di panel atas.')}</span>}
      {review && <ReviewResult review={review} />}
      {review && file && (
        <FixButtons review={review} source={fixedBlob ?? file}
          sourceName={file.name}
          onFixed={(blob, comparison, afterReview) => {
            if (fixedUrl) URL.revokeObjectURL(fixedUrl);
            setFixedUrl(URL.createObjectURL(blob));
            setFixedBlob(blob);
            setReview(afterReview);
            setFixedLines(comparison);
          }} />
      )}
      {fixedLines.length > 0 && (
        <div className="banner ok">
          <strong>{L('Sebelum → sesudah (diukur dari file-nya):')}</strong>
          {fixedLines.map((line) => <div key={line}>{line}</div>)}
        </div>
      )}
      {fixedUrl && fixedBlob && (
        <>
          <MediaPreview compact result={{
            id: 'fixed-result', title: L('Video hasil perbaikan'),
            url: fixedUrl, downloadName: 'ace-video-diperbaiki.mp4',
            mime: fixedBlob.type,
            kind: mediaKind(fixedBlob.type, 'ace-video-diperbaiki.mp4'),
            size: fixedBlob.size,
          }} />
          <div className="actions wrap" style={{ marginTop: 10 }}>
            <button className="btn" disabled={busy}
                    onClick={() => run(fixedBlob)}>{L('Periksa Hasil Perbaikan')}</button>
          </div>
        </>
      )}
    </div>
  );
}
