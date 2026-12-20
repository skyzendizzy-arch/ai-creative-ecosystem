// Tanya Dokumenku (v5.47.0, sinonim id/en v5.48.0, simpan opt-in
// di browser v5.49.0): pelajaran ringan dari
// patchy631/ai-engineering-hub (MIT), tulisan sendiri. Unggah
// dokumen sendiri (PDF/Word/teks/Markdown), teksnya diekstrak lokal
// dan dipecah jadi potongan; pertanyaan dijawab model lokal Ollama
// hanya dari potongan yang relevan, sumbernya selalu ditampilkan.
// Pencarian potongan adalah aturan tetap kata kunci — dilabeli
// bukan AI. Bawaannya dokumen tidak disimpan: potongan hanya hidup
// di memori halaman ini. Pengguna boleh memilih menyimpannya di
// IndexedDB browser perangkat ini saja (maks 3 dokumen, potongan
// teks + metadata, bukan file asli) supaya bisa dilanjutkan tanpa
// unggah ulang; hapus benar-benar menghapus. Mesin aplikasi tetap
// tidak menyimpan dokumen ke disk/database.
import { useEffect, useRef, useState } from 'react';
import { api, apiUrl, authHeaders, fetchPlain } from './api';
import { L, Lf, currentLang } from './i18n';
import { Markdown } from './markdown';

interface DocChunk { index: number; text: string; page: number | null }
interface DocInfo {
  filename: string; kind: string; page_count: number | null;
  char_count: number; chunk_count: number; chunks: DocChunk[];
}
interface DocSource extends DocChunk {
  score: number; matched_terms: number; matched_words?: string[];
}
interface DocAnswer {
  found: boolean; answer: string | null; sources: DocSource[];
  mode: string; message?: string; guidance?: string;
  rendered_prompt?: { system: string; user: string };
  model?: string;
}
interface SavedDoc { id: string; savedAt: number; doc: DocInfo }

const MAX_SAVED_DOCS = 3;

function openDocDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('ace-tanya-dokumenku', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('dokumen', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function docTx<T>(mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDocDb().then((db) => new Promise<T>((resolve, reject) => {
    const tx = db.transaction('dokumen', mode);
    const req = run(tx.objectStore('dokumen'));
    let result: T;
    req.onsuccess = () => { result = req.result; };
    req.onerror = () => reject(req.error);
    // Selesai hanya setelah transaksi benar-benar tersimpan, supaya
    // UI tidak menyebut "tersimpan" sebelum datanya ada.
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  }));
}

/** Data tersimpan diperiksa bentuknya; yang rusak dilewati, bukan
 * ditampilkan sebagai dokumen yang bisa ditanya. */
function validSaved(raw: unknown): SavedDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as SavedDoc;
  const d = s.doc;
  if (typeof s.id !== 'string' || !s.id
      || typeof s.savedAt !== 'number' || !d
      || typeof d.filename !== 'string' || !d.filename
      || typeof d.kind !== 'string'
      || !Array.isArray(d.chunks) || d.chunks.length === 0
      || d.chunks.length > 400) return null;
  const chunks: DocChunk[] = [];
  for (const c of d.chunks) {
    if (!c || typeof c.text !== 'string' || !c.text.trim()) return null;
    chunks.push({
      index: chunks.length, text: c.text.slice(0, 4000),
      page: typeof c.page === 'number' && c.page > 0 ? c.page : null,
    });
  }
  return {
    id: s.id, savedAt: s.savedAt,
    doc: {
      filename: d.filename.slice(0, 120), kind: d.kind.slice(0, 30),
      page_count: typeof d.page_count === 'number' && d.page_count > 0
        ? d.page_count : null,
      char_count: chunks.reduce((n, c) => n + c.text.length, 0),
      chunk_count: chunks.length, chunks,
    },
  };
}

async function loadSavedDocs(): Promise<SavedDoc[]> {
  const all = await docTx<unknown[]>('readonly',
    (store) => store.getAll() as IDBRequest<unknown[]>);
  return all.map(validSaved).filter((s): s is SavedDoc => s !== null)
    .sort((a, b) => b.savedAt - a.savedAt).slice(0, MAX_SAVED_DOCS);
}

export function DocQaPage() {
  const [doc, setDoc] = useState<DocInfo | null>(null);
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<DocAnswer | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savedDocs, setSavedDocs] = useState<SavedDoc[]>([]);
  // ID simpanan untuk dokumen yang sedang terbuka ('' = belum
  // disimpan), supaya tombol simpan tidak menduplikasi.
  const [savedId, setSavedId] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<SavedDoc | null>(null);
  const questionRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSavedDocs().then(setSavedDocs).catch(() => setSavedDocs([]));
  }, []);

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
      setSavedId('');
      setNotice(Lf('Dokumen "{0}" siap ditanya — {1} potongan teks terbaca. Sekarang tulis pertanyaanmu di Langkah 2.',
        data.filename, data.chunk_count));
      window.setTimeout(() => questionRef.current?.focus(), 100);
    } catch (e) {
      setDoc(null);
      setSavedId('');
      setError(e instanceof Error ? e.message : L('Gagal membaca dokumen.'));
    } finally { setBusy(''); }
  };

  const saveDoc = async () => {
    if (!doc || busy) return;
    setError('');
    const duplicate = savedDocs.find((s) =>
      s.doc.filename === doc.filename
      && s.doc.char_count === doc.char_count
      && s.doc.chunk_count === doc.chunk_count);
    if (duplicate) {
      setSavedId(duplicate.id);
      setNotice(L('Dokumen ini sudah tersimpan di browser ini.'));
      return;
    }
    if (savedDocs.length >= MAX_SAVED_DOCS) {
      setError(Lf('Sudah ada {0} dokumen tersimpan di browser ini. Hapus satu dulu di daftar bawah, baru simpan dokumen ini ya.',
        MAX_SAVED_DOCS));
      return;
    }
    setBusy('save');
    try {
      const entry: SavedDoc = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        savedAt: Date.now(), doc,
      };
      await docTx('readwrite', (store) => store.put(entry));
      setSavedDocs(await loadSavedDocs());
      setSavedId(entry.id);
      setNotice(Lf('Dokumen "{0}" tersimpan di browser ini. Lain kali buka halaman ini, klik Lanjutkan untuk bertanya lagi tanpa unggah ulang.',
        doc.filename));
    } catch {
      setError(L('Browser ini menolak menyimpan dokumennya (penyimpanan penuh atau mode privat). Dokumen yang sedang terbuka tetap bisa kamu tanya; unggah lagi saja lain kali.'));
    } finally { setBusy(''); }
  };

  const resumeDoc = (saved: SavedDoc) => {
    setDoc(saved.doc);
    setSavedId(saved.id);
    setResult(null); setQuestion(''); setError('');
    setNotice(Lf('Dokumen tersimpan "{0}" dibuka lagi — {1} potongan teks siap ditanya di Langkah 2, tanpa unggah ulang.',
      saved.doc.filename, saved.doc.chunk_count));
    window.setTimeout(() => questionRef.current?.focus(), 100);
  };

  const deleteSaved = async (saved: SavedDoc) => {
    setConfirmDelete(null);
    try {
      await docTx('readwrite', (store) => store.delete(saved.id));
      setSavedDocs(await loadSavedDocs());
      if (savedId === saved.id) setSavedId('');
      setNotice(Lf('Dokumen "{0}" dihapus dari browser ini.',
        saved.doc.filename));
    } catch {
      setError(L('Dokumen tersimpan ini belum bisa dihapus dari browser. Coba lagi ya.'));
    }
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
    const wasSaved = Boolean(savedId);
    setDoc(null); setResult(null); setQuestion(''); setError('');
    setSavedId('');
    setNotice(wasSaved
      ? L('Dokumen ditutup dari halaman ini. Simpanannya di browser ini masih ada di daftar Langkah 1 — hapus dari sana bila mau benar-benar hilang.')
      : '');
  };

  const savedDate = (ts: number) => new Date(ts).toLocaleDateString(
    currentLang() === 'en' ? 'en-GB' : 'id-ID',
    { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <section>
      <h1 className="page-title">📄 {L('Tanya Dokumenku')}</h1>
      <p className="muted">{L('Unggah dokumenmu sendiri — PDF, Word, teks, atau Markdown — lalu tanyakan isinya. Jawabannya disusun model AI lokal di perangkatmu hanya dari potongan dokumen yang relevan, dan sumber potongannya selalu ditampilkan supaya bisa kamu periksa.')}</p>
      <p className="muted small">{L('Bawaannya dokumenmu tidak disimpan di mana pun: potongan teksnya hanya ada di halaman ini selama kamu di sini, jadi pindah halaman atau muat ulang berarti unggah lagi. Kalau mau, kamu bisa memilih menyimpannya di browser ini saja (tombol di Langkah 1) supaya bisa dilanjutkan tanpa unggah ulang. Pencarian potongan yang relevan memakai aturan tetap kata kunci (bukan AI) — ia mengenali kata dan sinonim umum Indonesia/English (mis. duit, harga, price dianggap sekeluarga), bukan makna, jadi bertanyalah dengan bahasamu sendiri.')}</p>

      <div className="panel">
        <h3>{L('Langkah 1 — Unggah dokumenmu')}</h3>
        <label className="field"><span>{L('Dokumen (PDF, Word .docx, teks .txt, atau Markdown .md, maks 25 MB)')}</span>
          <input type="file" accept=".pdf,.docx,.txt,.md,.markdown"
                 disabled={busy === 'upload' || busy === 'save'}
                 onChange={(e) => upload(e.target.files?.[0])} /></label>
        {busy === 'upload' && <p className="muted">{L('Membaca dokumenmu…')}</p>}
        {doc && (
          <>
            <div className="actions wrap">
              <span className="mode-badge local" style={{ maxWidth: '100%', whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                {doc.filename} · {L(doc.kind)}
                {doc.page_count ? Lf(' · {0} halaman', doc.page_count) : ''}
                {Lf(' · {0} potongan', doc.chunk_count)}
              </span>
              {savedId
                ? <span className="mode-badge local">
                    {L('Tersimpan di browser ini ✓')}</span>
                : <button className="btn small" disabled={busy === 'save'}
                          onClick={saveDoc}>
                    {busy === 'save'
                      ? L('Menyimpan…') : L('Simpan di browser ini')}
                  </button>}
              <button className="btn small" onClick={clearDoc}>
                {L('Lupakan dokumen ini')}</button>
            </div>
            {!savedId && (
              <p className="muted small">{Lf('Menyimpan hanya potongan teksnya (bukan file asli) di browser perangkat ini, maks {0} dokumen. Tidak diunggah ke internet atau layanan luar. Simpanan hilang bila data browser dibersihkan atau kamu ganti browser/perangkat, dan di komputer bersama orang lain yang memakai browser yang sama bisa membukanya.',
                MAX_SAVED_DOCS)}</p>)}
          </>)}
        {savedDocs.length > 0 && (
          <>
            <h4>{L('Dokumen tersimpan di browser ini')}</h4>
            {savedDocs.map((s) => (
              <div className="actions wrap" key={s.id}>
                <span className="mode-badge local" style={{ maxWidth: '100%', whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                  {s.doc.filename} · {L(s.doc.kind)}
                  {s.doc.page_count
                    ? Lf(' · {0} halaman', s.doc.page_count) : ''}
                  {Lf(' · {0} potongan', s.doc.chunk_count)}
                  {Lf(' · disimpan {0}', savedDate(s.savedAt))}
                </span>
                <button className="btn small"
                        onClick={() => resumeDoc(s)}>
                  {L('Lanjutkan dokumen ini')}</button>
                <button className="btn small"
                        onClick={() => setConfirmDelete(s)}>
                  {L('Hapus dari browser ini')}</button>
              </div>))}
            {confirmDelete && (
              <div className="banner warn" role="alert">
                <p>{Lf('Hapus dokumen tersimpan "{0}" dari browser ini? Potongan teksnya akan hilang dan tidak bisa dikembalikan. File asli di perangkatmu tidak ikut terhapus.',
                  confirmDelete.doc.filename)}</p>
                <div className="actions wrap">
                  <button className="btn small"
                          onClick={() => deleteSaved(confirmDelete)}>
                    {L('Ya, hapus')}</button>
                  <button className="btn small"
                          onClick={() => setConfirmDelete(null)}>
                    {L('Batal')}</button>
                </div>
              </div>)}
          </>)}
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
        <p className="muted small">{L('Boleh bertanya dengan bahasamu sendiri — kata awam, singkatan, dan campuran English dikenali, mis. "berapa duitnya?", "tgl berapa?", atau "what is the price?".')}</p>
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
              {L('Coba bertanya memakai kata lain yang mirip isi dokumennya — pencarian potongannya mengenali kata dan sinonim umum Indonesia/English, bukan makna. Kalau jawabannya memang tidak ada di dokumen, aplikasi tidak akan mengarangnya.')}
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
                  {s.matched_words && s.matched_words.length > 0 && (
                    <p className="muted small">
                      {Lf('Kata di dokumen yang cocok dengan pertanyaanmu: {0}',
                        s.matched_words.join(', '))}
                    </p>)}
                </div>))}
              <p className="muted small">{L('Potongan ini dipilih aturan tetap kata kunci + sinonim umum Indonesia/English (bukan AI) karena kata-katanya paling mirip pertanyaanmu.')}</p>
            </>)}
        </div>)}
    </section>
  );
}
