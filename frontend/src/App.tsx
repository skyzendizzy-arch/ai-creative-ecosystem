import { useCallback, useEffect, useMemo, useState } from 'react';
import catalogData from '../../shared/tools.json';
import {
  api, apiUrl, ApiError, authHeaders, downloadName, fetchPlain, setToken,
  type Execution, type Project, type SkillSummary, type Studio, type Tool, type Workflow,
} from './api';
import { Markdown } from './markdown';
import { t, LANGUAGES, currentLang, opLabel, studioTagline, chipLabel, shortcutLabel, firstRunBanner } from './i18n';
import { BatchQueue, BrowserImageStudio, extractScriptForShortVideo, ReadinessPanel, ReviewPanel, ShortVideoPage } from './guided';

const studios = catalogData.studios as Studio[];
const tools = catalogData.tools as unknown as Tool[];
const studioOf = (id: string) => studios.find((s) => s.id === id);
const toolOf = (id: string) => tools.find((t) => t.id === id);

type View =
  | { kind: 'dashboard' } | { kind: 'explore' } | { kind: 'studio'; id: string }
  | { kind: 'tool'; id: string } | { kind: 'skills' } | { kind: 'agents' }
  | { kind: 'projects' } | { kind: 'history' } | { kind: 'models' }
  | { kind: 'media' } | { kind: 'settings' } | { kind: 'docs' }
  | { kind: 'shortvideo'; script?: string; title?: string; fromTool?: string };

const MODE_LABEL: Record<Tool['execution_mode'], string> = {
  local: 'Lokal · tanpa model',
  llm: 'Model AI lokal',
  media: 'Olahan media',
};
const MODE_HELP: Record<Tool['execution_mode'], string> = {
  local: 'Tool ini berjalan 100% di perangkat Anda dengan algoritma deterministik (rule-based) — tanpa model AI, tanpa internet.',
  llm: 'Tool ini memakai AI Skill khusus yang dijalankan model lokal via Ollama. Jika model belum terpasang, Anda akan melihat prompt yang sudah dirender beserta panduan pemasangan — bukan hasil palsu.',
  media: 'Tool ini mengolah file nyata (video/audio/gambar/PDF) di Media Lab, langsung di perangkatmu. Isi brief di bawah lalu klik Buat Hasilnya untuk diarahkan ke fitur olah file yang tepat — tidak ada timestamp atau skor karangan.',
};

function downloadText(name: string, text: string, type = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}


function AuthGate({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    setError('');
    try {
      const r = await api<{ token: string }>(`/api/auth/${mode}`, {
        method: 'POST', body: JSON.stringify({ username, password }),
      });
      setToken(r.token); onDone();
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal masuk.'); }
  };
  return (
    <div className="card" style={{ maxWidth: 420, margin: '10vh auto' }}>
      <h2>{mode === 'login' ? 'Masuk' : 'Buat akun'}</h2>
      <p className="muted">Akun lokal di perangkat ini — tanpa layanan eksternal.</p>
      <label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} /></label>
      <label>Kata sandi<input type="password" value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()} /></label>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="primary" onClick={submit}>
          {mode === 'login' ? 'Masuk' : 'Daftar & masuk'}</button>
        <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}</button>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>({ kind: 'dashboard' });
  const [theme, setTheme] = useState<'dark' | 'light'>(
    () => (localStorage.getItem('ace-theme') as 'dark' | 'light') || 'dark');
  const [query, setQuery] = useState('');
  const [backend, setBackend] = useState<'checking' | 'online' | 'offline'>('checking');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authState, setAuthState] = useState<'checking' | 'open' | 'locked'>('checking');
  const checkAuth = useCallback(() => {
    api<{ auth_enabled: boolean; user: unknown }>('/api/auth/status')
      .then((s) => setAuthState(!s.auth_enabled || s.user ? 'open' : 'locked'))
      .catch(() => setAuthState('open'));
  }, []);
  useEffect(checkAuth, [checkAuth]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const lang = currentLang();
    document.documentElement.lang = lang;
    document.documentElement.dir = 'ltr';
    localStorage.setItem('ace-theme', theme);
  }, [theme]);

  useEffect(() => {
    api('/api/health').then(() => setBackend('online')).catch(() => setBackend('offline'));
  }, [view]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        document.getElementById('ace-search')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (v: View) => {
    if (v.kind === 'tool') {
      try {
        const prev = JSON.parse(localStorage.getItem('ace-recent-tools') ?? '[]') as string[];
        const next = [v.id, ...prev.filter((id) => id !== v.id)].slice(0, 6);
        localStorage.setItem('ace-recent-tools', JSON.stringify(next));
      } catch { /* penyimpanan lokal tidak tersedia */ }
    }
    setView(v); setSidebarOpen(false); window.scrollTo(0, 0);
  };

  const navItem = (label: string, icon: string, target: View, active: boolean) => (
    <button key={label} className={`nav-item ${active ? 'active' : ''}`} onClick={() => go(target)}>
      <span className="nav-icon">{icon}</span>{label}
    </button>
  );

  if (authState === 'locked') return <AuthGate onDone={checkAuth} />;
  return (
    <div className="shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand" onClick={() => go({ kind: 'dashboard' })}>
          <div className="brand-mark">✦</div>
          <div>
            <strong>AI Creative</strong>
            <span>Ecosystem · open-source</span>
          </div>
        </div>
        <nav>
          {navItem(t('home'), '⌂', { kind: 'dashboard' }, view.kind === 'dashboard')}
          {navItem(t('allTools'), '⌕', { kind: 'explore' }, view.kind === 'explore')}
          <div className="nav-group">Studio</div>
          {studios.map((s) => navItem(s.name.replace('AI ', '').replace(' Studio', ''),
            s.icon, { kind: 'studio', id: s.id },
            (view.kind === 'studio' && view.id === s.id) ||
            (view.kind === 'tool' && toolOf(view.id)?.studio === s.id)))}
          <div className="nav-group">{t('others')}</div>
          {navItem(t('workflow'), '⬢', { kind: 'agents' }, view.kind === 'agents')}
          {navItem(t('instructions'), '❖', { kind: 'skills' }, view.kind === 'skills')}
          {navItem('Media Lab', '▣', { kind: 'media' }, view.kind === 'media')}
          {navItem('Video Pendek', '▶', { kind: 'shortvideo' }, view.kind === 'shortvideo')}
          {navItem(t('projects'), '▤', { kind: 'projects' }, view.kind === 'projects')}
          {navItem(t('history'), '↺', { kind: 'history' }, view.kind === 'history')}
          {navItem(t('models'), '⬡', { kind: 'models' }, view.kind === 'models')}
          {navItem(t('settings'), '⚙', { kind: 'settings' }, view.kind === 'settings')}
          {navItem(t('guide'), '☰', { kind: 'docs' }, view.kind === 'docs')}
        </nav>
        <div className="sidebar-foot">
          <label className="field"><span>{t('language')}</span>
            <select value={currentLang()} onChange={(e) => {
              localStorage.setItem('ace-lang', e.target.value);
              location.reload();
            }}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>))}
            </select></label>
          <span className={`dot ${backend}`} />
          {backend === 'online' ? t('backendOn')
            : backend === 'checking' ? t('backendCheck')
            : t('backendOff')}
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}
                  aria-label="Buka menu">☰</button>
          <div className="search">
            <span>⌕</span>
            <input id="ace-search" value={query} placeholder={`${t('searchTools')} (Ctrl+K)`}
                   onChange={(e) => { setQuery(e.target.value); if (view.kind !== 'explore') go({ kind: 'explore' }); }} />
          </div>
          <button className="icon-btn" aria-label="Ganti tema"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </header>

        {backend === 'offline' && (
          <div className="banner warn">
            Mesin aplikasi belum menyala, jadi fitur AI dan pemrosesan
            media belum bisa bekerja — tapi kamu tetap bisa menjelajahi
            semua tools. Untuk menyalakannya: buka folder proyek di
            komputermu, lalu klik dua kali file <strong>mulai</strong>.
          </div>
        )}

        {view.kind === 'dashboard' && <Dashboard go={go} />}
        {view.kind === 'explore' && <Explore go={go} query={query} />}
        {view.kind === 'studio' && <StudioPage go={go} studioId={view.id} />}
        {view.kind === 'tool' && <ToolPage key={view.id} toolId={view.id} go={go} />}
        {view.kind === 'skills' && <SkillsPage go={go} />}
        {view.kind === 'agents' && <AgentsPage go={go} />}
        {view.kind === 'projects' && <ProjectsPage go={go} />}
        {view.kind === 'history' && <HistoryPage go={go} />}
        {view.kind === 'models' && <ModelsPage />}
        {view.kind === 'media' && <MediaPage />}
        {view.kind === 'shortvideo' && <ShortVideoPage goToTool={(id) => go({ kind: 'tool', id })} initialScript={view.script ?? ''} initialTitle={view.title ?? ''} fromToolName={view.fromTool ?? ''} />}
        {view.kind === 'settings' && <SettingsPage theme={theme} setTheme={setTheme} />}
        {view.kind === 'docs' && <DocsPage />}
      </main>
    </div>
  );
}

type Go = (v: View) => void;

function ToolCard({ tool, go }: { tool: Tool; go: Go }) {
  const studio = studioOf(tool.studio);
  return (
    <button className="tool-card" onClick={() => go({ kind: 'tool', id: tool.id })}
            style={{ '--accent': studio?.color } as React.CSSProperties}>
      <div className="tool-card-top">
        <span className="studio-chip">{studio?.icon} {studio?.name}</span>
        <span className={`mode-badge ${tool.execution_mode}`}>{MODE_LABEL[tool.execution_mode]}</span>
      </div>
      <h3>{tool.name}</h3>
      <p>{tool.description}</p>
    </button>
  );
}


function QuickUtilities() {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [campaign, setCampaign] = useState('');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim()).length;
  const avgSentence = sentences ? (words / sentences).toFixed(1) : '0';
  const readMinutes = Math.max(1, Math.round(words / 180));
  const speakSeconds = Math.round(words / 2.5);
  const readability = !words ? '—'
    : Number(avgSentence) <= 12 ? 'Sangat mudah dibaca'
    : Number(avgSentence) <= 18 ? 'Mudah dibaca'
    : Number(avgSentence) <= 25 ? 'Sedang — pertimbangkan kalimat lebih pendek'
    : 'Berat — pecah kalimat panjang';
  const utm = (() => {
    if (!url.trim()) return '';
    try {
      const u = new URL(url.trim());
      u.searchParams.set('utm_source', 'tiktok');
      u.searchParams.set('utm_medium', 'affiliate');
      if (campaign.trim()) u.searchParams.set('utm_campaign',
        campaign.trim().toLowerCase().replace(/\s+/g, '-'));
      return u.toString();
    } catch { return 'URL tidak valid.'; }
  })();
  const disclosure = 'Disclosure: tautan di konten ini adalah tautan affiliate. ' +
    'Saya dapat komisi bila Anda membeli melalui tautan tersebut, tanpa biaya ' +
    'tambahan untuk Anda. Harga dan ketersediaan dapat berubah — cek halaman produk.';
  return (
    <div className="panel">
      <h3>Utilitas Cepat Lokal</h3>
      <p className="muted">Deterministik, tanpa model AI, tanpa internet.</p>
      <label className="field"><span>Analisis teks / skrip</span>
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Tempel skrip atau caption di sini…" /></label>
      <p className="muted">{words} kata · {sentences} kalimat · rata-rata {avgSentence} kata/kalimat ·
        ±{readMinutes} menit baca · ±{speakSeconds} detik dibacakan · {readability}</p>
      <div className="actions wrap">
        <input className="grow" placeholder="URL produk untuk UTM affiliate"
               value={url} onChange={(e) => setUrl(e.target.value)} />
        <input placeholder="Nama kampanye" value={campaign}
               onChange={(e) => setCampaign(e.target.value)} />
      </div>
      {utm && <pre className="prompt-box">{utm}</pre>}
      <div className="actions">
        <button className="btn small" onClick={() => navigator.clipboard.writeText(disclosure)}>
          Salin Disclosure Affiliate</button>
        {utm.startsWith('http') && (
          <button className="btn small" onClick={() => navigator.clipboard.writeText(utm)}>
            Salin URL UTM</button>)}
        {(utm.startsWith('http') || url.trim()) && (
          <button className="btn small" onClick={async () => {
            const target = utm.startsWith('http') ? utm : url.trim();
            const token = localStorage.getItem('ace-token') ?? '';
            const resp = await fetchPlain(
              apiUrl(`/api/qr?text=${encodeURIComponent(target)}`),
              { headers: token ? { Authorization: `Bearer ${token}` } : {} });
            const blob = await resp.blob();
            const objUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = objUrl; link.download = 'ace-qr.png'; link.click();
            URL.revokeObjectURL(objUrl);
          }}>Unduh QR Code Link</button>)}
      </div>
    </div>
  );
}

function Dashboard({ go }: { go: Go }) {
  const [system, setSystem] = useState<Record<string, unknown> | null>(null);
  const [apiUrlInput, setApiUrlInput] = useState(
    () => localStorage.getItem('ace-api-url') ?? '');
  useEffect(() => { api<Record<string, unknown>>('/api/system').then(setSystem).catch(() => {}); }, []);
  const [recent, setRecent] = useState<Project[]>([]);
  useEffect(() => {
    api<{ projects: Project[] }>('/api/projects')
      .then((d) => setRecent(d.projects.slice(0, 3))).catch(() => {});
  }, []);
  const favTools = (() => {
    try {
      const ids = JSON.parse(localStorage.getItem('ace-fav-tools') ?? '[]') as string[];
      return ids.map(toolOf).filter((tool): tool is Tool => Boolean(tool));
    } catch { return []; }
  })();
  const recentTools = (() => {
    try {
      const ids = JSON.parse(localStorage.getItem('ace-recent-tools') ?? '[]') as string[];
      return ids.map(toolOf).filter((tool): tool is Tool => Boolean(tool));
    } catch { return []; }
  })();
  const ollama = system?.ollama as { available?: boolean; models?: string[] } | undefined;
  const localTools = tools.filter((t) => t.execution_mode === 'local');
  return (
    <section>
      <div className="hero">
        <h1>{t('heroTitle')}<br /><span className="grad">{t('heroSub')}</span></h1>
<p>{t('heroText')}</p>
        <div className="hero-actions">
          <button className="btn primary" onClick={() => go({ kind: 'explore' })}>{t('exploreBtn')}</button>
          <button className="btn" onClick={() => go({ kind: 'models' })}>{t('setupBtn')}</button>
        </div>
        <div className="stat-row">
          <div><strong>{tools.length}</strong><span>tools</span></div>
          <div><strong>{studios.length}</strong><span>studio</span></div>
          <div><strong>{tools.length}</strong><span>AI Skills</span></div>
          <div><strong>{localTools.length}</strong><span>jalan tanpa model</span></div>
          <div><strong>{ollama?.available ? ollama.models?.length ?? 0 : '—'}</strong>
               <span>model Ollama terdeteksi</span></div>
        </div>
      </div>

      {system && !ollama?.available && (
        <div className="banner info">
          <strong>{firstRunBanner()[0]}</strong> {firstRunBanner()[1]}{' '}
          <button className="link-btn inline" onClick={() => go({ kind: 'models' })}>
            {firstRunBanner()[2]}</button>
        </div>)}

      <h2 className="section-title">Mulai dari sini</h2>
      <ReadinessPanel />
      <h2 className="section-title">{t('startNeed')}</h2>
      <div className="filters">
        <button className="chip" onClick={() => go({ kind: 'shortvideo' })}>
          ▶ Buat video pendek dari naskah & gambarku</button>
        <button className="chip" onClick={() => go({ kind: 'studio', id: 'creator' })}>
          {chipLabel('content', '🎬 Buat konten & caption')}</button>
        <button className="chip" onClick={() => go({ kind: 'media' })}>
          {chipLabel('media', '✂️ Potong / ubah video & gambar')}</button>
        <button className="chip" onClick={() => go({ kind: 'studio', id: 'affiliate' })}>
          {chipLabel('affiliate', '🛒 Jualan & affiliate')}</button>
        <button className="chip" onClick={() => go({ kind: 'studio', id: 'music' })}>
          {chipLabel('music', '🎵 Musik & lirik')}</button>
        <button className="chip" onClick={() => go({ kind: 'studio', id: 'design' })}>
          {chipLabel('design', '🎨 Desain & logo')}</button>
        <button className="chip" onClick={() => go({ kind: 'studio', id: 'writing' })}>
          {chipLabel('writing', '✍️ Menulis & dokumen')}</button>
      </div>

      {favTools.length > 0 && (
        <>
          <h2 className="section-title">{t('favTools')}</h2>
          <div className="filters">
            {favTools.map((tool) => (
              <button key={tool.id} className="chip"
                      onClick={() => go({ kind: 'tool', id: tool.id })}>
                ⭐ {tool.name}</button>))}
          </div>
        </>)}

      {recentTools.length > 0 && (
        <>
          <h2 className="section-title">{t('recentTools')}</h2>
          <div className="filters">
            {recentTools.map((tool) => (
              <button key={tool.id} className="chip"
                      onClick={() => go({ kind: 'tool', id: tool.id })}>
                {studioOf(tool.studio)?.icon} {tool.name}</button>))}
          </div>
        </>)}

      <h2 className="section-title">{t('mostNeeded')}</h2>
      <div className="filters">
        {([
          ['creator-hook-generator', shortcutLabel('hook', '🪝 Hook pembuka video')],
          ['creator-caption-generator', shortcutLabel('caption', '💬 Caption posting')],
          ['creator-hashtag-generator', shortcutLabel('hashtag', '#️⃣ Hashtag')],
          ['clipper-subtitle-generator', shortcutLabel('subtitle', '🎞️ Subtitle otomatis')],
          ['design-logo-concept-generator', shortcutLabel('logo', '🎨 Konsep logo')],
          ['design-color-palette-generator', shortcutLabel('palette', '🌈 Palet warna')],
        ] as [string, string][]).map(([id, label]) => (
          <button key={id} className="chip"
                  onClick={() => go({ kind: 'tool', id })}>{label}</button>))}
      </div>

      {recent.length > 0 && (
        <>
          <h2 className="section-title">{t('continueWork')}</h2>
          <div className="list">
            {recent.map((p) => (
              <div key={p.id} className="list-row">
                <div className="grow"><strong>{p.title}</strong>
                  <div className="muted small">Terakhir diubah{' '}
                    {new Date(p.updated_at).toLocaleString('id-ID')}</div></div>
                <button className="btn small" onClick={() => go({ kind: 'projects' })}>
                  Buka</button>
              </div>))}
          </div>
        </>)}

      <h2 className="section-title">Studio</h2>
      <div className="studio-grid">
        {studios.map((s) => (
          <button key={s.id} className="studio-card" onClick={() => go({ kind: 'studio', id: s.id })}
                  style={{ '--accent': s.color } as React.CSSProperties}>
            <span className="studio-icon">{s.icon}</span>
            <h3>{s.name}</h3>
            <p>{studioTagline(s.id, s.tagline)}</p>
            <span className="muted">{tools.filter((t) => t.studio === s.id).length} tools →</span>
          </button>
        ))}
      </div>

      <h2 className="section-title">{t('noModelTools')}</h2>
      <p className="muted">Tools berikut langsung bekerja sekarang juga — tidak perlu memasang model AI apa pun.</p>
      <div className="tool-grid">{localTools.map((t) => <ToolCard key={t.id} tool={t} go={go} />)}</div>
      <h2 className="section-title">{t('quickUtils')}</h2>
      <QuickUtilities />
      <BrowserImageStudio />
    </section>
  );
}

function Explore({ go, query }: { go: Go; query: string }) {
  const [studio, setStudio] = useState('all');
  const [mode, setMode] = useState('all');
  const filtered = useMemo(() => tools.filter((t) =>
    (studio === 'all' || t.studio === studio) &&
    (mode === 'all' || t.execution_mode === mode) &&
    (`${t.name} ${t.description}`.toLowerCase().includes(query.toLowerCase()))),
  [studio, mode, query]);
  return (
    <section>
      <h1 className="page-title">{t('allTools')}</h1>
      <p className="muted">Menampilkan {filtered.length} dari {tools.length} tools.
        Saring berdasarkan studio atau cara kerjanya, atau cari lewat kotak
        pencarian di atas.</p>
      <div className="filters">
        <button className={studio === 'all' ? 'chip active' : 'chip'} onClick={() => setStudio('all')}>Semua studio</button>
        {studios.map((s) => (
          <button key={s.id} className={studio === s.id ? 'chip active' : 'chip'}
                  onClick={() => setStudio(s.id)}>{s.icon} {s.name}</button>))}
      </div>
      <div className="filters">
        {[['all', 'Semua mode'], ['local', 'Lokal tanpa model'], ['llm', 'Model AI lokal'],
          ['media', 'Olahan media']].map(([value, label]) => (
          <button key={value} className={mode === value ? 'chip active' : 'chip'}
                  onClick={() => setMode(value)}>{label}</button>))}
      </div>
      {filtered.length === 0
        ? <div className="empty">
            <p>Tidak ada tool yang cocok dengan pencarian dan saringanmu.
              Coba kata yang lebih umum, misalnya "caption" atau "video".</p>
            <button className="btn small" onClick={() => { setStudio('all'); setMode('all'); }}>
              Tampilkan semua studio & mode</button>
          </div>
        : <div className="tool-grid">{filtered.map((t) => <ToolCard key={t.id} tool={t} go={go} />)}</div>}
    </section>
  );
}

function StudioPage({ go, studioId }: { go: Go; studioId: string }) {
  const studio = studioOf(studioId);
  if (!studio) return (
    <div className="empty">
      <p>Studio yang kamu cari tidak ditemukan.</p>
      <button className="btn small" onClick={() => go({ kind: 'explore' })}>
        Lihat semua tools</button>
    </div>);
  const studioTools = tools.filter((t) => t.studio === studioId);
  return (
    <section>
      <div className="studio-head" style={{ '--accent': studio.color } as React.CSSProperties}>
        <span className="studio-icon big">{studio.icon}</span>
        <div><h1 className="page-title">{studio.name}</h1><p className="muted">{studioTagline(studio.id, studio.tagline)}</p></div>
      </div>
      <div className="tool-grid">{studioTools.map((t) => <ToolCard key={t.id} tool={t} go={go} />)}</div>
    </section>
  );
}

interface ExecuteResult { output: string; provider: string; model: string; project_id?: string }

// Tools whose real output is a video script can hand it straight to the
// guided short-video flow, so beginners finish in one place.
const SCRIPT_TOOL_IDS = new Set([
  'creator-video-script-generator',
  'creator-script-writer',
  'affiliate-promotional-script-generator',
]);

function ToolPage({ toolId, go }: { toolId: string; go: Go }) {
  const tool = toolOf(toolId);
  const [inputs, setInputs] = useState<Record<string, string>>({ language: 'Bahasa Indonesia' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ExecuteResult | null>(null);
  const [error, setError] = useState('');
  const [promptPreview, setPromptPreview] = useState('');
  const [notice, setNotice] = useState('');
  const [isFav, setIsFav] = useState(() => {
    try { return (JSON.parse(localStorage.getItem('ace-fav-tools') ?? '[]') as string[]).includes(toolId); }
    catch { return false; }
  });
  const toggleFav = () => {
    try {
      const prev = JSON.parse(localStorage.getItem('ace-fav-tools') ?? '[]') as string[];
      const next = prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [toolId, ...prev].slice(0, 12);
      localStorage.setItem('ace-fav-tools', JSON.stringify(next));
      setIsFav(next.includes(toolId));
    } catch { /* penyimpanan lokal tidak tersedia */ }
  };
  if (!tool) return (
    <div className="empty">
      <p>Tool yang kamu cari tidak ditemukan.</p>
      <button className="btn small" onClick={() => go({ kind: 'explore' })}>
        Lihat semua tools</button>
    </div>);
  const studio = studioOf(tool.studio);

  const run = async (save: boolean) => {
    if (!(inputs.brief ?? '').trim()) {
      setError('Isi dulu kolom brief / topik / bahan utamanya ya.');
      return;
    }
    setBusy(true); setError(''); setNotice(''); setPromptPreview('');
    try {
      const data = await api<ExecuteResult>(`/api/skills/${tool.skill_id}/execute`, {
        method: 'POST',
        body: JSON.stringify({ inputs, save_to_project: save }),
      });
      setResult(data);
      if (data.project_id) setNotice('Hasil tersimpan ke Proyek Saya.');
    } catch (e) {
      if (e instanceof ApiError && e.status === 503) {
        const detail = e.detail as { detail: string; rendered_prompt: { system: string; user: string } };
        setError(detail.detail);
        setPromptPreview(`${detail.rendered_prompt.system}\n\n---\n\n${detail.rendered_prompt.user}`);
      } else {
        setError(e instanceof Error ? e.message : 'Terjadi kesalahan.');
      }
    } finally { setBusy(false); }
  };

  const preview = async () => {
    try {
      const data = await api<{ system: string; user: string }>(
        `/api/skills/${tool.skill_id}/preview`,
        { method: 'POST', body: JSON.stringify({ inputs }) });
      setPromptPreview(`${data.system}\n\n---\n\n${data.user}`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal membuat pratinjau.'); }
  };

  return (
    <section>
      <button className="link-btn" onClick={() => go({ kind: 'studio', id: tool.studio })}>
        ← {studio?.name}</button>
      <div className="tool-head">
        <div>
          <h1 className="page-title">{tool.name}</h1>
          <p className="muted">{tool.description}</p>
          <p><strong>Yang kamu dapat:</strong> {tool.deliverable}</p>
        </div>
        <span className={`mode-badge ${tool.execution_mode}`}>{MODE_LABEL[tool.execution_mode]}</span>
        <button className="btn small" type="button" onClick={toggleFav}>
          {isFav ? '⭐ Favorit' : '☆ Jadikan favorit'}</button>
      </div>
      <div className="banner info">{MODE_HELP[tool.execution_mode]}
        {tool.execution_mode === 'media' && (
          <> <button className="link-btn inline" onClick={() => go({ kind: 'media' })}>
            Buka Media Lab →</button></>)}
        {SCRIPT_TOOL_IDS.has(tool.id) && (
          <> Setelah naskahnya jadi, klik <strong>Kirim ke Video
          Pendek</strong> di panel Hasil — naskahnya langsung terisi di
          alur Video Pendek, tinggal tambah gambar dan musik latar.</>)}
      </div>

      <div className="workspace">
        <form className="panel" noValidate onSubmit={(e) => { e.preventDefault(); run(false); }}>
          <p className="muted small">Ceritakan kebutuhanmu dengan kata-katamu sendiri —
            makin jelas ceritanya (untuk siapa, gaya apa, tujuannya apa),
            makin bagus hasilnya. Kolom bertanda * wajib diisi.</p>
          <div className="actions">
            <button className="btn small" type="button" onClick={() => {
              const examples: Record<string, string> = {
                creator: 'Konten TikTok 30 detik tentang kopi rumahan untuk pemula, gaya santai dan lucu, tujuan: penonton menyimpan video ini.',
                clipper: 'Video podcast 45 menit tentang bisnis kuliner, cari momen paling menarik untuk klip vertikal 30-60 detik.',
                affiliate: 'Produk: botol minum 1 liter, bahan stainless, harga Rp89.000, garansi 1 tahun. Target: pekerja kantoran. Jangan menambah klaim di luar fakta ini.',
                music: 'Lagu pop akustik ceria tentang semangat pagi, tempo sedang, untuk video motivasi 1 menit.',
                design: 'Poster promo kedai kopi: diskon 20% setiap Senin, warna hangat cokelat-krem, gaya minimalis.',
                writing: 'Email sopan ke pelanggan tentang keterlambatan pengiriman 2 hari karena cuaca, sertakan permintaan maaf dan solusi.',
              };
              setInputs({ ...inputs, brief: examples[tool.studio] ?? examples.creator });
            }}>✨ Isi contoh, tinggal ubah</button>
          </div>
          {tool.inputs.map((input) => (
            <label key={input.name} className="field">
              <span>{input.label}{input.required ? ' *' : ''}</span>
              {input.type === 'textarea' ? (
                <textarea rows={input.name === 'brief' ? 6 : 3} required={input.required}
                  placeholder={input.placeholder} value={inputs[input.name] ?? ''}
                  onChange={(e) => setInputs({ ...inputs, [input.name]: e.target.value })} />
              ) : input.type === 'select' ? (
                <select value={inputs[input.name] ?? ''}
                        onChange={(e) => setInputs({ ...inputs, [input.name]: e.target.value })}>
                  <option value="">— pilih —</option>
                  {input.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : (
                <input placeholder={input.placeholder} value={inputs[input.name] ?? ''}
                       onChange={(e) => setInputs({ ...inputs, [input.name]: e.target.value })} />
              )}
            </label>
          ))}
          <div className="actions">
            <button className="btn primary" disabled={busy} type="submit">
              {busy ? t('making') : t('makeResult')}</button>
            <button className="btn" disabled={busy} type="button" onClick={() => run(true)}>
              Buat + Simpan ke Proyek</button>
            <button className="btn ghost" type="button" onClick={preview}>Lihat Prompt (untuk pengguna lanjut)</button>
          </div>
          <p className="muted small">Tool ini punya instruksi khusus sendiri
            yang bisa kamu lihat dan ubah di menu Instruksi Tool.</p>
        </form>

        <div className="panel output-panel">
          <div className="output-head">
            <h3>Hasil</h3>
            {result && (
              <div className="actions">
                <button className="btn small" onClick={() => {
                  navigator.clipboard.writeText(result.output); setNotice('Hasil disalin.');
                }}>Salin</button>
                <button className="btn small"
                        onClick={() => downloadText(`${tool.id}.md`, result.output)}>Unduh .md</button>
                <button className="btn small"
                        onClick={() => downloadText(`${tool.id}.txt`, result.output, 'text/plain')}>
                  Unduh .txt</button>
                {SCRIPT_TOOL_IDS.has(tool.id) && (
                  <button className="btn small primary" onClick={() => {
                    const extracted = extractScriptForShortVideo(result.output);
                    go({ kind: 'shortvideo', script: extracted.script,
                         title: extracted.title, fromTool: tool.name });
                  }}>Kirim ke Video Pendek</button>)}
              </div>)}
          </div>
          {notice && <div className="banner ok">{notice}</div>}
          {error && <div className="banner warn">{error}</div>}
          {result ? (
            <>
              <p className="muted small">{result.provider === 'local-rule-based'
                ? 'Dibuat di perangkatmu dengan aturan tetap (bukan AI)'
                : result.provider === 'media-lab'
                  ? 'Petunjuk olah file di Media Lab (bukan hasil karangan)'
                  : `Dibuat model AI lokal${result.model && result.model !== '-' ? ` (${result.model})` : ''}`}</p>
              <Markdown text={result.output} />
            </>
          ) : !error && <div className="empty">Hasilmu akan muncul di sini.
            Isi kolom di sebelah kiri, lalu klik "Buat Hasilnya".
            Hasil bisa disalin, diunduh, atau disimpan sebagai proyek.</div>}
          {promptPreview && !result && SCRIPT_TOOL_IDS.has(tool.id) && (
            <p className="muted small">Ini baru prompt panduannya, belum
              naskah jadi — jadi belum ada yang dikirim ke Video Pendek.
              Tombol “Kirim ke Video Pendek” muncul setelah naskah nyata
              dibuat dengan model AI lokalmu.</p>)}
          {promptPreview && (
            <details open={!result}>
              <summary>Prompt yang dirender untuk model</summary>
              <pre className="prompt-box">{promptPreview}</pre>
              <button className="btn small" onClick={() => {
                navigator.clipboard.writeText(promptPreview); setNotice('Prompt disalin.');
              }}>Salin prompt</button>
            </details>)}
        </div>
      </div>
    </section>
  );
}

function SkillsPage({ go }: { go: Go }) {
  const [skills, setSkills] = useState<SkillSummary[]>([]);
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<{ instructions: string } & SkillSummary | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  type SkillVersion = { id: string; instructions: string; created_at: string };
  const [versions, setVersions] = useState<SkillVersion[]>([]);
  const loadVersions = async (id: string) => {
    const data = await api<{ versions: SkillVersion[] }>(`/api/skills/${id}/versions`)
      .catch(() => ({ versions: [] }));
    setVersions(data.versions);
  };
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<{ skills: SkillSummary[] }>('/api/skills')
      .then((d) => setSkills(d.skills))
      .catch(() => setError('Mesin aplikasi belum menyala — daftar instruksi tool tidak bisa dimuat. Nyalakan lewat file mulai di folder proyek.'));
  }, []);
  useEffect(load, [load]);

  const toggle = async (id: string) => {
    await api(`/api/skills/${id}/toggle`, { method: 'POST' }).catch(() => {});
    load();
  };
  const showDetail = async (id: string) => {
    const data = await api<{ instructions: string } & SkillSummary>(`/api/skills/${id}`);
    setDetail(data); setDraft(data.instructions); setEditing(false); setNotice('');
    loadVersions(id);
  };
  const saveInstructions = async () => {
    if (!detail) return;
    try {
      const result = await api<{ valid: boolean }>(
        `/api/skills/${detail.id}/instructions`,
        { method: 'PUT', body: JSON.stringify({ instructions: draft }) });
      setDetail({ ...detail, instructions: draft });
      setEditing(false);
      loadVersions(detail.id);
      setNotice(result.valid ? 'Instruksi skill tersimpan & valid.'
                             : 'Tersimpan, tetapi skill kini tidak valid — periksa manifest.');
      load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menyimpan.'); }
  };
  const exportAll = async () => {
    const data = await api('/api/skills/export');
    downloadText('ace-skills.json', JSON.stringify(data, null, 2), 'application/json');
  };
  const importFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      const items = parsed.skills ?? [parsed];
      let ok = 0;
      for (const item of items) {
        try {
          await api('/api/skills/import', { method: 'POST', body: JSON.stringify(item) });
          ok += 1;
        } catch { /* skill duplikat/tidak valid dilewati, dilaporkan di bawah */ }
      }
      setError(ok ? '' : 'Tidak ada skill baru yang terimpor (mungkin sudah ada atau tidak valid).');
      load();
    } catch { setError('File impor bukan JSON yang valid.'); }
  };

  const filtered = skills.filter((s) =>
    `${s.name} ${s.description} ${s.id}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <section>
      <h1 className="page-title">{t('instructions')}</h1>
      <p className="muted">Marketplace lokal: {skills.length} skill deklaratif (manifest YAML +
        instruksi Markdown, tanpa kode yang bisa dieksekusi). Impor/ekspor untuk berbagi dengan komunitas.</p>
      {error && <div className="banner warn">{error}</div>}
      <div className="actions wrap">
        <input className="grow" placeholder="Cari skill…" value={query}
               onChange={(e) => setQuery(e.target.value)} />
        <button className="btn" onClick={exportAll}>Ekspor Semua Skill (.json)</button>
        <label className="btn file-btn">Impor Skill
          <input type="file" accept=".json" hidden
                 onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
        </label>
      </div>
      {detail && (
        <div className="panel">
          <div className="output-head">
            <h3>{detail.name} <span className="muted">v{detail.version}</span></h3>
            <div className="actions">
              <button className="btn small" onClick={() => go({ kind: 'tool', id: detail.tool_id })}>
                Buka Tool</button>
              <button className="btn small ghost" onClick={() => setDetail(null)}>Tutup</button>
            </div>
          </div>
          <p className="muted">Izin: {detail.permissions.join(', ') || '—'} · Mode: {detail.execution_mode}</p>
          {notice && <div className="banner ok">{notice}</div>}
          {editing ? (
            <>
              <label className="field"><span>Instruksi skill (Markdown) — manifest & izin tidak berubah</span>
                <textarea rows={18} value={draft} onChange={(e) => setDraft(e.target.value)} /></label>
              <div className="actions">
                <button className="btn primary" onClick={saveInstructions}>Simpan Instruksi</button>
                <button className="btn ghost" onClick={() => { setDraft(detail.instructions); setEditing(false); }}>
                  Batal</button>
              </div>
            </>
          ) : (
            <>
              <pre className="prompt-box">{detail.instructions}</pre>
              <button className="btn" onClick={() => setEditing(true)}>Edit Instruksi Skill</button>
              {versions.length > 0 && (
                <>
                  <h4>Riwayat versi instruksi</h4>
                  <div className="list">
                    {versions.map((v) => (
                      <div key={v.id} className="list-row">
                        <div className="grow muted small">
                          {new Date(v.created_at).toLocaleString('id-ID')} ·{' '}
                          {v.instructions.slice(0, 80)}…</div>
                        <button className="btn small" onClick={async () => {
                          await api(`/api/skills/${detail.id}/versions/${v.id}/restore`,
                                    { method: 'POST' });
                          showDetail(detail.id);
                          setNotice('Versi lama dipulihkan (versi sebelumnya tetap terarsip).');
                        }}>Pulihkan</button>
                      </div>))}
                  </div>
                </>)}
            </>
          )}
        </div>)}
      <div className="list">
        {filtered.map((s) => (
          <div key={s.id} className="list-row">
            <div className="grow">
              <strong>{s.name}</strong>
              <div className="muted small">{s.id} · v{s.version} · {s.studio}
                {!s.valid && <span className="danger"> · TIDAK VALID: {s.errors.join('; ')}</span>}</div>
              <div className="muted small">{s.description}</div>
            </div>
            <button className="btn small" onClick={() => showDetail(s.id)}>Instruksi</button>
            <button className={`btn small ${s.enabled ? '' : 'ghost'}`} onClick={() => toggle(s.id)}>
              {s.enabled ? 'Aktif' : 'Nonaktif'}</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function AgentsPage({ go }: { go: Go }) {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [skills, setSkills] = useState<SkillSummary[]>([]);
  const [name, setName] = useState('');
  const [steps, setSteps] = useState<string[]>([]);
  const [pick, setPick] = useState('');
  const [brief, setBrief] = useState('');
  const [wfMode, setWfMode] = useState('sequential');
  const [results, setResults] = useState<{ step: number; skill_id: string; status: string;
    output?: string; error?: unknown }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  type Template = { id: string; name: string; description: string; steps: string[] };
  const [templates, setTemplates] = useState<Template[]>([]);
  useEffect(() => {
    api<{ templates: Template[] }>('/api/workflows/templates')
      .then((d) => setTemplates(d.templates)).catch(() => {});
  }, []);

  type Schedule = { id: string; workflow_id: string; interval_minutes: number;
    enabled: boolean; next_run_at: string; last_status: string };
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const load = useCallback(() => {
    api<{ workflows: Workflow[] }>('/api/workflows').then((d) => setWorkflows(d.workflows)).catch(() => {});
    api<{ skills: SkillSummary[] }>('/api/skills').then((d) => setSkills(d.skills)).catch(() => {});
    api<{ schedules: Schedule[] }>('/api/schedules').then((d) => setSchedules(d.schedules)).catch(() => {});
  }, []);
  useEffect(load, [load]);

  const save = async () => {
    setError('');
    try {
      await api('/api/workflows', { method: 'POST', body: JSON.stringify({
        name: name || 'Workflow tanpa nama', steps: steps.map((skill_id) => ({ skill_id })) }) });
      setName(''); setSteps([]); load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menyimpan workflow.'); }
  };
  type Manual = { workflow: Workflow; index: number; brief: string; output: string };
  const [manual, setManual] = useState<Manual | null>(null);
  const runManualStep = async (workflow: Workflow, index: number, stepBrief: string) => {
    setBusy(true); setError('');
    try {
      const skillId = workflow.steps[index].skill_id;
      const data = await api<{ output: string }>(`/api/skills/${skillId}/execute`, {
        method: 'POST',
        body: JSON.stringify({ inputs: { brief: stepBrief, language: 'Bahasa Indonesia' } }) });
      setManual({ workflow, index, brief: stepBrief, output: data.output });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Langkah gagal.');
      setManual(null);
    } finally { setBusy(false); }
  };
  const approveManual = async () => {
    if (!manual) return;
    setResults((prev) => [...prev, {
      step: manual.index + 1,
      skill_id: manual.workflow.steps[manual.index].skill_id,
      status: 'completed', output: manual.output }]);
    const next = manual.index + 1;
    if (next >= manual.workflow.steps.length) { setManual(null); return; }
    await runManualStep(manual.workflow, next, manual.output.slice(0, 8000));
  };
  const run = async (id: string) => {
    if (wfMode === 'manual') {
      const workflow = workflows.find((w) => w.id === id);
      if (workflow) { setResults([]); await runManualStep(workflow, 0, brief); }
      return;
    }
    setBusy(true); setResults([]); setError('');
    try {
      const data = await api<{ results: typeof results }>(`/api/workflows/${id}/run`, {
        method: 'POST', body: JSON.stringify({ inputs: { brief, language: 'Bahasa Indonesia' }, mode: wfMode, retries: 1 }) });
      setResults(data.results);
    } catch (e) { setError(e instanceof Error ? e.message : 'Workflow gagal.'); }
    finally { setBusy(false); }
  };
  const move = (index: number, dir: number) => {
    const next = [...steps];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSteps(next);
  };

  return (
    <section>
      <h1 className="page-title">{t('workflow')}</h1>
      <p className="muted">Satu klik, banyak pekerjaan selesai berurutan. Rangkai
        beberapa tool jadi satu alur otomatis — hasil langkah pertama jadi
        bahan langkah berikutnya. Contoh: Ide Konten → Hook → Caption →
        Hashtag. Mulai dari contoh siap pakai di bawah, atau buat sendiri.</p>
      {error && <div className="banner warn">{error}</div>}
      <div className="workspace">
        <div className="panel">
          <h3 id="ace-workflow-templates">Cara tercepat: contoh alur &amp; runbook tim siap pakai</h3>
          <div className="list">
            {templates.map((tpl) => (
              <div key={tpl.id} className="list-row">
                <div className="grow"><strong>{tpl.name}</strong>
                  <div className="muted small">{tpl.description} ({tpl.steps.length} langkah)</div></div>
                <button className="btn small" onClick={() => {
                  setName(tpl.name); setSteps(tpl.steps);
                }}>Pakai</button>
              </div>))}
          </div>
          <h3>Atau buat alurmu sendiri</h3>
          <label className="field"><span>Nama workflow</span>
            <input value={name} onChange={(e) => setName(e.target.value)}
                   placeholder="Mis. Pipeline konten TikTok" /></label>
          <label className="field"><span>Tambah langkah (pilih tool)</span>
            <div className="actions">
              <select className="grow" value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">— pilih tool —</option>
                {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button className="btn" disabled={!pick}
                      onClick={() => { setSteps([...steps, pick]); setPick(''); }}>Tambah</button>
            </div></label>
          <ol className="steps">
            {steps.map((skillId, i) => (
              <li key={i}>
                <span className="grow">{skills.find((s) => s.id === skillId)?.name ?? skillId}</span>
                <button className="btn small ghost" onClick={() => move(i, -1)}>↑</button>
                <button className="btn small ghost" onClick={() => move(i, 1)}>↓</button>
                <button className="btn small ghost"
                        onClick={() => setSteps(steps.filter((_, j) => j !== i))}>Hapus</button>
              </li>))}
          </ol>
          {steps.length === 0 && <div className="empty">Belum ada langkah. Pilih tool di atas lalu klik Tambah — urutan dari atas ke bawah adalah urutan pengerjaannya.</div>}
          <button className="btn primary" disabled={steps.length === 0} onClick={save}>
            Simpan Alur Ini</button>
        </div>

        <div className="panel">
          <h3>Jalankan alur</h3>
          <label className="field"><span>Cara menjalankan</span>
            <select value={wfMode} onChange={(e) => setWfMode(e.target.value)}>
              <option value="sequential">Berurutan — output langkah jadi brief berikutnya</option>
              <option value="parallel">Paralel — semua agent dari brief yang sama</option>
              <option value="manual">Manual — setujui/edit output tiap langkah</option>
            </select></label>
          <label className="field"><span>Ceritakan kebutuhanmu (bahan langkah pertama)</span>
            <textarea rows={4} value={brief} onChange={(e) => setBrief(e.target.value)}
              placeholder="Mis. ide konten tentang kopi rumahan untuk pemula" /></label>
          <div className="list">
            {workflows.map((w) => (
              <div key={w.id} className="list-row">
                <div className="grow"><strong>{w.name}</strong>
                  <div className="muted small">{w.steps.length} langkah: {w.steps
                    .map((s) => skills.find((k) => k.id === s.skill_id)?.name ?? s.skill_id)
                    .join(' → ')}</div></div>
                <button className="btn small primary" disabled={busy || !brief.trim()}
                        onClick={() => run(w.id)}>{busy ? 'Berjalan…' : 'Jalankan'}</button>
                <button className="btn small" onClick={async () => {
                  const mins = Number(prompt('Jalankan otomatis tiap berapa menit? (min 5)', '1440'));
                  if (!mins || mins < 5) return;
                  await api('/api/schedules', { method: 'POST', body: JSON.stringify({
                    workflow_id: w.id, interval_minutes: mins,
                    inputs: { brief, language: 'Bahasa Indonesia' } }) });
                  load();
                }}>Jadwalkan</button>
                <button className="btn small ghost" onClick={async () => {
                  await api(`/api/workflows/${w.id}`, { method: 'DELETE' }); load();
                }}>Hapus</button>
              </div>))}
            {workflows.length === 0 && (
              <div className="empty">
                <p>Belum ada alur otomatis tersimpan. Susun langkahmu di
                  pembuat alur di atas, atau mulai dari contoh siap pakai.</p>
                <button className="btn small" onClick={() =>
                  document.getElementById('ace-workflow-templates')?.scrollIntoView({ behavior: 'smooth' })}>
                  Lihat contoh alur siap pakai</button>
              </div>)}
          </div>
          <h3>Antrean terjadwal</h3>
          <div className="list">
            {schedules.map((s) => (
              <div key={s.id} className="list-row">
                <div className="grow">
                  <strong>{workflows.find((w) => w.id === s.workflow_id)?.name ?? s.workflow_id}</strong>
                  <div className="muted small">tiap {s.interval_minutes} menit · berikutnya{' '}
                    {new Date(s.next_run_at).toLocaleString('id-ID')}
                    {s.last_status ? ` · terakhir: ${s.last_status}` : ''}</div>
                </div>
                <button className="btn small" onClick={async () => {
                  await api(`/api/schedules/${s.id}/toggle`, { method: 'POST' }); load();
                }}>{s.enabled ? 'Jeda' : 'Aktifkan'}</button>
                <button className="btn small ghost" onClick={async () => {
                  await api(`/api/schedules/${s.id}`, { method: 'DELETE' }); load();
                }}>Hapus</button>
              </div>))}
            {schedules.length === 0 && (
              <div className="empty">Belum ada jadwal. Setelah alur otomatis
                tersimpan, klik tombol "Jadwalkan" pada alur itu supaya
                berjalan sendiri secara berkala.</div>)}
          </div>
        </div>
      </div>
      {manual && (
        <div className="panel">
          <h3>Persetujuan langkah {manual.index + 1}/{manual.workflow.steps.length}:{' '}
            {skills.find((s) => s.id === manual.workflow.steps[manual.index].skill_id)?.name
              ?? manual.workflow.steps[manual.index].skill_id}</h3>
          <p className="muted">Periksa dan edit hasil ini. Versi yang Anda setujui
            menjadi brief langkah berikutnya.</p>
          <label className="field"><span>Output langkah (bisa diedit)</span>
            <textarea rows={12} value={manual.output}
                      onChange={(e) => setManual({ ...manual, output: e.target.value })} /></label>
          <div className="actions wrap">
            <button className="btn primary" disabled={busy} onClick={approveManual}>
              {manual.index + 1 >= manual.workflow.steps.length
                ? 'Setujui & Selesai' : 'Setujui & Lanjut'}</button>
            <button className="btn" disabled={busy}
                    onClick={() => runManualStep(manual.workflow, manual.index, manual.brief)}>
              Ulangi Langkah</button>
            <button className="btn ghost" disabled={busy} onClick={() => setManual(null)}>
              Berhenti</button>
          </div>
        </div>)}
      {results.map((r) => (
        <div key={r.step} className="panel">
          <h3>Langkah {r.step}: {skills.find((s) => s.id === r.skill_id)?.name ?? r.skill_id}
            <span className={`mode-badge ${r.status === 'completed' ? 'local' : 'media'}`}>
              {r.status === 'completed' ? 'selesai' : 'gagal'}</span></h3>
          {r.output ? <Markdown text={r.output} />
            : <p className="muted">{typeof r.error === 'object' && r.error !== null &&
                'detail' in (r.error as Record<string, unknown>)
                ? String((r.error as Record<string, unknown>).detail) : 'Langkah gagal.'}</p>}
        </div>))}
    </section>
  );
}

function ProjectsPage({ go }: { go: Go }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [query, setQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  type ProjectTemplate = { id: string; title: string; studio: string;
    tags: string[]; content: string };
  const [templates, setTemplates] = useState<ProjectTemplate[]>([]);
  useEffect(() => {
    api<{ templates: ProjectTemplate[] }>('/api/projects/templates/list')
      .then((d) => setTemplates(d.templates)).catch(() => {});
  }, []);
  const useTemplate = async (tpl: ProjectTemplate) => {
    await api('/api/projects', { method: 'POST', body: JSON.stringify({
      title: tpl.title, studio: tpl.studio, tool_id: 'template',
      content: tpl.content, tags: tpl.tags }) });
    setNotice(`Proyek dari template "${tpl.title}" dibuat.`); load();
  };
  const [selected, setSelected] = useState<Project | null>(null);
  const [notice, setNotice] = useState('');
  const load = useCallback(() => {
    api<{ projects: Project[] }>('/api/projects').then((d) => setProjects(d.projects)).catch(() => {});
  }, []);
  useEffect(load, [load]);

  const [dirty, setDirty] = useState(false);
  const save = useCallback(async () => {
    if (!selected) return;
    await api(`/api/projects/${selected.id}`, { method: 'PUT', body: JSON.stringify(selected) });
    setDirty(false);
    setNotice(`Tersimpan otomatis ${new Date().toLocaleTimeString('id-ID')}.`); load();
  }, [selected, load]);
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => { save().catch(() => {}); }, 1500);
    return () => clearTimeout(timer);
  }, [dirty, save]);
  const edit = (patch: Partial<Project>) => {
    if (selected) { setSelected({ ...selected, ...patch }); setDirty(true); }
  };
  return (
    <section>
      <h1 className="page-title">{t('projects')}</h1>
      <p className="muted">Semua hasil kerjamu tersimpan aman di perangkat ini — tidak ada yang dikirim ke internet. Klik Buka untuk mengedit, perubahan tersimpan otomatis.</p>
      {notice && <div className="banner ok">{notice}</div>}
      <div className="actions wrap" style={{ marginBottom: 12 }}>
        <span className="muted">Mulai proyek baru dari contoh:</span>
        {templates.map((tpl) => (
          <button key={tpl.id} className="btn small" onClick={() => useTemplate(tpl)}>
            {tpl.title}</button>))}
      </div>
      {tagFilter && (
        <div className="banner info">Filter tag: #{tagFilter}{' '}
          <button className="link-btn inline" onClick={() => setTagFilter('')}>hapus filter</button></div>)}
      <input className="grow" placeholder="Cari proyek (judul/isi/studio/tag)…" value={query}
             onChange={(e) => setQuery(e.target.value)} style={{ marginBottom: 12, width: '100%' }} />
      <div className="workspace">
        <div className="list">
          {projects.filter((p) => `${p.title} ${p.content} ${p.studio} ${(p.tags ?? []).join(' ')}`
            .toLowerCase().includes(query.toLowerCase())
            && (!tagFilter || (p.tags ?? []).includes(tagFilter))).map((p) => (
            <div key={p.id} className="list-row">
              <div className="grow"><strong>{p.title}</strong>
                <div className="muted small">{p.studio} · {new Date(p.updated_at).toLocaleString('id-ID')}
                  {(p.tags ?? []).map((tag) => (
                    <button key={tag} className="link-btn inline" style={{ marginLeft: 6 }}
                            onClick={() => setTagFilter(tag)}>#{tag}</button>))}</div></div>
              <button className="btn small" onClick={() => setSelected(p)}>Buka</button>
              <button className="btn small ghost" onClick={async () => {
                await api(`/api/projects/${p.id}`, { method: 'DELETE' });
                if (selected?.id === p.id) setSelected(null); load();
              }}>Hapus</button>
            </div>))}
          {projects.length === 0 && (
            <div className="empty">
              <p>Belum ada proyek tersimpan. Cara termudah: buka tool,
                buat hasilnya, lalu pilih "Buat + Simpan ke Proyek".
                Atau mulai dari contoh proyek di atas.</p>
              <button className="btn small" onClick={() => go({ kind: 'explore' })}>
                Jelajahi tools</button>
            </div>)}
        </div>
        <div className="panel">
          {selected ? (
            <>
              <label className="field"><span>Judul</span>
                <input value={selected.title}
                       onChange={(e) => edit({ title: e.target.value })} /></label>
              <label className="field"><span>Tag (pisahkan koma, mis. tiktok, kopi, klien-a)</span>
                <input value={(selected.tags ?? []).join(', ')}
                       onChange={(e) => edit({ tags: e.target.value.split(',')
                         .map((s) => s.trim()).filter(Boolean) })} /></label>
              <label className="field"><span>Isi (Markdown)</span>
                <textarea rows={16} value={selected.content}
                          onChange={(e) => edit({ content: e.target.value })} /></label>
              <div className="actions wrap">
                <button className="btn primary" onClick={save}>{dirty ? "Simpan sekarang" : "Tersimpan ✓"}</button>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=md`)}>Ekspor .md</a>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=txt`)}>Ekspor .txt</a>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=json`)}>Ekspor .json</a>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=docx`)}>Ekspor .docx</a>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=pdf`)}>Ekspor .pdf</a>
              </div>
              <h3>Pratinjau</h3>
              <Markdown text={selected.content} />
            </>
          ) : <div className="empty">Pilih proyek di sebelah kiri untuk
                mengedit dan mengekspornya. Belum punya proyek? Mulai dari
                contoh di atas, atau buat hasil dari tool lalu simpan.</div>}
        </div>
      </div>
    </section>
  );
}

function HistoryPage({ go }: { go: Go }) {
  const [items, setItems] = useState<Execution[]>([]);
  const [query, setQuery] = useState('');
  const load = useCallback(() => {
    api<{ executions: Execution[] }>('/api/executions').then((d) => setItems(d.executions)).catch(() => {});
  }, []);
  useEffect(load, [load]);
  const visible = items.filter((item) => `${item.tool_id} ${item.output ?? ''}`
    .toLowerCase().includes(query.toLowerCase()));
  return (
    <section>
      <h1 className="page-title">{t('history')}</h1>
      <p className="muted">Riwayat eksekusi skill di perangkat ini.</p>
      <input placeholder="Cari riwayat (tool/output)…" value={query}
             onChange={(e) => setQuery(e.target.value)}
             style={{ marginBottom: 12, width: '100%' }} />
      <div className="list">
        {visible.map((item) => (
          <div key={item.id} className="list-row">
            <div className="grow">
              <strong>{toolOf(item.tool_id)?.name ?? item.skill_id}</strong>
              <div className="muted small">{new Date(item.created_at).toLocaleString('id-ID')} ·
                {' '}{item.status} · {item.provider}{item.model && item.model !== '-' ? ` / ${item.model}` : ''}</div>
              <div className="muted small clamp">{item.output.slice(0, 180)}</div>
            </div>
            {item.tool_id && <button className="btn small"
              onClick={() => go({ kind: 'tool', id: item.tool_id })}>Buka Tool</button>}
            <button className="btn small ghost" onClick={async () => {
              await api(`/api/executions/${item.id}`, { method: 'DELETE' }); load();
            }}>Hapus</button>
          </div>))}
        {items.length === 0 && (
          <div className="empty">
            <p>Belum ada riwayat. Setiap tool yang kamu jalankan akan
              tercatat di sini, jadi mudah dibuka lagi.</p>
            <button className="btn small" onClick={() => go({ kind: 'explore' })}>
              Coba tool pertamamu</button>
          </div>)}
        {items.length > 0 && visible.length === 0 && (
          <div className="empty">
            <p>Tidak ada riwayat yang cocok dengan pencarianmu.
              Coba kata yang lebih umum.</p>
            <button className="btn small" onClick={() => setQuery('')}>
              Hapus pencarian</button>
          </div>)}
      </div>
    </section>
  );
}

interface ModelInfo {
  ollama: { available: boolean; url: string; models: string[] };
  external: { available: boolean; models: string[]; note: string };
  ram_gb: number | null;
  recommendations: { min_ram_gb: number; class: string; examples: string[];
    note: string; fits_this_device: boolean }[];
  install_hint: string;
}

function ModelsPage() {
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [error, setError] = useState('');
  const [bench, setBench] = useState('');
  const [benchBusy, setBenchBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const runBenchmark = async () => {
    setBenchBusy(true); setBench('');
    try {
      const d = await api<{ model: string; elapsed_seconds: number; words: number;
        words_per_second: number; sample: string }>('/api/models/benchmark', {
        method: 'POST', body: JSON.stringify({ inputs: {} }) });
      setBench(`Model ${d.model}: ${d.words} kata dalam ${d.elapsed_seconds} detik ` +
        `(±${d.words_per_second} kata/detik)\n\n${d.sample}`);
    } catch (e) {
      setBench(e instanceof Error ? e.message : 'Tes kecepatan gagal. Coba lagi sebentar lagi.');
    } finally { setBenchBusy(false); }
  };
  useEffect(() => {
    api<ModelInfo>('/api/models').then(setInfo)
      .catch(() => setError('Mesin aplikasi belum menyala, jadi status otak AI belum bisa diperiksa. Nyalakan lewat file mulai di folder proyek, lalu muat ulang halaman ini.'));
  }, []);
  const copyCommand = async (command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(command);
    } catch { setCopied(''); }
  };
  const plainTier: Record<number, string> = {
    4: 'Ringan — untuk perangkat sederhana',
    8: 'Seimbang — pilihan terbaik untuk kebanyakan orang',
    16: 'Lebih pintar — untuk tulisan panjang',
    32: 'Sangat pintar — butuh perangkat kuat',
  };
  const fitting = info?.recommendations.filter((r) => r.fits_this_device) ?? [];
  const best = fitting.length > 0 ? fitting[fitting.length - 1] : null;
  const ready = Boolean(info?.ollama.available && info.ollama.models.length > 0);
  return (
    <section>
      <h1 className="page-title">{t('models')}</h1>
      <p className="muted">Model AI adalah &ldquo;otak&rdquo; yang menulis teks untuk tool seperti
        pembuat script, caption, dan artikel. Otak ini berjalan <strong>di perangkatmu sendiri</strong> lewat
        aplikasi gratis bernama Ollama — tanpa biaya, tanpa kirim data ke internet.</p>
      <p className="muted small">Belum punya model? Tidak apa-apa. Media Lab dan tool lokal tetap bisa
        dipakai, dan tool teks akan menampilkan prompt siap pakai beserta panduannya — tidak pernah
        hasil karangan.</p>
      {error && <div className="banner warn">{error}</div>}
      {info && (
        <>
          <div className="panel">
            <h3>{ready
              ? <>Siap dipakai <span className="mode-badge local">model terdeteksi</span></>
              : <>Belum siap <span className="mode-badge media">model belum terdeteksi</span></>}</h3>
            <p className="muted">
              {ready
                ? 'Tool teks sudah bisa membuat hasil langsung di perangkatmu.'
                : 'Ikuti 3 langkah di bawah ini sekali saja. Setelah itu model terdeteksi otomatis.'}
              {info.ram_gb ? ` RAM perangkatmu terdeteksi ${info.ram_gb} GB — rekomendasi di bawah sudah disesuaikan.` : ''}
            </p>
            {info.ollama.models.length > 0 && (
              <p>Model yang sudah terpasang: {info.ollama.models.map((m) => <code key={m}>{m} </code>)}</p>)}
            {!ready && (
              <ol>
                <li><strong>Pasang Ollama</strong> dari <a href="https://ollama.com" target="_blank" rel="noreferrer">ollama.com</a> (gratis, untuk Windows/macOS/Linux), lalu buka aplikasinya.</li>
                <li><strong>Unduh satu model</strong> yang cocok untuk perangkatmu — salin perintah pada rekomendasi di bawah, tempel di Terminal (macOS/Linux) atau Command Prompt (Windows), lalu tekan Enter. Unduhannya beberapa GB, jadi pakai Wi-Fi bila bisa.</li>
                <li><strong>Muat ulang halaman ini</strong> — status di atas akan berubah jadi &ldquo;Siap dipakai&rdquo;.</li>
              </ol>)}
            {best && !ready && (
              <div>
                <p><strong>Rekomendasi untuk perangkatmu:</strong> {plainTier[best.min_ram_gb] ?? best.class}.
                  {' '}Untuk Bahasa Indonesia, model keluarga Qwen dan Llama ukuran ini biasanya paling luwes.</p>
                <p><code>ollama pull {best.examples[0]}</code>{' '}
                  <button className="btn small ghost" onClick={() => copyCommand(`ollama pull ${best.examples[0]}`)}>
                    {copied === `ollama pull ${best.examples[0]}` ? 'Tersalin ✓' : 'Salin perintah'}</button></p>
              </div>)}
            <div className="actions">
              <button className="btn" disabled={benchBusy || !ready}
                      onClick={runBenchmark}>
                {benchBusy ? 'Sedang menguji…' : 'Tes Kecepatan (opsional)'}</button>
            </div>
            <p className="muted small">Tes kecepatan hanya untuk melihat berapa kata per detik yang bisa
              ditulis modelmu. Tidak wajib, dan tidak mengubah apa pun.</p>
            {bench && <pre className="prompt-box">{bench}</pre>}
            <details>
              <summary>Untuk pengguna lanjut</summary>
              <p className="muted small">Alamat Ollama: <code>{info.ollama.url}</code>. Provider eksternal
                (OpenAI-compatible) bersifat opsional dan tidak pernah menjadi syarat fungsi inti:
                {' '}{info.external.available ? `aktif (${info.external.models.join(', ')})` : 'nonaktif'}
                {' '}— {info.external.note} Atur via environment variable <code>ACE_EXTERNAL_BASE_URL</code>,
                <code> ACE_EXTERNAL_MODEL</code>, <code>ACE_EXTERNAL_API_KEY</code> di mesin aplikasi.</p>
            </details>
          </div>
          <h2 className="section-title">Pilih ukuran model sesuai RAM perangkatmu</h2>
          <p className="muted small">Makin besar model, makin pintar dan luwes bahasanya — tapi makin
            berat dan lambat. Pilih yang terbesar yang masih muat di RAM perangkatmu.</p>
          <div className="tool-grid">
            {info.recommendations.map((r) => (
              <div key={r.class} className="panel">
                <h3>{plainTier[r.min_ram_gb] ?? r.class}</h3>
                <p className="muted small">{r.class} · butuh RAM ±{r.min_ram_gb} GB
                  {r.fits_this_device
                    ? <span className="mode-badge local">muat di perangkat ini</span>
                    : info.ram_gb
                      ? <span className="mode-badge media">RAM perangkat ini belum cukup</span>
                      : null}</p>
                {r.examples.map((m) => (
                  <p key={m}><code>ollama pull {m}</code>{' '}
                    <button className="btn small ghost" onClick={() => copyCommand(`ollama pull ${m}`)}>
                      {copied === `ollama pull ${m}` ? 'Tersalin ✓' : 'Salin'}</button></p>))}
                <p className="muted small">{r.note}</p>
              </div>))}
          </div>
          <p className="muted small">Periksa lisensi tiap model sebelum penggunaan komersial —
            tidak semua model open-weight bebas untuk semua keperluan.</p>
        </>)}
    </section>
  );
}

function MediaPage() {
  const [file, setFile] = useState<File | null>(null);
  const [operation, setOperation] = useState('vertical-9-16');
  const [opSearch, setOpSearch] = useState('');
  const [probe, setProbe] = useState('');
  const [transcript, setTranscript] = useState('');
  type ClipSuggestion = { rank: number; start: number; end: number;
    duration: number; score: number; title: string; reasons: string[];
    transcript: string; srt: string };
  const [clips, setClips] = useState<ClipSuggestion[]>([]);
  const [language, setLanguage] = useState('id');
  const [whisper, setWhisper] = useState<{ installed: boolean; model: string } | null>(null);
  useEffect(() => {
    api<{ installed: boolean; model: string }>('/api/media/transcription-status')
      .then(setWhisper).catch(() => {});
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const operations: [string, string][] = [
    ['vertical-9-16', 'Video → vertikal 9:16 (1080×1920)'],
    ['square-1-1', 'Video → persegi 1:1 (1080×1080)'],
    ['landscape-16-9', 'Video → landscape 16:9 (1920×1080)'],
    ['extract-audio-mp3', 'Ekstrak audio → MP3'],
    ['audio-to-wav', 'Audio → WAV'],
    ['thumbnail-jpg', 'Ambil thumbnail frame pertama → JPG'],
    ['compress-video', 'Kompres video (H.264 CRF 28)'],
    ['silence-remove-audio', 'Hapus jeda hening audio → MP3'],
    ['normalize-loudness-mp3', 'Normalisasi volume audio ke -14 LUFS → MP3 (standar platform, bukan AI)'],
    ['normalize-loudness-video', 'Normalisasi volume video ke -14 LUFS → MP4 (standar platform, bukan AI)'],
    ['gif-from-video', 'Video → GIF animasi (10 detik pertama, 480px)'],
    ['contact-sheet-jpg', 'Contact sheet 12 frame → JPG (tinjauan visual cepat)'],
    ['speed-2x', 'Percepat video 2x (pitch audio tetap)'],
    ['speed-05x', 'Perlambat video 0.5x (pitch audio tetap)'],
    ['audio-fade-mp3', 'Fade in/out audio → MP3 (2s masuk, 3s keluar)'],
    ['rotate-90', 'Putar video 90° (perbaiki video HP miring)'],
    ['rotate-270', 'Putar video 270°'],
    ['mirror-video', 'Cerminkan video horizontal (flip selfie)'],
    ['waveform-png', 'Waveform audio → PNG (posting podcast/musik)'],
    ['spectrogram-png', 'Spektrogram audio → PNG'],
    ['denoise-audio-mp3', 'Kurangi noise audio → MP3 (FFT klasik, bukan AI)'],
    ['denoise-video', 'Kurangi noise audio video → MP4 (FFT klasik)'],
    ['voice-clarity-mp3', 'Jernihkan suara bicara → MP3 (EQ+kompresi+normalisasi)'],
    ['loop-3x', 'Ulangi klip 3× (loop pendek sosmed)'],
    ['boomerang', 'Boomerang maju-mundur (tanpa audio)'],
    ['grade-vivid', 'Color grade: vivid (warna menyala)'],
    ['grade-warm', 'Color grade: hangat (warm)'],
    ['grade-cool', 'Color grade: sejuk (cool)'],
    ['grade-bw', 'Color grade: hitam-putih sinematik'],
    ['grade-vintage', 'Color grade: vintage film'],
    ['strip-metadata', 'Hapus metadata video (privasi: GPS/perangkat)'],
    ['strip-metadata-audio', 'Hapus metadata audio → MP3'],
    ['image-strip-metadata', 'Hapus metadata/EXIF gambar → JPG'],
    ['image-resize-1080', 'Resize gambar 1080×1080 (feed persegi)'],
    ['image-resize-story', 'Resize gambar 1080×1920 (story/reels)'],
    ['image-resize-thumb', 'Resize gambar 1280×720 (thumbnail YouTube)'],
    ['video-sharpen', 'Pertajam video (filter klasik)'],
    ['video-blur', 'Blur video (sensor latar)'],
    ['video-reverse', 'Balik video + audio (reverse)'],
    ['pitch-up', 'Naikkan nada audio +3 semitone → MP3'],
    ['pitch-down', 'Turunkan nada audio −3 semitone → MP3'],
    ['audio-reverb', 'Tambah reverb vokal → MP3'],
    ['vocal-center-mp3', 'Ambil vokal tengah stereo → MP3 (klasik, bukan AI)'],
    ['instrumental-side-mp3', 'Kurangi vokal tengah → instrumental MP3 (klasik, bukan AI)'],
    ['image-convert-png', 'Gambar → PNG'],
    ['image-convert-jpg', 'Gambar → JPG'],
    ['image-compress', 'Kompres gambar → JPG kualitas 55'],
    ['image-upscale-2x', 'Perbesar gambar 2× (Lanczos, bukan AI)'],
    ['image-upscale-4x', 'Perbesar gambar 4× (Lanczos, bukan AI)'],
    ['image-grayscale', 'Gambar hitam-putih → JPG'],
    ['image-sepia', 'Gambar sepia vintage → JPG'],
    ['image-vivid', 'Gambar lebih hidup (warna+kontras+tajam) → JPG'],
    ['image-blur-bg-square', 'Gambar persegi latar blur (posting sosmed) → JPG'],
    ['image-flip-horizontal', 'Cerminkan gambar horizontal (flip selfie) → JPG'],
    ['image-flip-vertical', 'Balik gambar vertikal (atas-bawah) → JPG'],
    ['image-rotate-90', 'Putar gambar 90° searah jarum jam → JPG'],
  ];
  const opCategory = (value: string): string => {
    if (value.startsWith('image-')) return 'Gambar';
    if (value.startsWith('grade-') || value.startsWith('video-') ||
        ['vertical-9-16','square-1-1','landscape-16-9','compress-video',
         'gif-from-video','contact-sheet-jpg','speed-2x','speed-05x',
         'rotate-90','rotate-270','mirror-video','loop-3x','boomerang',
         'thumbnail-jpg','denoise-video','normalize-loudness-video',
         'strip-metadata'].includes(value)) return 'Video';
    return 'Audio';
  };
  const visibleOps = operations.filter(([value, label]) =>
    `${label} ${opLabel(value, label)}`.toLowerCase()
      .includes(opSearch.trim().toLowerCase()));
  const upload = async (path: string, extra?: Record<string, string>) => {
    if (!file) { setError('Pilih file terlebih dahulu.'); return null; }
    const form = new FormData();
    form.append('file', file);
    Object.entries(extra ?? {}).forEach(([k, v]) => form.append(k, v));
    const resp = await fetchPlain(apiUrl(path), { method: 'POST', body: form, headers: authHeaders() });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error(typeof data.detail === 'string' ? data.detail : 'Pemrosesan gagal.');
    }
    return resp;
  };
  const runProbe = async () => {
    setBusy(true); setError(''); setProbe('');
    try {
      const resp = await upload('/api/media/probe');
      if (resp) setProbe(JSON.stringify(await resp.json(), null, 2));
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runAnalyze = async () => {
    setBusy(true); setError(''); setProbe('');
    try {
      const resp = await upload('/api/media/analyze');
      if (resp) {
        const data = await resp.json();
        const silence = (data.silence_segments as { start: number; end: number }[])
          .map((s) => `${s.start}s–${s.end}s`).join(', ') || 'tidak ada';
        const scenes = (data.scene_changes as { time: number }[])
          .map((s) => `${s.time}s`).join(', ') || 'tidak ada';
        setProbe(`Durasi: ${data.probe.duration_seconds}s\nSegmen hening: ${silence}\nPergantian adegan: ${scenes}`);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runTranscribe = async (format: string) => {
    setBusy(true); setError(''); setTranscript('');
    try {
      const resp = await upload('/api/media/transcribe', { language, format });
      if (resp) {
        if (format === 'json') {
          const data = await resp.json();
          setTranscript(data.text || '(tidak ada ucapan terdeteksi)');
        } else {
          const text = await resp.text();
          setTranscript(text);
          downloadText(format === 'srt' ? 'subtitle.srt' : 'subtitle.vtt', text, 'text/plain');
        }
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runClipSuggestions = async () => {
    setBusy(true); setError(''); setClips([]);
    try {
      const resp = await upload('/api/media/clip-suggestions',
        { language, min_seconds: '15', max_seconds: '60', count: '5' });
      if (resp) setClips((await resp.json()).suggestions ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const downloadClip = async (clip: ClipSuggestion) => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/clip',
        { start: String(clip.start), end: String(clip.end), aspect: '9:16' });
      if (resp) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ace-clip-${clip.rank}.mp4`;
        a.click();
        URL.revokeObjectURL(url);
        downloadText(`ace-clip-${clip.rank}.srt`, clip.srt, 'text/plain');
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const [pdfText, setPdfText] = useState('');
  const [bpmResult, setBpmResult] = useState('');
  const [srtText, setSrtText] = useState('');
  const [ocrText, setOcrText] = useState('');
  const [speakerText, setSpeakerText] = useState('');
  const runSmartCrop = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/smart-crop');
      if (resp) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'ace-smart-crop-9x16.mp4'; a.click();
        URL.revokeObjectURL(url);
        if (resp.headers.get('X-Fallback-Center') === 'true') {
          setError('Tidak ada wajah terdeteksi — crop memakai tengah frame.');
        }
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runDiarize = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/diarize', { language });
      if (resp) {
        const d = await resp.json();
        setSpeakerText(d.segments.map((s: { speaker: string; start: number; text: string }) =>
          `[${s.start.toFixed(1)}s] ${s.speaker}: ${s.text}`).join('\n'));
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runOcr = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/ocr');
      if (resp) { const d = await resp.json(); setOcrText(d.text || '(tidak ada teks terdeteksi)'); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runBpm = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/bpm');
      if (resp) {
        const d = await resp.json();
        setBpmResult(`Tempo terdeteksi: ${d.bpm} BPM\nKandidat: ` +
          d.candidates.map((c: { bpm: number; confidence: number }) =>
            `${c.bpm} BPM (${Math.round(c.confidence * 100)}%)`).join(', ') +
          `\nMetode: ${d.method}`);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const [musicStyle, setMusicStyle] = useState('pop');
  const [musicKey, setMusicKey] = useState('C');
  const [musicBars, setMusicBars] = useState(8);
  const [musicSeed, setMusicSeed] = useState(42);
  const [musicUrl, setMusicUrl] = useState('');
  const runGenerateMusic = async () => {
    setBusy(true); setError('');
    try {
      const resp = await fetchPlain(apiUrl('/api/media/generate-music'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ style: musicStyle, key: musicKey,
                               bars: musicBars, seed: musicSeed }),
      });
      if (!resp.ok) {
        const d = await resp.json().catch(() => ({}));
        throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal membuat musik.');
      }
      const blob = await resp.blob();
      if (musicUrl) URL.revokeObjectURL(musicUrl);
      setMusicUrl(URL.createObjectURL(blob));
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const [secondFile, setSecondFile] = useState<File | null>(null);
  const [slideFiles, setSlideFiles] = useState<FileList | null>(null);
  const runReplaceAudio = async (mode: string) => {
    if (!file || !secondFile) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('file', file); form.append('audio', secondFile);
      form.append('mode', mode);
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/replace-audio'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal menambah musik latar.'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-music.mp4'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runSlideshow = async () => {
    if (!slideFiles || slideFiles.length < 2) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      Array.from(slideFiles).forEach((f) => form.append('files', f));
      form.append('seconds_each', '3');
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/slideshow'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal membuat slideshow (butuh 2-20 gambar).'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-slideshow.mp4'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runCollage = async () => {
    if (!slideFiles || slideFiles.length < 2) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      Array.from(slideFiles).slice(0, 9).forEach((f) => form.append('files', f));
      form.append('cols', slideFiles.length > 4 ? '3' : '2');
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/collage'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal membuat kolase (butuh 2-9 gambar).'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-kolase.jpg'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runPip = async () => {
    if (!file || !secondFile) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('file', file); form.append('overlay', secondFile);
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/pip'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal membuat PiP (kedua file harus video).'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-pip.mp4'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runFrames = async () => {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('file', file); form.append('fps', '1');
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/frames'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal ekstrak frame (file harus video).'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-frames.zip'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runSplit = async () => {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('file', file); form.append('seconds', '60');
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/split'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal memotong video (file harus video).'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-bagian-video.zip'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runMeme = async () => {
    if (!file) return;
    const top = window.prompt('Teks atas meme (boleh kosong):') ?? '';
    const bottom = window.prompt('Teks bawah meme (boleh kosong):') ?? '';
    if (!top && !bottom) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('file', file); form.append('top', top);
      form.append('bottom', bottom);
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/meme'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal membuat meme (file harus gambar).'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-meme.jpg'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runCompare = async () => {
    if (!file || !secondFile) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('file', file); form.append('second', secondFile);
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/compare'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal membuat perbandingan (kedua file harus gambar).'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-sebelum-sesudah.jpg'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runQuoteCard = async () => {
    const text = window.prompt('Teks kutipan:') ?? '';
    if (!text.trim()) return;
    const author = window.prompt('Penulis (boleh kosong):') ?? '';
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('text', text); form.append('author', author);
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/quote-card'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal membuat kartu kutipan.'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-quote-card.jpg'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runAudiogram = async () => {
    if (!file || !secondFile) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('file', file); form.append('image', secondFile);
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/audiogram'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal membuat audiogram (file utama harus audio, file kedua gambar).'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-audiogram.mp4'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runMerge = async () => {
    if (!file || !secondFile) return;
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('file', file); form.append('second', secondFile);
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/merge'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? d.detail : 'Gagal menggabungkan video.'); }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'ace-merged.mp4'; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const [trimStart, setTrimStart] = useState('0');
  const [trimEnd, setTrimEnd] = useState('10');
  const runTrim = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/trim',
        { start: trimStart, end: trimEnd });
      if (resp) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url; link.download = downloadName(resp, 'ace-trim.mp4'); link.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const [shiftSec, setShiftSec] = useState('0.5');
  const runShift = async () => {
    setBusy(true); setError('');
    try {
      const data = await api<{ srt: string; vtt: string }>('/api/subtitles/shift', {
        method: 'POST',
        body: JSON.stringify({ srt: srtText, shift_seconds: Number(shiftSec) }) });
      for (const [name, content] of [['ace-shifted.srt', data.srt],
                                     ['ace-shifted.vtt', data.vtt]] as const) {
        const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
        const link = document.createElement('a');
        link.href = url; link.download = name; link.click();
        URL.revokeObjectURL(url);
      }
      setSrtText(data.srt);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const [wmText, setWmText] = useState('');
  const [wmPos, setWmPos] = useState('bottom-right');
  const runWatermark = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/watermark',
        { text: wmText, position: wmPos });
      if (resp) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url; link.download = 'ace-watermarked.mp4'; link.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runBurn = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/burn-subtitles', { srt: srtText });
      if (resp) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'ace-captioned.mp4'; a.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runPdf = async () => {
    setBusy(true); setError(''); setPdfText('');
    try {
      const resp = await upload('/api/media/pdf-text', { summarize: 'true' });
      if (resp) {
        const data = await resp.json();
        setPdfText(data.has_embedded_text
          ? `${data.summary ?? ''}\n\n--- Teks (${data.page_count} halaman) ---\n${data.text}`
          : data.note);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runRemoveBg = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/remove-background');
      if (resp) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'ace-no-background.png'; a.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  const runConvert = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/convert', { operation });
      if (resp) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = downloadName(resp, `ace-${operation}`);
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal.'); }
    finally { setBusy(false); }
  };
  return (
    <section>
      <h1 className="page-title">{t('mediaLab')}</h1>
      <p className="muted">Ubah video, audio, dan gambar langsung di perangkat Anda —
        tanpa unggah ke internet, tanpa biaya. Caranya 3 langkah:
        <strong> 1)</strong> pilih file, <strong>2)</strong> pilih mau diapakan,
        <strong> 3)</strong> klik "Proses &amp; Unduh Hasil".</p>
      {error && <div className="banner warn">{error}</div>}
      <div className="panel">
        <label className="field"><span>File video / audio / gambar / PDF</span>
          <input type="file" accept="video/*,audio/*,image/*,application/pdf,.pdf"
                 onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
        <label className="field"><span>Cari kebutuhan (mis. "vertikal", "noise", "kompres")</span>
          <input type="search" value={opSearch} placeholder="Ketik kata kunci…"
                 onChange={(e) => setOpSearch(e.target.value)} /></label>
        <label className="field"><span>Mau diapakan file ini?</span>
          <select value={operation} onChange={(e) => setOperation(e.target.value)}>
            {['Video', 'Audio', 'Gambar'].map((cat) => {
              const items = visibleOps.filter(([v]) => opCategory(v) === cat);
              return items.length ? (
                <optgroup key={cat} label={cat}>
                  {items.map(([value, label]) =>
                    <option key={value} value={value}>{opLabel(value, label)}</option>)}
                </optgroup>) : null;
            })}
          </select></label>
        {visibleOps.length === 0 &&
          <p className="muted">Tidak ada operasi yang cocok. Coba kata lain,
            mis. "video", "audio", atau "gambar".</p>}
        <div className="actions">
          <button className="btn" disabled={busy || !file} onClick={runProbe}>Probe Media</button>
          <button className="btn" disabled={busy || !file} onClick={runAnalyze}>
            Analisis Hening & Adegan</button>
          <button className="btn primary" disabled={busy || !file} onClick={runConvert}>
            {busy ? 'Memproses…' : 'Proses & Unduh Hasil'}</button>
        </div>
        {probe && <pre className="prompt-box">{probe}</pre>}
      </div>
      <BatchQueue operation={operation}
                  operationLabel={opLabel(operation, operations.find(([v]) => v === operation)?.[1] ?? operation)} />
      <ReviewPanel file={file} />
      <div className="panel">
        <h3>Transkripsi & Subtitle Lokal (Whisper)</h3>
        <p className="muted">Speech-to-text sepenuhnya di perangkat Anda via faster-whisper.
          {whisper
            ? whisper.installed
              ? ` Model aktif: ${whisper.model} (terunduh sekali, lalu offline).`
              : ' Bagian transkripsi belum terpasang di mesin aplikasi. Untuk memasangnya, buka folder proyek lalu jalankan perintah: pip install -r requirements-media.txt (panduan lengkap ada di README).'
            : ''}</p>
        <label className="field"><span>Bahasa ucapan</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="">Deteksi otomatis (disarankan)</option>
            <option value="id">Bahasa Indonesia</option>
            <option value="en">English</option>
          </select></label>
        <div className="actions wrap">
          <button className="btn primary" disabled={busy || !file}
                  onClick={() => runTranscribe('json')}>
            {busy ? 'Mentranskripsi…' : 'Transkripsi'}</button>
          <button className="btn" disabled={busy || !file}
                  onClick={() => runTranscribe('srt')}>Unduh Subtitle .srt</button>
          <button className="btn" disabled={busy || !file}
                  onClick={() => runTranscribe('vtt')}>Unduh Subtitle .vtt</button>
        </div>
        {transcript && <pre className="prompt-box">{transcript}</pre>}
      </div>
      <div className="panel">
        <h3>Hapus Latar Gambar Lokal (U2Net)</h3>
        <p className="muted">Pilih file gambar di atas, lalu hapus latarnya menjadi PNG
          transparan — diproses di perangkat Anda (model U2Net terunduh sekali ±170 MB).</p>
        <button className="btn primary" disabled={busy || !file} onClick={runRemoveBg}>
          {busy ? 'Memproses…' : 'Hapus Latar & Unduh PNG'}</button>
      </div>
      <div className="panel">
        <h3>PDF Assistant Lokal</h3>
        <p className="muted">Pilih file PDF di atas untuk mengekstrak teks per halaman
          dan membuat ringkasan ekstraktif — semua lokal. PDF hasil scan tanpa teks
          tertanam akan dilaporkan apa adanya (OCR menyusul).</p>
        <button className="btn primary" disabled={busy || !file} onClick={runPdf}>
          {busy ? 'Memproses…' : 'Ekstrak Teks + Ringkas PDF'}</button>
        {pdfText && <pre className="prompt-box">{pdfText}</pre>}
      </div>
      <div className="panel">
        <h3>BPM Analyzer & Caption Burn-in</h3>
        <p className="muted">Deteksi tempo audio lokal (estimasi DSP klasik), dan bakar
          subtitle SRT ke piksel video agar caption tampil di semua platform.</p>
        <div className="row">
          <button className="btn" disabled={busy || !file} onClick={runBpm}>Deteksi BPM</button>
        </div>
        {bpmResult && <pre className="prompt-box">{bpmResult}</pre>}
        <label className="field"><span>Subtitle SRT (tempel dari hasil transkripsi/auto-clipper)</span>
          <textarea rows={5} value={srtText} onChange={(e) => setSrtText(e.target.value)}
            placeholder={'1\n00:00:00,000 --> 00:00:02,000\nHalo dunia'} /></label>
        <button className="btn primary" disabled={busy || !file || !srtText.includes('-->')}
          onClick={runBurn}>{busy ? 'Memproses…' : 'Bakar Caption ke Video & Unduh'}</button>
        <div className="row">
          <input type="number" step="0.1" value={shiftSec}
                 onChange={(e) => setShiftSec(e.target.value)}
                 style={{ maxWidth: 110 }} />
          <button className="btn" disabled={busy || !srtText.includes('-->')}
            onClick={runShift}>Geser Waktu Subtitle (detik) & Unduh SRT+VTT</button>
        </div>
        <label className="field"><span>Watermark teks (mis. @username Anda)</span>
          <input value={wmText} onChange={(e) => setWmText(e.target.value)}
                 placeholder="@kanalanda" /></label>
        <div className="row">
          <select value={wmPos} onChange={(e) => setWmPos(e.target.value)}>
            <option value="bottom-right">Kanan bawah</option>
            <option value="bottom-left">Kiri bawah</option>
            <option value="top-right">Kanan atas</option>
            <option value="top-left">Kiri atas</option>
            <option value="center">Tengah</option>
          </select>
          <button className="btn" disabled={busy || !file || !wmText.trim()}
            onClick={runWatermark}>Tambah Watermark & Unduh</button>
        </div>
        <label className="field"><span>Potong segmen (detik mulai – selesai)</span>
          <div className="row">
            <input type="number" min="0" step="0.1" value={trimStart}
                   onChange={(e) => setTrimStart(e.target.value)} />
            <input type="number" min="0" step="0.1" value={trimEnd}
                   onChange={(e) => setTrimEnd(e.target.value)} />
            <button className="btn" disabled={busy || !file}
              onClick={runTrim}>Potong & Unduh</button>
          </div></label>
        <label className="field"><span>Gabung dengan video kedua (file di atas + file ini, hasil 720p)</span>
          <div className="row">
            <input type="file" accept="video/*"
                   onChange={(e) => setSecondFile(e.target.files?.[0] ?? null)} />
            <button className="btn" disabled={busy || !file || !secondFile}
              onClick={runMerge}>Gabung & Unduh</button>
            <button className="btn" disabled={busy || !file || !secondFile}
              onClick={runPip}>PiP (video kecil di pojok)</button>
            <button className="btn" disabled={busy || !file}
              onClick={runFrames}>Ekstrak frame (ZIP JPG)</button>
            <button className="btn" disabled={busy || !file}
              onClick={runSplit}>Potong per 60 detik (ZIP)</button>
            <button className="btn" disabled={busy || !file}
              onClick={runMeme}>Teks Meme (atas/bawah)</button>
            <button className="btn" disabled={busy || !file || !secondFile}
              onClick={runCompare}>Sebelum/Sesudah (2 gambar)</button>
            <button className="btn" disabled={busy}
              onClick={runQuoteCard}>Kartu Kutipan 1080×1080</button>
            <button className="btn" disabled={busy || !file || !secondFile}
              onClick={runAudiogram}>Audiogram (audio+gambar) & Unduh</button>
          </div></label>
        <label className="field"><span>Slideshow dari beberapa gambar (2-20, zoom halus + crossfade)</span>
          <div className="row">
            <input type="file" accept="image/*" multiple
                   onChange={(e) => setSlideFiles(e.target.files)} />
            <button className="btn" disabled={busy || !slideFiles || slideFiles.length < 2}
              onClick={runSlideshow}>Buat Slideshow & Unduh</button>
            <button className="btn" disabled={busy || !slideFiles || slideFiles.length < 2}
              onClick={runCollage}>Buat Kolase Grid</button>
          </div></label>
        <label className="field"><span>Musik latar untuk video (file utama = video, file ini = musik)</span>
          <div className="row">
            <input type="file" accept="audio/*"
                   onChange={(e) => setSecondFile(e.target.files?.[0] ?? null)} />
            <button className="btn" disabled={busy || !file || !secondFile}
              onClick={() => runReplaceAudio('mix')}>Campur Pelan</button>
            <button className="btn" disabled={busy || !file || !secondFile}
              onClick={() => runReplaceAudio('replace')}>Ganti Total</button>
          </div></label>
      </div>
      <div className="panel">
        <h3>Generator Musik Lokal (Backing Track)</h3>
        <p className="muted">Buat backing track WAV langsung di perangkat Anda:
          progresi akor, bass, arpeggio, melodi, dan drum disintesis dari aturan
          teori musik. Jujur dilabeli: ini <strong>sintesis prosedural
          (rule-based), bukan model AI</strong> — tanpa unduhan, tanpa biaya,
          dan seed yang sama menghasilkan trek yang sama. Cocok untuk latar
          video pendek yang bebas lisensi karena Anda yang membuatnya.</p>
        <div className="row">
          <label className="field"><span>Gaya</span>
            <select value={musicStyle} onChange={(e) => setMusicStyle(e.target.value)}>
              <option value="pop">Pop ceria · 112 BPM</option>
              <option value="lofi">Lo-fi santai · 76 BPM</option>
              <option value="cinematic">Sinematik · 84 BPM</option>
              <option value="energetic">Enerjik · 132 BPM</option>
            </select></label>
          <label className="field"><span>Nada dasar</span>
            <select value={musicKey} onChange={(e) => setMusicKey(e.target.value)}>
              {['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
                .map((k) => <option key={k} value={k}>{k}</option>)}
            </select></label>
          <label className="field"><span>Panjang (bar)</span>
            <input type="number" min={1} max={32} value={musicBars}
                   onChange={(e) => setMusicBars(Number(e.target.value))} /></label>
          <label className="field"><span>Seed variasi</span>
            <input type="number" value={musicSeed}
                   onChange={(e) => setMusicSeed(Number(e.target.value))} /></label>
        </div>
        <div className="actions wrap">
          <button className="btn primary" disabled={busy} onClick={runGenerateMusic}>
            {busy ? 'Membuat musik…' : 'Buat Backing Track'}</button>
          {musicUrl && <a className="btn" href={musicUrl}
                          download={`ace-musik-${musicStyle}-${musicKey}.wav`}>
            Unduh WAV</a>}
        </div>
        {musicUrl && <audio controls src={musicUrl} style={{ width: '100%', marginTop: 8 }} />}
      </div>
      <div className="panel">
        <h3>OCR Gambar Lokal</h3>
        <p className="muted">Ambil teks dari gambar/screenshot/dokumen scan secara lokal
          (RapidOCR). Terbaik untuk teks cetak Latin; tulisan tangan belum didukung.</p>
        <button className="btn primary" disabled={busy || !file} onClick={runOcr}>
          {busy ? 'Memproses…' : 'Ekstrak Teks dari Gambar'}</button>
        {ocrText && <pre className="prompt-box">{ocrText}</pre>}
      </div>
      <div className="panel">
        <h3>Smart Crop Wajah & Label Pembicara</h3>
        <p className="muted">Crop vertikal 9:16 mengikuti posisi wajah (deteksi klasik
          OpenCV; tanpa wajah = tengah frame). Label pembicara adalah estimasi dari
          pitch suara, bukan diarization AI — terbaik bila suara pembicara berbeda jelas.</p>
        <div className="actions wrap">
          <button className="btn primary" disabled={busy || !file} onClick={runSmartCrop}>
            Smart Crop 9:16 & Unduh</button>
          <button className="btn" disabled={busy || !file} onClick={runDiarize}>
            Transkripsi + Label Pembicara</button>
        </div>
        {speakerText && <pre className="prompt-box">{speakerText}</pre>}
      </div>
      <div className="panel">
        <h3>Auto-Clipper — Usulan Klip Otomatis</h3>
        <p className="muted">Menggabungkan transkrip Whisper, deteksi jeda hening,
          dan pergantian adegan untuk mengusulkan klip 15–60 detik terbaik.
          Skornya <strong>rule-based dan transparan</strong> (bukan prediksi
          viral AI) — setiap usulan menampilkan alasannya. Unduhan klip berupa
          video vertikal 9:16 plus subtitle .srt untuk klip itu.</p>
        <div className="actions wrap">
          <button className="btn primary" disabled={busy || !file}
                  onClick={runClipSuggestions}>
            {busy ? 'Menganalisis…' : 'Cari Usulan Klip'}</button>
        </div>
        {clips.map((clip) => (
          <div key={clip.rank} className="panel">
            <strong>#{clip.rank} · Skor {clip.score}/100 · {clip.start.toFixed(1)}s–{clip.end.toFixed(1)}s
              ({clip.duration.toFixed(0)} detik)</strong>
            <p>{clip.title}</p>
            <p className="muted small">{clip.reasons.join(' · ')}</p>
            <div className="actions">
              <button className="btn" disabled={busy}
                      onClick={() => downloadClip(clip)}>
                Unduh Klip 9:16 + Subtitle</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SettingsPage({ theme, setTheme }: {
  theme: 'dark' | 'light'; setTheme: (t: 'dark' | 'light') => void;
}) {
  const [system, setSystem] = useState<Record<string, unknown> | null>(null);
  const [apiUrlInput, setApiUrlInput] = useState(
    () => localStorage.getItem('ace-api-url') ?? '');
  useEffect(() => { api<Record<string, unknown>>('/api/system').then(setSystem).catch(() => {}); }, []);
  const [recent, setRecent] = useState<Project[]>([]);
  useEffect(() => {
    api<{ projects: Project[] }>('/api/projects')
      .then((d) => setRecent(d.projects.slice(0, 3))).catch(() => {});
  }, []);
  return (
    <section>
      <h1 className="page-title">{t('settings')}</h1>
      <div className="panel">
        <h3>Tampilan</h3>
        <div className="actions">
          <button className={`btn ${theme === 'dark' ? 'primary' : ''}`}
                  onClick={() => setTheme('dark')}>Mode gelap</button>
          <button className={`btn ${theme === 'light' ? 'primary' : ''}`}
                  onClick={() => setTheme('light')}>Mode terang</button>
        </div>
      </div>
      <div className="panel">
        <h3>Mode web — alamat mesin aplikasi</h3>
        <p className="muted small">Untuk pemakaian biasa di perangkat ini, kosongkan saja.
          Bagian ini hanya untuk pengguna lanjut yang membuka aplikasi dari
          alamat web dan menghubungkannya ke mesin aplikasi miliknya sendiri.</p>
        <div className="actions">
          <input className="grow" value={apiUrlInput}
                 onChange={(e) => setApiUrlInput(e.target.value)}
                 placeholder="https://mesin-anda.example.com" />
          <button className="btn primary" onClick={() => {
            const v = apiUrlInput.trim().replace(/\/$/, '');
            if (v) localStorage.setItem('ace-api-url', v);
            else localStorage.removeItem('ace-api-url');
            location.reload();
          }}>Simpan & muat ulang</button>
        </div>
      </div>
      <div className="panel">
        <h3>Cadangan data</h3>
        <p className="muted small">Simpan salinan seluruh datamu (proyek, alur otomatis,
          jadwal, akun) dalam satu file ZIP. Kalau pindah perangkat atau ada
          masalah, pulihkan dari file itu — data lama tetap disimpan sebagai
          cadangan pengaman.</p>
        <div className="actions">
          <button className="btn" onClick={async () => {
            const token = localStorage.getItem('ace-token') ?? '';
            const resp = await fetchPlain(apiUrl('/api/backup'), {
              headers: token ? { Authorization: `Bearer ${token}` } : {} });
            const blob = await resp.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url; link.download = 'ace-backup.zip'; link.click();
            URL.revokeObjectURL(url);
          }}>Unduh cadangan</button>
          <label className="btn">Pulihkan cadangan
            <input type="file" accept=".zip" hidden onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const form = new FormData(); form.append('file', file);
              const token = localStorage.getItem('ace-token') ?? '';
              const resp = await fetchPlain(apiUrl('/api/backup/restore'), {
                method: 'POST', body: form,
                headers: token ? { Authorization: `Bearer ${token}` } : {} });
              alert(resp.ok ? 'Cadangan dipulihkan.' : 'Gagal memulihkan cadangan.');
              if (resp.ok) location.reload();
            }} /></label>
        </div>
      </div>
      <div className="panel">
        <h3>Perangkat ini</h3>
        {system ? (
          <ul>
            <li>Python: {String(system.python)} · Platform: {String(system.platform)}</li>
            <li>CPU: {String(system.cpu_count)} core · RAM: {String(system.ram_gb ?? '?')} GB</li>
            <li>FFmpeg: {system.ffmpeg ? 'terdeteksi' : 'tidak ditemukan'}</li>
            <li>Folder data: <code>{String(system.data_dir)}</code></li>
          </ul>
        ) : <p className="muted">Mesin aplikasi belum menyala, jadi info perangkat belum bisa ditampilkan. Nyalakan lewat file mulai di folder proyek.</p>}
        <p className="muted small">Pengaturan lanjutan untuk pengguna teknis ada di README.
          Kunci rahasia layanan luar tidak pernah disimpan di halaman web ini.</p>
      </div>
      <div className="panel">
        <h3>Prinsip proyek</h3>
        <ul>
          <li>Gratis dan terbuka: kode bisa dilihat, dipakai, dan dikembangkan siapa pun.</li>
          <li>Datamu milikmu: semua diproses di perangkat ini, bukan di komputer orang lain.</li>
          <li>Tidak ada biaya atau langganan wajib.</li>
          <li>Jujur: tidak ada tombol palsu, tidak ada hasil AI karangan.</li>
          <li>Aman: instruksi tool dari pihak lain tidak bisa menjalankan kode di perangkatmu.</li>
        </ul>
      </div>
    </section>
  );
}

function DocsPage() {
  const steps: [string, string][] = [
    ['1. Nyalakan mesin aplikasi',
     'Klik dua kali file "mulai" di folder proyek (mulai.bat di Windows). ' +
     'Tanda di kiri bawah berubah jadi "Mesin aplikasi menyala". Tanpa itu, ' +
     'kamu tetap bisa menjelajahi katalog, tapi hasil belum bisa dibuat.'],
    ['2. Pilih kebutuhanmu di Beranda',
     'Klik kartu kebutuhan (mis. buat naskah, potong video, promosi produk) ' +
     'atau cari tool lewat kolom pencarian. Ada 92 tools di 6 studio.'],
    ['3. Ceritakan kebutuhanmu',
     'Di halaman tool, isi kolom brief dengan kata-katamu sendiri: untuk siapa, ' +
     'gaya apa, tujuannya apa. Bingung? Klik "Isi contoh, tinggal ubah".'],
    ['4. Klik "Buat Hasilnya"',
     'Tool lokal (hashtag, palet warna, akor, ringkasan, logo/ikon SVG) langsung ' +
     'memberi hasil tanpa model AI. Tool model AI butuh Ollama terpasang; bila belum, ' +
     'kamu diberi prompt siap pakai + panduan memasangnya — bukan hasil karangan. ' +
     'Tool olahan media mengarahkanmu ke Media Lab untuk mengolah file aslimu.'],
    ['5. Olah video/audio/gambar di Media Lab',
     'Pilih file, pilih mau diapakan, klik "Proses & Unduh Hasil". Semua diproses ' +
     'di perangkatmu, tidak diunggah ke internet.'],
    ['6. Buat video pendek dari naskahmu',
     'Menu Video Pendek: tempel naskah, tambah gambar dan musik latar, periksa ' +
     'daftarnya, lalu buat videonya. Preset seri, riwayat, dan cadangan satu file ' +
     'membantu membuat episode berikutnya tanpa mengatur ulang.'],
    ['7. Simpan hasilmu',
     'Tombol "Buat + Simpan ke Proyek" menyimpan hasil ke Proyek Saya. Riwayat ' +
     'mencatat semua yang pernah kamu buat. Cadangan data ada di Pengaturan.'],
  ];
  return (
    <section>
      <h1 className="page-title">{t('guide')}</h1>
      <p className="muted">Panduan singkat memakai aplikasi ini, dari menyalakan
        sampai menyimpan hasil. Semuanya gratis dan berjalan di perangkatmu —
        tidak ada biaya atau langganan wajib.</p>
      <div className="list">
        {steps.map(([title, note]) => (
          <div key={title} className="list-row">
            <div className="grow"><strong>{title}</strong>
              <div className="muted small">{note}</div></div>
          </div>))}
      </div>
      <div className="panel">
        <h3>Kalau ada yang tidak jalan</h3>
        <ul>
          <li><strong>"Mesin aplikasi belum menyala"</strong> — klik dua kali file
            "mulai" di folder proyek, tunggu sebentar, lalu muat ulang halaman ini.</li>
          <li><strong>Diminta memasang Ollama</strong> — itu model AI lokal gratis
            untuk tool tulisan. Tool lokal dan Media Lab tetap bisa dipakai tanpanya.</li>
          <li><strong>File ditolak</strong> — periksa tipe file-nya sesuai fitur
            (video/audio/gambar/PDF) dan tidak rusak.</li>
        </ul>
        <p className="muted small">Panduan lengkap ada di dokumen
          <code> docs/PANDUAN_PENGGUNA.md</code> di folder proyek.</p>
      </div>
    </section>
  );
}
