import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import catalogData from '../../shared/tools.json';
import {
  api, apiUrl, ApiError, authHeaders, downloadName, fetchPlain, setToken,
  type Execution, type Project, type SkillSummary, type Studio, type Tool, type Workflow,
} from './api';
import { Markdown } from './markdown';
import { t, L, Lf, LANGUAGES, currentLang, opLabel, studioTagline, shortcutLabel, firstRunBanner, toolDescription, toolDeliverable } from './i18n';
import { BatchQueue, BrowserImageStudio, extractScriptForShortVideo, ReadinessPanel, ReviewPanel, ShortVideoPage } from './guided';
import { DocQaPage } from './docqa';
import { ProductContentPage } from './product-content';
import { UrlClipperPage } from './url-clipper';
import { ExternalProviderPanel } from './external-provider';
import { HomeChat } from './home-chat';
import { catalogReadinessCounts, isToolReady, publicReadiness,
  readyTools, unavailablePublicTools, type Edition } from './catalog-readiness';
import { isBrowserTool, runBrowserTool } from './local-tools';
import { makeMediaResult, MediaPreview,
  type MediaResult } from './media-preview';
import { applyThemePreset, initCustomTheme, LiveWallpaper, savedThemePreset,
  ThemeCustomizerPanel } from './theme-customizer';
import { activeKonteksku, activeKontekskuId, formatKonteksku,
  loadKonteksku, saveKonteksku, setActiveKontekskuId,
  type Konteks } from './konteksku';
import { analyzeBrief, clarifyPanel, matchesAwam, suggestMediaOps,
  suggestPageSections, type ClarifyChoice,
  type MediaOpSuggestion, type NeedClarification, type PageKind,
  type PageSectionSuggestion, type ToolSuggestionGroup } from './awam';

const studios = catalogData.studios as Studio[];
const tools = catalogData.tools as unknown as Tool[];
const studioOf = (id: string) => studios.find((s) => s.id === id);
const toolOf = (id: string) => tools.find((t) => t.id === id);

type View =
  | { kind: 'dashboard' } | { kind: 'product-content' } | { kind: 'explore' } | { kind: 'studio'; id: string }
  | { kind: 'tool'; id: string } | { kind: 'skills' } | { kind: 'agents' }
  | { kind: 'projects' } | { kind: 'history' } | { kind: 'models' }
  | { kind: 'media' } | { kind: 'settings'; focusExternal?: boolean } | { kind: 'docs' }
  | { kind: 'docqa' } | { kind: 'url-clipper' }
  | { kind: 'shortvideo'; script?: string; title?: string; fromTool?: string };

function modeLabel(tool: Tool, edition: Edition): string {
  if (edition === 'public') {
    const readiness = publicReadiness(tool);
    if (readiness === 'browser') return L('Di browser · bukan AI');
    if (readiness === 'central-ai') return L('AI terpusat');
    return L('Belum tersedia di edisi publik');
  }
  return {
    local: L('Lokal · tanpa model'),
    llm: L('Model AI lokal'),
    media: L('Olahan media'),
  }[tool.execution_mode];
}
function modeHelp(tool: Tool, edition: Edition): string {
  if (edition === 'public' && tool.execution_mode === 'local') {
    return L('Tool ini langsung berjalan di browsermu dengan aturan tetap (bukan AI). Teks yang kamu isi tidak dikirim ke server untuk tool ini, dan jatah AI tidak berkurang.');
  }
  if (edition === 'public' && tool.execution_mode === 'llm') {
    return L('Tool ini memakai AI terpusat dengan jatah harian terbatas. Kamu tidak perlu memasang Ollama atau kunci API; teks yang kamu kirim diproses server dan penyedia model.');
  }
  return {
    local: L('Tool ini berjalan 100% di perangkat Anda dengan algoritma deterministik (rule-based) — tanpa model AI, tanpa internet.'),
    llm: L('Tool ini memakai AI Skill khusus yang dijalankan model lokal via Ollama. Jika model belum terpasang, Anda akan melihat prompt yang sudah dirender beserta panduan pemasangan — bukan hasil palsu.'),
    media: L('Tool ini mengolah file nyata (video/audio/gambar/PDF) di Media Lab, langsung di perangkatmu. Isi brief di bawah lalu klik Buat Hasilnya untuk diarahkan ke fitur olah file yang tepat — tidak ada timestamp atau skor karangan.'),
  }[tool.execution_mode];
}
const readinessCounts = catalogReadinessCounts(tools);

function downloadText(name: string, text: string, type = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

// Panel kalimat bebas (v5.34.0, pola Video Pendek v5.32.0) untuk
// Proyek Saya, Riwayat, dan Workflow Otomatis: pengguna menulis
// keinginannya apa adanya, aplikasi menyarankan bagian/aksi nyata di
// halaman itu, klik saran menggeser + menyorot + memfokuskan target.
// Bila target saran belum tampil (mis. tombol ekspor sebelum proyek
// dibuka), fokus jatuh ke panel induknya lewat fallback. Aturan
// tetap, dilabeli bukan AI; panel hanya mengarahkan, tidak
// menjalankan aksi sendiri.
function useSectionFocus(fallback: Record<string, string>) {
  const [focusedSection, setFocusedSection] = useState('');
  const openSection = (sectionId: string) => {
    setFocusedSection(sectionId);
    const target = () => document.getElementById(sectionId)
      ?? document.getElementById(fallback[sectionId] ?? '');
    target()?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => target()?.focus(), 350);
  };
  return { focusedSection, openSection };
}

function SentenceFinder({ page, label, placeholder, examplesId, examplesEn,
  onOpen }: {
  page: PageKind; label: string; placeholder: string;
  examplesId: string[]; examplesEn: string[];
  onOpen: (sectionId: string) => void;
}) {
  const [sentence, setSentence] = useState('');
  const [suggestions, setSuggestions] =
    useState<PageSectionSuggestion[] | null>(null);
  const [clarify, setClarify] = useState<NeedClarification | null>(null);
  const find = (text: string) => {
    const found = suggestPageSections(page, text);
    setSuggestions(found);
    setClarify(clarifyPanel(page, text, found[0]?.score ?? 0));
  };
  // Klik pilihan penjelas (v5.41.0): kata pengguna digabung apa
  // adanya dengan kata pilihan itu, saran dicarikan untuk
  // gabungannya; panel tetap hanya mengarahkan.
  const choose = (choice: ClarifyChoice) => {
    const combined = `${sentence.trim()} ${choice.query}`.trim();
    setSentence(combined);
    setSuggestions(suggestPageSections(page, combined));
    setClarify(null);
  };
  return (
    <div className="panel">
      <label className="field"><span>{L(label)}</span>
        <span className="actions wrap">
          <input className="grow" value={sentence}
                 placeholder={L(placeholder)}
                 onChange={(e) => setSentence(e.target.value)}
                 onKeyDown={(e) => { if (e.key === 'Enter') find(sentence); }} />
          <button className="btn" onClick={() => find(sentence)}>
            {L('Carikan bagiannya')}</button>
        </span></label>
      {clarify && (
        <div className="clarify-box">
          <h4 className="clarify-question">
            {L('Biar sarannya pas, kamu mau yang mana?')}</h4>
          <p className="muted small">{L('Kalimatmu masih umum, jadi kami tanya dulu — klik salah satu, nanti kami carikan bagiannya. Pertanyaan ini dari aturan tetap, bukan AI.')}</p>
          <div className="filters clarify-choices">
            {clarify.choices.map((choice) => (
              <button key={choice.key} className="chip"
                      onClick={() => choose(choice)}>
                {currentLang() === 'en' ? choice.labelEn : choice.labelId}
              </button>))}
          </div>
        </div>)}
      {suggestions !== null && suggestions.length > 0 && (
        <>
          {clarify && (
            <p className="muted small clarify-first">
              {L('Atau langsung lihat saran awal ini:')}</p>)}
          <div className="filters">
            {suggestions.map((sg) => (
              <button key={sg.sectionId} className="chip"
                      onClick={() => onOpen(sg.sectionId)}>
                {currentLang() === 'en' ? sg.reasonEn : sg.reasonId}
              </button>))}
          </div>
          <p className="muted small">{L('Klik saran untuk langsung menuju bagian halamannya. Saran ini dari aturan tetap yang mengenali kata penanda kebutuhanmu — bukan AI.')}</p>
        </>)}
      {suggestions !== null && suggestions.length === 0 && !clarify && (
        <>
          <p className="muted">{L('Belum terbaca maksudnya — coba ceritakan maumu, mis. salah satu contoh ini:')}</p>
          <div className="filters">
            {(currentLang() === 'en' ? examplesEn : examplesId).map((ex) => (
              <button key={ex} className="chip" onClick={() => {
                setSentence(ex); find(ex);
              }}>{ex}</button>))}
          </div>
        </>)}
    </div>
  );
}


interface UsageStatus { requests_remaining: number; requests_limit: number; units_remaining: number; units_limit: number; resets_at: string }

function AuthGate({ onDone, edition, registrationOpen }: { onDone: () => void; edition: string; registrationOpen: boolean }) {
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
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal masuk.')); }
  };
  return (
    <div className="card auth-card">
      <h2>{mode === 'login' ? L('Masuk') : L('Buat akun')}</h2>
      <p className="muted">{edition === 'public' ? L('Masuk untuk memakai AI terpusat. Kamu tidak perlu memasang Ollama atau kunci API.') : L('Akun lokal di perangkat ini — tanpa layanan eksternal.')}</p>
      <label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} /></label>
      <label>{L('Kata sandi')}<input type="password" value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()} /></label>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="primary" onClick={submit}>
          {mode === 'login' ? L('Masuk') : L('Daftar & masuk')}</button>
{registrationOpen && <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? L('Belum punya akun?') : L('Sudah punya akun?')}</button>}
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>({ kind: 'dashboard' });
  const [theme, setTheme] = useState<'dark' | 'light'>(
    () => savedThemePreset().mode);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchActive, setSearchActive] = useState(-1);
  const [backend, setBackend] = useState<'checking' | 'online' | 'offline'>('checking');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Grup "Jalur & halaman lain" adalah state milik pengguna: membuka
  // halaman di dalam grup membukanya, tetapi render ulang tidak pernah
  // menutupnya sendiri — hanya pengguna yang menutup lewat summary.
  const [navMoreOpen, setNavMoreOpen] = useState(false);
  const [authState, setAuthState] = useState<'checking' | 'open' | 'locked'>('checking');
  const [edition, setEdition] = useState<Edition>('local');
  const [editionReady, setEditionReady] = useState(false);
  const [usage, setUsage] = useState<UsageStatus | null>(null);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [capabilities, setCapabilities] = useState<{ can_backup: boolean; can_view_system: boolean }>({ can_backup: true, can_view_system: true });
  const checkAuth = useCallback(() => {
    api<{ auth_enabled: boolean; user: unknown; edition?: string; usage?: UsageStatus | null; registration_open?: boolean; capabilities?: { can_backup: boolean; can_view_system: boolean } }>('/api/auth/status')
      .then((s) => {
        setEdition(s.edition === 'public' ? 'public' : 'local');
        setUsage(s.usage ?? null);
        setRegistrationOpen(s.registration_open ?? true);
        if (s.capabilities) setCapabilities(s.capabilities);
        setAuthState(!s.auth_enabled || s.user ? 'open' : 'locked');
        setEditionReady(true);
      })
      .catch(() => { setAuthState('open'); setEditionReady(true); });
  }, []);
  useEffect(checkAuth, [checkAuth]);

  useEffect(() => { initCustomTheme(); }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const lang = currentLang();
    document.documentElement.lang = lang;
    document.documentElement.dir = 'ltr';
    localStorage.setItem('ace-theme', theme);
  }, [theme]);

  useEffect(() => {
    api('/api/health').then(() => setBackend('online')).catch(() => setBackend('offline'));
    if (edition === 'public' && authState === 'open') {
      api<{ usage: UsageStatus | null }>('/api/usage')
        .then((d) => setUsage(d.usage)).catch(() => {});
    }
  }, [view, edition, authState]);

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

  useEffect(() => {
    if (['studio', 'tool', 'skills', 'media', 'shortvideo', 'url-clipper',
         'docqa', 'models', 'docs'].includes(view.kind)) {
      setNavMoreOpen(true);
    }
  }, [view.kind]);

  const go = (v: View) => {
    if (v.kind === 'tool' && toolOf(v.id)
        && isToolReady(toolOf(v.id)!, edition)) {
      try {
        const prev = JSON.parse(localStorage.getItem('ace-recent-tools') ?? '[]') as string[];
        const next = [v.id, ...prev.filter((id) => id !== v.id)].slice(0, 6);
        localStorage.setItem('ace-recent-tools', JSON.stringify(next));
      } catch { /* penyimpanan lokal tidak tersedia */ }
    }
    setView(v); setSidebarOpen(false); window.scrollTo(0, 0);
  };

  const navItem = (label: string, icon: string, target: View, active: boolean) => (
    <button key={label} className={`nav-item ${active ? 'active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => go(target)}>
      <span className="nav-icon" aria-hidden="true">{icon}</span>
      <span className="nav-label">{label}</span>
    </button>
  );

  // Saran pencarian langsung: tool siap yang cocok dengan bahasa awam
  // pengguna, diurutkan nama paling mirip dulu. Edisi publik tidak
  // pernah menyarankan tool media yang belum tersedia sebagai siap.
  const searchSuggestions = query.trim()
    ? readyTools(tools, edition)
        .filter((tool) => matchesAwam(query,
          `${tool.name} ${tool.id} ${tool.studio} ${tool.description} ${tool.description_en ?? ''} ${tool.deliverable} ${tool.deliverable_en ?? ''}`))
        .sort((a, b) => {
          const q = query.trim().toLowerCase();
          const rank = (tool: Tool) => tool.name.toLowerCase().startsWith(q)
            ? 0 : tool.name.toLowerCase().includes(q) ? 1 : 2;
          return rank(a) - rank(b);
        })
        .slice(0, 6)
    : [];
  const quickPaths: { label: string; icon: string; target: View }[] = [
    { label: L('Paket Konten Produk'), icon: '✦', target: { kind: 'product-content' } },
    ...(edition !== 'public'
      ? [{ label: L('Buat video pendek'), icon: '▶', target: { kind: 'shortvideo' } as View },
         { label: L('Clipper dari URL'), icon: '✂', target: { kind: 'url-clipper' } as View },
         { label: L('Tanya Dokumenku'), icon: '▱', target: { kind: 'docqa' } as View }]
      : []),
    { label: L('Promosi & jualan'), icon: '↗', target: { kind: 'studio', id: 'affiliate' } },
    { label: L('Konten & caption'), icon: '◎', target: { kind: 'studio', id: 'creator' } },
    { label: L('Desain visual'), icon: '◇', target: { kind: 'studio', id: 'design' } },
    { label: L('Musik & audio'), icon: '♪', target: { kind: 'studio', id: 'music' } },
  ];
  const openSuggestion = (tool: Tool) => {
    setSearchOpen(false); setSearchActive(-1);
    go({ kind: 'tool', id: tool.id });
  };

  if (!editionReady) return (<>
    <LiveWallpaper />
    <div className="card auth-card">
      <p className="muted">{L('Menyiapkan aplikasi…')}</p>
    </div></>);
  if (authState === 'locked') return (<>
    <LiveWallpaper />
    <AuthGate onDone={checkAuth} edition={edition} registrationOpen={registrationOpen} /></>);
  return (
    <div className={`shell ${view.kind === 'product-content' ? 'focus-shell' : ''}`}>
      <LiveWallpaper />
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <button className="brand" onClick={() => go({ kind: 'dashboard' })}
                aria-label={L('Ke Beranda')}>
          <span className="brand-mark" aria-hidden="true">✦</span>
          <span className="brand-copy">
            <strong>AI Creative</strong>
            <span>Ecosystem · open-source</span>
          </span>
        </button>
        <nav aria-label={L('Navigasi utama')}>
          {navItem(t('home'), '⌂', { kind: 'dashboard' }, view.kind === 'dashboard')}
          {navItem(L('Paket Konten Produk'), '✦', { kind: 'product-content' }, view.kind === 'product-content')}
          {navItem(t('allTools'), '⌕', { kind: 'explore' }, view.kind === 'explore')}
          {navItem(t('projects'), '▤', { kind: 'projects' }, view.kind === 'projects')}
          {navItem(t('history'), '↺', { kind: 'history' }, view.kind === 'history')}
          {navItem(t('workflow'), '⬢', { kind: 'agents' }, view.kind === 'agents')}
          {navItem(t('settings'), '⚙', { kind: 'settings' }, view.kind === 'settings')}
          <details className="nav-more" open={navMoreOpen}
                   onToggle={(e) => setNavMoreOpen(e.currentTarget.open)}>
            <summary>{L('Jalur & halaman lain')}</summary>
            <div className="nav-more-list">
              <div className="nav-group">{L('Berdasarkan pekerjaan')}</div>
              {edition !== 'public' && navItem(L('Buat video pendek'), '▶', { kind: 'shortvideo' }, view.kind === 'shortvideo')}
              {edition !== 'public' && navItem(L('Clipper dari URL'), '✂', { kind: 'url-clipper' }, view.kind === 'url-clipper')}
              {navItem(L('Promosi & jualan'), '↗', { kind: 'studio', id: 'affiliate' },
                (view.kind === 'studio' && view.id === 'affiliate') ||
                (view.kind === 'tool' && toolOf(view.id)?.studio === 'affiliate'))}
              {navItem(L('Konten & caption'), '◎', { kind: 'studio', id: 'creator' },
                (view.kind === 'studio' && view.id === 'creator') ||
                (view.kind === 'tool' && toolOf(view.id)?.studio === 'creator'))}
              {navItem(L('Tulis & perbaiki'), '✎', { kind: 'studio', id: 'writing' },
                (view.kind === 'studio' && view.id === 'writing') ||
                (view.kind === 'tool' && toolOf(view.id)?.studio === 'writing'))}
              {navItem(L('Desain visual'), '◇', { kind: 'studio', id: 'design' },
                (view.kind === 'studio' && view.id === 'design') ||
                (view.kind === 'tool' && toolOf(view.id)?.studio === 'design'))}
              {navItem(L('Musik & audio'), '♪', { kind: 'studio', id: 'music' },
                (view.kind === 'studio' && view.id === 'music') ||
                (view.kind === 'tool' && toolOf(view.id)?.studio === 'music'))}
              {edition !== 'public' && navItem(L('Olah file & media'), '▣', { kind: 'media' }, view.kind === 'media')}
              <div className="nav-group">{t('others')}</div>
              {edition !== 'public' && navItem(L('Tanya Dokumenku'), '▱', { kind: 'docqa' }, view.kind === 'docqa')}
              {edition !== 'public' && navItem(t('instructions'), '❖', { kind: 'skills' }, view.kind === 'skills')}
              {edition !== 'public' && navItem(t('models'), '⬡', { kind: 'models' }, view.kind === 'models')}
              {navItem(t('guide'), '☰', { kind: 'docs' }, view.kind === 'docs')}
            </div>
          </details>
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
          <span className={`engine-status ${backend}`} role="status">
            <span className={`dot ${backend}`} aria-hidden="true" />
            {edition === 'public'
              ? (usage
                  ? Lf('Edisi publik · sisa jatah AI hari ini: {0} dari {1}', usage.requests_remaining, usage.requests_limit)
                  : L('Edisi publik · AI terpusat'))
              : backend === 'online' ? t('backendOn')
              : backend === 'checking' ? t('backendCheck')
              : t('backendOff')}
          </span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}
                  aria-label={L('Buka menu')}>☰</button>
          <div className="search-wrap">
            <label className={`search ${searchOpen ? 'open' : ''}`}>
              <span className="search-icon" aria-hidden="true">⌕</span>
              <input id="ace-search" value={query} role="combobox"
                     aria-expanded={searchOpen}
                     aria-controls="ace-search-list"
                     aria-activedescendant={searchActive >= 0
                       ? `ace-search-opt-${searchActive}` : undefined}
                     autoComplete="off"
                     placeholder={edition === 'public'
                       ? Lf('Cari hasil atau {0} tools siap…', readinessCounts.publicReady)
                       : L('Cari hasil atau tool…')}
                     aria-label={edition === 'public'
                       ? Lf('Cari hasil atau {0} tools siap…', readinessCounts.publicReady)
                       : L('Cari hasil atau tool…')}
                     onFocus={() => setSearchOpen(true)}
                     onBlur={() => window.setTimeout(() => setSearchOpen(false), 140)}
                     onKeyDown={(e) => {
                       if (e.key === 'ArrowDown' && searchSuggestions.length) {
                         e.preventDefault(); setSearchOpen(true);
                         setSearchActive((i) => Math.min(i + 1, searchSuggestions.length - 1));
                       } else if (e.key === 'ArrowUp' && searchSuggestions.length) {
                         e.preventDefault();
                         setSearchActive((i) => Math.max(i - 1, -1));
                       } else if (e.key === 'Enter') {
                         e.preventDefault();
                         if (searchActive >= 0 && searchSuggestions[searchActive]) {
                           openSuggestion(searchSuggestions[searchActive]);
                         } else {
                           setSearchOpen(false); go({ kind: 'explore' });
                         }
                       } else if (e.key === 'Escape') {
                         setSearchOpen(false); setSearchActive(-1);
                       }
                     }}
                     onChange={(e) => {
                       setQuery(e.target.value); setSearchOpen(true); setSearchActive(-1);
                       if (view.kind !== 'explore') go({ kind: 'explore' });
                     }} />
              {query
                ? <button type="button" className="search-clear"
                          aria-label={L('Hapus pencarian')}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setQuery(''); setSearchActive(-1);
                            document.getElementById('ace-search')?.focus();
                          }}>×</button>
                : <kbd aria-hidden="true">Ctrl K</kbd>}
            </label>
            {searchOpen && (
              <div className="search-dropdown" id="ace-search-list" role="listbox"
                   aria-label={L('Saran pencarian')}>
                {query.trim() === '' ? (
                  <>
                    <div className="search-dropdown-head">{L('Jalur cepat')}</div>
                    <div className="search-quick">
                      {quickPaths.map((path) => (
                        <button key={path.label} type="button" role="option"
                                aria-selected={false}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => { setSearchOpen(false); go(path.target); }}>
                          <span aria-hidden="true">{path.icon}</span>{path.label}
                        </button>))}
                    </div>
                    <p className="search-dropdown-note">
                      {L('Atau ketik kebutuhanmu apa adanya, mis. “caption ig” atau “jualan tiktok”.')}
                    </p>
                  </>
                ) : searchSuggestions.length === 0 ? (
                  <p className="search-dropdown-note search-empty">
                    {L('Tidak ada yang cocok. Coba kata yang lebih umum, misalnya “caption” atau “video”.')}
                  </p>
                ) : (
                  <>
                    {edition !== 'public' && /(dokumen|pdf|docx|tanya isi|isi dokumen|baca file)/i.test(query) && (
                      <button type="button" role="option" aria-selected={false}
                              className="search-option search-docqa"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => { setSearchOpen(false); go({ kind: 'docqa' }); }}>
                        <span className="search-option-icon" aria-hidden="true">▱</span>
                        <span className="search-option-copy">
                          <strong>{L('Tanya Dokumenku')}</strong>
                          <span>{L('Unggah PDF, Word, atau teksmu, lalu tanyakan isinya dengan sumber yang ditampilkan.')}</span>
                        </span>
                        <span className="search-option-mode">{L('Lokal')}</span>
                      </button>)}
                    {edition !== 'public' && /(clip|klip|url|viral|potong video|video panjang)/i.test(query) && (
                      <button type="button" role="option" aria-selected={false}
                              className="search-option search-url-clipper"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => { setSearchOpen(false); go({ kind: 'url-clipper' }); }}>
                        <span className="search-option-icon" aria-hidden="true">✂</span>
                        <span className="search-option-copy">
                          <strong>{L('Clipper dari URL')}</strong>
                          <span>{L('Tempel tautan file video langsung, temukan klip berpotensi, lalu render 9:16.')}</span>
                        </span>
                        <span className="search-option-mode">{L('Lokal')}</span>
                      </button>)}
                    {searchSuggestions.map((tool, i) => (
                      <button key={tool.id} type="button" role="option"
                              id={`ace-search-opt-${i}`}
                              aria-selected={i === searchActive}
                              className={`search-option ${i === searchActive ? 'active' : ''}`}
                              onMouseDown={(e) => e.preventDefault()}
                              onMouseEnter={() => setSearchActive(i)}
                              onClick={() => openSuggestion(tool)}>
                        <span className="search-option-icon" aria-hidden="true"
                              style={{ '--accent': studioOf(tool.studio)?.color } as React.CSSProperties}>
                          {studioOf(tool.studio)?.icon}
                        </span>
                        <span className="search-option-copy">
                          <strong>{tool.name}</strong>
                          <span>{toolDeliverable(tool)}</span>
                        </span>
                        <span className="search-option-mode">{modeLabel(tool, edition)}</span>
                      </button>))}
                    <button type="button" className="search-all"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => { setSearchOpen(false); go({ kind: 'explore' }); }}>
                      {Lf('Lihat semua hasil untuk “{0}” →', query.trim())}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <button className="icon-btn" aria-label={L('Ganti tema')}
                  title={L('Ganti tema')}
                  onClick={() => {
                    const preset = applyThemePreset(
                      theme === 'dark' ? 'clean-light' : 'premium-dark');
                    setTheme(preset.mode);
                  }}>
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </header>

        {backend === 'offline' && (
          <div className="banner warn">{L('Mesin aplikasi belum menyala, jadi fitur AI dan pemrosesan media belum bisa bekerja — tapi kamu tetap bisa menjelajahi semua tools. Untuk menyalakannya: buka folder proyek di komputermu, lalu klik dua kali file')}<strong>{L('mulai')}</strong>.
          </div>
        )}

        {view.kind === 'dashboard' && <Dashboard go={go} edition={edition} usage={usage} />}
        {view.kind === 'product-content' && <ProductContentPage edition={edition} onExit={() => go({ kind: 'dashboard' })} />}
        {view.kind === 'explore' && <Explore go={go} query={query} edition={edition} />}
        {view.kind === 'studio' && <StudioPage go={go} studioId={view.id} edition={edition} />}
        {view.kind === 'tool' && <ToolPage key={view.id} toolId={view.id} go={go} edition={edition} />}
        {view.kind === 'skills' && <SkillsPage go={go} />}
        {view.kind === 'agents' && <AgentsPage go={go} edition={edition} />}
        {view.kind === 'projects' && <ProjectsPage go={go} edition={edition} />}
        {view.kind === 'history' && <HistoryPage go={go} edition={edition} />}
        {view.kind === 'models' && <ModelsPage go={go} />}
        {view.kind === 'media' && <MediaPage />}
        {view.kind === 'url-clipper' && <UrlClipperPage edition={edition} goProduct={() => go({ kind: 'product-content' })} goShortVideo={() => go({ kind: 'shortvideo' })} goMedia={() => go({ kind: 'media' })} />}
        {view.kind === 'shortvideo' && <ShortVideoPage goToTool={(id) => go({ kind: 'tool', id })} initialScript={view.script ?? ''} initialTitle={view.title ?? ''} fromToolName={view.fromTool ?? ''} />}
        {view.kind === 'docqa' && <DocQaPage />}
        {view.kind === 'settings' && <SettingsPage theme={theme} setTheme={setTheme} focusExternal={view.focusExternal} edition={edition} usage={usage} capabilities={capabilities} />}
        {view.kind === 'docs' && <DocsPage edition={edition} />}
      </main>
    </div>
  );
}

type Go = (v: View) => void;

function ToolCard({ tool, go, edition = 'local' }: {
  tool: Tool; go: Go; edition?: Edition;
}) {
  const studio = studioOf(tool.studio);
  return (
    <button className="tool-card" onClick={() => go({ kind: 'tool', id: tool.id })}
            style={{ '--accent': studio?.color } as React.CSSProperties}>
      <div className="tool-card-top">
        <span className="studio-chip">{studio?.icon} {studio?.name}</span>
        <span className={`mode-badge ${tool.execution_mode}`}>{modeLabel(tool, edition)}</span>
      </div>
      <h3>{tool.name}</h3>
      <p>{toolDescription(tool)}</p>
      <span className="card-arrow" aria-hidden="true">→</span>
    </button>
  );
}

function UnavailableToolCard({ tool }: { tool: Tool }) {
  const studio = studioOf(tool.studio);
  return (
    <article className="tool-card unavailable-tool-card"
             style={{ '--accent': studio?.color } as React.CSSProperties}>
      <div className="tool-card-top">
        <span className="studio-chip">{studio?.icon} {studio?.name}</span>
        <span className="mode-badge media">{L('Belum tersedia di edisi publik')}</span>
      </div>
      <h3>{tool.name}</h3>
      <p>{toolDescription(tool)}</p>
      <p className="muted small">{L('Tool media ini menunggu worker media publik. Belum bisa dijalankan di sini; untuk sekarang jalurnya edisi lokal.')}</p>
    </article>
  );
}


function QuickUtilities() {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [campaign, setCampaign] = useState('');
  const [qrResult, setQrResult] = useState<MediaResult | null>(null);
  const qrResultRef = useRef<MediaResult | null>(null);
  useEffect(() => () => {
    if (qrResultRef.current) URL.revokeObjectURL(qrResultRef.current.url);
  }, []);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim()).length;
  const avgSentence = sentences ? (words / sentences).toFixed(1) : '0';
  const readMinutes = Math.max(1, Math.round(words / 180));
  const speakSeconds = Math.round(words / 2.5);
  const readability = !words ? '—'
    : Number(avgSentence) <= 12 ? L('Sangat mudah dibaca')
    : Number(avgSentence) <= 18 ? L('Mudah dibaca')
    : Number(avgSentence) <= 25 ? L('Sedang — pertimbangkan kalimat lebih pendek')
    : L('Berat — pecah kalimat panjang');
  const utm = (() => {
    if (!url.trim()) return '';
    try {
      const u = new URL(url.trim());
      u.searchParams.set('utm_source', 'tiktok');
      u.searchParams.set('utm_medium', 'affiliate');
      if (campaign.trim()) u.searchParams.set('utm_campaign',
        campaign.trim().toLowerCase().replace(/\s+/g, '-'));
      return u.toString();
    } catch { return L('URL tidak valid.'); }
  })();
  const disclosure = L('Disclosure: tautan di konten ini adalah tautan affiliate. ') +
    L('Saya dapat komisi bila Anda membeli melalui tautan tersebut, tanpa biaya ') +
    L('tambahan untuk Anda. Harga dan ketersediaan dapat berubah — cek halaman produk.');
  return (
    <div className="panel">
      <h3>{L('Utilitas Cepat Lokal')}</h3>
      <p className="muted">{L('Deterministik, tanpa model AI, tanpa internet.')}</p>
      <label className="field"><span>{L('Analisis teks / skrip')}</span>
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)}
          placeholder={L('Tempel skrip atau caption di sini…')} /></label>
      <p className="muted">{words}{L(' kata · ')}{sentences}{L(' kalimat · rata-rata ')}{avgSentence}{L('kata/kalimat · ±')}{readMinutes}{L(' menit baca · ±')}{speakSeconds}{L(' detik dibacakan · ')}{readability}</p>
      <div className="actions wrap">
        <input className="grow" placeholder={L('URL produk untuk UTM affiliate')}
               value={url} onChange={(e) => setUrl(e.target.value)} />
        <input placeholder={L('Nama kampanye')} value={campaign}
               onChange={(e) => setCampaign(e.target.value)} />
      </div>
      {utm && <pre className="prompt-box">{utm}</pre>}
      <div className="actions">
        <button className="btn small" onClick={() => navigator.clipboard.writeText(disclosure)}>{L('Salin Disclosure Affiliate')}</button>
        {utm.startsWith('http') && (
          <button className="btn small" onClick={() => navigator.clipboard.writeText(utm)}>{L('Salin URL UTM')}</button>)}
        {(utm.startsWith('http') || url.trim()) && (
          <button className="btn small" onClick={async () => {
            const target = utm.startsWith('http') ? utm : url.trim();
            const token = localStorage.getItem('ace-token') ?? '';
            const resp = await fetchPlain(
              apiUrl(`/api/qr?text=${encodeURIComponent(target)}`),
              { headers: token ? { Authorization: `Bearer ${token}` } : {} });
            const blob = await resp.blob();
            if (qrResultRef.current) {
              URL.revokeObjectURL(qrResultRef.current.url);
            }
            const result = makeMediaResult(blob, 'ace-qr.png',
              L('QR Code tautan'));
            qrResultRef.current = result;
            setQrResult(result);
            const link = document.createElement('a');
            link.href = result.url; link.download = 'ace-qr.png'; link.click();
          }}>{L('Buat & Unduh QR Code Link')}</button>)}
      </div>
      {qrResult && (
        <MediaPreview result={qrResult} compact onClose={() => {
          URL.revokeObjectURL(qrResult.url);
          qrResultRef.current = null;
          setQrResult(null);
        }} />
      )}
    </div>
  );
}

// "Belajar dari caramu" (v5.43.0): pola urutan tool dari riwayat
// pengguna sendiri, dihitung aturan tetap di mesin aplikasi (bukan
// AI, isi tulisan tidak dibaca — lihat GET /api/executions/patterns).
// Panel hanya tampil bila ada pola terbukti (≥3 kali di ≥2 hari
// berbeda); pengguna baru dan mesin mati tidak melihat panel kosong
// maupun error baru. Saran hanya membuka tool / menyimpan workflow
// atas klik pengguna — tidak ada yang berjalan sendiri. Penolakan
// pola dan tombol matikan tersimpan per-browser (localStorage),
// karena riwayat di mesin aplikasi tidak dipisah per pengguna.
interface HabitPattern {
  from_tool_id: string; to_tool_id: string;
  count: number; days: number; last_at: string;
}
const habitKey = (p: HabitPattern) => `${p.from_tool_id}->${p.to_tool_id}`;
function readLocalMap(key: string): Record<string, number | string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '{}') as unknown;
    return parsed && typeof parsed === 'object'
      ? parsed as Record<string, number | string> : {};
  } catch { return {}; }
}

function HabitPanel({ go, edition }: { go: Go; edition: Edition }) {
  const [data, setData] = useState<{
    patterns: HabitPattern[]; last_tool_id: string | null;
  } | null>(null);
  const [off, setOff] = useState(
    () => localStorage.getItem('ace-belajar-mati') === '1');
  const [dismissed, setDismissed] = useState(
    () => readLocalMap('ace-belajar-ditolak'));
  const [saved, setSaved] = useState(
    () => readLocalMap('ace-belajar-workflow'));
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (off) return;
    api<{ patterns: HabitPattern[]; last_tool_id: string | null }>(
      '/api/executions/patterns')
      .then((d) => setData(Array.isArray(d?.patterns) ? d : null))
      .catch(() => setData(null));
  }, [off]);
  // Kendali penuh (v5.50.0): saran yang dimatikan bisa dinyalakan
  // lagi dari Beranda, tidak perlu membersihkan data browser.
  if (off) return (
    <div className="panel habit-panel">
      <p className="muted small">🔁 {L('Saran "Belajar dari caramu" sedang mati di browser ini.')}</p>
      <button className="btn small" onClick={() => {
        try { localStorage.removeItem('ace-belajar-mati'); }
        catch { /* penyimpanan lokal tidak tersedia */ }
        setOff(false);
      }}>{L('Nyalakan lagi saran ini')}</button>
    </div>
  );
  if (!data) return null;
  // Pola yang dilupakan muncul lagi hanya bila hitungannya bertambah
  // ≥2 sejak dilupakan, supaya penolakan pengguna dihormati — atau
  // kapan pun pengguna sendiri meminta menampilkannya lagi.
  const isHidden = (p: HabitPattern) => {
    const at = dismissed[habitKey(p)];
    return typeof at === 'number' && p.count < at + 2;
  };
  const known = data.patterns.filter((p) => {
    const from = toolOf(p.from_tool_id);
    const to = toolOf(p.to_tool_id);
    return from && to && isToolReady(from, edition) && isToolReady(to, edition);
  });
  const visible = known.filter((p) => !isHidden(p));
  const hidden = known.filter(isHidden);
  const restoreForgotten = () => {
    const next = { ...dismissed };
    for (const p of hidden) delete next[habitKey(p)];
    setDismissed(next);
    try {
      localStorage.setItem('ace-belajar-ditolak', JSON.stringify(next));
    } catch { /* penyimpanan lokal tidak tersedia */ }
  };
  const turnOff = () => {
    try { localStorage.setItem('ace-belajar-mati', '1'); }
    catch { /* penyimpanan lokal tidak tersedia */ }
    setOff(true);
  };
  if (visible.length === 0) {
    if (hidden.length === 0) return null;
    return (
      <div className="panel habit-panel">
        <h3>🔁 {L('Belajar dari caramu')}</h3>
        <p className="muted small">{L('Semua pola yang terbukti dari riwayatmu sedang kamu lupakan, jadi tidak ada saran yang ditampilkan.')}</p>
        <div className="actions wrap">
          <button className="btn small" onClick={restoreForgotten}>
            {Lf('Tampilkan lagi pola yang dilupakan ({0})', hidden.length)}</button>
          <button className="link-btn small" onClick={turnOff}>
            {L('Matikan saran ini')}</button>
        </div>
      </div>
    );
  }
  const nextStep = visible.find(
    (p) => p.from_tool_id === data.last_tool_id);
  const routine = visible.find((p) => p !== nextStep);
  const forget = (p: HabitPattern) => {
    const next = { ...dismissed, [habitKey(p)]: p.count };
    setDismissed(next);
    try {
      localStorage.setItem('ace-belajar-ditolak', JSON.stringify(next));
    } catch { /* penyimpanan lokal tidak tersedia */ }
  };
  const makeWorkflow = async (p: HabitPattern) => {
    const from = toolOf(p.from_tool_id);
    const to = toolOf(p.to_tool_id);
    if (!from || !to) return;
    setNotice('');
    try {
      const created = await api<{ id: string }>('/api/workflows', {
        method: 'POST',
        body: JSON.stringify({
          name: Lf('Cara kerjaku: {0} → {1}', from.name, to.name),
          steps: [{ skill_id: from.skill_id, label: from.name },
                  { skill_id: to.skill_id, label: to.name }],
        }),
      });
      const next = { ...saved, [habitKey(p)]: created.id };
      setSaved(next);
      try {
        localStorage.setItem('ace-belajar-workflow', JSON.stringify(next));
      } catch { /* penyimpanan lokal tidak tersedia */ }
      setNotice(Lf('Workflow "{0}" tersimpan. Belum dijalankan — buka halaman Workflow Otomatis untuk menjalankannya kapan pun kamu mau.',
        Lf('Cara kerjaku: {0} → {1}', from.name, to.name)));
    } catch {
      setNotice(L('Gagal menyimpan workflow — pastikan mesin aplikasi menyala, lalu coba lagi.'));
    }
  };
  const card = (p: HabitPattern, isNext: boolean) => {
    const from = toolOf(p.from_tool_id);
    const to = toolOf(p.to_tool_id);
    if (!from || !to) return null;
    const isSaved = typeof saved[habitKey(p)] === 'string';
    return (
      <div className="habit-card" key={habitKey(p)}>
        <p>{isNext
          ? Lf('Terakhir kamu pakai {0}. Biasanya setelah itu kamu lanjut ke {1} — sudah {2} kali di {3} hari berbeda.',
              from.name, to.name, p.count, p.days)
          : Lf('Rutinitas terseringmu: setelah {0} kamu biasanya lanjut ke {1} — sudah {2} kali di {3} hari berbeda.',
              from.name, to.name, p.count, p.days)}</p>
        <div className="actions wrap">
          <button className="btn small primary"
                  onClick={() => go({ kind: 'tool', id: to.id })}>
            {Lf('Buka {0}', to.name)}</button>
          {isSaved
            ? <button className="btn small"
                      onClick={() => go({ kind: 'agents' })}>
                {L('Buka Workflow')}</button>
            : <button className="btn small" onClick={() => makeWorkflow(p)}>
                {L('Jadikan workflow')}</button>}
          <button className="btn small" onClick={() => forget(p)}>
            {L('Lupakan pola ini')}</button>
        </div>
      </div>);
  };
  return (
    <div className="panel habit-panel">
      <h3>🔁 {L('Belajar dari caramu')}</h3>
      {nextStep && card(nextStep, true)}
      {routine && card(routine, false)}
      {notice && <p className="muted small" role="status">{notice}</p>}
      <p className="muted small">{L('Dihitung dari riwayat tool di perangkat ini — hanya nama tool dan urutannya, isi tulisanmu tidak dibaca. Saran ini dari aturan tetap, bukan AI. Menghapus riwayat akan menghapus pola ini juga. Pola bisa saja berasal dari langkah workflow yang pernah berjalan, dan bila mesin aplikasi dipakai bersama, pola semua pengguna tercampur karena riwayat tidak dipisah per pengguna. Saran hanya membuka tool atau menyimpan workflow saat kamu klik — tidak ada yang berjalan sendiri.')}</p>
      <div className="actions wrap">
        {hidden.length > 0 && (
          <button className="link-btn small" onClick={restoreForgotten}>
            {Lf('Tampilkan lagi pola yang dilupakan ({0})', hidden.length)}</button>)}
        <button className="link-btn small" onClick={turnOff}>
          {L('Matikan saran ini')}</button>
      </div>
    </div>
  );
}

// "Konteksku" (v5.45.0): latar tersimpan lokal (gaya brand,
// audiens, produk, catatan) yang dipilih sekali lalu otomatis ikut
// ke tool model AI. Di halaman tool isinya terlihat dan bisa
// dimatikan per pemakaian; hapus selalu dengan konfirmasi.
function KontekskuPanel() {
  const [list, setList] = useState<Konteks[]>(() => loadKonteksku());
  const [activeId, setActiveId] = useState(() => activeKontekskuId());
  const [form, setForm] = useState({ name: '', brand: '', audience: '', product: '', notes: '' });
  const [editingId, setEditingId] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Konteks | null>(null);
  const [notice, setNotice] = useState('');
  const persist = (next: Konteks[], nextActive: string) => {
    setList(next); saveKonteksku(next);
    setActiveId(nextActive); setActiveKontekskuId(nextActive);
  };
  const submit = () => {
    if (!form.name.trim()) {
      setNotice(L('Beri nama dulu untuk konteks ini, mis. "Kedai Kopiku".'));
      return;
    }
    setNotice('');
    if (editingId) {
      persist(list.map((k) => k.id === editingId ? { ...k, ...form, name: form.name.trim() } : k), activeId);
      setNotice(Lf('Konteksku "{0}" diperbarui.', form.name.trim()));
    } else {
      const created: Konteks = { id: `k-${Date.now()}`, ...form, name: form.name.trim() };
      persist([...list, created], created.id);
      setNotice(Lf('Konteksku "{0}" tersimpan dan langsung dipakai. Latar ini akan ikut ke tool model AI.', created.name));
    }
    setForm({ name: '', brand: '', audience: '', product: '', notes: '' });
    setEditingId('');
  };
  const field = (key: keyof typeof form, label: string, placeholder: string) => (
    <label className="field"><span>{L(label)}</span>
      <input value={form[key]} placeholder={L(placeholder)}
             onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  );
  return (
    <div className="panel konteksku-panel">
      <h3>🧭 {L('Konteksku')}</h3>
      <p className="muted small">{L('Simpan latar kamu sekali — gaya brand, audiens, produk — lalu latar itu otomatis ikut ke tool model AI, tidak perlu ditulis ulang tiap kali. Di halaman tool kamu bisa melihat isinya dan mematikannya untuk sekali pakai. Tersimpan hanya di browser perangkat ini; membersihkan data browser akan menghapusnya, dan konteks yang ikut tercatat apa adanya di Riwayat pemakaian itu.')}</p>
      {list.length > 0 && (
        <div className="list">
          {list.map((k) => (
            <div className="list-row" key={k.id}>
              <div className="grow">
                <strong>{k.name}</strong>
                {k.id === activeId && <> <span className="mode-badge llm">{L('Sedang dipakai')}</span></>}
                <div className="muted small">{formatKonteksku(k).split('\n').slice(1).join(' · ') || L('Belum ada isi latar.')}</div>
              </div>
              <div className="actions wrap">
                {k.id !== activeId && (
                  <button className="btn small" onClick={() => {
                    persist(list, k.id);
                    setNotice(Lf('Konteksku "{0}" sekarang yang dipakai.', k.name));
                  }}>{L('Pakai konteks ini')}</button>)}
                <button className="btn small" onClick={() => {
                  setEditingId(k.id);
                  setForm({ name: k.name, brand: k.brand, audience: k.audience, product: k.product, notes: k.notes });
                }}>{L('Ubah')}</button>
                <button className="btn small" onClick={() => setConfirmDelete(k)}>{L('Hapus')}</button>
              </div>
            </div>))}
        </div>)}
      {confirmDelete && (
        <div className="banner info" role="alertdialog">
          <p><strong>{Lf('Hapus Konteksku "{0}"?', confirmDelete.name)}</strong>{' '}
            {L('Latar ini akan hilang dari browser ini dan tidak bisa dikembalikan. Riwayat lama yang sudah memakainya tidak berubah.')}</p>
          <div className="actions">
            <button className="btn small primary" onClick={() => {
              persist(list.filter((k) => k.id !== confirmDelete.id),
                activeId === confirmDelete.id ? '' : activeId);
              setNotice(Lf('Konteksku "{0}" dihapus.', confirmDelete.name));
              setConfirmDelete(null);
            }}>{L('Ya, hapus')}</button>
            <button className="btn small" onClick={() => setConfirmDelete(null)}>{L('Batal')}</button>
          </div>
        </div>)}
      {activeId && (
        <button className="link-btn small" onClick={() => {
          persist(list, '');
          setNotice(L('Tidak ada Konteksku yang dipakai. Tool model AI berjalan tanpa latar tambahan.'));
        }}>{L('Tidak pakai konteks apa pun')}</button>)}
      <div className="konteksku-form">
        {field('name', 'Nama konteks *', 'Mis. Kedai Kopiku')}
        {field('brand', 'Gaya brand', 'Mis. santai, hangat, banyak emoji secukupnya')}
        {field('audience', 'Audiens', 'Mis. mahasiswa dan pekerja muda di kota ini')}
        {field('product', 'Produk', 'Mis. kopi susu 18rb, biji arabika lokal — tulis fakta apa adanya')}
        {field('notes', 'Catatan lain', 'Mis. jangan pakai kata "promo besar-besaran"')}
      </div>
      <div className="actions">
        <button className="btn small primary" onClick={submit}>
          {editingId ? L('Simpan perubahan') : L('Simpan Konteksku')}</button>
        {editingId && (
          <button className="btn small" onClick={() => {
            setEditingId('');
            setForm({ name: '', brand: '', audience: '', product: '', notes: '' });
          }}>{L('Batal ubah')}</button>)}
      </div>
      {notice && <p className="muted small" role="status">{notice}</p>}
    </div>
  );
}

function Dashboard({ go, edition, usage }: { go: Go; edition: Edition; usage: UsageStatus | null }) {
  const [system, setSystem] = useState<Record<string, unknown> | null>(null);
  const [apiUrlInput, setApiUrlInput] = useState(
    () => localStorage.getItem('ace-api-url') ?? '');
  useEffect(() => {
    if (edition !== 'public') {
      api<Record<string, unknown>>('/api/system').then(setSystem).catch(() => {});
    }
  }, [edition]);
  const [recent, setRecent] = useState<Project[]>([]);
  useEffect(() => {
    api<{ projects: Project[] }>('/api/projects')
      .then((d) => setRecent(d.projects.slice(0, 3))).catch(() => {});
  }, []);
  const favTools = (() => {
    try {
      const ids = JSON.parse(localStorage.getItem('ace-fav-tools') ?? '[]') as string[];
      return ids.map(toolOf).filter((tool): tool is Tool => Boolean(tool) && isToolReady(tool!, edition));
    } catch { return []; }
  })();
  const recentTools = (() => {
    try {
      const ids = JSON.parse(localStorage.getItem('ace-recent-tools') ?? '[]') as string[];
      return ids.map(toolOf).filter((tool): tool is Tool => Boolean(tool) && isToolReady(tool!, edition));
    } catch { return []; }
  })();
  const ollama = system?.ollama as { available?: boolean; models?: string[] } | undefined;
  const localTools = tools.filter((t) => t.execution_mode === 'local');
  const visibleTools = readyTools(tools, edition);
  const visibleStudios = studios.filter((studio) =>
    visibleTools.some((tool) => tool.studio === studio.id));
  const outcomePaths: {
    icon: string; title: string; result: string; examples: string;
    target: View; accent: string;
  }[] = [
    {
      icon: '▶',
      title: edition === 'public' ? L('Buat video pendek') : L('Video & Clipper'),
      result: edition === 'public'
        ? L('Dari ide atau naskah menjadi adegan, caption, dan video siap posting.')
        : L('Buat video dari ide/produk, atau tempel tautan video untuk menemukan klip berpotensi.'),
      examples: L('Buat video · clipper URL · subtitle · render'),
      target: edition === 'public' ? { kind: 'studio', id: 'creator' } : { kind: 'url-clipper' },
      accent: '#0284c7',
    },
    {
      icon: '↗', title: L('Promosi & jualan'),
      result: L('Ubah fakta produk menjadi hook, caption, CTA, dan materi affiliate yang jujur.'),
      examples: L('Paket produk · caption · QR · disclosure'),
      target: { kind: 'studio', id: 'affiliate' }, accent: '#b45309',
    },
    {
      icon: '◎', title: L('Konten & caption'),
      result: L('Siapkan ide, hook, caption, dan hashtag untuk posting berikutnya.'),
      examples: L('Ide · hook · caption · hashtag'),
      target: { kind: 'studio', id: 'creator' }, accent: '#7c3aed',
    },
    {
      icon: '✎', title: L('Tulis & perbaiki'),
      result: L('Rapikan tulisan, ringkas bahan, dan selesaikan dokumen kerja.'),
      examples: L('Artikel · email · ringkasan · dokumen'),
      target: { kind: 'studio', id: 'writing' }, accent: '#047857',
    },
    {
      icon: '◇', title: L('Desain visual'),
      result: L('Buat arah logo, palet, thumbnail, dan aset visual yang bisa dipakai.'),
      examples: L('Logo · palet · thumbnail · SVG'),
      target: { kind: 'studio', id: 'design' }, accent: '#be123c',
    },
    {
      icon: '♪', title: L('Musik & audio'),
      result: L('Tulis lirik, susun akor, dan siapkan bahan audio untuk karya berikutnya.'),
      examples: L('Lirik · akor · melodi · audio'),
      target: { kind: 'studio', id: 'music' }, accent: '#be185d',
    },
    {
      icon: '▣', title: L('Olah file & media'),
      result: edition === 'public'
        ? L('Lihat tool media yang belum tersedia di publik dan pilihan browser yang siap.')
        : L('Potong, ubah, kompres, dan periksa video, foto, atau audio di perangkatmu.'),
      examples: edition === 'public'
        ? L('Status media publik · tool browser')
        : L('Video · foto · audio · subtitle'),
      target: edition === 'public' ? { kind: 'explore' } : { kind: 'media' },
      accent: '#0f766e',
    },
  ];
  return (
    <section className="outcome-home">
      <div className="hero">
        <div className="hero-copy">
          <span className="hero-kicker">
            <span className="live-dot" aria-hidden="true" />
            {edition === 'public'
              ? Lf('{0} tools siap · tinggal pakai', readinessCounts.publicReady)
              : Lf('{0} tools · gratis & lokal', visibleTools.length)}
          </span>
          <h1>{L('Mau menyelesaikan')}<br /><span className="grad">{L('apa hari ini?')}</span></h1>
          <p>{L('Pilih hasil yang kamu butuhkan. Aplikasi akan mengarahkanmu ke alur dan tool yang tepat—tanpa harus menghafal katalog.')}</p>
          <div className="hero-actions">
            <button className="btn primary hero-primary" onClick={() => go({ kind: 'product-content' })}>
              {L('Buat paket konten produk')} <span aria-hidden="true">→</span>
            </button>
            <button className="btn hero-secondary" onClick={() => go({ kind: 'explore' })}>
              {L('Lihat semua tools')}
            </button>
          </div>
          <div className="hero-proof" aria-label={L('Ringkasan kesiapan')}>
            <span><strong>{visibleTools.length}</strong> {edition === 'public' ? L('tools siap') : 'tools'}</span>
            <span><strong>{localTools.length}</strong> {edition === 'public' ? L('di browser · bukan AI') : L('jalan tanpa model')}</span>
            {edition === 'public'
              ? <span><strong>{usage ? usage.requests_remaining : '—'}</strong> {L('sisa jatah AI')}</span>
              : <span><strong>{ollama?.available ? ollama.models?.length ?? 0 : '—'}</strong> {L('model lokal')}</span>}
          </div>
        </div>
        <div className="hero-outcome" aria-label={L('Contoh hasil Paket Konten Produk')}>
          <div className="hero-outcome-head">
            <span>{L('Jalur utama')}</span>
            <span>{L('Siap posting')}</span>
          </div>
          <p className="hero-outcome-hook">{L('“Botol minum kok bisa dilipat?”')}</p>
          <div className="hero-outcome-lines">
            <span><b>0–3 dtk</b>{L('Hook yang membuat orang berhenti')}</span>
            <span><b>3–18 dtk</b>{L('Skrip dari fakta produkmu')}</span>
            <span><b>{L('Caption')}</b>{L('CTA, hashtag, dan disclosure')}</span>
          </div>
          <button className="hero-outcome-link" onClick={() => go({ kind: 'product-content' })}>
            {L('Mulai dari produkmu')} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <section className="outcome-section" aria-labelledby="outcome-title">
        <div className="outcome-section-head">
          <div>
            <span className="page-eyebrow">{L('Pilih berdasarkan hasil')}</span>
            <h2 id="outcome-title">{L('Langsung ke pekerjaanmu')}</h2>
          </div>
          <button className="link-btn" onClick={() => go({ kind: 'explore' })}>
            {Lf('Jelajahi {0} tools', visibleTools.length)} →
          </button>
        </div>
        <div className="outcome-grid">
          {outcomePaths.map((path) => (
            <button key={path.title} className="outcome-card"
                    style={{ '--accent': path.accent } as React.CSSProperties}
                    onClick={() => go(path.target)}>
              <span className="outcome-icon" aria-hidden="true">{path.icon}</span>
              <span className="outcome-copy">
                <strong>{path.title}</strong>
                <span>{path.result}</span>
                <small>{path.examples}</small>
              </span>
              <span className="outcome-arrow" aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </section>

      <div className="home-ask-head">
        <span className="page-eyebrow">{L('Belum yakin mulai dari mana?')}</span>
        <h2>{L('Ceritakan saja kebutuhanmu')}</h2>
        <p>{L('Tulis dengan bahasa santai. Aplikasi akan menyarankan jalur dan tool yang paling masuk akal.')}</p>
      </div>
      <HomeChat go={go} tools={visibleTools} studios={visibleStudios} edition={edition} />

      <HabitPanel go={go} edition={edition} />

      <KontekskuPanel />

      {edition !== 'public' && system && !ollama?.available && (
        <div className="banner info">
          <strong>{firstRunBanner()[0]}</strong> {firstRunBanner()[1]}{' '}
          <button className="link-btn inline" onClick={() => go({ kind: 'models' })}>
            {firstRunBanner()[2]}</button>
        </div>)}

      {edition === 'public' ? (
        <div className="banner info">
          <strong>{Lf('{0} dari {1} tools siap di edisi publik.', readinessCounts.publicReady, readinessCounts.total)}</strong>{' '}
          {Lf('{0} tool media belum tersedia karena worker media publik belum siap, jadi tidak ditawarkan sebagai bisa dipakai. Tool browser tetap bisa dipakai tanpa jatah AI.', readinessCounts.mediaUnavailable)}
        </div>
      ) : (<>
        <h2 className="section-title">{L('Mulai dari sini')}</h2>
        <ReadinessPanel />
      </>)}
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
        ] as [string, string][]).filter(([id]) => { const tool = toolOf(id); return tool && isToolReady(tool, edition); }).map(([id, label]) => (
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
                  <div className="muted small">{L('Terakhir diubah')}{' '}
                    {new Date(p.updated_at).toLocaleString(currentLang() === 'en' ? 'en-US' : 'id-ID')}</div></div>
                <button className="btn small" onClick={() => go({ kind: 'projects' })}>{L('Buka')}</button>
              </div>))}
          </div>
        </>)}

      <section className="catalog-layer" aria-label={L('Katalog lengkap')}>
        <div>
          <span className="page-eyebrow">{L('Lapisan kedua')}</span>
          <h2>{L('Butuh tool yang spesifik?')}</h2>
          <p>{Lf('Katalog lengkap tetap ada: {0} tools siap dijelajahi dan dicari berdasarkan nama, hasil, atau cara kerjanya.', visibleTools.length)}</p>
        </div>
        <div className="catalog-layer-actions">
          <button className="btn" onClick={() => go({ kind: 'explore' })}>
            {L('Buka katalog')} →
          </button>
          <div className="catalog-studio-links">
            {visibleStudios.map((s) => (
              <button key={s.id} className="link-btn"
                      onClick={() => go({ kind: 'studio', id: s.id })}>
                {s.name.replace('AI ', '').replace(' Studio', '')}
              </button>
            ))}
          </div>
        </div>
      </section>

      <h2 className="section-title">{t('noModelTools')}</h2>
      <p className="muted">{L('Tools berikut langsung bekerja sekarang juga — tidak perlu memasang model AI apa pun.')}</p>
      <div className="tool-grid">{localTools.map((t) => <ToolCard key={t.id} tool={t} go={go} edition={edition} />)}</div>
      {edition !== 'public' && (<>
        <h2 className="section-title">{t('quickUtils')}</h2>
        <QuickUtilities />
      </>)}
      <BrowserImageStudio />
    </section>
  );
}

function Explore({ go, query, edition }: {
  go: Go; query: string; edition: Edition;
}) {
  const [studio, setStudio] = useState('all');
  const [mode, setMode] = useState('all');
  const visibleTools = readyTools(tools, edition);
  const visibleStudios = studios.filter((item) =>
    visibleTools.some((tool) => tool.studio === item.id));
  const matches = (tool: Tool) => matchesAwam(query,
    `${tool.name} ${tool.id} ${tool.studio} ${tool.description} ${tool.description_en ?? ''} ${tool.deliverable} ${tool.deliverable_en ?? ''}`);
  const filtered = useMemo(() => visibleTools.filter((tool) =>
    (studio === 'all' || tool.studio === studio)
    && (mode === 'all' || tool.execution_mode === mode)
    && matches(tool)),
  // visibleTools diturunkan dari katalog statis + edition.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [studio, mode, query, edition]);
  const unavailable = edition === 'public' && mode === 'all'
    ? unavailablePublicTools(tools).filter((tool) =>
        (studio === 'all' || tool.studio === studio) && matches(tool))
    : [];
  const modeOptions: [string, string][] = edition === 'public'
    ? [['all', L('Semua yang siap')], ['local', L('Di browser · bukan AI')],
       ['llm', L('AI terpusat')]]
    : [['all', L('Semua mode')], ['local', L('Lokal tanpa model')],
       ['llm', L('Model AI lokal')], ['media', L('Olahan media')]];
  return (
    <section className="catalog-page">
      <div className="page-head">
        <span className="page-eyebrow">{visibleTools.length} tools · {visibleStudios.length} studio</span>
        <h1 className="page-title">{t('allTools')}</h1>
      </div>
      <p className="muted">{edition === 'public'
        ? Lf('Menampilkan {0} dari {1} tools yang siap di edisi publik. {2} tool media belum tersedia dan dikelompokkan terpisah di bawah tanpa tombol jalankan.', filtered.length, visibleTools.length, readinessCounts.mediaUnavailable)
        : Lf('Menampilkan {0} dari {1} tools. Saring berdasarkan studio atau cara kerjanya, atau cari lewat kotak pencarian di atas.', filtered.length, tools.length)}</p>
      <div className="filters catalog-filters">
        <button className={studio === 'all' ? 'chip active' : 'chip'} onClick={() => setStudio('all')}>{L('Semua studio')}</button>
        {visibleStudios.map((item) => (
          <button key={item.id} className={studio === item.id ? 'chip active' : 'chip'}
                  onClick={() => setStudio(item.id)}>{item.icon} {item.name}</button>))}
      </div>
      <div className="filters">
        {modeOptions.map(([value, label]) => (
          <button key={value} className={mode === value ? 'chip active' : 'chip'}
                  onClick={() => setMode(value)}>{label}</button>))}
      </div>
      {filtered.length === 0
        ? <div className="empty">
            <p>{edition === 'public' && unavailable.length > 0
              ? L('Tidak ada tool siap yang cocok. Tool media yang cocok ada di kelompok belum tersedia di bawah.')
              : L('Tidak ada tool yang cocok dengan pencarian dan saringanmu. Coba kata yang lebih umum, misalnya "caption" atau "video".')}</p>
            <button className="btn small" onClick={() => { setStudio('all'); setMode('all'); }}>{L('Tampilkan semua studio & mode')}</button>
          </div>
        : <div className="tool-grid">{filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} go={go} edition={edition} />))}</div>}
      {unavailable.length > 0 && (
        <section className="unavailable-tools" aria-label={L('Belum tersedia di edisi publik')}>
          <h2 className="section-title">{L('Segera — worker media beta')}</h2>
          <p className="muted">{Lf('{0} tool media ini belum bisa dijalankan di edisi publik. Kami tampilkan namanya supaya jelas batasnya, tanpa tombol jalankan palsu dan tanpa janji tanggal.', unavailable.length)}</p>
          <div className="tool-grid">
            {unavailable.map((tool) => (
              <UnavailableToolCard key={tool.id} tool={tool} />))}
          </div>
        </section>)}
    </section>
  );
}

function StudioPage({ go, studioId, edition }: {
  go: Go; studioId: string; edition: Edition;
}) {
  const studio = studioOf(studioId);
  if (!studio) return (
    <div className="empty">
      <p>{L('Studio yang kamu cari tidak ditemukan.')}</p>
      <button className="btn small" onClick={() => go({ kind: 'explore' })}>{L('Lihat semua tools')}</button>
    </div>);
  const studioTools = readyTools(tools, edition)
    .filter((tool) => tool.studio === studioId);
  const unavailable = edition === 'public'
    ? unavailablePublicTools(tools).filter((tool) => tool.studio === studioId)
    : [];
  const outcomeTitle: Record<string, string> = {
    creator: L('Konten & caption'),
    clipper: L('Buat video pendek'),
    affiliate: L('Promosi & jualan'),
    music: L('Musik & audio'),
    design: L('Desain visual'),
    writing: L('Tulis & perbaiki'),
  };
  return (
    <section className="pathway-page">
      <div className="studio-head" style={{ '--accent': studio.color } as React.CSSProperties}>
        <span className="studio-icon big" aria-hidden="true">{studio.icon}</span>
        <div>
          <span className="page-eyebrow">{studio.name} · {studioTools.length} tools</span>
          <h1 className="page-title">{outcomeTitle[studio.id] ?? studio.name}</h1>
          <p className="muted">{studioTagline(studio.id, studio.tagline)}</p>
        </div>
        {studio.id === 'affiliate' && (
          <button className="btn primary pathway-primary"
                  onClick={() => go({ kind: 'product-content' })}>
            {L('Mulai paket konten')} →
          </button>)}
        {studio.id === 'clipper' && edition !== 'public' && (
          <div className="actions wrap pathway-actions">
            <button className="btn primary pathway-primary"
                    onClick={() => go({ kind: 'url-clipper' })}>
              {L('Clipper dari URL')} →
            </button>
            <button className="btn pathway-primary"
                    onClick={() => go({ kind: 'shortvideo' })}>
              {L('Buat video pendek')}
            </button>
          </div>)}
      </div>
      {studioTools.length > 0
        ? <div className="tool-grid">{studioTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} go={go} edition={edition} />))}</div>
        : <div className="empty">
            <p>{L('Belum ada tool studio ini yang siap di edisi publik. Tool medianya menunggu worker media publik.')}</p>
            <button className="btn small" onClick={() => go({ kind: 'explore' })}>{L('Lihat tools yang siap')}</button>
          </div>}
      {unavailable.length > 0 && (
        <section className="unavailable-tools" aria-label={L('Belum tersedia di edisi publik')}>
          <h2 className="section-title">{L('Segera — worker media beta')}</h2>
          <p className="muted">{L('Tool berikut belum bisa dijalankan di edisi publik dan tidak mempunyai tombol jalankan.')}</p>
          <div className="tool-grid">
            {unavailable.map((tool) => (
              <UnavailableToolCard key={tool.id} tool={tool} />))}
          </div>
        </section>)}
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

function ToolPage({ toolId, go, edition }: { toolId: string; go: Go; edition: Edition }) {
  const tool = toolOf(toolId);
  const [inputs, setInputs] = useState<Record<string, string>>({ language: currentLang() === 'en' ? 'English' : 'Bahasa Indonesia' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ExecuteResult | null>(null);
  const [error, setError] = useState('');
  const [promptPreview, setPromptPreview] = useState('');
  const [notice, setNotice] = useState('');
  const [briefCheck, setBriefCheck] = useState<
    ReturnType<typeof analyzeBrief> | null>(null);
  const [isFav, setIsFav] = useState(() => {
    try { return (JSON.parse(localStorage.getItem('ace-fav-tools') ?? '[]') as string[]).includes(toolId); }
    catch { return false; }
  });
  // Konteksku aktif (v5.45.0): ikut transparan ke tool model AI,
  // bisa dimatikan untuk pemakaian ini tanpa menghapus konteksnya.
  const [konteks] = useState(() => activeKonteksku());
  const [pakaiKonteks, setPakaiKonteks] = useState(true);
  const effectiveInputs = (): Record<string, string> =>
    konteks && pakaiKonteks && tool?.execution_mode === 'llm'
      ? { ...inputs, konteksku_latar: formatKonteksku(konteks) }
      : inputs;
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
      <p>{L('Tool yang kamu cari tidak ditemukan.')}</p>
      <button className="btn small" onClick={() => go({ kind: 'explore' })}>{L('Lihat semua tools')}</button>
    </div>);
  const studio = studioOf(tool.studio);
  if (!isToolReady(tool, edition)) return (
    <section>
      <button className="link-btn" onClick={() => go({ kind: 'explore' })}>
        ← {L('Lihat tools yang siap')}</button>
      <div className="tool-head">
        <div>
          <h1 className="page-title">{tool.name}</h1>
          <p className="muted">{toolDescription(tool)}</p>
        </div>
        <span className="mode-badge media">{modeLabel(tool, edition)}</span>
      </div>
      <div className="empty">
        <p><strong>{L('Tool media ini belum tersedia di edisi publik.')}</strong></p>
        <p className="muted">{L('Worker media publik belum siap, jadi kami tidak menampilkan tombol jalankan palsu. Untuk sekarang tool ini hanya bisa dipakai di edisi lokal.')}</p>
        <button className="btn primary" onClick={() => go({ kind: 'explore' })}>
          {L('Lihat tools yang siap')}</button>
      </div>
    </section>);
  const browserTool = edition === 'public' && isBrowserTool(tool.id);

  const run = async (save: boolean) => {
    if (!(inputs.brief ?? '').trim()) {
      setError(L('Isi dulu kolom brief / topik / bahan utamanya ya.'));
      return;
    }
    setBusy(true); setError(''); setNotice(''); setPromptPreview('');
    try {
      if (browserTool) {
        // Jalur publik 7 tool ringan: murni browser, tanpa request API
        // eksekusi dan tanpa memotong jatah AI.
        setResult({
          output: runBrowserTool(tool.id, inputs),
          provider: 'browser-rule-based', model: '-',
        });
        return;
      }
      const data = await api<ExecuteResult>(`/api/skills/${tool.skill_id}/execute`, {
        method: 'POST',
        body: JSON.stringify({ inputs: effectiveInputs(), save_to_project: save }),
      });
      setResult(data);
      if (data.project_id) setNotice(L('Hasil tersimpan ke Proyek Saya.'));
    } catch (e) {
      if (e instanceof ApiError && (e.status === 503 || e.status === 429)) {
        const detail = e.detail as { detail: string; rendered_prompt?: { system: string; user: string } };
        setError(L(detail.detail));
        if (detail.rendered_prompt) {
          setPromptPreview(`${detail.rendered_prompt.system}\n\n---\n\n${detail.rendered_prompt.user}`);
        }
      } else {
        setError(e instanceof Error ? e.message : L('Terjadi kesalahan.'));
      }
    } finally { setBusy(false); }
  };

  const preview = async () => {
    try {
      const data = await api<{ system: string; user: string }>(
        `/api/skills/${tool.skill_id}/preview`,
        { method: 'POST', body: JSON.stringify({ inputs: effectiveInputs() }) });
      setPromptPreview(`${data.system}\n\n---\n\n${data.user}`);
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal membuat pratinjau.')); }
  };

  return (
    <section>
      <button className="link-btn" onClick={() => go({ kind: 'studio', id: tool.studio })}>
        ← {studio?.name}</button>
      <div className="tool-head">
        <div>
          <h1 className="page-title">{tool.name}</h1>
          <p className="muted">{toolDescription(tool)}</p>
          <p><strong>{L('Yang kamu dapat:')}</strong> {toolDeliverable(tool)}</p>
        </div>
        <span className={`mode-badge ${tool.execution_mode}`}>{modeLabel(tool, edition)}</span>
        <button className="btn small" type="button" onClick={toggleFav}>
          {isFav ? L('⭐ Favorit') : L('☆ Jadikan favorit')}</button>
      </div>
      <div className="banner info">{modeHelp(tool, edition)}
        {edition !== 'public' && tool.execution_mode === 'media' && (
          <> <button className="link-btn inline" onClick={() => go({ kind: 'media' })}>{L('Buka Media Lab →')}</button></>)}
        {edition !== 'public' && SCRIPT_TOOL_IDS.has(tool.id) && (
          <>{L(' Setelah naskahnya jadi, klik ')}<strong>{L('Kirim ke Video Pendek')}</strong>{L('di panel Hasil — naskahnya langsung terisi di alur Video Pendek, tinggal tambah gambar dan musik latar.')}</>)}
      </div>

      <div className="workspace">
        <form className="panel" noValidate onSubmit={(e) => { e.preventDefault(); run(false); }}>
          <p className="muted small">{L('Ceritakan kebutuhanmu dengan kata-katamu sendiri — makin jelas ceritanya (untuk siapa, gaya apa, tujuannya apa), makin bagus hasilnya. Kolom bertanda * wajib diisi.')}</p>
          <div className="actions">
            <button className="btn small" type="button" onClick={() => {
              const examples: Record<string, string> = {
                creator: L('Konten TikTok 30 detik tentang kopi rumahan untuk pemula, gaya santai dan lucu, tujuan: penonton menyimpan video ini.'),
                clipper: L('Video podcast 45 menit tentang bisnis kuliner, cari momen paling menarik untuk klip vertikal 30-60 detik.'),
                affiliate: L('Produk: botol minum 1 liter, bahan stainless, harga Rp89.000, garansi 1 tahun. Target: pekerja kantoran. Jangan menambah klaim di luar fakta ini.'),
                music: L('Lagu pop akustik ceria tentang semangat pagi, tempo sedang, untuk video motivasi 1 menit.'),
                design: L('Poster promo kedai kopi: diskon 20% setiap Senin, warna hangat cokelat-krem, gaya minimalis.'),
                writing: L('Email sopan ke pelanggan tentang keterlambatan pengiriman 2 hari karena cuaca, sertakan permintaan maaf dan solusi.'),
              };
              setInputs({ ...inputs, brief: examples[tool.studio] ?? examples.creator });
            }}>{L('✨ Isi contoh, tinggal ubah')}</button>
          </div>
          {tool.inputs.map((input) => (
            <label key={input.name} className="field">
              <span>{L(input.label)}{input.required ? ' *' : ''}</span>
              {input.type === 'textarea' ? (
                <textarea rows={input.name === 'brief' ? 6 : 3} required={input.required}
                  placeholder={input.placeholder ? L(input.placeholder) : undefined} value={inputs[input.name] ?? ''}
                  onChange={(e) => setInputs({ ...inputs, [input.name]: e.target.value })} />
              ) : input.type === 'select' ? (
                <select value={inputs[input.name] ?? ''}
                        onChange={(e) => setInputs({ ...inputs, [input.name]: e.target.value })}>
                  <option value="">{L('— pilih —')}</option>
                  {input.options?.map((o) => <option key={o} value={o}>{L(o)}</option>)}
                </select>
              ) : (
                <input placeholder={input.placeholder ? L(input.placeholder) : undefined} value={inputs[input.name] ?? ''}
                       onChange={(e) => setInputs({ ...inputs, [input.name]: e.target.value })} />
              )}
            </label>
          ))}
          {konteks && tool.execution_mode === 'llm' && (
            <div className="banner info konteksku-box">
              <label className="konteksku-check">
                <input type="checkbox" checked={pakaiKonteks}
                       onChange={(e) => setPakaiKonteks(e.target.checked)} />
                <span>{Lf('Ikutkan Konteksku "{0}" (gaya brand, audiens, produk yang kamu simpan di Beranda)', konteks.name)}</span>
              </label>
              <details>
                <summary>{L('Lihat isi latar yang ikut')}</summary>
                <pre className="konteksku-isi">{formatKonteksku(konteks)}</pre>
                <p className="muted small">{L('Latar ini ikut persis seperti tertulis di atas dan tercatat di Riwayat pemakaian ini. Lepas centangnya bila tidak mau ikut sekali ini — konteks tersimpanmu tidak terhapus.')}</p>
              </details>
            </div>
          )}
          <div className="actions">
            <button className="btn small" type="button" onClick={() => {
              if (!(inputs.brief ?? '').trim()) {
                setError(L('Isi dulu kolom brief / topik / bahan utamanya ya.'));
                setBriefCheck(null);
                return;
              }
              setError('');
              setBriefCheck(analyzeBrief(inputs.brief ?? ''));
            }}>{L('🧭 Bantu periksa tulisanku')}</button>
            <span className="muted small">{L('Tulis saja dengan kata-katamu sendiri — santai, singkatan, campur Inggris juga boleh. Tool ini diajari menafsirkan maksudmu, bukan menuntut tulisan baku.')}</span>
          </div>
          {briefCheck && (
            <div className="banner info" role="status">
              <strong>{L('Pemahaman dari tulisanmu (aturan tetap, bukan AI):')}</strong>
              <ul>
                {briefCheck.map((c) => (
                  <li key={c.key}>
                    {c.found ? '✅ ' : '💡 '}
                    {c.found ? L({
                      audience: 'Untuk siapa — sudah kamu sebutkan.',
                      style: 'Gaya/bahasa — sudah kamu sebutkan.',
                      goal: 'Tujuan — sudah kamu sebutkan.',
                      platform: 'Platform — sudah kamu sebutkan.',
                      length: 'Panjang/durasi — sudah kamu sebutkan.',
                    }[c.key]) : L({
                      audience: 'Untuk siapa — belum terbaca. Ini untuk siapa? (mis. pemula, ibu-ibu, pekerja kantoran)',
                      style: 'Gaya/bahasa — belum terbaca. Gayanya mau seperti apa? (mis. santai, lucu, formal)',
                      goal: 'Tujuan — belum terbaca. Tujuannya apa? (mis. biar disimpan, biar orang beli)',
                      platform: 'Platform — belum terbaca. Mau diposting di mana? (mis. TikTok, IG, YouTube)',
                      length: 'Panjang/durasi — belum terbaca. Sepanjang apa? (mis. 30 detik, 200 kata)',
                    }[c.key])}
                  </li>
                ))}
              </ul>
              <span className="muted small">{L('Pemeriksaan ini hanya mengenali kata penanda di tulisanmu — tulisanmu tidak diubah dan tidak ada isi yang dikarang. Kamu boleh langsung klik Buat Hasilnya; menambahkan yang belum terbaca biasanya membuat hasil lebih pas.')}</span>
            </div>
          )}
          <div className="actions">
            <button className="btn primary" disabled={busy} type="submit">
              {busy ? t('making') : t('makeResult')}</button>
            {!browserTool && <button className="btn" disabled={busy} type="button" onClick={() => run(true)}>{L('Buat + Simpan ke Proyek')}</button>}
            {edition !== 'public' && <button className="btn ghost" type="button" onClick={preview}>{L('Lihat Prompt (untuk pengguna lanjut)')}</button>}
          </div>
          {edition !== 'public'
            ? <p className="muted small">{L('Tool ini punya instruksi khusus sendiri yang bisa kamu lihat dan ubah di menu Instruksi Tool.')}</p>
            : browserTool
              ? <p className="muted small">{L('Hasil dibuat langsung di browser ini. Salin atau unduh hasilnya bila mau menyimpannya.')}</p>
              : <p className="muted small">{L('Hasil AI memakai jatah harianmu. Simpan ke Proyek bila mau membukanya lagi nanti.')}</p>}
        </form>

        <div className="panel output-panel">
          <div className="output-head">
            <h3>{L('Hasil')}</h3>
            {result && (
              <div className="actions">
                <button className="btn small" onClick={() => {
                  navigator.clipboard.writeText(result.output); setNotice(L('Hasil disalin.'));
                }}>{L('Salin')}</button>
                <button className="btn small"
                        onClick={() => downloadText(`${tool.id}.md`, result.output)}>{L('Unduh .md')}</button>
                <button className="btn small"
                        onClick={() => downloadText(`${tool.id}.txt`, result.output, 'text/plain')}>{L('Unduh .txt')}</button>
                {edition !== 'public' && SCRIPT_TOOL_IDS.has(tool.id) && (
                  <button className="btn small primary" onClick={() => {
                    const extracted = extractScriptForShortVideo(result.output);
                    go({ kind: 'shortvideo', script: extracted.script,
                         title: extracted.title, fromTool: tool.name });
                  }}>{L('Kirim ke Video Pendek')}</button>)}
              </div>)}
          </div>
          {notice && <div className="banner ok">{notice}</div>}
          {error && <div className="banner warn">{error}</div>}
          {result ? (
            <>
              <p className="muted small">{result.provider === 'browser-rule-based'
                ? L('Dibuat langsung di browsermu dengan aturan tetap (bukan AI); jatah AI tidak berkurang')
                : result.provider === 'local-rule-based'
                  ? L('Dibuat di perangkatmu dengan aturan tetap (bukan AI)')
                  : result.provider === 'media-lab'
                    ? L('Petunjuk olah file di Media Lab (bukan hasil karangan)')
                    : edition === 'public'
                      ? L('Dibuat AI terpusat')
                      : Lf('Dibuat model AI lokal{0}', result.model && result.model !== '-' ? ` (${result.model})` : '')}</p>
              <Markdown text={result.output} />
            </>
          ) : !error && <div className="empty">{L('Hasilmu akan muncul di sini. Isi kolom di sebelah kiri, lalu klik "Buat Hasilnya". Hasil bisa disalin, diunduh, atau disimpan sebagai proyek.')}</div>}
          {promptPreview && !result && SCRIPT_TOOL_IDS.has(tool.id) && (
            <p className="muted small">{L('Ini baru prompt panduannya, belum naskah jadi — jadi belum ada yang dikirim ke Video Pendek. Tombol “Kirim ke Video Pendek” muncul setelah naskah nyata dibuat dengan model AI lokalmu.')}</p>)}
          {promptPreview && (
            <details open={!result}>
              <summary>{L('Prompt yang dirender untuk model')}</summary>
              <pre className="prompt-box">{promptPreview}</pre>
              <button className="btn small" onClick={() => {
                navigator.clipboard.writeText(promptPreview); setNotice(L('Prompt disalin.'));
              }}>{L('Salin prompt')}</button>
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
      .catch(() => setError(L('Mesin aplikasi belum menyala — daftar instruksi tool tidak bisa dimuat. Nyalakan lewat file mulai di folder proyek.')));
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
      setNotice(result.valid ? L('Instruksi skill tersimpan & valid.')
                             : L('Tersimpan, tetapi skill kini tidak valid — periksa manifest.'));
      load();
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal menyimpan.')); }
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
      setError(ok ? '' : L('Tidak ada skill baru yang terimpor (mungkin sudah ada atau tidak valid).'));
      load();
    } catch { setError(L('File impor bukan JSON yang valid.')); }
  };

  const filtered = skills.filter((s) =>
    `${s.name} ${s.description} ${s.id}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <section>
      <h1 className="page-title">{t('instructions')}</h1>
      <p className="muted">{L('Marketplace lokal: ')}{skills.length}{L(' skill deklaratif (manifest YAML + instruksi Markdown, tanpa kode yang bisa dieksekusi). Impor/ekspor untuk berbagi dengan komunitas.')}</p>
      {error && <div className="banner warn">{error}</div>}
      <div className="actions wrap">
        <input className="grow" placeholder={L('Cari skill…')} value={query}
               onChange={(e) => setQuery(e.target.value)} />
        <button className="btn" onClick={exportAll}>{L('Ekspor Semua Skill (.json)')}</button>
        <label className="btn file-btn">{L('Impor Skill')}<input type="file" accept=".json" hidden
                 onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
        </label>
      </div>
      {detail && (
        <div className="panel">
          <div className="output-head">
            <h3>{detail.name} <span className="muted">v{detail.version}</span></h3>
            <div className="actions">
              <button className="btn small" onClick={() => go({ kind: 'tool', id: detail.tool_id })}>{L('Buka Tool')}</button>
              <button className="btn small ghost" onClick={() => setDetail(null)}>{L('Tutup')}</button>
            </div>
          </div>
          <p className="muted">{L('Izin: ')}{detail.permissions.join(', ') || '—'}{L(' · Mode: ')}{detail.execution_mode}</p>
          {notice && <div className="banner ok">{notice}</div>}
          {editing ? (
            <>
              <label className="field"><span>{L('Instruksi skill (Markdown) — manifest & izin tidak berubah')}</span>
                <textarea rows={18} value={draft} onChange={(e) => setDraft(e.target.value)} /></label>
              <div className="actions">
                <button className="btn primary" onClick={saveInstructions}>{L('Simpan Instruksi')}</button>
                <button className="btn ghost" onClick={() => { setDraft(detail.instructions); setEditing(false); }}>{L('Batal')}</button>
              </div>
            </>
          ) : (
            <>
              <pre className="prompt-box">{detail.instructions}</pre>
              <button className="btn" onClick={() => setEditing(true)}>{L('Edit Instruksi Skill')}</button>
              {versions.length > 0 && (
                <>
                  <h4>{L('Riwayat versi instruksi')}</h4>
                  <div className="list">
                    {versions.map((v) => (
                      <div key={v.id} className="list-row">
                        <div className="grow muted small">
                          {new Date(v.created_at).toLocaleString(currentLang() === 'en' ? 'en-US' : 'id-ID')} ·{' '}
                          {v.instructions.slice(0, 80)}…</div>
                        <button className="btn small" onClick={async () => {
                          await api(`/api/skills/${detail.id}/versions/${v.id}/restore`,
                                    { method: 'POST' });
                          showDetail(detail.id);
                          setNotice(L('Versi lama dipulihkan (versi sebelumnya tetap terarsip).'));
                        }}>{L('Pulihkan')}</button>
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
                {!s.valid && <span className="danger">{L(' · TIDAK VALID: ')}{s.errors.join('; ')}</span>}</div>
              <div className="muted small">{L(s.description)}</div>
            </div>
            <button className="btn small" onClick={() => showDetail(s.id)}>{L('Instruksi')}</button>
            <button className={`btn small ${s.enabled ? '' : 'ghost'}`} onClick={() => toggle(s.id)}>
              {s.enabled ? L('Aktif') : L('Nonaktif')}</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function AgentsPage({ go, edition }: { go: Go; edition: Edition }) {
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
  const { focusedSection, openSection } = useSectionFocus({
    'wf-jadwal': 'wf-jalankan', 'wf-manual': 'wf-jalankan',
    'wf-hapus': 'wf-jalankan' });
  type Template = { id: string; name: string; description: string; steps: string[] };
  const [templates, setTemplates] = useState<Template[]>([]);
  useEffect(() => {
    api<{ templates: Template[] }>('/api/workflows/templates')
      .then((d) => setTemplates(d.templates.filter((tpl) =>
        tpl.steps.every((skillId) => {
          const tool = tools.find((item) => item.skill_id === skillId);
          return tool && isToolReady(tool, edition);
        })))).catch(() => {});
  }, [edition]);

  type Schedule = { id: string; workflow_id: string; interval_minutes: number;
    enabled: boolean; next_run_at: string; last_status: string };
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const load = useCallback(() => {
    api<{ workflows: Workflow[] }>('/api/workflows').then((d) => setWorkflows(d.workflows)).catch(() => {});
    api<{ skills: SkillSummary[] }>('/api/skills')
      .then((d) => setSkills(d.skills.filter((skill) => {
        const tool = toolOf(skill.tool_id);
        return tool && isToolReady(tool, edition);
      }))).catch(() => {});
    api<{ schedules: Schedule[] }>('/api/schedules').then((d) => setSchedules(d.schedules)).catch(() => {});
  }, [edition]);
  useEffect(load, [load]);

  const save = async () => {
    setError('');
    try {
      await api('/api/workflows', { method: 'POST', body: JSON.stringify({
        name: name || L('Workflow tanpa nama'), steps: steps.map((skill_id) => ({ skill_id })) }) });
      setName(''); setSteps([]); load();
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal menyimpan workflow.')); }
  };
  type Manual = { workflow: Workflow; index: number; brief: string; output: string };
  const [manual, setManual] = useState<Manual | null>(null);
  const runManualStep = async (workflow: Workflow, index: number, stepBrief: string) => {
    setBusy(true); setError('');
    try {
      const skillId = workflow.steps[index].skill_id;
      const data = await api<{ output: string }>(`/api/skills/${skillId}/execute`, {
        method: 'POST',
        body: JSON.stringify({ inputs: { brief: stepBrief, language: currentLang() === 'en' ? 'English' : 'Bahasa Indonesia' } }) });
      setManual({ workflow, index, brief: stepBrief, output: data.output });
    } catch (e) {
      setError(e instanceof Error ? e.message : L('Langkah gagal.'));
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
        method: 'POST', body: JSON.stringify({ inputs: { brief, language: currentLang() === 'en' ? 'English' : 'Bahasa Indonesia' }, mode: wfMode, retries: 1 }) });
      setResults(data.results);
    } catch (e) { setError(e instanceof Error ? e.message : L('Workflow gagal.')); }
    finally { setBusy(false); }
  };
  const move = (index: number, dir: number) => {
    const next = [...steps];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSteps(next);
  };
  // Jadwalkan tanpa mentok (v5.39.0): pengguna yang belum punya alur
  // tersimpan bisa menjadwalkan langsung dari contoh alur atau dari
  // alur yang sedang disusun — alurnya disimpan dulu dalam langkah
  // konfirmasi yang sama, tidak ada yang berjalan sebelum pengguna
  // klik "Ya, jadwalkan". Form-nya bahasa awam (tiap hari dst.),
  // menggantikan prompt menit mentah yang lama.
  type SchedTarget = { kind: 'template'; tpl: Template }
    | { kind: 'builder' } | { kind: 'saved'; workflow: Workflow };
  const [schedTarget, setSchedTarget] = useState<SchedTarget | null>(null);
  const [schedInterval, setSchedInterval] = useState('1440');
  const [schedCustom, setSchedCustom] = useState('60');
  const [schedBrief, setSchedBrief] = useState('');
  const [schedNotice, setSchedNotice] = useState('');
  const [schedBusy, setSchedBusy] = useState(false);
  const openSchedule = (target: SchedTarget) => {
    setSchedTarget(target); setSchedBrief(brief);
    setSchedNotice(''); setError('');
  };
  const schedMinutes = schedInterval === 'custom'
    ? Number(schedCustom) : Number(schedInterval);
  const schedName = !schedTarget ? ''
    : schedTarget.kind === 'template' ? L(schedTarget.tpl.name)
    : schedTarget.kind === 'builder'
      ? (name.trim() || L('Workflow tanpa nama'))
      : schedTarget.workflow.name;
  const intervalLabel = (mins: number) => ({
    60: L('tiap jam'), 360: L('tiap 6 jam'), 720: L('tiap 12 jam'),
    1440: L('tiap hari'), 10080: L('tiap minggu'),
  } as Record<number, string>)[mins] ?? Lf('tiap {0} menit', mins);
  const confirmSchedule = async () => {
    if (!schedTarget || schedBusy) return;
    setSchedBusy(true); setError('');
    try {
      let workflowId = schedTarget.kind === 'saved'
        ? schedTarget.workflow.id : '';
      if (!workflowId) {
        const created = await api<{ id: string }>('/api/workflows', {
          method: 'POST', body: JSON.stringify({
            name: schedTarget.kind === 'template'
              ? schedTarget.tpl.name
              : (name.trim() || L('Workflow tanpa nama')),
            steps: (schedTarget.kind === 'template'
              ? schedTarget.tpl.steps : steps)
              .map((skill_id) => ({ skill_id })) }) });
        workflowId = created.id;
      }
      await api('/api/schedules', { method: 'POST', body: JSON.stringify({
        workflow_id: workflowId, interval_minutes: schedMinutes,
        inputs: { brief: schedBrief.trim(),
          language: currentLang() === 'en' ? 'English' : 'Bahasa Indonesia' } }) });
      if (schedTarget.kind === 'builder') { setName(''); setSteps([]); }
      setSchedNotice(Lf(
        'Jadwal tersimpan: "{0}" berjalan {1}. Lihat atau jeda kapan pun di Antrean terjadwal di bawah.',
        schedName, intervalLabel(schedMinutes)));
      setSchedTarget(null); load();
    } catch (e) {
      setError(e instanceof Error ? e.message : L('Gagal menjadwalkan alur.'));
    } finally { setSchedBusy(false); }
  };
  const scheduleForm = (kind: SchedTarget['kind']) => {
    if (!schedTarget || schedTarget.kind !== kind) return null;
    const valid = schedBrief.trim().length > 0
      && schedMinutes >= 5 && schedMinutes <= 10080;
    return (
      <div className="panel" id="wf-form-jadwal" style={{ marginTop: 12 }}>
        <h4>{Lf('Jadwalkan "{0}"', schedName)}</h4>
        <p className="muted small">{kind === 'saved'
          ? L('Alur ini akan berjalan sendiri secara berkala dengan bahan yang kamu tulis di bawah. Tidak ada yang berjalan sebelum kamu klik "Ya, jadwalkan".')
          : L('Alur ini akan disimpan dulu, lalu dijadwalkan berjalan sendiri secara berkala dengan bahan yang kamu tulis di bawah. Tidak ada yang berjalan sebelum kamu klik "Ya, jadwalkan".')}</p>
        <label className="field"><span>{L('Berjalan seberapa sering?')}</span>
          <select value={schedInterval}
                  onChange={(e) => setSchedInterval(e.target.value)}>
            <option value="60">{L('Tiap jam')}</option>
            <option value="360">{L('Tiap 6 jam')}</option>
            <option value="720">{L('Tiap 12 jam')}</option>
            <option value="1440">{L('Tiap hari')}</option>
            <option value="10080">{L('Tiap minggu')}</option>
            <option value="custom">{L('Atur sendiri (menit)')}</option>
          </select></label>
        {schedInterval === 'custom' && (
          <label className="field"><span>{L('Tiap berapa menit? (5 sampai 10080)')}</span>
            <input type="number" min={5} max={10080} value={schedCustom}
                   onChange={(e) => setSchedCustom(e.target.value)} /></label>)}
        <label className="field"><span>{L('Bahan langkah pertama tiap kali berjalan')}</span>
          <textarea rows={3} value={schedBrief}
            onChange={(e) => setSchedBrief(e.target.value)}
            placeholder={L('Mis. ide konten tentang kopi rumahan untuk pemula')} /></label>
        {!schedBrief.trim() && (
          <p className="muted small">{L('Isi bahannya dulu ya — tanpa bahan, alur tidak tahu mau mengerjakan apa tiap kali berjalan.')}</p>)}
        <p className="muted small">{L('Jadwal hanya berjalan saat mesin aplikasi menyala di komputermu. Bila komputer mati atau mesin aplikasi berhenti, jadwal menunggu dan berjalan sekali saat mesin menyala lagi, lalu lanjut berkala seperti biasa.')}</p>
        <div className="actions wrap">
          <button className="btn primary" disabled={!valid || schedBusy}
                  onClick={confirmSchedule}>{schedBusy ? L('Menjadwalkan…') : L('Ya, jadwalkan')}</button>
          <button className="btn ghost" disabled={schedBusy}
                  onClick={() => setSchedTarget(null)}>{L('Batal')}</button>
        </div>
      </div>);
  };

  return (
    <section>
      <h1 className="page-title">{t('workflow')}</h1>
      <p className="muted">{L('Satu klik, banyak pekerjaan selesai berurutan. Rangkai beberapa tool jadi satu alur otomatis — hasil langkah pertama jadi bahan langkah berikutnya. Contoh: Ide Konten → Hook → Caption → Hashtag. Mulai dari contoh siap pakai di bawah, atau buat sendiri.')}</p>
      {error && <div className="banner warn">{error}</div>}
      {schedNotice && <div className="banner">{schedNotice}</div>}
      <SentenceFinder page="workflow"
        label={'🧭 Ceritakan maumu di halaman ini (mis. "mau alurku jalan otomatis tiap hari")'}
        placeholder={'Mis. bikin workflow sendiri…'}
        examplesId={['mau alurku jalan otomatis tiap hari',
          'contoh alur siap pakai dong', 'bikin workflow sendiri',
          'jalankan alurku', 'lihat antrean terjadwal']}
        examplesEn={['run my workflow automatically every day',
          'show me a ready made workflow', 'create my own workflow',
          'run my workflow', 'see my scheduled queue']}
        onOpen={openSection} />
      <div className="workspace">
        <div className="panel">
          <div className={focusedSection === 'wf-contoh' ? 'focused-panel' : ''}
               id="wf-contoh" tabIndex={-1}>
          <h3 id="ace-workflow-templates">{L('Cara tercepat: contoh alur & runbook tim siap pakai')}</h3>
          <div className="list">
            {templates.map((tpl) => (
              <div key={tpl.id} className="list-row">
                <div className="grow"><strong>{L(tpl.name)}</strong>
                  <div className="muted small">{L(tpl.description)} ({tpl.steps.length} {L('langkah')})</div></div>
                <button className="btn small" onClick={() => {
                  setName(tpl.name); setSteps(tpl.steps);
                }}>{L('Pakai')}</button>
                <button className="btn small" onClick={() =>
                  openSchedule({ kind: 'template', tpl })}>{L('Jadwalkan')}</button>
              </div>))}
          </div>
          {scheduleForm('template')}
          </div>
          <div className={focusedSection === 'wf-buat' ? 'focused-panel' : ''}
               id="wf-buat" tabIndex={-1}>
          <h3>{L('Atau buat alurmu sendiri')}</h3>
          <label className="field"><span>{L('Nama workflow')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)}
                   placeholder={L('Mis. Pipeline konten TikTok')} /></label>
          <label className="field"><span>{L('Tambah langkah (pilih tool)')}</span>
            <div className="actions">
              <select className="grow" value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">{L('— pilih tool —')}</option>
                {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button className="btn" disabled={!pick}
                      onClick={() => { setSteps([...steps, pick]); setPick(''); }}>{L('Tambah')}</button>
            </div></label>
          <ol className="steps">
            {steps.map((skillId, i) => (
              <li key={i}>
                <span className="grow">{skills.find((s) => s.id === skillId)?.name ?? skillId}</span>
                <button className="btn small ghost" onClick={() => move(i, -1)}>↑</button>
                <button className="btn small ghost" onClick={() => move(i, 1)}>↓</button>
                <button className="btn small ghost"
                        onClick={() => setSteps(steps.filter((_, j) => j !== i))}>{L('Hapus')}</button>
              </li>))}
          </ol>
          {steps.length === 0 && <div className="empty">{L('Belum ada langkah. Pilih tool di atas lalu klik Tambah — urutan dari atas ke bawah adalah urutan pengerjaannya.')}</div>}
          <div className="actions wrap">
            <button className="btn primary" disabled={steps.length === 0} onClick={save}>{L('Simpan Alur Ini')}</button>
            <button className="btn" disabled={steps.length === 0}
                    onClick={() => openSchedule({ kind: 'builder' })}>{L('Simpan & Jadwalkan…')}</button>
          </div>
          {scheduleForm('builder')}
          </div>
        </div>

        <div className={`panel${['wf-jalankan', 'wf-jadwal', 'wf-manual',
          'wf-hapus'].includes(focusedSection) ? ' focused-panel' : ''}`}
             id="wf-jalankan" tabIndex={-1}>
          <h3>{L('Jalankan alur')}</h3>
          <label className="field"><span>{L('Cara menjalankan')}</span>
            <select value={wfMode} onChange={(e) => setWfMode(e.target.value)}>
              <option value="sequential">{L('Berurutan — output langkah jadi brief berikutnya')}</option>
              <option value="parallel">{L('Paralel — semua agent dari brief yang sama')}</option>
              <option value="manual">{L('Manual — setujui/edit output tiap langkah')}</option>
            </select></label>
          <label className="field"><span>{L('Ceritakan kebutuhanmu (bahan langkah pertama)')}</span>
            <textarea rows={4} value={brief} onChange={(e) => setBrief(e.target.value)}
              placeholder={L('Mis. ide konten tentang kopi rumahan untuk pemula')} /></label>
          <div className="list">
            {workflows.map((w) => (
              <div key={w.id} className="list-row">
                <div className="grow"><strong>{w.name}</strong>
                  <div className="muted small">{w.steps.length}{L(' langkah: ')}{w.steps
                    .map((s) => skills.find((k) => k.id === s.skill_id)?.name ?? s.skill_id)
                    .join(' → ')}</div></div>
                <button className="btn small primary" disabled={busy || !brief.trim()}
                        onClick={() => run(w.id)}>{busy ? L('Berjalan…') : L('Jalankan')}</button>
                <button className="btn small" onClick={() =>
                  openSchedule({ kind: 'saved', workflow: w })}>{L('Jadwalkan')}</button>
                <button className="btn small ghost" onClick={async () => {
                  await api(`/api/workflows/${w.id}`, { method: 'DELETE' }); load();
                }}>{L('Hapus')}</button>
              </div>))}
            {scheduleForm('saved')}
            {workflows.length === 0 && (
              <div className="empty">
                <p>{L('Belum ada alur otomatis tersimpan. Kamu tidak harus menyimpan dulu untuk menjadwalkan: klik tombol Jadwalkan pada contoh alur siap pakai, atau susun langkahmu lalu klik Simpan & Jadwalkan.')}</p>
                <button className="btn small" onClick={() =>
                  document.getElementById('ace-workflow-templates')?.scrollIntoView({ behavior: 'smooth' })}>{L('Lihat contoh alur siap pakai')}</button>
              </div>)}
          </div>
          <div className={focusedSection === 'wf-antrean' ? 'focused-panel' : ''}
               id="wf-antrean" tabIndex={-1}>
          <h3>{L('Antrean terjadwal')}</h3>
          <div className="list">
            {schedules.map((s) => (
              <div key={s.id} className="list-row">
                <div className="grow">
                  <strong>{workflows.find((w) => w.id === s.workflow_id)?.name ?? s.workflow_id}</strong>
                  <div className="muted small">{intervalLabel(s.interval_minutes)}{L(' · berikutnya')}{' '}
                    {new Date(s.next_run_at).toLocaleString(currentLang() === 'en' ? 'en-US' : 'id-ID')}
                    {s.last_status ? Lf(' · terakhir: {0}', L(s.last_status)) : ''}</div>
                </div>
                <button className="btn small" onClick={async () => {
                  await api(`/api/schedules/${s.id}/toggle`, { method: 'POST' }); load();
                }}>{s.enabled ? L('Jeda') : L('Aktifkan')}</button>
                <button className="btn small ghost" onClick={async () => {
                  await api(`/api/schedules/${s.id}`, { method: 'DELETE' }); load();
                }}>{L('Hapus')}</button>
              </div>))}
            {schedules.length === 0 && (
              <div className="empty">{L('Belum ada jadwal. Klik tombol "Jadwalkan" pada contoh alur siap pakai, pada alur yang sedang kamu susun, atau pada alur tersimpan supaya berjalan sendiri secara berkala. Jadwal hanya berjalan saat mesin aplikasi menyala di komputermu.')}</div>)}
          </div>
          </div>
        </div>
      </div>
      {manual && (
        <div className="panel">
          <h3>{L('Persetujuan langkah ')}{manual.index + 1}/{manual.workflow.steps.length}:{' '}
            {skills.find((s) => s.id === manual.workflow.steps[manual.index].skill_id)?.name
              ?? manual.workflow.steps[manual.index].skill_id}</h3>
          <p className="muted">{L('Periksa dan edit hasil ini. Versi yang Anda setujui menjadi brief langkah berikutnya.')}</p>
          <label className="field"><span>{L('Output langkah (bisa diedit)')}</span>
            <textarea rows={12} value={manual.output}
                      onChange={(e) => setManual({ ...manual, output: e.target.value })} /></label>
          <div className="actions wrap">
            <button className="btn primary" disabled={busy} onClick={approveManual}>
              {manual.index + 1 >= manual.workflow.steps.length
                ? L('Setujui & Selesai') : L('Setujui & Lanjut')}</button>
            <button className="btn" disabled={busy}
                    onClick={() => runManualStep(manual.workflow, manual.index, manual.brief)}>{L('Ulangi Langkah')}</button>
            <button className="btn ghost" disabled={busy} onClick={() => setManual(null)}>{L('Berhenti')}</button>
          </div>
        </div>)}
      {results.map((r) => (
        <div key={r.step} className="panel">
          <h3>{L('Langkah ')}{r.step}: {skills.find((s) => s.id === r.skill_id)?.name ?? r.skill_id}
            <span className={`mode-badge ${r.status === 'completed' ? 'local' : 'media'}`}>
              {r.status === 'completed' ? L('selesai') : L('gagal')}</span></h3>
          {r.output ? <Markdown text={r.output} />
            : <p className="muted">{typeof r.error === 'object' && r.error !== null &&
                'detail' in (r.error as Record<string, unknown>)
                ? L(String((r.error as Record<string, unknown>).detail)) : L('Langkah gagal.')}</p>}
        </div>))}
    </section>
  );
}

function ProjectsPage({ go, edition }: { go: Go; edition: Edition }) {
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
    setNotice(Lf('Proyek dari template "{0}" dibuat.', L(tpl.title))); load();
  };
  const [selected, setSelected] = useState<Project | null>(null);
  const [notice, setNotice] = useState('');
  const { focusedSection, openSection } = useSectionFocus({
    'proj-unduh': 'proj-daftar' });
  // Unduh langsung dari daftar (v5.36.0): tiap baris proyek punya
  // tombol Unduh yang membuka pilihan format yang sama persis dengan
  // ekspor di panel editor (endpoint yang sama), jadi proyek tidak
  // perlu dibuka dulu hanya untuk diunduh. Satu menu terbuka pada
  // satu waktu; panel kalimat bebas membuka menu proyek pertama yang
  // tampil dan memfokuskan tombolnya — format tetap dipilih sendiri
  // oleh pengguna, panel tidak mengunduh sendiri.
  const [downloadOpenId, setDownloadOpenId] = useState('');
  const visibleProjects = projects.filter((p) =>
    `${p.title} ${p.content} ${p.studio} ${(p.tags ?? []).join(' ')}`
      .toLowerCase().includes(query.toLowerCase())
    && (!tagFilter || (p.tags ?? []).includes(tagFilter)));
  const openProjectSection = (sectionId: string) => {
    if (sectionId === 'proj-unduh' && visibleProjects.length > 0) {
      setDownloadOpenId(visibleProjects[0].id);
    }
    openSection(sectionId);
  };
  const load = useCallback(() => {
    api<{ projects: Project[] }>('/api/projects').then((d) => setProjects(d.projects)).catch(() => {});
  }, []);
  useEffect(load, [load]);

  const [dirty, setDirty] = useState(false);
  const save = useCallback(async () => {
    if (!selected) return;
    await api(`/api/projects/${selected.id}`, { method: 'PUT', body: JSON.stringify(selected) });
    setDirty(false);
    setNotice(Lf('Tersimpan otomatis {0}.', new Date().toLocaleTimeString(currentLang() === 'en' ? 'en-US' : 'id-ID'))); load();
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
      <p className="muted">{edition === 'public'
        ? L('Proyekmu tersimpan di server edisi publik untuk akunmu, jadi bisa dibuka lagi saat kamu masuk. Brief yang kamu kirim ke tool AI terpusat terkirim ke layanan AI untuk diproses. Klik Buka untuk mengedit (perubahan tersimpan otomatis), atau klik Unduh untuk mengunduhnya langsung.')
        : L('Semua hasil kerjamu tersimpan aman di perangkat ini — tidak ada yang dikirim ke internet. Klik Buka untuk mengedit (perubahan tersimpan otomatis), atau klik Unduh pada proyek di daftar untuk mengunduhnya langsung tanpa membuka dulu.')}</p>
      {notice && <div className="banner ok">{notice}</div>}
      <SentenceFinder page="projects"
        label={'🧭 Ceritakan maumu di halaman ini (mis. "proyek lamaku mana ya")'}
        placeholder={'Mis. mau unduh proyekku jadi pdf…'}
        examplesId={['proyek lamaku mana ya',
          'mau unduh proyekku jadi pdf', 'mulai proyek baru dari contoh',
          'edit judul proyekku', 'hapus proyek yang lama']}
        examplesEn={['where is my old project',
          'download my project as pdf',
          'start a new project from a template',
          'edit my project title', 'delete an old project']}
        onOpen={openProjectSection} />
      <div className={`actions wrap${focusedSection === 'proj-contoh'
             ? ' focused-panel' : ''}`} id="proj-contoh" tabIndex={-1}
           style={{ marginBottom: 12 }}>
        <span className="muted">{L('Mulai proyek baru dari contoh:')}</span>
        {templates.map((tpl) => (
          <button key={tpl.id} className="btn small" onClick={() => useTemplate(tpl)}>
            {L(tpl.title)}</button>))}
      </div>
      {tagFilter && (
        <div className="banner info">{L('Filter tag: #')}{tagFilter}{' '}
          <button className="link-btn inline" onClick={() => setTagFilter('')}>{L('hapus filter')}</button></div>)}
      <input className={`grow${focusedSection === 'proj-cari'
               ? ' focused-panel' : ''}`} id="proj-cari"
             placeholder={L('Cari proyek (judul/isi/studio/tag)…')} value={query}
             onChange={(e) => setQuery(e.target.value)} style={{ marginBottom: 12, width: '100%',
                        background: 'var(--bg-soft)',
                        border: '1px solid var(--border)',
                        borderRadius: 10, padding: '10px 12px',
                        color: 'var(--text)' }} />
      <div className="workspace">
        <div className={`list${focusedSection === 'proj-daftar'
               ? ' focused-panel' : ''}`} id="proj-daftar" tabIndex={-1}>
          {visibleProjects.map((p, idx) => (
            <div key={p.id}>
            <div className="list-row">
              <div className="grow"><strong>{p.title}</strong>
                <div className="muted small">{p.studio} · {new Date(p.updated_at).toLocaleString(currentLang() === 'en' ? 'en-US' : 'id-ID')}
                  {(p.tags ?? []).map((tag) => (
                    <button key={tag} className="link-btn inline" style={{ marginLeft: 6 }}
                            onClick={() => setTagFilter(tag)}>#{tag}</button>))}</div></div>
              <button className="btn small" onClick={() => setSelected(p)}>{L('Buka')}</button>
              <button className="btn small" id={idx === 0 ? 'proj-unduh' : undefined}
                      aria-expanded={downloadOpenId === p.id}
                      aria-label={Lf('Unduh proyek {0}', p.title)}
                      onClick={() => setDownloadOpenId(
                        downloadOpenId === p.id ? '' : p.id)}>{L('Unduh')}</button>
              <button className="btn small ghost" onClick={async () => {
                await api(`/api/projects/${p.id}`, { method: 'DELETE' });
                if (selected?.id === p.id) setSelected(null); load();
              }}>{L('Hapus')}</button>
            </div>
            {downloadOpenId === p.id && (
              <div className="actions wrap" style={{ margin: '8px 0 2px' }}>
                <span className="muted small">{L('Unduh sebagai:')}</span>
                {['md', 'txt', 'json', 'docx', 'pdf'].map((fmt) => (
                  <a key={fmt} className="btn small"
                     aria-label={Lf('Unduh {0} sebagai .{1}', p.title, fmt)}
                     href={apiUrl(`/api/projects/${p.id}/export?format=${fmt}`)}>
                    {L(`Ekspor .${fmt}`)}</a>))}
              </div>)}
            </div>))}
          {projects.length === 0 && (
            <div className="empty">
              <p>{L('Belum ada proyek tersimpan. Cara termudah: buka tool, buat hasilnya, lalu pilih "Buat + Simpan ke Proyek". Atau mulai dari contoh proyek di atas.')}</p>
              <button className="btn small" onClick={() => go({ kind: 'explore' })}>{L('Jelajahi tools')}</button>
            </div>)}
        </div>
        <div className={`panel${focusedSection === 'proj-editor'
               ? ' focused-panel' : ''}`}
             id="proj-editor" tabIndex={-1}>
          {selected ? (
            <>
              <label className="field"><span>{L('Judul')}</span>
                <input value={selected.title}
                       onChange={(e) => edit({ title: e.target.value })} /></label>
              <label className="field"><span>{L('Tag (pisahkan koma, mis. tiktok, kopi, klien-a)')}</span>
                <input value={(selected.tags ?? []).join(', ')}
                       onChange={(e) => edit({ tags: e.target.value.split(',')
                         .map((s) => s.trim()).filter(Boolean) })} /></label>
              <label className="field"><span>{L('Isi (Markdown)')}</span>
                <textarea rows={16} value={selected.content}
                          onChange={(e) => edit({ content: e.target.value })} /></label>
              <div className="actions wrap" id="proj-ekspor" tabIndex={-1}>
                <button className="btn primary" onClick={save}>{dirty ? L('Simpan sekarang') : L('Tersimpan ✓')}</button>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=md`)}>{L('Ekspor .md')}</a>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=txt`)}>{L('Ekspor .txt')}</a>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=json`)}>{L('Ekspor .json')}</a>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=docx`)}>{L('Ekspor .docx')}</a>
                <a className="btn" href={apiUrl(`/api/projects/${selected.id}/export?format=pdf`)}>{L('Ekspor .pdf')}</a>
              </div>
              <h3>{L('Pratinjau')}</h3>
              <Markdown text={selected.content} />
            </>
          ) : <div className="empty">{L('Pilih proyek di sebelah kiri untuk mengeditnya. Untuk mengunduh, klik Unduh pada proyek di daftar — tidak perlu dibuka dulu. Belum punya proyek? Mulai dari contoh di atas, atau buat hasil dari tool lalu simpan.')}</div>}
        </div>
      </div>
    </section>
  );
}

function HistoryPage({ go, edition }: { go: Go; edition: Edition }) {
  const [items, setItems] = useState<Execution[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState('');
  // Saringan studio (v5.35.0): 'all', id studio, atau 'unknown' untuk
  // entri lama yang studionya tidak tercatat dan tool-nya tidak lagi
  // dikenal katalog — ditampilkan apa adanya, tidak ditebak.
  const [studioFilter, setStudioFilter] = useState('all');
  const [selected, setSelected] = useState<string[]>([]);
  // Hitungan per studio + jumlah yang cocok dari server (v5.37.0):
  // akurat untuk SELURUH riwayat, bukan hanya 1.000 terbaru yang
  // tampil. null = server lama/mock belum mengirimnya, hitung dari
  // baris yang tampil seperti sebelumnya.
  const [studioCounts, setStudioCounts] =
    useState<Record<string, number> | null>(null);
  const [matched, setMatched] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<{
    ids: string[]; all: boolean; count: number; label: string;
    studio?: string; q?: string;
  } | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  // Penanda permintaan: jawaban muat-berikutnya yang datang setelah
  // saringan/pencarian berubah tidak boleh mencampuri daftar baru.
  const requestRef = useRef(0);
  const { focusedSection, openSection } = useSectionFocus({
    'hist-hapus': 'hist-daftar' });
  // Saringan studio + pencarian dikerjakan server atas seluruh
  // riwayat; yang tampil 200 terbaru yang cocok dulu, lalu tombol
  // "Muat riwayat berikutnya" di bawah daftar memuat 200 lagi yang
  // lebih lama (v5.38.0) sampai semua yang cocok terjangkau —
  // termasuk melebihi 1.000. Pencarian ditunda sebentar agar tidak
  // meminta server tiap ketikan.
  const PAGE_SIZE = 200;
  const load = useCallback(() => {
    const token = ++requestRef.current;
    setLoadingMore(false);
    const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
    if (studioFilter !== 'all') params.set('studio', studioFilter);
    if (query.trim()) params.set('q', query.trim());
    api<{ executions: Execution[]; total?: number; matched?: number;
          studio_counts?: Record<string, number> }>(
      `/api/executions?${params.toString()}`)
      .then((d) => {
        if (requestRef.current !== token) return;
        setItems(d.executions);
        setTotal(d.total ?? d.executions.length);
        setMatched(typeof d.matched === 'number' ? d.matched : null);
        setStudioCounts(d.studio_counts ?? null);
        setSelected((prev) => prev.filter(
          (id) => d.executions.some((item) => item.id === id)));
      }).catch(() => {});
  }, [studioFilter, query]);
  useEffect(() => {
    const timer = setTimeout(load, query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);
  const loadMore = () => {
    if (loadingMore) return;
    const token = requestRef.current;
    const params = new URLSearchParams({
      limit: String(PAGE_SIZE), offset: String(items.length) });
    if (studioFilter !== 'all') params.set('studio', studioFilter);
    if (query.trim()) params.set('q', query.trim());
    setLoadingMore(true);
    setError('');
    api<{ executions: Execution[]; total?: number; matched?: number;
          studio_counts?: Record<string, number> }>(
      `/api/executions?${params.toString()}`)
      .then((d) => {
        if (requestRef.current !== token) return;
        setItems((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          return [...prev,
            ...d.executions.filter((item) => !seen.has(item.id))];
        });
        setTotal(d.total ?? total);
        setMatched(typeof d.matched === 'number' ? d.matched : matched);
        setStudioCounts(d.studio_counts ?? studioCounts);
      })
      .catch(() => {
        if (requestRef.current === token) {
          setError(L('Riwayat berikutnya belum bisa dimuat. ' +
            'Coba lagi sebentar lagi.'));
        }
      })
      .finally(() => {
        if (requestRef.current === token) setLoadingMore(false);
      });
  };
  const studioOfItem = (item: Execution): string => {
    if (item.studio && studioOf(item.studio)) return item.studio;
    return toolOf(item.tool_id)?.studio ?? 'unknown';
  };
  const countOf = (studioId: string) => studioCounts
    ? (studioCounts[studioId] ?? 0)
    : items.filter((item) => studioOfItem(item) === studioId).length;
  const unknownCount = countOf('unknown');
  const filtered = studioFilter !== 'all' || query.trim() !== '';
  const visible = items.filter((item) =>
    (studioFilter === 'all' || studioOfItem(item) === studioFilter) &&
    (`${toolOf(item.tool_id)?.name ?? ''} ${item.tool_id} ` +
     `${studioOf(studioOfItem(item))?.name ?? ''} ${item.output ?? ''}`)
      .toLowerCase().includes(query.toLowerCase()));
  const visibleIds = visible.map((item) => item.id);
  // Jumlah yang benar-benar cocok saringan/pencarian (bisa melebihi
  // baris yang tampil); server lama/mock: hitung dari yang tampil.
  const matchedCount = matched ?? visible.length;
  const allVisibleSelected = visible.length > 0 &&
    visibleIds.every((id) => selected.includes(id));
  const toggleSelected = (id: string) => setSelected((prev) =>
    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  const doDelete = async () => {
    if (!confirm) return;
    setError('');
    try {
      const r = await api<{ deleted: number }>('/api/executions/delete', {
        method: 'POST',
        body: JSON.stringify(confirm.all
          ? { all: true }
          : confirm.studio !== undefined || confirm.q !== undefined
            ? { studio: confirm.studio ?? '', q: confirm.q ?? '' }
            : { ids: confirm.ids }),
      });
      setNotice(Lf('{0} riwayat terhapus.', r.deleted));
      setSelected([]);
      setConfirm(null);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message
        : L('Riwayat belum bisa dihapus. Coba lagi sebentar lagi.'));
      setConfirm(null);
    }
  };
  // Panel kalimat bebas: saran studio langsung memasang saringannya
  // (aman, bisa dibatalkan lewat tombol Semua); saran hapus hanya
  // mengarahkan ke tombolnya — panel tidak menghapus sendiri.
  const openHistorySection = (sectionId: string) => {
    if (sectionId.startsWith('hist-studio-')) {
      setStudioFilter(sectionId.slice('hist-studio-'.length));
      openSection('hist-studio');
      return;
    }
    openSection(sectionId);
  };
  const shortStudio = (s: Studio) => {
    const idLabel: Record<string, string> = {
      music: 'Musik', design: 'Desain' };
    if (currentLang() !== 'en' && idLabel[s.id]) return idLabel[s.id];
    return s.name.replace('AI ', '').replace(' Studio', '');
  };
  return (
    <section>
      <h1 className="page-title">{t('history')}</h1>
      <p className="muted">{edition === 'public'
        ? L('Riwayat pemakaian akunmu, tersimpan di server edisi publik. Brief yang kamu kirim ke AI terpusat tercatat di sini beserta hasilnya; kamu bisa menghapusnya kapan pun.')
        : L('Riwayat eksekusi skill di perangkat ini.')}</p>
      <SentenceFinder page="history"
        label={'🧭 Ceritakan maumu di halaman ini (mis. "hasil kemarin mana ya")'}
        placeholder={'Mis. hapus riwayat lama…'}
        examplesId={['hasil kemarin mana ya', 'riwayat musik aja',
          'cari riwayat caption', 'buka lagi toolnya',
          'hapus semua riwayat']}
        examplesEn={['find my old result', 'music history only',
          'search my history', 'open that tool again',
          'clear my history']}
        onOpen={openHistorySection} />
      <input className={focusedSection === 'hist-cari' ? 'focused-panel' : ''}
             id="hist-cari"
             placeholder={L('Cari riwayat (tool/output)…')} value={query}
             onChange={(e) => setQuery(e.target.value)}
             style={{ marginBottom: 12, width: '100%',
                        background: 'var(--bg-soft)',
                        border: '1px solid var(--border)',
                        borderRadius: 10, padding: '10px 12px',
                        color: 'var(--text)' }} />
      <div className={`filters${focusedSection === 'hist-studio'
             ? ' focused-panel' : ''}`}
           id="hist-studio" tabIndex={-1}
           aria-label={L('Saring riwayat per studio')}>
        <button className={studioFilter === 'all' ? 'chip active' : 'chip'}
                onClick={() => setStudioFilter('all')}>
          {Lf('Semua ({0})', total)}</button>
        {studios.map((s) => (
          <button key={s.id}
                  className={studioFilter === s.id ? 'chip active' : 'chip'}
                  onClick={() => setStudioFilter(s.id)}>
            {s.icon} {shortStudio(s)} ({countOf(s.id)})</button>))}
        {unknownCount > 0 && (
          <button className={studioFilter === 'unknown'
                    ? 'chip active' : 'chip'}
                  onClick={() => setStudioFilter('unknown')}>
            {Lf('Studio tidak tercatat ({0})', unknownCount)}</button>)}
      </div>
      {unknownCount > 0 && (
        <p className="muted small">{Lf('Ada {0} riwayat lama yang studionya tidak tercatat dan tool-nya tidak dikenal lagi, jadi tidak kami tebak studionya — riwayat itu tetap tampil di Semua dan di tombol Studio tidak tercatat.', unknownCount)}</p>)}
      <div className={`actions wrap${focusedSection === 'hist-hapus'
             ? ' focused-panel' : ''}`}
           id="hist-hapus" tabIndex={-1} style={{ marginTop: 12 }}>
        <span className="muted small">
          {Lf('Menampilkan {0} dari {1} riwayat.', visible.length, total)}
        </span>
        <button className="btn small" disabled={visible.length === 0}
                onClick={() => setSelected(allVisibleSelected
                  ? selected.filter((id) => !visibleIds.includes(id))
                  : [...new Set([...selected, ...visibleIds])])}>
          {allVisibleSelected
            ? L('Batalkan pilihan yang tampil')
            : L('Pilih semua yang tampil')}</button>
        <button className="btn small" disabled={selected.length === 0}
                onClick={() => setConfirm({
                  ids: selected, all: false, count: selected.length,
                  label: L('yang dipilih') })}>
          {Lf('Hapus yang dipilih ({0})', selected.length)}</button>
        <button className="btn small ghost"
                disabled={filtered ? matchedCount === 0 : total === 0}
                onClick={() => setConfirm(filtered
                  ? { ids: [], all: false, count: matchedCount,
                      studio: studioFilter === 'all' ? '' : studioFilter,
                      q: query.trim(),
                      label: L('yang cocok dengan saringan/pencarianmu') }
                  : { ids: [], all: true, count: total,
                      label: L('semua riwayatmu') })}>
          {filtered
            ? Lf('Hapus semua yang cocok ({0})', matchedCount)
            : Lf('Hapus semua riwayat ({0})', total)}</button>
      </div>
      {confirm && (
        <div className="banner warn" role="alertdialog"
             aria-label={L('Konfirmasi hapus riwayat')}>
          <p><strong>{Lf('Hapus {0} riwayat {1}?', confirm.count,
            confirm.label)}</strong></p>
          <p>{L('Riwayat yang dihapus tidak bisa dikembalikan. Proyek Saya dan file yang sudah kamu unduh tidak ikut terhapus.')}</p>
          <span className="actions wrap">
            <button className="btn small" autoFocus
                    onClick={() => setConfirm(null)}>{L('Batal')}</button>
            <button className="btn small primary" onClick={doDelete}>
              {Lf('Ya, hapus {0} riwayat', confirm.count)}</button>
          </span>
        </div>)}
      {matchedCount > visible.length && (
        <p className="muted small">{Lf('Ada {0} riwayat yang cocok; yang tampil {1} terbaru. Klik tombol Muat riwayat berikutnya di bawah daftar untuk melihat yang lebih lama, atau persempit saringan/pencarian.', matchedCount, visible.length)}</p>)}
      {notice && <div className="banner ok">{notice}</div>}
      {error && <div className="banner warn">{error}</div>}
      <div className={`list${['hist-daftar', 'hist-hapus']
             .includes(focusedSection) ? ' focused-panel' : ''}`}
           id="hist-daftar" tabIndex={-1}>
        {visible.map((item) => {
          const itemStudio = studioOf(studioOfItem(item));
          const toolName = toolOf(item.tool_id)?.name ?? item.skill_id;
          return (
          <div key={item.id} className="list-row">
            <input type="checkbox" checked={selected.includes(item.id)}
                   aria-label={Lf('Pilih riwayat {0}', toolName)}
                   onChange={() => toggleSelected(item.id)}
                   style={{ width: 20, height: 20, flex: 'none',
                            accentColor: 'var(--accent)' }} />
            <div className="grow">
              <strong>{toolName}</strong>
              <div className="muted small">{new Date(item.created_at).toLocaleString(currentLang() === 'en' ? 'en-US' : 'id-ID')} ·
                {' '}{itemStudio
                  ? `${itemStudio.icon} ${shortStudio(itemStudio)}`
                  : L('Studio tidak tercatat')} ·
                {' '}{L(item.status)} · {item.provider}{item.model && item.model !== '-' ? ` / ${item.model}` : ''}</div>
              <div className="muted small clamp">{item.output.slice(0, 180)}</div>
            </div>
            {item.tool_id && <button className="btn small"
              onClick={() => go({ kind: 'tool', id: item.tool_id })}>{L('Buka Tool')}</button>}
            <button className="btn small ghost" onClick={async () => {
              await api(`/api/executions/${item.id}`, { method: 'DELETE' }); load();
            }}>{L('Hapus')}</button>
          </div>); })}
        {total === 0 && (
          <div className="empty">
            <p>{L('Belum ada riwayat. Setiap tool yang kamu jalankan akan tercatat di sini, jadi mudah dibuka lagi.')}</p>
            <button className="btn small" onClick={() => go({ kind: 'explore' })}>{L('Coba tool pertamamu')}</button>
          </div>)}
        {total > 0 && visible.length === 0 && (
          <div className="empty">
            <p>{L('Tidak ada riwayat yang cocok dengan saringan atau pencarianmu. Coba tampilkan semuanya lagi.')}</p>
            <button className="btn small" onClick={() => {
              setQuery(''); setStudioFilter('all');
            }}>{L('Tampilkan semua riwayat')}</button>
          </div>)}
      </div>
      {matchedCount > items.length && (
        <div className="actions" style={{ marginTop: 12 }}>
          <button className="btn" disabled={loadingMore}
                  onClick={loadMore}>
            {loadingMore
              ? L('Memuat riwayat berikutnya…')
              : Lf('Muat {0} riwayat berikutnya (sisa {1})',
                   Math.min(PAGE_SIZE, matchedCount - items.length),
                   matchedCount - items.length)}</button>
        </div>)}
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

function ModelsPage({ go }: { go: Go }) {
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
        method: 'POST', body: JSON.stringify({ inputs: { language: currentLang() === 'en' ? 'English' : 'Bahasa Indonesia' } }) });
      setBench(Lf('Model {0}: {1} kata dalam {2} detik (±{3} kata/detik)',
        d.model, d.words, d.elapsed_seconds, d.words_per_second) + `\n\n${d.sample}`);
    } catch (e) {
      setBench(e instanceof Error ? e.message : L('Tes kecepatan gagal. Coba lagi sebentar lagi.'));
    } finally { setBenchBusy(false); }
  };
  useEffect(() => {
    api<ModelInfo>('/api/models').then(setInfo)
      .catch(() => setError(L('Mesin aplikasi belum menyala, jadi status otak AI belum bisa diperiksa. Nyalakan lewat file mulai di folder proyek, lalu muat ulang halaman ini.')));
  }, []);
  const copyCommand = async (command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(command);
    } catch { setCopied(''); }
  };
  const plainTier: Record<number, string> = {
    4: L('Ringan — untuk perangkat sederhana'),
    8: L('Seimbang — pilihan terbaik untuk kebanyakan orang'),
    16: L('Lebih pintar — untuk tulisan panjang'),
    32: L('Sangat pintar — butuh perangkat kuat'),
  };
  const fitting = info?.recommendations.filter((r) => r.fits_this_device) ?? [];
  const best = fitting.length > 0 ? fitting[fitting.length - 1] : null;
  const ready = Boolean(info?.ollama.available && info.ollama.models.length > 0);
  return (
    <section>
      <h1 className="page-title">{t('models')}</h1>
      <p className="muted">{L('Model AI adalah “otak” yang menulis teks untuk tool seperti pembuat script, caption, dan artikel. Otak ini berjalan')}<strong>{L('di perangkatmu sendiri')}</strong>{L('lewat aplikasi gratis bernama Ollama — tanpa biaya, tanpa kirim data ke internet.')}</p>
      <p className="muted small">{L('Belum punya model? Tidak apa-apa. Media Lab dan tool lokal tetap bisa dipakai, dan tool teks akan menampilkan prompt siap pakai beserta panduannya — tidak pernah hasil karangan.')}</p>
      {error && <div className="banner warn">{error}</div>}
      {info && (
        <>
          <div className="panel">
            <h3>{ready
              ? <>{L('Siap dipakai ')}<span className="mode-badge local">{L('model terdeteksi')}</span></>
              : <>{L('Belum siap ')}<span className="mode-badge media">{L('model belum terdeteksi')}</span></>}</h3>
            <p className="muted">
              {ready
                ? L('Tool teks sudah bisa membuat hasil langsung di perangkatmu.')
                : L('Ikuti 3 langkah di bawah ini sekali saja. Setelah itu model terdeteksi otomatis.')}
              {info.ram_gb ? Lf(' RAM perangkatmu terdeteksi {0} GB — rekomendasi di bawah sudah disesuaikan.', info.ram_gb) : ''}
            </p>
            {info.ollama.models.length > 0 && (
              <p>{L('Model yang sudah terpasang: ')}{info.ollama.models.map((m) => <code key={m}>{m} </code>)}</p>)}
            {!ready && (
              <ol>
                <li><strong>{L('Pasang Ollama')}</strong>{L(' dari ')}<a href="https://ollama.com" target="_blank" rel="noreferrer">ollama.com</a>{L(' (gratis, untuk Windows/macOS/Linux), lalu buka aplikasinya.')}</li>
                <li><strong>{L('Unduh satu model')}</strong>{L(' yang cocok untuk perangkatmu — salin perintah pada rekomendasi di bawah, tempel di Terminal (macOS/Linux) atau Command Prompt (Windows), lalu tekan Enter. Unduhannya beberapa GB, jadi pakai Wi-Fi bila bisa.')}</li>
                <li><strong>{L('Muat ulang halaman ini')}</strong>{L(' — status di atas akan berubah jadi “Siap dipakai”.')}</li>
              </ol>)}
            {best && !ready && (
              <div>
                <p><strong>{L('Rekomendasi untuk perangkatmu:')}</strong> {plainTier[best.min_ram_gb] ?? best.class}.
                  {' '}{L('Untuk Bahasa Indonesia, model keluarga Qwen dan Llama ukuran ini biasanya paling luwes.')}</p>
                <p><code>ollama pull {best.examples[0]}</code>{' '}
                  <button className="btn small ghost" onClick={() => copyCommand(`ollama pull ${best.examples[0]}`)}>
                    {copied === `ollama pull ${best.examples[0]}` ? L('Tersalin ✓') : L('Salin perintah')}</button></p>
              </div>)}
            <div className="actions">
              <button className="btn" disabled={benchBusy || !ready}
                      onClick={runBenchmark}>
                {benchBusy ? L('Sedang menguji…') : L('Tes Kecepatan (opsional)')}</button>
            </div>
            <p className="muted small">{L('Tes kecepatan hanya untuk melihat berapa kata per detik yang bisa ditulis modelmu. Tidak wajib, dan tidak mengubah apa pun.')}</p>
            {bench && <pre className="prompt-box">{bench}</pre>}
            <details>
              <summary>{L('Untuk pengguna lanjut')}</summary>
              <p className="muted small">{L('Alamat Ollama: ')}<code>{info.ollama.url}</code>{L('. Provider eksternal (OpenAI-compatible) bersifat opsional dan tidak pernah menjadi syarat fungsi inti:')}{' '}{info.external.available ? `${L('aktif')} (${info.external.models.join(', ')})` : L('nonaktif')}
                {' '}— {L(info.external.note)}</p>
              <div className="actions">
                <button className="btn" onClick={() => go({ kind: 'settings', focusExternal: true })}>
                  {L('Pasang / ubah di Pengaturan')}</button>
              </div>
            </details>
          </div>
          <h2 className="section-title">{L('Pilih ukuran model sesuai RAM perangkatmu')}</h2>
          <p className="muted small">{L('Makin besar model, makin pintar dan luwes bahasanya — tapi makin berat dan lambat. Pilih yang terbesar yang masih muat di RAM perangkatmu.')}</p>
          <div className="tool-grid">
            {info.recommendations.map((r) => (
              <div key={r.class} className="panel">
                <h3>{plainTier[r.min_ram_gb] ?? r.class}</h3>
                <p className="muted small">{L(r.class)}{L(' · butuh RAM ±')}{r.min_ram_gb} GB
                  {r.fits_this_device
                    ? <span className="mode-badge local">{L('muat di perangkat ini')}</span>
                    : info.ram_gb
                      ? <span className="mode-badge media">{L('RAM perangkat ini belum cukup')}</span>
                      : null}</p>
                {r.examples.map((m) => (
                  <p key={m}><code>ollama pull {m}</code>{' '}
                    <button className="btn small ghost" onClick={() => copyCommand(`ollama pull ${m}`)}>
                      {copied === `ollama pull ${m}` ? L('Tersalin ✓') : L('Salin')}</button></p>))}
                <p className="muted small">{L(r.note)}</p>
              </div>))}
          </div>
          <p className="muted small">{L('Periksa lisensi tiap model sebelum penggunaan komersial — tidak semua model open-weight bebas untuk semua keperluan.')}</p>
        </>)}
    </section>
  );
}

function MediaPage() {
  const [file, setFile] = useState<File | null>(null);
  const [operation, setOperation] = useState('vertical-9-16');
  const [opSearch, setOpSearch] = useState('');
  const [opSentence, setOpSentence] = useState('');
  const [opSuggestions, setOpSuggestions] =
    useState<MediaOpSuggestion[] | null>(null);
  const [opClarify, setOpClarify] =
    useState<NeedClarification | null>(null);
  // Operasi berpanel sendiri (v5.29.0): saran 'panel:...' membuka
  // panelnya (scroll + fokus + sorotan), bukan memilih operasi daftar.
  const [focusedPanel, setFocusedPanel] = useState('');
  const panelSuggestions: Record<string, { label: string; targetId: string;
      focusId?: string }> = {
    'panel:transcription': {
      label: L('Transkripsi & Subtitle Lokal (Whisper)'),
      targetId: 'media-panel-transcription' },
    'panel:remove-background': {
      label: L('Hapus Latar Gambar Lokal (U2Net)'),
      targetId: 'media-panel-remove-background' },
    'panel:watermark': {
      label: L('Watermark teks'),
      targetId: 'media-panel-watermark', focusId: 'media-watermark-text' },
    // Panel khusus lain (v5.30.0): klik saran menggeser, menyorot,
    // dan memfokuskan panel/bagiannya.
    'panel:pdf': {
      label: L('PDF Assistant Lokal'),
      targetId: 'media-panel-pdf' },
    'panel:ocr': {
      label: L('OCR Gambar Lokal'),
      targetId: 'media-panel-ocr' },
    'panel:meme': {
      label: L('Teks Meme (atas/bawah)'),
      targetId: 'media-panel-merge-video' },
    'panel:slideshow': {
      label: L('Slideshow dari beberapa gambar (2-20, zoom halus + crossfade)'),
      targetId: 'media-panel-slideshow' },
    'panel:collage': {
      label: L('Buat Kolase Grid'),
      targetId: 'media-panel-slideshow' },
    'panel:quote-card': {
      label: L('Kartu Kutipan 1080×1080'),
      targetId: 'media-panel-merge-video' },
    'panel:merge-video': {
      label: L('Gabung dengan video kedua (file di atas + file ini, hasil 720p)'),
      targetId: 'media-panel-merge-video' },
    'panel:trim-segment': {
      label: L('Potong segmen (detik mulai – selesai)'),
      targetId: 'media-panel-trim-segment' },
    'panel:auto-clipper': {
      label: L('Auto-Clipper — Usulan Klip Otomatis'),
      targetId: 'media-panel-auto-clipper' },
    'panel:smart-crop': {
      label: L('Smart Crop Wajah & Label Pembicara'),
      targetId: 'media-panel-smart-crop' },
    'panel:music-generator': {
      label: L('Generator Musik Lokal (Backing Track)'),
      targetId: 'media-panel-music-generator' },
    'panel:burn-caption': {
      label: L('Bakar Caption ke Video & Unduh'),
      targetId: 'media-panel-tools' },
    'panel:bpm': {
      label: L('Deteksi BPM'),
      targetId: 'media-panel-tools' },
    // Bagian tersisa (v5.31.0): antrean, periksa hasil, PiP,
    // ekstrak frame, sebelum/sesudah, audiogram, label pembicara,
    // geser subtitle, potong per menit, musik latar, probe.
    'panel:batch-queue': {
      label: L('Antrean Banyak File'),
      targetId: 'media-panel-batch-queue' },
    'panel:review-result': {
      label: L('Periksa Hasil Sebelum Posting'),
      targetId: 'media-panel-review-result' },
    'panel:pip': {
      label: L('PiP (video kecil di pojok)'),
      targetId: 'media-panel-merge-video' },
    'panel:extract-frames': {
      label: L('Ekstrak frame (ZIP JPG)'),
      targetId: 'media-panel-merge-video' },
    'panel:before-after': {
      label: L('Sebelum/Sesudah (2 gambar)'),
      targetId: 'media-panel-merge-video' },
    'panel:audiogram': {
      label: L('Audiogram (audio+gambar) & Unduh'),
      targetId: 'media-panel-merge-video' },
    'panel:speaker-labels': {
      label: L('Transkripsi + Label Pembicara'),
      targetId: 'media-panel-smart-crop' },
    'panel:shift-subtitle': {
      label: L('Geser Waktu Subtitle (detik) & Unduh SRT+VTT'),
      targetId: 'media-panel-shift-subtitle' },
    'panel:split-60': {
      label: L('Potong per 60 detik (ZIP)'),
      targetId: 'media-panel-merge-video' },
    'panel:background-music': {
      label: L('Musik latar untuk video (file utama = video, file ini = musik)'),
      targetId: 'media-panel-background-music' },
    'panel:probe': {
      label: L('Probe Media'),
      targetId: 'media-panel-main' },
  };
  const openPanelSuggestion = (opId: string) => {
    const panel = panelSuggestions[opId];
    if (!panel) return;
    setFocusedPanel(opId);
    document.getElementById(panel.targetId)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      document.getElementById(panel.focusId ?? panel.targetId)?.focus();
    }, 350);
  };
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
  // Hasil media terakhir ditampilkan dulu di aplikasi (pemutar video/
  // audio atau pratinjau foto) di samping unduhan otomatis alur lama,
  // supaya pengguna bisa memeriksa hasilnya tanpa membuka file.
  const [mediaResults, setMediaResults] = useState<MediaResult[]>([]);
  const mediaResultsRef = useRef<MediaResult[]>([]);
  const showMediaResult = (blob: Blob, downloadName: string,
      title: string, download = true) => {
    const result = makeMediaResult(blob, downloadName, title);
    const previous = mediaResultsRef.current;
    const next = [result, ...previous].slice(0, 4);
    previous.slice(3).forEach((old) => URL.revokeObjectURL(old.url));
    mediaResultsRef.current = next;
    setMediaResults(next);
    if (download) {
      const link = document.createElement('a');
      link.href = result.url;
      link.download = downloadName;
      link.click();
    }
    window.setTimeout(() => {
      document.getElementById('media-results-panel')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return result;
  };
  const closeMediaResult = (result: MediaResult) => {
    URL.revokeObjectURL(result.url);
    const next = mediaResultsRef.current.filter((r) => r.id !== result.id);
    mediaResultsRef.current = next;
    setMediaResults(next);
  };
  useEffect(() => () => {
    mediaResultsRef.current.forEach((r) => URL.revokeObjectURL(r.url));
  }, []);
  const operations: [string, string][] = [
    ['vertical-9-16', 'Video → vertikal 9:16 (1080×1920)'],
    ['square-1-1', 'Video → persegi 1:1 (1080×1080)'],
    ['landscape-16-9', 'Video → landscape 16:9 (1920×1080)'],
    ['extract-audio-mp3', 'Ekstrak audio → MP3'],
    ['audio-to-wav', 'Audio → WAV'],
    ['thumbnail-jpg', 'Ambil thumbnail frame pertama → JPG'],
    ['compress-video', 'Kompres video (H.264 CRF 28)'],
    ['silence-remove-audio', L('Hapus jeda hening audio → MP3')],
    ['normalize-loudness-mp3', 'Normalisasi volume audio ke -14 LUFS → MP3 (standar platform, bukan AI)'],
    ['normalize-loudness-video', 'Normalisasi volume video ke -14 LUFS → MP4 (standar platform, bukan AI)'],
    ['gif-from-video', 'Video → GIF animasi (10 detik pertama, 480px)'],
    ['contact-sheet-jpg', L('Contact sheet 12 frame → JPG (tinjauan visual cepat)')],
    ['speed-2x', 'Percepat video 2x (pitch audio tetap)'],
    ['speed-05x', 'Perlambat video 0.5x (pitch audio tetap)'],
    ['audio-fade-mp3', 'Fade in/out audio → MP3 (2s masuk, 3s keluar)'],
    ['rotate-90', 'Putar video 90° (perbaiki video HP miring)'],
    ['rotate-270', 'Putar video 270°'],
    ['mirror-video', 'Cerminkan video horizontal (flip selfie)'],
    ['waveform-png', L('Waveform audio → PNG (posting podcast/musik)')],
    ['spectrogram-png', 'Spektrogram audio → PNG'],
    ['denoise-audio-mp3', 'Kurangi noise audio → MP3 (FFT klasik, bukan AI)'],
    ['denoise-video', 'Kurangi noise audio video → MP4 (FFT klasik)'],
    ['voice-clarity-mp3', L('Jernihkan suara bicara → MP3 (EQ+kompresi+normalisasi)')],
    ['loop-3x', 'Ulangi klip 3× (loop pendek sosmed)'],
    ['boomerang', L('Boomerang maju-mundur (tanpa audio)')],
    ['grade-vivid', L('Color grade: vivid (warna menyala)')],
    ['grade-warm', 'Color grade: hangat (warm)'],
    ['grade-cool', 'Color grade: sejuk (cool)'],
    ['grade-bw', L('Color grade: hitam-putih sinematik')],
    ['grade-vintage', 'Color grade: vintage film'],
    ['strip-metadata', L('Hapus metadata video (privasi: GPS/perangkat)')],
    ['strip-metadata-audio', L('Hapus metadata audio → MP3')],
    ['image-strip-metadata', L('Hapus metadata/EXIF gambar → JPG')],
    ['image-resize-1080', L('Resize gambar 1080×1080 (feed persegi)')],
    ['image-resize-story', L('Resize gambar 1080×1920 (story/reels)')],
    ['image-resize-thumb', L('Resize gambar 1280×720 (thumbnail YouTube)')],
    ['video-sharpen', 'Pertajam video (filter klasik)'],
    ['video-blur', L('Blur video (sensor latar)')],
    ['video-reverse', 'Balik video + audio (reverse)'],
    ['pitch-up', 'Naikkan nada audio +3 semitone → MP3'],
    ['pitch-down', 'Turunkan nada audio −3 semitone → MP3'],
    ['audio-reverb', L('Tambah reverb vokal → MP3')],
    ['vocal-center-mp3', L('Ambil vokal tengah stereo → MP3 (klasik, bukan AI)')],
    ['instrumental-side-mp3', L('Kurangi vokal tengah → instrumental MP3 (klasik, bukan AI)')],
    ['image-convert-png', L('Gambar → PNG')],
    ['image-convert-jpg', L('Gambar → JPG')],
    ['image-compress', L('Kompres gambar → JPG kualitas 55')],
    ['image-upscale-2x', L('Perbesar gambar 2× (Lanczos, bukan AI)')],
    ['image-upscale-4x', L('Perbesar gambar 4× (Lanczos, bukan AI)')],
    ['image-grayscale', L('Gambar hitam-putih → JPG')],
    ['image-sepia', L('Gambar sepia vintage → JPG')],
    ['image-vivid', L('Gambar lebih hidup (warna+kontras+tajam) → JPG')],
    ['image-blur-bg-square', L('Gambar persegi latar blur (posting sosmed) → JPG')],
    ['image-flip-horizontal', L('Cerminkan gambar horizontal (flip selfie) → JPG')],
    ['image-flip-vertical', L('Balik gambar vertikal (atas-bawah) → JPG')],
    ['image-rotate-90', L('Putar gambar 90° searah jarum jam → JPG')],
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
    matchesAwam(opSearch, `${value} ${label} ${opLabel(value, label)}`));
  // Kalimat samar di panel Media Lab ditanya dulu (v5.41.0, pola
  // Beranda v5.40.0): klik pilihan menggabungkan kata pengguna
  // apa adanya dengan kata pilihan itu.
  const findOps = (text: string) => {
    const found = suggestMediaOps(text,
      new Set([...operations.map(([v]) => v),
        ...Object.keys(panelSuggestions)]));
    setOpSuggestions(found);
    setOpClarify(clarifyPanel('media', text, found[0]?.score ?? 0));
  };
  const chooseOp = (choice: ClarifyChoice) => {
    const combined = `${opSentence.trim()} ${choice.query}`.trim();
    setOpSentence(combined);
    setOpSuggestions(suggestMediaOps(combined,
      new Set([...operations.map(([v]) => v),
        ...Object.keys(panelSuggestions)])));
    setOpClarify(null);
  };
  const upload = async (path: string, extra?: Record<string, string>) => {
    if (!file) { setError(L('Pilih file terlebih dahulu.')); return null; }
    const form = new FormData();
    form.append('file', file);
    Object.entries(extra ?? {}).forEach(([k, v]) => form.append(k, v));
    const resp = await fetchPlain(apiUrl(path), { method: 'POST', body: form, headers: authHeaders() });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error(typeof data.detail === 'string' ? L(data.detail) : L('Pemrosesan gagal.'));
    }
    return resp;
  };
  const runProbe = async () => {
    setBusy(true); setError(''); setProbe('');
    try {
      const resp = await upload('/api/media/probe');
      if (resp) setProbe(JSON.stringify(await resp.json(), null, 2));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runAnalyze = async () => {
    setBusy(true); setError(''); setProbe('');
    try {
      const resp = await upload('/api/media/analyze');
      if (resp) {
        const data = await resp.json();
        const silence = (data.silence_segments as { start: number; end: number }[])
          .map((s) => `${s.start}s–${s.end}s`).join(', ') || L('tidak ada');
        const scenes = (data.scene_changes as { time: number }[])
          .map((s) => `${s.time}s`).join(', ') || L('tidak ada');
        setProbe(Lf('Durasi: {0}s\nSegmen hening: {1}\nPergantian adegan: {2}', data.probe.duration_seconds, silence, scenes));
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runTranscribe = async (format: string) => {
    setBusy(true); setError(''); setTranscript('');
    try {
      const resp = await upload('/api/media/transcribe', { language, format });
      if (resp) {
        if (format === 'json') {
          const data = await resp.json();
          setTranscript(data.text || L('(tidak ada ucapan terdeteksi)'));
        } else {
          const text = await resp.text();
          setTranscript(text);
          downloadText(format === 'srt' ? 'subtitle.srt' : 'subtitle.vtt', text, 'text/plain');
        }
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runClipSuggestions = async () => {
    setBusy(true); setError(''); setClips([]);
    try {
      const resp = await upload('/api/media/clip-suggestions',
        { language, min_seconds: '15', max_seconds: '60', count: '5' });
      if (resp) setClips((await resp.json()).suggestions ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const downloadClip = async (clip: ClipSuggestion) => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/clip',
        { start: String(clip.start), end: String(clip.end), aspect: '9:16' });
      if (resp) {
        const blob = await resp.blob();
        showMediaResult(blob, `ace-clip-${clip.rank}.mp4`,
          L('Klip hasil Auto-Clipper'));
        downloadText(`ace-clip-${clip.rank}.srt`, clip.srt, 'text/plain');
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
        showMediaResult(blob, 'ace-smart-crop-9x16.mp4',
          L('Video hasil Smart Crop 9:16'));
        if (resp.headers.get('X-Fallback-Center') === 'true') {
          setError(L('Tidak ada wajah terdeteksi — crop memakai tengah frame.'));
        }
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runDiarize = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/diarize', { language });
      if (resp) {
        const d = await resp.json();
        setSpeakerText(d.segments.map((s: { speaker: string; start: number; text: string }) =>
          `[${s.start.toFixed(1)}s] ${L(s.speaker)}: ${s.text}`).join('\n'));
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runOcr = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/ocr');
      if (resp) { const d = await resp.json(); setOcrText(d.text || L('(tidak ada teks terdeteksi)')); }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runBpm = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/bpm');
      if (resp) {
        const d = await resp.json();
        setBpmResult(Lf('Tempo terdeteksi: {0} BPM\nKandidat: {1}\nMetode: {2}',
          d.bpm,
          d.candidates.map((c: { bpm: number; confidence: number }) =>
            `${c.bpm} BPM (${Math.round(c.confidence * 100)}%)`).join(', '),
          L(d.method)));
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
        throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal membuat musik.'));
      }
      const blob = await resp.blob();
      if (musicUrl) URL.revokeObjectURL(musicUrl);
      setMusicUrl(URL.createObjectURL(blob));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal menambah musik latar.')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-music.mp4', L('Video dengan musik latar'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal membuat slideshow (butuh 2-20 gambar).')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-slideshow.mp4', L('Video slideshow'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal membuat kolase (butuh 2-9 gambar).')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-kolase.jpg', L('Foto kolase'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal membuat PiP (kedua file harus video).')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-pip.mp4', L('Video PiP'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal ekstrak frame (file harus video).')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-frames.zip', L('Ekstrak frame (ZIP)'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal memotong video (file harus video).')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-bagian-video.zip', L('Potongan video (ZIP)'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runMeme = async () => {
    if (!file) return;
    const top = window.prompt(L('Teks atas meme (boleh kosong):')) ?? '';
    const bottom = window.prompt(L('Teks bawah meme (boleh kosong):')) ?? '';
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal membuat meme (file harus gambar).')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-meme.jpg', L('Gambar meme'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal membuat perbandingan (kedua file harus gambar).')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-sebelum-sesudah.jpg', L('Gambar sebelum/sesudah'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runQuoteCard = async () => {
    const text = window.prompt(L('Teks kutipan:')) ?? '';
    if (!text.trim()) return;
    const author = window.prompt(L('Penulis (boleh kosong):')) ?? '';
    setBusy(true); setError('');
    try {
      const form = new FormData();
      form.append('text', text); form.append('author', author);
      const token = localStorage.getItem('ace-token') ?? '';
      const resp = await fetchPlain(apiUrl('/api/media/quote-card'), {
        method: 'POST', body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal membuat kartu kutipan.')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-quote-card.jpg', L('Kartu kutipan'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal membuat audiogram (file utama harus audio, file kedua gambar).')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-audiogram.mp4', L('Video audiogram'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(typeof d.detail === 'string' ? L(d.detail) : L('Gagal menggabungkan video.')); }
      const blob = await resp.blob();
      showMediaResult(blob, 'ace-merged.mp4', L('Video gabungan'));
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
        showMediaResult(blob, downloadName(resp, 'ace-trim.mp4'),
          L('Video hasil potongan'));
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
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
        showMediaResult(blob, 'ace-watermarked.mp4', L('Video dengan watermark'));
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runBurn = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/burn-subtitles', { srt: srtText });
      if (resp) {
        const blob = await resp.blob();
        showMediaResult(blob, 'ace-captioned.mp4', L('Video dengan caption terbakar'));
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runPdf = async () => {
    setBusy(true); setError(''); setPdfText('');
    try {
      const resp = await upload('/api/media/pdf-text', { summarize: 'true', language: currentLang() === 'en' ? 'English' : 'Bahasa Indonesia' });
      if (resp) {
        const data = await resp.json();
        setPdfText(data.has_embedded_text
          ? `${data.summary ?? ''}\n\n${Lf('--- Teks ({0} halaman) ---', data.page_count)}\n${data.text}`
          : L(data.note));
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runRemoveBg = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/remove-background');
      if (resp) {
        const blob = await resp.blob();
        showMediaResult(blob, 'ace-no-background.png', L('Gambar tanpa latar'));
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  const runConvert = async () => {
    setBusy(true); setError('');
    try {
      const resp = await upload('/api/media/convert', { operation });
      if (resp) {
        const blob = await resp.blob();
        showMediaResult(blob, downloadName(resp, `ace-${operation}`),
          opLabel(operation,
            operations.find(([v]) => v === operation)?.[1] ?? operation));
      }
    } catch (e) { setError(e instanceof Error ? e.message : L('Gagal.')); }
    finally { setBusy(false); }
  };
  return (
    <section>
      <h1 className="page-title">{t('mediaLab')}</h1>
      <p className="muted">{L('Ubah video, audio, dan gambar langsung di perangkat Anda — tanpa unggah ke internet, tanpa biaya. Caranya 3 langkah:')}<strong> 1)</strong>{L(' pilih file, ')}<strong>2)</strong>{L(' pilih mau diapakan, ')}<strong>3)</strong>{L(' klik "Proses & Unduh Hasil".')}</p>
      {error && <div className="banner warn">{error}</div>}
      {mediaResults.length > 0 && (
        <div className="panel media-results-panel" id="media-results-panel"
             tabIndex={-1}>
          <h3>{L('Hasil Media Terakhir')}</h3>
          <p className="muted small">{L('Putar video/audio atau lihat foto hasilmu langsung di sini. File yang sama juga tetap diunduh seperti sebelumnya; tombol Unduh hasil ada di tiap pratinjau bila kamu membutuhkannya lagi.')}</p>
          <div className="media-results-list">
            {mediaResults.map((result) => (
              <MediaPreview key={result.id} result={result}
                            onClose={() => closeMediaResult(result)} />
            ))}
          </div>
        </div>
      )}
      <div className={`panel${focusedPanel === 'panel:probe'  ? ' focused-panel' : ''}`}
           id="media-panel-main" tabIndex={-1}>
        <label className="field"><span>{L('File video / audio / gambar / PDF')}</span>
          <input type="file" accept="video/*,audio/*,image/*,application/pdf,.pdf"
                 onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
        <label className="field"><span>{L('🧭 Ceritakan file-mu mau diapakan (mis. "vidio ku kegedean mau dikecilin")')}</span>
          <span className="actions wrap">
            <input className="grow" value={opSentence}
                   placeholder={L('Mis. vidio ku kegedean mau dikecilin…')}
                   onChange={(e) => setOpSentence(e.target.value)}
                   onKeyDown={(e) => { if (e.key === 'Enter') findOps(opSentence); }} />
            <button className="btn" onClick={() => findOps(opSentence)}>
              {L('Carikan operasinya')}</button>
          </span></label>
        {opClarify && (
          <div className="clarify-box">
            <h4 className="clarify-question">
              {L('Biar sarannya pas, kamu mau yang mana?')}</h4>
            <p className="muted small">{L('Kalimatmu masih umum, jadi kami tanya dulu — klik salah satu, nanti kami carikan operasinya. Pertanyaan ini dari aturan tetap, bukan AI.')}</p>
            <div className="filters clarify-choices">
              {opClarify.choices.map((choice) => (
                <button key={choice.key} className="chip"
                        onClick={() => chooseOp(choice)}>
                  {currentLang() === 'en' ? choice.labelEn : choice.labelId}
                </button>))}
            </div>
          </div>)}
        {opSuggestions !== null && opSuggestions.length > 0 && (
          <>
            {opClarify && (
              <p className="muted small clarify-first">
                {L('Atau langsung lihat saran awal ini:')}</p>)}
            <div className="filters">
              {opSuggestions.map((s) => (
                <button key={s.opId} className="chip"
                        onClick={() => {
                          if (panelSuggestions[s.opId]) {
                            openPanelSuggestion(s.opId);
                          } else { setOperation(s.opId); setOpSearch(''); }
                        }}>
                  {panelSuggestions[s.opId]?.label ?? opLabel(s.opId,
                    operations.find(([v]) => v === s.opId)?.[1] ?? s.opId)}
                  {' — '}{currentLang() === 'en' ? s.reasonEn : s.reasonId}
                </button>))}
            </div>
            <p className="muted small">{L('Klik saran untuk langsung memilih operasinya, atau membuka panelnya bila operasinya berpanel sendiri. Saran ini dari aturan tetap yang mengenali kata penanda kebutuhanmu — bukan AI.')}</p>
          </>)}
        {opSuggestions !== null && opSuggestions.length === 0 && !opClarify && (
          <p className="muted">{L('Belum terbaca maksudnya — coba ceritakan file-mu mau diapakan, mis. "suara rekamanku berisik" atau "foto ini mau dibikin tegak buat story", atau cari operasinya di bawah.')}</p>)}
        <label className="field"><span>{L('Cari kebutuhan (mis. "vertikal", "noise", "kompres")')}</span>
          <input type="search" value={opSearch} placeholder={L('Ketik kata kunci…')}
                 onChange={(e) => setOpSearch(e.target.value)} /></label>
        <label className="field"><span>{L('Mau diapakan file ini?')}</span>
          <select value={operation} onChange={(e) => setOperation(e.target.value)}>
            {['Video', 'Audio', 'Gambar'].map((cat) => {
              const items = visibleOps.filter(([v]) => opCategory(v) === cat);
              return items.length ? (
                <optgroup key={cat} label={L(cat)}>
                  {items.map(([value, label]) =>
                    <option key={value} value={value}>{opLabel(value, label)}</option>)}
                </optgroup>) : null;
            })}
          </select></label>
        {visibleOps.length === 0 &&
          <p className="muted">{L('Tidak ada operasi yang cocok. Coba kata lain, mis. "video", "audio", atau "gambar".')}</p>}
        <div className="actions">
          <button className="btn" id="media-panel-probe" disabled={busy || !file} onClick={runProbe}>{L('Probe Media')}</button>
          <button className="btn" disabled={busy || !file} onClick={runAnalyze}>{L('Analisis Hening & Adegan')}</button>
          <button className="btn primary" disabled={busy || !file} onClick={runConvert}>
            {busy ? L('Memproses…') : L('Proses & Unduh Hasil')}</button>
        </div>
        {probe && <pre className="prompt-box">{probe}</pre>}
      </div>
      <BatchQueue focused={focusedPanel === 'panel:batch-queue'}
                  operation={operation}
                  operationLabel={opLabel(operation, operations.find(([v]) => v === operation)?.[1] ?? operation)} />
      <ReviewPanel file={file}
                   focused={focusedPanel === 'panel:review-result'} />
      <div className={`panel${focusedPanel === 'panel:transcription' ? ' focused-panel' : ''}`}
           id="media-panel-transcription" tabIndex={-1}>
        <h3>{L('Transkripsi & Subtitle Lokal (Whisper)')}</h3>
        <p className="muted">{L('Speech-to-text sepenuhnya di perangkat Anda via faster-whisper.')}{whisper
            ? whisper.installed
              ? Lf(' Model aktif: {0} (terunduh sekali, lalu offline).', whisper.model)
              : L(' Bagian transkripsi belum terpasang di mesin aplikasi. Untuk memasangnya, klik dua kali pasang-media.bat di folder aplikasi, tunggu sampai selesai, lalu nyalakan ulang aplikasi. Tidak perlu restart komputer.')
            : ''}</p>
        <label className="field"><span>{L('Bahasa ucapan')}</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="">{L('Deteksi otomatis (disarankan)')}</option>
            <option value="id">Bahasa Indonesia</option>
            <option value="en">English</option>
          </select></label>
        <div className="actions wrap">
          <button className="btn primary" disabled={busy || !file}
                  onClick={() => runTranscribe('json')}>
            {busy ? L('Mentranskripsi…') : L('Transkripsi')}</button>
          <button className="btn" disabled={busy || !file}
                  onClick={() => runTranscribe('srt')}>{L('Unduh Subtitle .srt')}</button>
          <button className="btn" disabled={busy || !file}
                  onClick={() => runTranscribe('vtt')}>{L('Unduh Subtitle .vtt')}</button>
        </div>
        {transcript && <pre className="prompt-box">{transcript}</pre>}
      </div>
      <div className={`panel${focusedPanel === 'panel:remove-background' ? ' focused-panel' : ''}`}
           id="media-panel-remove-background" tabIndex={-1}>
        <h3>{L('Hapus Latar Gambar Lokal (U2Net)')}</h3>
        <p className="muted">{L('Pilih file gambar di atas, lalu hapus latarnya menjadi PNG transparan — diproses di perangkat Anda (model U2Net terunduh sekali ±170 MB).')}</p>
        <button className="btn primary" disabled={busy || !file} onClick={runRemoveBg}>
          {busy ? L('Memproses…') : L('Hapus Latar & Unduh PNG')}</button>
      </div>
      <div className={`panel${focusedPanel === 'panel:pdf' ? ' focused-panel' : ''}`}
           id="media-panel-pdf" tabIndex={-1}>
        <h3>{L('PDF Assistant Lokal')}</h3>
        <p className="muted">{L('Pilih file PDF di atas untuk mengekstrak teks per halaman dan membuat ringkasan ekstraktif — semua lokal. PDF hasil scan tanpa teks tertanam akan dilaporkan apa adanya (OCR menyusul).')}</p>
        <button className="btn primary" disabled={busy || !file} onClick={runPdf}>
          {busy ? L('Memproses…') : L('Ekstrak Teks + Ringkas PDF')}</button>
        {pdfText && <pre className="prompt-box">{pdfText}</pre>}
      </div>
      <div className={`panel${['panel:bpm', 'panel:burn-caption', 'panel:trim-segment', 'panel:merge-video', 'panel:meme', 'panel:quote-card', 'panel:slideshow', 'panel:collage', 'panel:shift-subtitle', 'panel:pip', 'panel:extract-frames', 'panel:before-after', 'panel:audiogram', 'panel:split-60', 'panel:background-music'].includes(focusedPanel) ? ' focused-panel' : ''}`}
           id="media-panel-tools" tabIndex={-1}>
        <h3>BPM Analyzer & Caption Burn-in</h3>
        <p className="muted">{L('Deteksi tempo audio lokal (estimasi DSP klasik), dan bakar subtitle SRT ke piksel video agar caption tampil di semua platform.')}</p>
        <div className="row">
          <button className="btn" id="media-panel-bpm" disabled={busy || !file} onClick={runBpm}>{L('Deteksi BPM')}</button>
        </div>
        {bpmResult && <pre className="prompt-box">{bpmResult}</pre>}
        <label className="field"><span>{L('Subtitle SRT (tempel dari hasil transkripsi/auto-clipper)')}</span>
          <textarea rows={5} value={srtText} onChange={(e) => setSrtText(e.target.value)}
            placeholder={'1\n00:00:00,000 --> 00:00:02,000\nHalo dunia'} /></label>
        <button className="btn primary" id="media-panel-burn-caption" disabled={busy || !file || !srtText.includes('-->')}
          onClick={runBurn}>{busy ? L('Memproses…') : L('Bakar Caption ke Video & Unduh')}</button>
        <div className={`row${focusedPanel === 'panel:shift-subtitle' ? ' focused-panel' : ''}`}
             id="media-panel-shift-subtitle" tabIndex={-1}>
          <input type="number" step="0.1" value={shiftSec}
                 onChange={(e) => setShiftSec(e.target.value)}
                 style={{ maxWidth: 110 }} />
          <button className="btn" disabled={busy || !srtText.includes('-->')}
            onClick={runShift}>{L('Geser Waktu Subtitle (detik) & Unduh SRT+VTT')}</button>
        </div>
        <label className={`field${focusedPanel === 'panel:watermark' ? ' focused-panel' : ''}`}
               id="media-panel-watermark"><span>{L('Watermark teks (mis. @username Anda)')}</span>
          <input id="media-watermark-text" value={wmText}
                 onChange={(e) => setWmText(e.target.value)}
                 placeholder="@kanalanda" /></label>
        <div className="row">
          <select value={wmPos} onChange={(e) => setWmPos(e.target.value)}>
            <option value="bottom-right">{L('Kanan bawah')}</option>
            <option value="bottom-left">{L('Kiri bawah')}</option>
            <option value="top-right">{L('Kanan atas')}</option>
            <option value="top-left">{L('Kiri atas')}</option>
            <option value="center">{L('Tengah')}</option>
          </select>
          <button className="btn" disabled={busy || !file || !wmText.trim()}
            onClick={runWatermark}>{L('Tambah Watermark & Unduh')}</button>
        </div>
        <div className={`field${focusedPanel === 'panel:trim-segment' ? ' focused-panel' : ''}`}
               id="media-panel-trim-segment" tabIndex={-1}><span>{L('Potong segmen (detik mulai – selesai)')}</span>
          <div className="row">
            <input type="number" min="0" step="0.1" value={trimStart}
                   onChange={(e) => setTrimStart(e.target.value)} />
            <input type="number" min="0" step="0.1" value={trimEnd}
                   onChange={(e) => setTrimEnd(e.target.value)} />
            <button className="btn" disabled={busy || !file}
              onClick={runTrim}>{L('Potong & Unduh')}</button>
          </div></div>
        <div className={`field${['panel:merge-video', 'panel:meme', 'panel:quote-card', 'panel:pip', 'panel:extract-frames', 'panel:before-after', 'panel:audiogram', 'panel:split-60'].includes(focusedPanel) ? ' focused-panel' : ''}`}
               id="media-panel-merge-video" tabIndex={-1}><span>{L('Gabung dengan video kedua (file di atas + file ini, hasil 720p)')}</span>
          <div className="row">
            <input type="file" accept="video/*"
                   onChange={(e) => setSecondFile(e.target.files?.[0] ?? null)} />
            <button className="btn" disabled={busy || !file || !secondFile}
              onClick={runMerge}>{L('Gabung & Unduh')}</button>
            <button className="btn" id="media-panel-pip" disabled={busy || !file || !secondFile}
              onClick={runPip}>{L('PiP (video kecil di pojok)')}</button>
            <button className="btn" id="media-panel-extract-frames" disabled={busy || !file}
              onClick={runFrames}>{L('Ekstrak frame (ZIP JPG)')}</button>
            <button className="btn" id="media-panel-split-60" disabled={busy || !file}
              onClick={runSplit}>{L('Potong per 60 detik (ZIP)')}</button>
            <button className="btn" id="media-panel-meme" disabled={busy || !file}
              onClick={runMeme}>{L('Teks Meme (atas/bawah)')}</button>
            <button className="btn" id="media-panel-before-after" disabled={busy || !file || !secondFile}
              onClick={runCompare}>{L('Sebelum/Sesudah (2 gambar)')}</button>
            <button className="btn" id="media-panel-quote-card" disabled={busy}
              onClick={runQuoteCard}>{L('Kartu Kutipan 1080×1080')}</button>
            <button className="btn" id="media-panel-audiogram" disabled={busy || !file || !secondFile}
              onClick={runAudiogram}>{L('Audiogram (audio+gambar) & Unduh')}</button>
          </div></div>
        <div className={`field${['panel:slideshow', 'panel:collage'].includes(focusedPanel) ? ' focused-panel' : ''}`}
               id="media-panel-slideshow" tabIndex={-1}><span>{L('Slideshow dari beberapa gambar (2-20, zoom halus + crossfade)')}</span>
          <div className="row">
            <input type="file" accept="image/*" multiple
                   onChange={(e) => setSlideFiles(e.target.files)} />
            <button className="btn" disabled={busy || !slideFiles || slideFiles.length < 2}
              onClick={runSlideshow}>{L('Buat Slideshow & Unduh')}</button>
            <button className="btn" disabled={busy || !slideFiles || slideFiles.length < 2}
              onClick={runCollage}>{L('Buat Kolase Grid')}</button>
          </div></div>
        <label className={`field${focusedPanel === 'panel:background-music' ? ' focused-panel' : ''}`}
               id="media-panel-background-music" tabIndex={-1}><span>{L('Musik latar untuk video (file utama = video, file ini = musik)')}</span>
          <div className="row">
            <input type="file" accept="audio/*"
                   onChange={(e) => setSecondFile(e.target.files?.[0] ?? null)} />
            <button className="btn" disabled={busy || !file || !secondFile}
              onClick={() => runReplaceAudio('mix')}>{L('Campur Pelan')}</button>
            <button className="btn" disabled={busy || !file || !secondFile}
              onClick={() => runReplaceAudio('replace')}>{L('Ganti Total')}</button>
          </div></label>
      </div>
      <div className={`panel${focusedPanel === 'panel:music-generator' ? ' focused-panel' : ''}`}
           id="media-panel-music-generator" tabIndex={-1}>
        <h3>{L('Generator Musik Lokal (Backing Track)')}</h3>
        <p className="muted">{L('Buat backing track WAV langsung di perangkat Anda: progresi akor, bass, arpeggio, melodi, dan drum disintesis dari aturan teori musik. Jujur dilabeli: ini')}<strong>{L('sintesis prosedural (rule-based), bukan model AI')}</strong>{L('— tanpa unduhan, tanpa biaya, dan seed yang sama menghasilkan trek yang sama. Cocok untuk latar video pendek yang bebas lisensi karena Anda yang membuatnya.')}</p>
        <div className="row">
          <label className="field"><span>{L('Gaya')}</span>
            <select value={musicStyle} onChange={(e) => setMusicStyle(e.target.value)}>
              <option value="pop">{L('Pop ceria · 112 BPM')}</option>
              <option value="lofi">{L('Lo-fi santai · 76 BPM')}</option>
              <option value="cinematic">{L('Sinematik · 84 BPM')}</option>
              <option value="energetic">{L('Enerjik · 132 BPM')}</option>
            </select></label>
          <label className="field"><span>{L('Nada dasar')}</span>
            <select value={musicKey} onChange={(e) => setMusicKey(e.target.value)}>
              {['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
                .map((k) => <option key={k} value={k}>{k}</option>)}
            </select></label>
          <label className="field"><span>{L('Panjang (bar)')}</span>
            <input type="number" min={1} max={32} value={musicBars}
                   onChange={(e) => setMusicBars(Number(e.target.value))} /></label>
          <label className="field"><span>{L('Seed variasi')}</span>
            <input type="number" value={musicSeed}
                   onChange={(e) => setMusicSeed(Number(e.target.value))} /></label>
        </div>
        <div className="actions wrap">
          <button className="btn primary" disabled={busy} onClick={runGenerateMusic}>
            {busy ? L('Membuat musik…') : L('Buat Backing Track')}</button>
          {musicUrl && <a className="btn" href={musicUrl}
                          download={`ace-musik-${musicStyle}-${musicKey}.wav`}>{L('Unduh WAV')}</a>}
        </div>
        {musicUrl && <audio className="media-preview-audio" controls src={musicUrl} preload="metadata" aria-label={L('Pemutar backing track hasil')} />}
      </div>
      <div className={`panel${focusedPanel === 'panel:ocr' ? ' focused-panel' : ''}`}
           id="media-panel-ocr" tabIndex={-1}>
        <h3>{L('OCR Gambar Lokal')}</h3>
        <p className="muted">{L('Ambil teks dari gambar/screenshot/dokumen scan secara lokal (RapidOCR). Terbaik untuk teks cetak Latin; tulisan tangan belum didukung.')}</p>
        <button className="btn primary" disabled={busy || !file} onClick={runOcr}>
          {busy ? L('Memproses…') : L('Ekstrak Teks dari Gambar')}</button>
        {ocrText && <pre className="prompt-box">{ocrText}</pre>}
      </div>
      <div className={`panel${focusedPanel === 'panel:smart-crop' ? ' focused-panel' : ''}`}
           id="media-panel-smart-crop" tabIndex={-1}>
        <h3>{L('Smart Crop Wajah & Label Pembicara')}</h3>
        <p className="muted">{L('Crop vertikal 9:16 mengikuti posisi wajah (deteksi klasik OpenCV; tanpa wajah = tengah frame). Label pembicara adalah estimasi dari pitch suara, bukan diarization AI — terbaik bila suara pembicara berbeda jelas.')}</p>
        <div className="actions wrap">
          <button className="btn primary" disabled={busy || !file} onClick={runSmartCrop}>{L('Smart Crop 9:16 & Unduh')}</button>
          <button className="btn" id="media-panel-speaker-labels" disabled={busy || !file} onClick={runDiarize}>{L('Transkripsi + Label Pembicara')}</button>
        </div>
        {speakerText && <pre className="prompt-box">{speakerText}</pre>}
      </div>
      <div className={`panel${focusedPanel === 'panel:auto-clipper' ? ' focused-panel' : ''}`}
           id="media-panel-auto-clipper" tabIndex={-1}>
        <h3>{L('Auto-Clipper — Usulan Klip Otomatis')}</h3>
        <p className="muted">{L('Menggabungkan transkrip Whisper, deteksi jeda hening, dan pergantian adegan untuk mengusulkan klip 15–60 detik terbaik. Skornya ')}<strong>{L('rule-based dan transparan')}</strong>{L(' (bukan prediksi viral AI) — setiap usulan menampilkan alasannya. Unduhan klip berupa video vertikal 9:16 plus subtitle .srt untuk klip itu.')}</p>
        <div className="actions wrap">
          <button className="btn primary" disabled={busy || !file}
                  onClick={runClipSuggestions}>
            {busy ? L('Menganalisis…') : L('Cari Usulan Klip')}</button>
        </div>
        {clips.map((clip) => (
          <div key={clip.rank} className="panel">
            <strong>#{clip.rank}{L(' · Skor ')}{clip.score}/100 · {clip.start.toFixed(1)}s–{clip.end.toFixed(1)}s
              ({clip.duration.toFixed(0)} {L('detik)')}</strong>
            <p>{clip.title}</p>
            <p className="muted small">{clip.reasons.map((r) => L(r)).join(' · ')}</p>
            <div className="actions">
              <button className="btn" disabled={busy}
                      onClick={() => downloadClip(clip)}>{L('Unduh Klip 9:16 + Subtitle')}</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SettingsPage({ theme, setTheme, focusExternal, edition, usage, capabilities }: {
  theme: 'dark' | 'light'; setTheme: (t: 'dark' | 'light') => void;
  focusExternal?: boolean; edition: string; usage: UsageStatus | null;
  capabilities: { can_backup: boolean; can_view_system: boolean };
}) {
  const [system, setSystem] = useState<Record<string, unknown> | null>(null);
  const [apiUrlInput, setApiUrlInput] = useState(
    () => localStorage.getItem('ace-api-url') ?? '');
  useEffect(() => { if (edition !== 'public' && capabilities.can_view_system) api<Record<string, unknown>>('/api/system').then(setSystem).catch(() => {}); }, [edition, capabilities.can_view_system]);
  useEffect(() => {
    if (!focusExternal) return;
    const el = document.getElementById('settings-external-provider');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => el?.focus(), 350);
  }, [focusExternal]);
  const [recent, setRecent] = useState<Project[]>([]);
  useEffect(() => {
    api<{ projects: Project[] }>('/api/projects')
      .then((d) => setRecent(d.projects.slice(0, 3))).catch(() => {});
  }, []);
  return (
    <section>
      <h1 className="page-title">{t('settings')}</h1>
      <ThemeCustomizerPanel key={theme} onModeChange={setTheme} />
      {edition === 'public' && (
        <div className="panel">
          <h3>{L('Edisi publik — tinggal pakai')}</h3>
          <p className="muted small">{L('AI berjalan terpusat, jadi kamu tidak perlu memasang Ollama, menjalankan mesin lokal, atau mengurus kunci API. Jatah AI harian terbatas supaya layanan tetap adil untuk semua pengguna.')}</p>
          {usage && <p><strong>{Lf('Sisa jatah AI hari ini: {0} dari {1} kali', usage.requests_remaining, usage.requests_limit)}</strong></p>}
        </div>)}
      {edition !== 'public' && (<>
      <ExternalProviderPanel focused={focusExternal} />
      <div className="panel">
        <h3>{L('Mode web — alamat mesin aplikasi')}</h3>
        <p className="muted small">{L('Untuk pemakaian biasa di perangkat ini, kosongkan saja. Bagian ini hanya untuk pengguna lanjut yang membuka aplikasi dari alamat web dan menghubungkannya ke mesin aplikasi miliknya sendiri.')}</p>
        <div className="actions">
          <input className="grow" value={apiUrlInput}
                 onChange={(e) => setApiUrlInput(e.target.value)}
                 placeholder={L('https://mesin-anda.example.com')} />
          <button className="btn primary" onClick={() => {
            const v = apiUrlInput.trim().replace(/\/$/, '');
            if (v) localStorage.setItem('ace-api-url', v);
            else localStorage.removeItem('ace-api-url');
            location.reload();
          }}>{L('Simpan & muat ulang')}</button>
        </div>
      </div>
      {capabilities.can_backup && <div className="panel">
        <h3>{L('Cadangan data')}</h3>
        <p className="muted small">{L('Simpan salinan seluruh datamu (proyek, alur otomatis, jadwal, akun) dalam satu file ZIP. Kalau pindah perangkat atau ada masalah, pulihkan dari file itu — data lama tetap disimpan sebagai cadangan pengaman.')}</p>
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
          }}>{L('Unduh cadangan')}</button>
          <label className="btn">{L('Pulihkan cadangan')}<input type="file" accept=".zip" hidden onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const form = new FormData(); form.append('file', file);
              const token = localStorage.getItem('ace-token') ?? '';
              const resp = await fetchPlain(apiUrl('/api/backup/restore'), {
                method: 'POST', body: form,
                headers: token ? { Authorization: `Bearer ${token}` } : {} });
              alert(resp.ok ? L('Cadangan dipulihkan.') : L('Gagal memulihkan cadangan.'));
              if (resp.ok) location.reload();
            }} /></label>
        </div>
      </div>}
      {capabilities.can_view_system && <div className="panel">
        <h3>{L('Perangkat ini')}</h3>
        {system ? (
          <ul>
            <li>Python: {String(system.python)}{L(' · Platform: ')}{String(system.platform)}</li>
            <li>CPU: {String(system.cpu_count)} core · RAM: {String(system.ram_gb ?? '?')} GB</li>
            <li>FFmpeg: {system.ffmpeg ? L('terdeteksi') : L('tidak ditemukan')}</li>
            <li>{L('Folder data: ')}<code>{String(system.data_dir)}</code></li>
          </ul>
        ) : <p className="muted">{L('Mesin aplikasi belum menyala, jadi info perangkat belum bisa ditampilkan. Nyalakan lewat file mulai di folder proyek.')}</p>}
        <p className="muted small">{L('Pengaturan lanjutan untuk pengguna teknis ada di README. Kunci layanan internet yang kamu pasang tersimpan hanya di folder data mesin ini, tidak pernah ditampilkan lagi di halaman web.')}</p>
      </div>}
      </>)}
      <div className="panel">
        <h3>{L('Prinsip proyek')}</h3>
        <ul>
          <li>{L('Gratis dan terbuka: kode bisa dilihat, dipakai, dan dikembangkan siapa pun.')}</li>
          {edition === 'public' ? <li>{L('Data akunmu terpisah dari pengguna lain; teks tool AI diproses server dan penyedia model terpusat.')}</li> : <li>{L('Datamu milikmu: semua diproses di perangkat ini, bukan di komputer orang lain.')}</li>}
          {edition === 'public' ? <li>{L('Jatah AI harian terbatas dan dinyatakan apa adanya, bukan gratis tanpa batas.')}</li> : <li>{L('Tidak ada biaya atau langganan wajib.')}</li>}
          <li>{L('Jujur: tidak ada tombol palsu, tidak ada hasil AI karangan.')}</li>
          <li>{L('Aman: instruksi tool dari pihak lain tidak bisa menjalankan kode di perangkatmu.')}</li>
        </ul>
      </div>
    </section>
  );
}

function DocsPage({ edition }: { edition: Edition }) {
  // Panduan sadar edisi: edisi publik tidak menyuruh memasang Ollama,
  // menjalankan file mulai, atau mengurus kunci API — AI berjalan
  // terpusat, data akun tersimpan di server, dan hanya tool yang
  // benar-benar siap yang ditawarkan.
  if (edition === 'public') {
    const steps: [string, string][] = [
      [L('1. Masuk ke akunmu'),
       L('Kamu tinggal pakai dari browser — tidak perlu memasang Ollama, menjalankan mesin lokal, atau mengurus kunci API.')],
      [L('2. Pilih kebutuhanmu di Beranda'),
       Lf('Klik kartu kebutuhan (mis. paket konten produk, promosi, caption) atau cari tool lewat kolom pencarian. Ada {0} tools siap di edisi publik.', readinessCounts.publicReady)],
      [L('3. Ceritakan kebutuhanmu'),
       L('Di halaman tool, isi kolom brief dengan kata-katamu sendiri: untuk siapa, gaya apa, tujuannya apa. Brief itu terkirim ke AI terpusat untuk diproses, jadi jangan tulis rahasia pribadi di dalamnya.')],
      [L('4. Klik "Buat Hasilnya"'),
       L('Tool AI terpusat memakai jatah harianmu; sisa jatah terlihat di kiri bawah. Tool yang berjalan di browser memberi hasil langsung tanpa memakai jatah dan dilabeli bukan AI.')],
      [L('5. Tool media belum tersedia di publik'),
       L('Mengolah file video/audio/gambar dan Clipper dari URL belum tersedia di edisi publik karena worker media publik belum siap, jadi tidak ditampilkan sebagai bisa dipakai.')],
      [L('6. Simpan hasilmu'),
       L('Hasil yang kamu simpan masuk ke Proyek Saya dan tercatat di Riwayat akunmu di server edisi publik. Kamu bisa membuka, mengunduh, dan menghapusnya kapan pun.')],
    ];
    return (
      <section>
        <h1 className="page-title">{t('guide')}</h1>
        <p className="muted">{Lf('Panduan singkat edisi publik: {0} tools siap pakai dari browser, AI berjalan terpusat dengan jatah harian terbatas, dan proyek serta riwayat akunmu tersimpan di server.', readinessCounts.publicReady)}</p>
        <div className="list">
          {steps.map(([title, note]) => (
            <div key={title} className="list-row">
              <div className="grow"><strong>{title}</strong>
                <div className="muted small">{note}</div></div>
            </div>))}
        </div>
        <div className="panel">
          <h3>{L('Kalau ada yang tidak jalan')}</h3>
          <ul>
            <li><strong>{L('Jatah AI habis')}</strong>{L('— jatah harian terbatas supaya layanan adil untuk semua. Tool browser tetap bisa dipakai, dan jatahmu terisi lagi besok.')}</li>
            <li><strong>{L('Tool media tidak ada tombolnya')}</strong>{L('— itu disengaja: worker media publik belum siap, jadi kami tidak menampilkan tombol palsu.')}</li>
            <li><strong>{L('Hasil belum sesuai')}</strong>{L('— perjelas brief-mu: sebutkan untuk siapa, gaya apa, dan fakta produk yang benar, lalu buat lagi.')}</li>
          </ul>
        </div>
      </section>
    );
  }
  const steps: [string, string][] = [
    [L('1. Nyalakan mesin aplikasi'),
     L('Klik dua kali file "mulai" di folder proyek (mulai.bat di Windows). ') +
     L('Tanda di kiri bawah berubah jadi "Mesin aplikasi menyala". Tanpa itu, ') +
     L('kamu tetap bisa menjelajahi katalog, tapi hasil belum bisa dibuat.')],
    [L('2. Pilih kebutuhanmu di Beranda'),
     L('Klik kartu kebutuhan (mis. buat naskah, potong video, promosi produk) ') +
     L('atau cari tool lewat kolom pencarian. Ada 97 tools di 6 studio.')],
    [L('3. Ceritakan kebutuhanmu'),
     L('Di halaman tool, isi kolom brief dengan kata-katamu sendiri: untuk siapa, ') +
     L('gaya apa, tujuannya apa. Bingung? Klik "Isi contoh, tinggal ubah".')],
    [L('4. Klik "Buat Hasilnya"'),
     L('Tool lokal (hashtag, palet warna, akor, ringkasan, logo/ikon SVG) langsung ') +
     L('memberi hasil tanpa model AI. Tool model AI butuh Ollama terpasang; bila belum, ') +
     L('kamu diberi prompt siap pakai + panduan memasangnya — bukan hasil karangan. ') +
     L('Tool olahan media mengarahkanmu ke Media Lab untuk mengolah file aslimu.')],
    [L('5. Olah video/audio/gambar di Media Lab'),
     L('Pilih file, pilih mau diapakan, klik "Proses & Unduh Hasil". Semua diproses ') +
     L('di perangkatmu, tidak diunggah ke internet.')],
    [L('6. Buat video pendek dari naskahmu'),
     L('Menu Video Pendek: tempel naskah, tambah gambar dan musik latar, periksa ') +
     L('daftarnya, lalu buat videonya. Preset seri, riwayat, dan cadangan satu file ') +
     L('membantu membuat episode berikutnya tanpa mengatur ulang.')],
    [L('7. Simpan hasilmu'),
     L('Tombol "Buat + Simpan ke Proyek" menyimpan hasil ke Proyek Saya. Riwayat ') +
     L('mencatat semua yang pernah kamu buat. Cadangan data ada di Pengaturan.')],
  ];
  return (
    <section>
      <h1 className="page-title">{t('guide')}</h1>
      <p className="muted">{L('Panduan singkat memakai aplikasi ini, dari menyalakan sampai menyimpan hasil. Semuanya gratis dan berjalan di perangkatmu — tidak ada biaya atau langganan wajib.')}</p>
      <div className="list">
        {steps.map(([title, note]) => (
          <div key={title} className="list-row">
            <div className="grow"><strong>{title}</strong>
              <div className="muted small">{note}</div></div>
          </div>))}
      </div>
      <div className="panel">
        <h3>{L('Kalau ada yang tidak jalan')}</h3>
        <ul>
          <li><strong>{L('"Mesin aplikasi belum menyala"')}</strong>{L('— klik dua kali file "mulai" di folder proyek, tunggu sebentar, lalu muat ulang halaman ini.')}</li>
          <li><strong>{L('Diminta memasang Ollama')}</strong>{L('— itu model AI lokal gratis untuk tool tulisan. Tool lokal dan Media Lab tetap bisa dipakai tanpanya.')}</li>
          <li><strong>{L('File ditolak')}</strong>{L('— periksa tipe file-nya sesuai fitur (video/audio/gambar/PDF) dan tidak rusak.')}</li>
        </ul>
        <p className="muted small">{L('Panduan lengkap ada di dokumen')}<code> docs/PANDUAN_PENGGUNA.md</code>{L(' di folder proyek.')}</p>
      </div>
    </section>
  );
}
