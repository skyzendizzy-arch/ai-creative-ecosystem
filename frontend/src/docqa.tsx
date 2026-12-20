// Tanya Dokumenku (v5.47.0): pelajaran ringan dari
// patchy631/ai-engineering-hub (MIT), tulisan sendiri. Unggah
// dokumen sendiri (PDF/Word/teks/Markdown), teksnya diekstrak lokal
// dan dipecah jadi potongan; pertanyaan dijawab model lokal Ollama
// hanya dari potongan yang relevan, sumbernya selalu ditampilkan.
// Pencarian potongan adalah aturan tetap kata kunci — dilabeli
// bukan AI. Dokumen tidak disimpan: potongan hanya hidup di memori
// halaman ini, pindah halaman/muat ulang berarti unggah lagi.
import { useRef, useState } from 'react';
import { api, apiUrl, authHeaders, fetchPlain } from './api';
import { L, Lf, currentLang } from './i18n';
import { Markdown } from './markdown';

interface DocChunk { index: number; text: string; page: number | null }
interface DocInfo {
  filename: string; kind: string; page_count: number | null;
  char_count: number; chunk_count: number; chunks: DocChunk[];
}
interface DocSource extends DocChunk { score: number; matched_terms: number }
interface DocAnswer {
  found: boolean; answer: string | null; sources: DocSource[];
  mode: string; message?: string; guidance?: string;
  rendered_prompt?: { system: string; user: string };
  model?: string;
}

export function DocQaPage() {
  const [doc, setDoc] = useState<DocInfo | null>(null);
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<DocAnswer | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const questionRef = useRef<HTMLInputElement>(null);

  const examples = currentLang() === 'en'
    ? ['What is this document about?', 'What are the key points?',
       'What dates are mentioned?']
    : ['Dokumen ini tentang apa?', 'Apa poin-poin pentingnya?',
       'Tanggal apa saja yang disebut?'];

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy('upload'); setError(''); setResult(null); setNotice('');
    try {
      const form = new FormData();
      form.append('file', file);
      const resp = await fetchPlain(apiUrl('/api/doc-qa/extract'), {
        method: 'POST', body: form, headers: authHeaders(),
      });
      const data = await resp.json().catch(() => ({})) as
        DocInfo & { detail?: unknown };
      if (!resp.ok) {
        throw new Error(typeof data.detail === 'string'
          ? L(data.detail)
          : L('Dokumennya belum bisa dibaca. Coba file lain ya.'));
      }
      setDoc(data);
      setNotice(Lf('Dokumen "{0}" siap ditanya — {1} potongan teks terbaca. Sekarang tulis pertanyaanmu di Langkah 2.',
        data.filename, data.chunk_count));
      window.setTimeout(() => questionRef.current?.focus(), 100);
    } catch (e) {
      setDoc(null);
      setError(e instanceof Error ? e.message : L('Gagal membaca dokumen.'));
    } finally { setBusy(''); }
  };

  const ask = async (text: string) => {
    const q = text.trim();
    if (!doc) {
      setError(L('Unggah dulu dokumenmu di Langkah 1, baru bertanya ya.'));
      return;
    }
    if (q.length < 3) {
      setError(L('Tulis dulu pertanyaanmu tentang dokumen ini ya.'));
      return;
    }
    setQuestion(q);
    setBusy('ask'); setError(''); setResult(null);
    try {
      const data = await api<DocAnswer>('/api/doc-qa/ask', {
        method: 'POST',
        body: JSON.stringify({
          filename: doc.filename, question: q, chunks: doc.chunks,
          language: currentLang() === 'en' ? 'English' : 'Bahasa Indonesia',
        }),
      });
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : L('Gagal bertanya.'));
    } finally { setBusy(''); }
  };

  const clearDoc = () => {
    setDoc(null); setResult(null); setQuestion(''); setNotice('');
    setError('');
  };

  return (
    <section>
      <h1 className="page-title">📄 {L('Tanya Dokumenku')}</h1>
      <p className="muted">{L('Unggah dokumenmu sendiri — PDF, Word, teks, atau Markdown — lalu tanyakan isinya. Jawabannya disusun model AI lokal di perangkatmu hanya dari potongan dokumen yang relevan, dan sumber potongannya selalu ditampilkan supaya bisa kamu periksa.')}</p>
      <p className="muted small">{L('Dokumenmu tidak disimpan di mana pun: potongan teksnya hanya ada di halaman ini selama kamu di sini. Pindah halaman atau muat ulang berarti unggah lagi. Pencarian potongan yang relevan memakai aturan tetap kata kunci (bukan AI) — ia mengenali kata, bukan makna, jadi bertanyalah memakai kata yang mirip isi dokumenmu.')}</p>

      <div className="panel">
        <h3>{L('Langkah 1 — Unggah dokumenmu')}</h3>
        <label className="field"><span>{L('Dokumen (PDF, Word .docx, teks .txt, atau Markdown .md, maks 25 MB)')}</span>
          <input type="file" accept=".pdf,.docx,.txt,.md,.markdown"
                 disabled={busy === 'upload'}
                 onChange={(e) => upload(e.target.files?.[0])} /></label>
        {busy === 'upload' && <p className="muted">{L('Membaca dokumenmu…')}</p>}
        {doc && (
          <div className="actions wrap">
            <span className="mode-badge local">
              {doc.filename} · {doc.kind}
              {doc.page_count ? Lf(' · {0} halaman', doc.page_count) : ''}
              {Lf(' · {0} potongan', doc.chunk_count)}
            </span>
            <button className="btn small" onClick={clearDoc}>
              {L('Lupakan dokumen ini')}</button>
          </div>)}
        {notice && <p className="muted small" role="status">{notice}</p>}
      </div>

      <div className="panel">
        <h3>{L('Langkah 2 — Tulis pertanyaanmu')}</h3>
        <div className="actions wrap">
          <input className="grow" ref={questionRef} value={question}
                 style={{ minWidth: 'min(240px, 100%)' }}
                 placeholder={L('Mis. apa poin penting dokumen ini?')}
                 onChange={(e) => setQuestion(e.target.value)}
                 onKeyDown={(e) => { if (e.key === 'Enter') ask(question); }} />
          <button className="btn primary" disabled={busy === 'ask'}
                  onClick={() => ask(question)}>
            {busy === 'ask' ? L('Sedang mencari jawabannya…') : L('Tanya')}</button>
        </div>
        <div className="filters">
          {examples.map((ex) => (
            <button key={ex} className="chip" onClick={() => ask(ex)}>
              “{ex}”</button>))}
        </div>
        {!doc && (
          <p className="muted small">{L('Unggah dokumen dulu di Langkah 1 — contoh pertanyaan di atas bisa diklik setelah dokumenmu terbaca.')}</p>)}
      </div>

      {error && <div className="banner warn" role="alert">{error}</div>}

      {result && (
        <div className="panel">
          <h3>{L('Langkah 3 — Jawaban dan sumbernya')}</h3>
          {!result.found && (
            <div className="banner info">
              <strong>{L('Tidak ditemukan di dokumen ini.')}</strong>{' '}
              {L('Coba bertanya memakai kata yang mirip isi dokumennya — pencarian potongannya mengenali kata, bukan makna. Kalau jawabannya memang tidak ada di dokumen, aplikasi tidak akan mengarangnya.')}
            </div>)}
          {result.found && result.answer && (
            <>
              <Markdown text={result.answer} />
              <p className="muted small">
                {Lf('Dijawab model lokal {0} hanya dari potongan di bawah ini. Periksa sumbernya sebelum memakai jawabannya.', result.model ?? 'Ollama')}
              </p>
            </>)}
          {result.found && !result.answer && (
            <>
              <div className="banner info">
                <strong>{L('Belum ada model AI lokal, jadi belum ada jawaban yang dikarang.')}</strong>{' '}
                {L('Di bawah ini potongan dokumen yang paling relevan dengan pertanyaanmu, plus prompt siap pakai untuk model mana pun. Pasang Ollama gratis dari ollama.com lalu unduh model kecil, mis. "ollama pull llama3.2:3b", supaya jawaban disusun otomatis di perangkatmu.')}
              </div>
              {result.rendered_prompt && (
                <>
                  <pre className="prompt-box">
                    {result.rendered_prompt.system}{'\n\n'}{result.rendered_prompt.user}
                  </pre>
                  <div className="actions">
                    <button className="btn small" onClick={() => {
                      navigator.clipboard.writeText(
                        `${result.rendered_prompt!.system}\n\n${result.rendered_prompt!.user}`);
                      setNotice(L('Prompt disalin.'));
                    }}>{L('Salin Prompt')}</button>
                  </div>
                </>)}
            </>)}
          {result.sources.length > 0 && (
            <>
              <h4>{L('Sumber dari dokumenmu')}</h4>
              {result.sources.map((s, i) => (
                <div className="clarify-box" key={s.index}>
                  <p><strong>[{i + 1}] {doc?.filename}</strong>
                    {s.page ? Lf(' · halaman {0}', s.page) : ''}</p>
                  <pre className="prompt-box">{s.text}</pre>
                </div>))}
              <p className="muted small">{L('Potongan ini dipilih aturan tetap kata kunci (bukan AI) karena kata-katanya paling mirip pertanyaanmu.')}</p>
            </>)}
        </div>)}
    </section>
  );
}
