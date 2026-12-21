import { useEffect, useRef, useState } from 'react';
import {
  api, apiUrl, authHeaders, downloadName, fetchPlain,
} from './api';
import { L, Lf, currentLang } from './i18n';
import {
  makeMediaResult, MediaPreview, type MediaResult,
} from './media-preview';

interface ReasonCode { code: string; value?: string }
interface ClipSuggestion {
  rank: number;
  start: number;
  end: number;
  duration: number;
  score: number;
  score_breakdown: Record<string, number>;
  score_weights: Record<string, number>;
  reasons: string[];
  reason_codes?: ReasonCode[];
  title: string;
  transcript: string;
  srt: string;
  has_captions: boolean;
  method: string;
}
interface UrlClipJob {
  id: string;
  status?: string;
  stage?: string;
  error_message?: string;
  source_host: string;
  source_name: string;
  duration_seconds: number;
  size_bytes: number;
  transcript_status: string;
  transcript_language: string;
  method: string;
  metadata: { transcript_note?: string; retention_hours?: number };
  suggestions: ClipSuggestion[];
  expires_at: string;
}

// Kesiapan media dari /api/readiness: parts[] dengan key
// 'ffmpeg'/'transcription', masing-masing ready + detail + next_step.
// Teks yang ditampilkan ditulis ulang bahasa awam id/en di halaman ini
// (next_step backend menyebut pasang-media.bat yang sama), supaya
// pengguna tidak pernah diarahkan ke perintah terminal.
interface ReadinessPart {
  key: string; name?: string; ready: boolean;
  detail?: string; next_step?: string;
}
interface Readiness { parts: ReadinessPart[] }

const BREAKDOWN_LABELS: Record<string, string> = {
  hook: 'Hook pembuka',
  completeness: 'Kelengkapan gagasan',
  energy: 'Energi kata',
  clarity: 'Kejelasan',
  rhythm: 'Ritme',
  duration: 'Durasi',
  context: 'Bisa berdiri sendiri',
};

const STAGE_LABELS: Record<string, string> = {
  queued: 'Menunggu giliran',
  downloading: 'Mengunduh video',
  checking: 'Memeriksa video',
  transcribing: 'Membuat transkrip ucapan',
  scoring: 'Menilai bagian yang berpotensi',
  ready: 'Selesai',
  failed: 'Gagal',
};

function formatElapsed(seconds: number): string {
  const total = Math.max(Math.floor(seconds), 0);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function formatTime(seconds: number): string {
  const total = Math.max(Math.round(seconds), 0);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function reasonText(clip: ClipSuggestion): string[] {
  if (currentLang() !== 'en' || !clip.reason_codes?.length) return clip.reasons;
  return clip.reason_codes.map(({ code, value }) => {
    switch (code) {
      case 'hook_words': return `Opening contains hook signals: ${value}`;
      case 'opening_question': return 'Opens with a question';
      case 'opening_number': return 'Opening mentions a concrete number';
      case 'complete_ending': return 'Ends at the end of a sentence';
      case 'complete_idea': return 'Contains a relatively complete idea';
      case 'energy_words': return `Contains energetic/emotional words: ${value}`;
      case 'repeated_phrase': return `Repeated emphasis phrase: ${value}`;
      case 'speech_density': return `Comfortable speech density (${value} words/second)`;
      case 'little_silence': return 'Almost no silent gaps';
      case 'much_silence': return 'Caution: many silent gaps inside the clip';
      case 'steady_rhythm': return 'Speech rhythm is relatively steady';
      case 'uneven_rhythm': return 'Caution: a long pause between speech segments';
      case 'duration': {
        const [actual, target] = (value || '').split('/');
        return `Duration ${actual} seconds (target ±${target})`;
      }
      case 'context_dependent': return 'Caution: the opening may depend on earlier context';
      case 'standalone': return 'The opening can be understood on its own';
      case 'scene_boundary': return 'Clip boundary aligns with a scene change';
      case 'no_transcript': return 'No transcript yet, so spoken content was not scored';
      case 'speech_present': return 'Most of the range contains sound';
      default: return code;
    }
  });
}

export function UrlClipperPage({ edition, goProduct, goShortVideo, goMedia }: {
  edition: string;
  goProduct: () => void;
  goShortVideo: () => void;
  goMedia: () => void;
}) {
  const [url, setUrl] = useState('');
  const [rights, setRights] = useState(false);
  const [language, setLanguage] = useState('');
  const [busy, setBusy] = useState(false);
  const [rendering, setRendering] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [job, setJob] = useState<UrlClipJob | null>(null);
  const [selected, setSelected] = useState(1);
  const [captions, setCaptions] = useState(true);
  const [previews, setPreviews] = useState<Record<number, MediaResult>>({});
  const [stage, setStage] = useState('');
  // null = masih memeriksa; 'unknown' = mesin tidak menjawab/bentuk
  // jawaban tidak dikenal, jadi kesiapan tidak dikarang.
  const [readiness, setReadiness] = useState<ReadinessPart[] | 'unknown' | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [renderElapsed, setRenderElapsed] = useState(0);
  const analyzeTokenRef = useRef(0);
  const previewsRef = useRef<Record<number, MediaResult>>({});
  previewsRef.current = previews;

  // Periksa kesiapan media sebelum pengguna mengunduh apa pun:
  // FFmpeg belum siap = Analisis ditahan; transkripsi belum siap =
  // tetap boleh analisis, dinilai tanpa transkrip. Edisi publik
  // fail-closed: tidak memeriksa dan tidak menampilkan form.
  useEffect(() => {
    if (edition === 'public') return;
    let alive = true;
    api<Readiness>('/api/readiness')
      .then((data) => {
        if (!alive) return;
        setReadiness(Array.isArray(data?.parts) ? data.parts : 'unknown');
      })
      .catch(() => { if (alive) setReadiness('unknown'); });
    return () => { alive = false; };
  }, [edition]);

  useEffect(() => () => {
    analyzeTokenRef.current += 1;
    Object.values(previewsRef.current).forEach((result) =>
      URL.revokeObjectURL(result.url));
  }, []);

  // Waktu berjalan nyata selama analisis/render — tanpa persen palsu.
  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    setElapsed(0);
    const timer = window.setInterval(
      () => setElapsed((Date.now() - started) / 1000), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);
  useEffect(() => {
    if (rendering === null) return;
    const started = Date.now();
    setRenderElapsed(0);
    const timer = window.setInterval(
      () => setRenderElapsed((Date.now() - started) / 1000), 1000);
    return () => window.clearInterval(timer);
  }, [rendering]);

  if (edition === 'public') {
    return (
      <section className="url-clipper-page">
        <span className="page-eyebrow">{L('Video & Clipper')}</span>
        <h1 className="page-title">{L('Clipper dari URL')}</h1>
        <div className="panel">
          <h3>{L('Belum tersedia di edisi publik')}</h3>
          <p className="muted">{L('Worker media publik belum aman, jadi kami tidak menampilkan tombol analisis palsu. Untuk sekarang Clipper dari URL hanya berjalan di edisi lokal.')}</p>
        </div>
      </section>
    );
  }

  const analyze = async () => {
    const token = ++analyzeTokenRef.current;
    setBusy(true); setError(''); setJob(null); setPreviews({});
    setStage('queued');
    try {
      // Backend mengembalikan job segera; tahap nyatanya dipolling
      // sampai ready/failed supaya pengguna melihat progres jujur,
      // bukan tombol yang diam beberapa menit.
      let result = await api<UrlClipJob>('/api/media/url-clipper/analyze', {
        method: 'POST',
        body: JSON.stringify({
          url: url.trim(), rights_confirmed: rights, language,
        }),
      });
      const deadline = Date.now() + 30 * 60 * 1000;
      while (result.status && result.status !== 'ready'
             && result.status !== 'failed') {
        if (analyzeTokenRef.current !== token) return;
        setStage(result.stage || result.status);
        if (Date.now() > deadline) {
          throw new Error(L('Analisis belum selesai sesudah 30 menit. Video sementara mungkin masih diproses; coba lagi dengan video yang lebih pendek.'));
        }
        await new Promise((resolve) => window.setTimeout(resolve, 2000));
        result = await api<UrlClipJob>(`/api/media/url-clipper/${result.id}`);
      }
      if (analyzeTokenRef.current !== token) return;
      if (result.status === 'failed') {
        setStage('failed');
        setError(result.error_message
          ? L(result.error_message)
          : L('Analisis video gagal. Coba lagi ya.'));
        return;
      }
      setStage('ready');
      setJob(result);
      setSelected(result.suggestions[0]?.rank ?? 1);
    } catch (err) {
      if (analyzeTokenRef.current !== token) return;
      setError(err instanceof Error ? err.message : L('Analisis video gagal. Coba lagi ya.'));
    } finally {
      if (analyzeTokenRef.current === token) setBusy(false);
    }
  };

  const renderClip = async (clip: ClipSuggestion) => {
    if (!job) return;
    setRendering(clip.rank); setError('');
    try {
      const resp = await fetchPlain(
        apiUrl(`/api/media/url-clipper/${job.id}/render`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify({ rank: clip.rank, captions }),
        });
      if (!resp.ok) {
        const data = await resp.json().catch(() => ({})) as { detail?: string };
        throw new Error(data.detail ? L(data.detail) : L('Render klip gagal. Coba lagi ya.'));
      }
      const blob = await resp.blob();
      const result = makeMediaResult(
        blob,
        downloadName(resp, `ace-url-clip-${clip.rank}.mp4`),
        Lf('Klip #{0} vertikal 9:16', clip.rank));
      setPreviews((prev) => {
        if (prev[clip.rank]) URL.revokeObjectURL(prev[clip.rank].url);
        return { ...prev, [clip.rank]: result };
      });
      setSelected(clip.rank);
    } catch (err) {
      setError(err instanceof Error ? err.message : L('Render klip gagal. Coba lagi ya.'));
    } finally {
      setRendering(null);
    }
  };

  const deleteJob = async () => {
    if (!job) return;
    setBusy(true); setError('');
    try {
      await api(`/api/media/url-clipper/${job.id}`, { method: 'DELETE' });
      Object.values(previews).forEach((result) => URL.revokeObjectURL(result.url));
      setPreviews({}); setJob(null); setUrl(''); setRights(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : L('Video sementara gagal dihapus. Coba lagi ya.'));
    } finally {
      setBusy(false);
    }
  };

  const readinessParts = Array.isArray(readiness) ? readiness : [];
  const ffmpegPart = readinessParts.find((part) => part.key === 'ffmpeg');
  const transcriptionPart = readinessParts.find(
    (part) => part.key === 'transcription');
  const ffmpegReady = ffmpegPart?.ready === true;
  const transcriptionReady = transcriptionPart?.ready === true;

  return (
    <section className="url-clipper-page">
      <span className="page-eyebrow">{L('Video & Clipper')}</span>
      <h1 className="page-title">{L('Clipper dari URL')}</h1>
      <p className="muted url-clipper-lead">
        {L('Tempel tautan file video langsung yang kamu berhak pakai. Aplikasi membacanya di perangkat ini, mencari bagian 15–60 detik yang paling berpotensi, lalu membantumu merender klip vertikal 9:16.')}
      </p>

      <div className="panel media-readiness" id="media-readiness"
           aria-label={L('Kesiapan media di komputer ini')}>
        <h3>{L('Kesiapan media di komputer ini')}</h3>
        {readiness === null && (
          <p className="muted" role="status" aria-live="polite">
            {L('Memeriksa kesiapan media…')}
          </p>
        )}
        {readiness === 'unknown' && (
          <div className="banner warn" role="alert">
            <strong>{L('Kesiapan media belum bisa diperiksa.')}</strong>{' '}
            {L('Mesin aplikasi belum menjawab, jadi kami belum tahu FFmpeg siap atau belum. Tombol Analisis kami tahan dulu supaya video tidak terunduh percuma. Nyalakan ulang aplikasi, lalu buka halaman ini lagi.')}
          </div>
        )}
        {Array.isArray(readiness) && (
          <div className="media-readiness-rows">
            <div className={`media-readiness-row ${ffmpegReady ? 'ready' : 'not-ready'}`}>
              <span aria-hidden="true">{ffmpegReady ? '✅' : '⬜'}</span>
              <div>
                <strong>{ffmpegReady ? L('FFmpeg siap') : L('FFmpeg belum siap')}</strong>
                <p className="muted small">
                  {ffmpegReady
                    ? L('Mesin video (FFmpeg) siap dipakai untuk menganalisis dan merender klip.')
                    : L('Mesin video (FFmpeg) belum terpasang, jadi tombol Analisis belum bisa dipakai. Klik dua kali pasang-media.bat di folder aplikasi, tunggu sampai selesai, lalu nyalakan ulang aplikasi. Tidak perlu restart komputer.')}
                </p>
              </div>
              <span className={`mode-badge ${ffmpegReady ? 'local' : 'media'}`}>
                {ffmpegReady ? L('siap') : L('belum')}
              </span>
            </div>
            <div className={`media-readiness-row ${transcriptionReady ? 'ready' : 'not-ready'}`}>
              <span aria-hidden="true">{transcriptionReady ? '✅' : '⬜'}</span>
              <div>
                <strong>{transcriptionReady
                  ? L('Transkripsi siap') : L('Transkripsi belum siap')}</strong>
                <p className="muted small">
                  {transcriptionReady
                    ? L('Ucapan di video bisa ditranskrip di komputer ini, jadi isi ucapan ikut dinilai.')
                    : L('Transkripsi ucapan belum terpasang. Kamu tetap bisa menganalisis: klip dinilai tanpa transkrip, dari jeda hening, adegan, dan durasi — isi ucapan belum dinilai. Untuk memasangnya, klik dua kali pasang-media.bat di folder aplikasi, lalu nyalakan ulang aplikasi.')}
                </p>
              </div>
              <span className={`mode-badge ${transcriptionReady ? 'local' : 'media'}`}>
                {transcriptionReady ? L('siap') : L('belum')}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="panel url-clipper-form">
        <h3>{L('1. Tempel tautan video')}</h3>
        <label className="field">
          <span>{L('Tautan file video langsung (.mp4, .webm, .mov, atau .m4v)')}</span>
          <input
            value={url} inputMode="url" autoComplete="off"
            placeholder="https://contoh.com/video-saya.mp4"
            aria-label={L('Tautan file video langsung')}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && url.trim() && rights && !busy
                  && ffmpegReady) analyze();
            }} />
        </label>
        <p className="muted small">
          {L('Tautan halaman YouTube, TikTok, Instagram, dan platform sejenis belum didukung. Kami tidak mengambil video dari platform tanpa jalur izin yang jelas dan tidak melewati login, paywall, atau DRM.')}
        </p>
        <label className="check-row">
          <input type="checkbox" checked={rights}
                 onChange={(e) => setRights(e.target.checked)} />
          <span>{L('Video ini milik saya atau saya punya izin memakainya. Saya paham aplikasi tidak memeriksa kepemilikan hak cipta untuk saya.')}</span>
        </label>
        <div className="url-clipper-actions">
          <label className="field compact-field">
            <span>{L('Bahasa ucapan')}</span>
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="">{L('Deteksi otomatis')}</option>
              <option value="id">{L('Bahasa Indonesia')}</option>
              <option value="en">English</option>
            </select>
          </label>
          <button className="btn primary url-clipper-primary"
                  disabled={busy || !url.trim() || !rights || !ffmpegReady}
                  aria-describedby={ffmpegReady ? undefined : 'media-readiness'}
                  onClick={analyze}>
            {busy ? L('Sedang menganalisis…') : L('Analisis video')}
          </button>
          <button className="btn" disabled={busy} onClick={goMedia}>
            {L('Unggah file saja')}
          </button>
        </div>
        <p className="muted small">
          {L('Batas lokal: file maksimal 200 MB, durasi maksimal 2 jam, tautan lengkap tidak disimpan, dan video sementara dihapus otomatis setelah 24 jam atau saat kamu menekan hapus.')}
        </p>
        {busy && (
          <div className="banner info" role="status" aria-live="polite">
            <strong>{L(STAGE_LABELS[stage] ?? 'Menganalisis video')}…</strong>{' '}
            {Lf('Sudah berjalan {0}.', formatElapsed(elapsed))}{' '}
            {L('Analisis video panjang bisa memakan beberapa menit. Jangan tutup halaman ini sampai selesai.')}
          </div>
        )}
        {error && <div className="banner warn" role="alert">{error}</div>}
      </div>

      {job && (
        <section aria-labelledby="url-clipper-results">
          <div className="url-clipper-result-head">
            <div>
              <span className="page-eyebrow">{L('2. Pilih bagian terbaik')}</span>
              <h2 id="url-clipper-results">{L('Klip berperingkat')}</h2>
              <p className="muted small">
                {job.source_name} · {formatTime(job.duration_seconds)} · {job.source_host}
              </p>
            </div>
            <button className="btn small" disabled={busy} onClick={deleteJob}>
              {L('Hapus video sementara')}
            </button>
          </div>

          <div className="banner info">
            <strong>{L('Skor potensi, bukan jaminan viral.')}</strong>{' '}
            {job.transcript_status === 'ready'
              ? L('Skor dihitung aturan tetap dari transkrip lokal, jeda hening, dan adegan. Ini perkiraan untuk membantu memilih, bukan prediksi AI dan bukan janji hasil.')
              : L('Transkrip lokal belum tersedia, jadi skor hanya dari jeda, adegan, dan durasi. Isi ucapan belum dinilai dan tidak dikarang.')}
            {job.metadata.transcript_note && <> {job.metadata.transcript_note}</>}
          </div>

          <label className="check-row captions-toggle">
            <input type="checkbox" checked={captions}
                   onChange={(e) => setCaptions(e.target.checked)} />
            <span>{L('Bakar caption ke video vertikal bila transkrip tersedia')}</span>
          </label>

          <div className="url-clip-grid">
            {job.suggestions.map((clip) => (
              <article key={clip.rank}
                       className={`panel url-clip-card ${selected === clip.rank ? 'selected' : ''}`}>
                <div className="url-clip-card-head">
                  <span className="url-clip-rank">#{clip.rank}</span>
                  <div>
                    <strong>{formatTime(clip.start)}–{formatTime(clip.end)}</strong>
                    <span className="muted small"> · {clip.duration.toFixed(0)} {L('detik')}</span>
                  </div>
                  <span className="url-clip-score">
                    {clip.score.toFixed(0)}<small>/100</small>
                  </span>
                </div>
                <h3>{clip.title}</h3>
                <div className="score-breakdown" aria-label={L('Rincian skor potensi')}>
                  {Object.entries(clip.score_breakdown).map(([key, value]) => {
                    const weight = clip.score_weights[key] || 1;
                    return (
                      <div className="score-row" key={key}>
                        <span>{L(BREAKDOWN_LABELS[key] || key)}</span>
                        <span className="score-bar" aria-hidden="true">
                          <span style={{ width: `${Math.min(100, value / weight * 100)}%` }} />
                        </span>
                        <b>{value.toFixed(0)}/{weight.toFixed(0)}</b>
                      </div>
                    );
                  })}
                </div>
                <ul className="url-clip-reasons">
                  {reasonText(clip).map((reason) => <li key={reason}>{reason}</li>)}
                </ul>
                {clip.transcript
                  ? <details className="url-clip-transcript">
                      <summary>{L('Lihat transkrip klip')}</summary>
                      <p>{clip.transcript}</p>
                    </details>
                  : <p className="muted small">{L('Transkrip klip belum tersedia.')}</p>}
                <button className="btn primary"
                        disabled={rendering !== null}
                        onClick={() => renderClip(clip)}>
                  {rendering === clip.rank
                    ? Lf('Merender klip… {0}', formatElapsed(renderElapsed))
                    : previews[clip.rank]
                      ? L('Render ulang 9:16')
                      : L('Pratinjau & render 9:16')}
                </button>
                {rendering === clip.rank && (
                  <p className="muted small" role="status" aria-live="polite">
                    {Lf('Render sudah berjalan {0}. Render dengan caption bisa memakan beberapa menit di komputer biasa — jangan tutup halaman ini.', formatElapsed(renderElapsed))}
                  </p>
                )}
                {previews[clip.rank] && (
                  <MediaPreview result={previews[clip.rank]} compact />
                )}
              </article>
            ))}
          </div>
          {job.suggestions.length === 0 && (
            <div className="banner warn">
              {L('Belum ada bagian yang cukup jelas untuk diusulkan. Coba video dengan ucapan yang lebih jelas atau unggah file-nya untuk dianalisis di Media Lab.')}
            </div>
          )}
        </section>
      )}

      <div className="video-maker-grid" aria-label={L('Dua cara membuat video')}>
        <article className="panel video-maker-card">
          <span className="video-maker-icon" aria-hidden="true">▶</span>
          <div>
            <h3>{L('Buat Video dari ide atau produk')}</h3>
            <p className="muted small">{L('Pembuat video kita sendiri: ide/produk menjadi naskah, adegan, visual, caption, musik, lalu dirender menjadi video. Ini renderer milik aplikasi, bukan video generatif AI dari teks.')}</p>
            <div className="actions wrap">
              <button className="btn primary" onClick={goProduct}>{L('Mulai dari produk')}</button>
              <button className="btn" onClick={goShortVideo}>{L('Buat dari naskah & gambar')}</button>
            </div>
          </div>
        </article>
        <article className="panel video-maker-card muted-card">
          <span className="video-maker-icon" aria-hidden="true">✦</span>
          <div>
            <h3>{L('Video generatif AI dari teks')}</h3>
            <p className="muted small">{L('Belum tersedia. Fitur ini membutuhkan model video GPU atau penyedia khusus, jadi kami tidak menampilkan tombol palsu atau mengklaim renderer biasa sebagai video generatif.')}</p>
          </div>
        </article>
      </div>

    </section>
  );
}
