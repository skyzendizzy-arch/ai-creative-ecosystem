import { useEffect, useRef, useState } from 'react';
import { L } from './i18n';

export type ThemeMode = 'dark' | 'light';
export type ThemePresetId =
  | 'premium-dark' | 'ocean-dark' | 'sunset-dark'
  | 'clean-light' | 'mint-light';

interface ThemePreset {
  id: ThemePresetId;
  mode: ThemeMode;
  name: string;
  note: string;
  swatch: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  { id: 'clean-light', mode: 'light', name: 'Pastel Kaca',
    note: 'Panel kaca terang di atas cahaya pastel yang hidup.',
    swatch: 'linear-gradient(135deg,#ffffff,#fbcfe8 38%,#bfdbfe 72%,#bbf7d0)' },
  { id: 'premium-dark', mode: 'dark', name: 'Gelap Pastel',
    note: 'Panel gelap lembut dengan aurora pastel terkendali.',
    swatch: 'linear-gradient(135deg,#211a2e,#a78bfa 55%,#67e8f9)' },
  { id: 'ocean-dark', mode: 'dark', name: 'Samudra',
    note: 'Biru dalam dan teal, terasa sejuk.',
    swatch: 'linear-gradient(135deg,#061923,#0369a1 55%,#2dd4bf)' },
  { id: 'sunset-dark', mode: 'dark', name: 'Senja',
    note: 'Mawar dan amber hangat di latar gelap.',
    swatch: 'linear-gradient(135deg,#21101d,#be185d 55%,#f59e0b)' },
  { id: 'mint-light', mode: 'light', name: 'Mint Segar',
    note: 'Terang kehijauan yang ringan dan segar.',
    swatch: 'linear-gradient(135deg,#f4fff8,#bbf7d0 55%,#5eead4)' },
];

const PRESET_KEY = 'ace-theme-preset';
const MODE_KEY = 'ace-theme';
const MOTION_KEY = 'ace-live-wallpaper-motion';
const BG_SETTINGS_KEY = 'ace-theme-background-settings';
const DB_NAME = 'ace-tema-sendiri';
const STORE = 'background';
const RECORD_ID = 'current';
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_STORED_BYTES = 2_500_000;

interface BackgroundSettings { overlay: number; blur: number }
const DEFAULT_BG: BackgroundSettings = { overlay: 76, blur: 2 };

let activeObjectUrl = '';

export function savedThemePreset(): ThemePreset {
  const saved = localStorage.getItem(PRESET_KEY);
  const found = THEME_PRESETS.find((p) => p.id === saved);
  if (found) return found;
  return localStorage.getItem(MODE_KEY) === 'dark'
    ? THEME_PRESETS[1] : THEME_PRESETS[0];
}

export function liveWallpaperMotion(): boolean {
  return localStorage.getItem(MOTION_KEY) !== 'off';
}

export function applyLiveWallpaperMotion(enabled: boolean): boolean {
  document.documentElement.dataset.motion = enabled ? 'on' : 'off';
  localStorage.setItem(MOTION_KEY, enabled ? 'on' : 'off');
  window.dispatchEvent(new CustomEvent('ace-motion-changed', {
    detail: { enabled },
  }));
  return enabled;
}

/**
 * Live wallpaper bawaan: tiga bidang cahaya CSS yang bergerak sangat
 * perlahan. Tanpa video, canvas, atau dependency tambahan; animasinya
 * berhenti lewat pengaturan pengguna dan prefers-reduced-motion.
 */
export function LiveWallpaper() {
  return (
    <div className="live-wallpaper" aria-hidden="true" data-testid="live-wallpaper">
      <span className="live-blob live-blob-a" />
      <span className="live-blob live-blob-b" />
      <span className="live-blob live-blob-c" />
      <span className="live-sheen" />
    </div>
  );
}

export function applyThemePreset(id: ThemePresetId): ThemePreset {
  const preset = THEME_PRESETS.find((p) => p.id === id) ?? THEME_PRESETS[0];
  document.documentElement.dataset.theme = preset.mode;
  document.documentElement.dataset.preset = preset.id;
  localStorage.setItem(PRESET_KEY, preset.id);
  localStorage.setItem(MODE_KEY, preset.mode);
  window.dispatchEvent(new CustomEvent('ace-theme-changed', {
    detail: { preset: preset.id, mode: preset.mode },
  }));
  return preset;
}

function backgroundSettings(): BackgroundSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(BG_SETTINGS_KEY) ?? '{}');
    return {
      overlay: Math.min(94, Math.max(35, Number(raw.overlay) || DEFAULT_BG.overlay)),
      blur: Math.min(18, Math.max(0, Number.isFinite(Number(raw.blur))
        ? Number(raw.blur) : DEFAULT_BG.blur)),
    };
  } catch {
    return DEFAULT_BG;
  }
}

function applyBackgroundSettings(settings: BackgroundSettings) {
  const root = document.documentElement;
  root.style.setProperty('--custom-bg-overlay', `${settings.overlay}%`);
  root.style.setProperty('--custom-bg-blur', `${settings.blur}px`);
  localStorage.setItem(BG_SETTINGS_KEY, JSON.stringify(settings));
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbRequest<T>(mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    let result: T;
    req.onsuccess = () => { result = req.result; };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

interface StoredBackground { id: string; blob: Blob; name: string; updatedAt: number }

async function readStoredBackground(): Promise<StoredBackground | null> {
  try {
    return await dbRequest('readonly',
      (store) => store.get(RECORD_ID) as IDBRequest<StoredBackground>) ?? null;
  } catch {
    return null;
  }
}

function showBackground(blob: Blob | null) {
  const root = document.documentElement;
  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = '';
  if (!blob) {
    delete root.dataset.customBg;
    root.style.removeProperty('--custom-bg-image');
    return '';
  }
  activeObjectUrl = URL.createObjectURL(blob);
  root.dataset.customBg = 'on';
  root.style.setProperty('--custom-bg-image', `url("${activeObjectUrl}")`);
  return activeObjectUrl;
}

export async function initCustomTheme(): Promise<void> {
  applyThemePreset(savedThemePreset().id);
  applyLiveWallpaperMotion(liveWallpaperMotion());
  applyBackgroundSettings(backgroundSettings());
  const stored = await readStoredBackground();
  showBackground(stored?.blob ?? null);
}

async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    let maxSide = 1920;
    let quality = 0.84;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas unavailable');
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', quality));
      if (!blob) throw new Error('image encode failed');
      if (blob.size <= MAX_STORED_BYTES || attempt === 5) return blob;
      maxSide = Math.round(maxSide * 0.78);
      quality = Math.max(0.55, quality - 0.08);
    }
    throw new Error('image encode failed');
  } finally {
    bitmap.close();
  }
}

export function ThemeCustomizerPanel({ onModeChange }: {
  onModeChange: (mode: ThemeMode) => void;
}) {
  const [presetId, setPresetId] = useState<ThemePresetId>(
    () => savedThemePreset().id);
  const [motion, setMotion] = useState<boolean>(() => liveWallpaperMotion());
  const [settings, setSettings] = useState<BackgroundSettings>(
    () => backgroundSettings());
  const [preview, setPreview] = useState('');
  const [imageName, setImageName] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    readStoredBackground().then((stored) => {
      if (!alive || !stored) return;
      setImageName(stored.name);
      setPreview(showBackground(stored.blob));
    });
    const sync = (event: Event) => {
      const detail = (event as CustomEvent).detail as
        { preset?: ThemePresetId } | undefined;
      if (detail?.preset) setPresetId(detail.preset);
    };
    const syncMotion = (event: Event) => {
      const detail = (event as CustomEvent).detail as
        { enabled?: boolean } | undefined;
      if (typeof detail?.enabled === 'boolean') setMotion(detail.enabled);
    };
    window.addEventListener('ace-theme-changed', sync);
    window.addEventListener('ace-motion-changed', syncMotion);
    return () => {
      alive = false;
      window.removeEventListener('ace-theme-changed', sync);
      window.removeEventListener('ace-motion-changed', syncMotion);
    };
  }, []);

  const choosePreset = (preset: ThemePreset) => {
    applyThemePreset(preset.id);
    setPresetId(preset.id);
    onModeChange(preset.mode);
    setError('');
    setNotice(L('Tema diterapkan. Pilihan ini tersimpan di browser ini.'));
  };

  const updateSettings = (next: BackgroundSettings) => {
    setSettings(next);
    applyBackgroundSettings(next);
  };

  const chooseImage = async (file: File | undefined) => {
    if (!file) return;
    setError(''); setNotice('');
    if (!file.type.startsWith('image/')) {
      setError(L('File itu bukan gambar. Pilih foto atau gambar JPG, PNG, atau WebP ya.'));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(L('Gambarnya terlalu besar (maksimal 15 MB). Pilih gambar yang lebih kecil ya.'));
      return;
    }
    setBusy(true);
    try {
      const blob = await compressImage(file);
      await dbRequest('readwrite', (store) => store.put({
        id: RECORD_ID, blob, name: file.name, updatedAt: Date.now(),
      } satisfies StoredBackground));
      setImageName(file.name);
      setPreview(showBackground(blob));
      setNotice(L('Foto latar diterapkan dan hanya tersimpan di browser ini.'));
    } catch {
      setError(L('Gambar itu belum bisa dibaca. Coba foto JPG, PNG, atau WebP lain ya.'));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const removeImage = async () => {
    setBusy(true); setError('');
    try {
      await dbRequest('readwrite', (store) => store.delete(RECORD_ID));
      showBackground(null);
      setPreview(''); setImageName('');
      setNotice(L('Foto latar dihapus dari browser ini.'));
    } catch {
      setError(L('Foto latar belum bisa dihapus. Coba lagi sebentar lagi.'));
    } finally {
      setBusy(false);
    }
  };

  const toggleMotion = (enabled: boolean) => {
    applyLiveWallpaperMotion(enabled);
    setMotion(enabled);
    setNotice(enabled
      ? L('Gerak live wallpaper dinyalakan.')
      : L('Gerak live wallpaper dimatikan. Latar tetap tampil tenang.'));
  };

  const resetTheme = async () => {
    await removeImage();
    updateSettings(DEFAULT_BG);
    applyLiveWallpaperMotion(true);
    setMotion(true);
    choosePreset(THEME_PRESETS[0]);
    setNotice(L('Kembali ke tema bawaan Pastel Kaca.'));
  };

  return (
    <div className="panel theme-panel" id="settings-theme">
      <div className="theme-panel-head">
        <div>
          <h3>{L('Tema & foto latar')}</h3>
          <p className="muted small">{L('Pilih suasana yang paling enak untukmu, atau pasang foto sendiri sebagai latar aplikasi.')}</p>
        </div>
        <button className="btn small" onClick={resetTheme} disabled={busy}>
          {L('Kembali ke bawaan')}
        </button>
      </div>

      <div className="theme-preset-grid" role="radiogroup"
           aria-label={L('Pilihan tema')}>
        {THEME_PRESETS.map((preset) => (
          <button key={preset.id} type="button" role="radio"
                  aria-checked={presetId === preset.id}
                  className={`theme-preset ${presetId === preset.id ? 'active' : ''}`}
                  onClick={() => choosePreset(preset)}>
            <span className="theme-swatch" style={{ background: preset.swatch }} />
            <strong>{L(preset.name)}</strong>
            <span>{L(preset.note)}</span>
          </button>
        ))}
      </div>

      <div className="theme-motion">
        <div>
          <strong>{L('Live wallpaper bawaan')}</strong>
          <p className="muted small">{L('Cahaya latar bergerak sangat perlahan agar aplikasi terasa hidup. Geraknya ringan, berhenti mengikuti pengaturan kurangi gerakan perangkat, dan bisa kamu matikan kapan saja.')}</p>
        </div>
        <label className="motion-switch">
          <input type="checkbox" checked={motion}
                 onChange={(e) => toggleMotion(e.target.checked)} />
          <span>{motion ? L('Gerak menyala') : L('Gerak mati')}</span>
        </label>
      </div>

      <div className="theme-photo">
        <div className="theme-preview" aria-label={L('Pratinjau foto latar')}>
          {preview
            ? <img src={preview} alt="" />
            : <span>{L('Belum ada foto latar')}</span>}
        </div>
        <div className="theme-photo-controls">
          <strong>{L('Foto latar sendiri')}</strong>
          <p className="muted small">
            {imageName
              ? <>{L('Sedang memakai:')} <span>{imageName}</span></>
              : L('JPG, PNG, atau WebP maksimal 15 MB. Gambar diperkecil otomatis di browser agar hemat penyimpanan.')}
          </p>
          <div className="actions wrap">
            <label className={`btn primary file-btn ${busy ? 'disabled' : ''}`}>
              {busy ? L('Menyiapkan gambar…')
                : preview ? L('Ganti foto') : L('Pilih foto')}
              <input ref={fileRef} type="file" hidden disabled={busy}
                     accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                     onChange={(e) => chooseImage(e.target.files?.[0])} />
            </label>
            {preview && (
              <button className="btn" onClick={removeImage} disabled={busy}>
                {L('Hapus foto')}
              </button>
            )}
          </div>
          <label className="field theme-range">
            <span>{L('Penutup agar teks terbaca')} · {settings.overlay}%</span>
            <input type="range" min="35" max="94" value={settings.overlay}
                   onChange={(e) => updateSettings({
                     ...settings, overlay: Number(e.target.value),
                   })} />
          </label>
          <label className="field theme-range">
            <span>{L('Blur foto')} · {settings.blur}px</span>
            <input type="range" min="0" max="18" value={settings.blur}
                   onChange={(e) => updateSettings({
                     ...settings, blur: Number(e.target.value),
                   })} />
          </label>
        </div>
      </div>

      <p className="muted small theme-privacy">
        {L('Foto hanya diproses dan disimpan lokal di browser ini — tidak diunggah ke server atau internet, dan tidak ikut cadangan data. Pilihan tema dan foto bertahan setelah refresh di browser yang sama, tetapi hilang bila data browser dibersihkan atau berganti perangkat/browser. Di komputer bersama, orang lain yang memakai browser yang sama dapat melihat foto ini.')}
      </p>
      {notice && <div className="banner ok" role="status">{notice}</div>}
      {error && <div className="banner warn" role="alert">{error}</div>}
    </div>
  );
}
