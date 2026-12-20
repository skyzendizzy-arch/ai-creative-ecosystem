import { useEffect, useRef, useState } from 'react';
import { api, type Studio, type Tool } from './api';
import {
  clarifyNeed, suggestToolGroups, wantsDocQa, wantsExternalProvider,
  type ClarifyChoice,
} from './awam';
import { currentLang, L, Lf, toolDescription } from './i18n';
import { Markdown } from './markdown';

export type ChatTarget =
  | { kind: 'tool'; id: string }
  | { kind: 'docqa' }
  | { kind: 'settings'; focusExternal?: boolean }
  | { kind: 'models' }
  | { kind: 'docs' };

interface ChatSuggestion { toolId: string; reason: string }
interface ChatSuggestionGroup { label: string; suggestions: ChatSuggestion[] }
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'model' | 'rule';
  providerLabel?: string;
  suggestions?: ChatSuggestion[];
  suggestionGroups?: ChatSuggestionGroup[];
  choices?: ClarifyChoice[];
  actions?: ('docqa' | 'settings' | 'models' | 'docs')[];
  createdAt: number;
}

interface ChatResponse {
  ok: boolean; code: string; reply: string; provider: string;
  model: string; service_label: string; external: boolean; message: string;
}

const STORAGE_KEY = 'ace-home-chat-v1';
const MAX_MESSAGES = 40;

function loadMessages(): ChatMessage[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((m) => m && (m.role === 'user' || m.role === 'assistant')
      && typeof m.text === 'string').slice(-MAX_MESSAGES);
  } catch {
    return [];
  }
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function HomeChat({ go, tools, studios, edition = 'local' }: {
  go: (target: ChatTarget) => void;
  tools: Tool[];
  studios: Studio[];
  edition?: 'local' | 'public';
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [status, setStatus] = useState('');
  const [externalReady, setExternalReady] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY,
        JSON.stringify(messages.slice(-MAX_MESSAGES)));
    } catch { /* penyimpanan browser penuh/tidak tersedia */ }
  }, [messages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  useEffect(() => {
    if (edition === 'public') {
      setStatus(L('Siap membantu dengan AI terpusat dan tool browser. Tool media belum tersedia di edisi publik.'));
      return;
    }
    api<{
      ollama: { available?: boolean; models?: string[] };
      external: { available?: boolean; service_label?: string; models?: string[] };
    }>('/api/models').then((data) => {
      const ollamaReady = Boolean(data.ollama.available && data.ollama.models?.length);
      const external = Boolean(data.external.available);
      setExternalReady(external);
      if (external && data.external.service_label) {
        setStatus(Lf('Siap menjawab dengan {0} yang kamu pasang sendiri.',
          data.external.service_label));
      } else if (ollamaReady) {
        setStatus(L('Siap menjawab dengan model Ollama lokal di perangkat ini.'));
      } else {
        setStatus(L('Model AI belum siap — aku tetap bisa mencarikan tool dengan aturan tetap.'));
      }
    }).catch(() => {
      setStatus(L('Mesin aplikasi belum menyala — aku tetap bisa mencarikan tool dengan aturan tetap.'));
    });
  }, [edition]);

  const examples = edition === 'public'
    ? (currentLang() === 'en'
        ? ['I want to sell on TikTok', 'make hashtags for a coffee shop',
           'pastel blue color palette', 'help me please']
        : ['aku mau jualan di tiktok', 'bikinin hasteg buat jualan kopi',
           'palet warna biru pastel', 'bantuin dong'])
    : (currentLang() === 'en'
        ? ['I want to sell on TikTok', 'make a birthday song for my partner',
           'cut my long video into clips', 'help me please']
        : ['aku mau jualan di tiktok', 'pengen bikin lagu buat ultah pacar',
           'vidio panjangku mau dipotong jadi klip', 'bantuin dong']);

  const send = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;
    const userMessage: ChatMessage = {
      id: newId(), role: 'user', text, createdAt: Date.now(),
    };
    const nextMessages = [...messages, userMessage].slice(-MAX_MESSAGES);
    setMessages(nextMessages);
    setDraft('');
    setConfirmClear(false);
    setSending(true);

    const ids = new Set(tools.map((tool) => tool.id));
    const groups = suggestToolGroups(text, ids);
    const clarify = clarifyNeed(text, ids);
    const docQa = edition !== 'public' && wantsDocQa(text);
    const externalProvider = edition !== 'public' && wantsExternalProvider(text);
    const mediaNeed = edition === 'public'
      && /subtitle|subtitel|potong.*(video|vidio)|(video|vidio).*klip|hapus latar|transkripsi|kompres.*(video|vidio)|smart crop/i.test(text);
    const suggestionGroups = groups.map((group) => ({
      label: group.label,
      suggestions: group.suggestions.slice(0, 2).map((s) => ({
        toolId: s.toolId,
        reason: currentLang() === 'en' ? s.reasonEn : s.reasonId,
      })),
    })).filter((group) => group.suggestions.length > 0);
    const suggestions = suggestionGroups.flatMap((group) => group.suggestions);
    const actions: ChatMessage['actions'] = [
      ...(docQa ? ['docqa' as const] : []),
      ...(externalProvider ? ['settings' as const] : []),
    ];

    let assistant: ChatMessage | null = null;
    try {
      const response = await api<ChatResponse>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          language: currentLang() === 'en' ? 'English' : 'Bahasa Indonesia',
          messages: nextMessages.slice(-12).map((m) => ({
            role: m.role, content: m.text.slice(0, 4000),
          })),
        }),
      });
      if (response.ok && response.reply.trim()) {
        assistant = {
          id: newId(), role: 'assistant', text: response.reply.trim(),
          source: 'model',
          providerLabel: edition === 'public'
            ? L('Dijawab AI terpusat. Pesanmu diproses server dan penyedia model.')
            : response.external
              ? Lf('Dijawab {0} · {1}. Pesanmu dikirim ke layanan internet itu.',
                  response.service_label, response.model)
              : Lf('Dijawab {0} · {1} di perangkat ini.',
                  response.service_label, response.model),
          suggestions, suggestionGroups, choices: clarify?.choices, actions,
          createdAt: Date.now(),
        };
      }
    } catch {
      assistant = null;
    }

    if (!assistant) {
      let textReply: string;
      if (clarify) {
        textReply = L('Biar sarannya pas, kamu mau yang mana? Klik salah satu pilihan di bawah, atau ceritakan sedikit lagi kebutuhanmu.');
      } else if (mediaNeed && suggestions.length === 0) {
        textReply = L('Tool media untuk kebutuhan itu belum tersedia di edisi publik karena worker media publik belum siap. Aku tidak akan mengarang hasilnya; untuk sekarang kamu bisa memakai tool AI terpusat atau tool browser yang siap.');
      } else if (docQa) {
        textReply = L('Kamu bisa membuka Tanya Dokumenku, mengunggah PDF/Word/teks/Markdown milikmu, lalu menanyakan isinya. Potongan dokumen tidak dikirim ke layanan internet.');
      } else if (externalProvider) {
        textReply = L('Kamu bisa memasang kunci Gemini gratis dari Pengaturan. Tempel kunci hanya di aplikasi lokal ini, tes koneksi, lalu klik Simpan.');
      } else if (suggestions.length) {
        textReply = L('Aku menemukan tool yang cocok untuk kebutuhanmu. Klik salah satu kartu di bawah untuk mulai; brief santai, singkatan, dan salah ketik dikit tetap boleh.');
      } else {
        textReply = L('Belum terbaca maksudnya. Coba ceritakan mau membuat apa, untuk siapa, dan mau dipakai di mana — misalnya “jualan kopi buat mahasiswa di TikTok”.');
      }
      assistant = {
        id: newId(), role: 'assistant', text: textReply,
        source: 'rule',
        providerLabel: L('Saran aturan tetap, bukan AI — tidak ada yang dikarang.'),
        suggestions, suggestionGroups, choices: clarify?.choices,
        actions: actions.length ? actions : edition === 'public' ? ['docs'] : ['settings', 'models', 'docs'],
        createdAt: Date.now(),
      };
    }
    setMessages((current) => [...current, assistant].slice(-MAX_MESSAGES));
    setSending(false);
    window.setTimeout(() => composerRef.current?.focus(), 50);
  };

  const clear = () => {
    setMessages([]);
    setConfirmClear(false);
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* abaikan */ }
    composerRef.current?.focus();
  };

  const actionButton = (action: NonNullable<ChatMessage['actions']>[number]) => {
    if (action === 'docqa') {
      return <button key={action} className="btn small primary"
        onClick={() => go({ kind: 'docqa' })}>{L('Buka Tanya Dokumenku')}</button>;
    }
    if (action === 'settings') {
      return <button key={action} className="btn small"
        onClick={() => go({ kind: 'settings', focusExternal: true })}>
        {L('Pasang Gemini di Pengaturan')}</button>;
    }
    if (action === 'models') {
      return <button key={action} className="btn small"
        onClick={() => go({ kind: 'models' })}>{L('Siapkan model lokal')}</button>;
    }
    return <button key={action} className="btn small"
      onClick={() => go({ kind: 'docs' })}>{L('Baca panduan')}</button>;
  };

  return (
    <section className="panel home-chat" aria-label={L('Percakapan Beranda')}>
      <div className="home-chat-head">
        <div>
          <h2>{L('Ngobrol dulu, mau buat apa?')}</h2>
          <p className="muted small">{status || L('Memeriksa model yang siap…')}</p>
          {externalReady && (
            <p className="muted small">{L('Bila layanan internet dipakai, pesan percakapan ini dikirim ke layanan itu. Kunci API tetap hanya di mesin lokal dan tidak ditampilkan.')}</p>
          )}
        </div>
        {messages.length > 0 && !confirmClear && (
          <button className="btn small" onClick={() => setConfirmClear(true)}>
            {L('Percakapan baru')}
          </button>
        )}
      </div>

      {confirmClear && (
        <div className="banner warn home-chat-confirm" role="alertdialog">
          <span>{L('Hapus percakapan ini dari browser ini dan mulai baru?')}</span>
          <span className="actions">
            <button className="btn small primary" onClick={clear}>{L('Ya, hapus')}</button>
            <button className="btn small" onClick={() => setConfirmClear(false)}>{L('Batal')}</button>
          </span>
        </div>
      )}

      <div className="home-chat-scroll" ref={scrollRef} aria-live="polite">
        {messages.length === 0 ? (
          <div className="home-chat-empty">
            <span className="home-chat-avatar" aria-hidden="true">✦</span>
            <h3>{L('Ceritakan kebutuhanmu dengan kata-katamu sendiri')}</h3>
            <p>{L('Tulis saja apa adanya — santai, singkatan, salah ketik dikit, campur Inggris juga boleh. Aku bantu menjawab atau mencarikan tool yang tepat.')}</p>
            <div className="filters home-chat-examples">
              {examples.map((example) => (
                <button key={example} className="chip" disabled={sending}
                        onClick={() => send(example)}>“{example}”</button>
              ))}
            </div>
          </div>
        ) : messages.map((message) => (
          <article key={message.id}
                   className={`chat-row ${message.role}`}>
            {message.role === 'assistant' && (
              <span className="home-chat-avatar small" aria-hidden="true">✦</span>
            )}
            <div className="chat-bubble">
              {message.role === 'assistant'
                ? <Markdown text={message.text} />
                : <p>{message.text}</p>}
              {message.providerLabel && (
                <p className="chat-source">{message.providerLabel}</p>
              )}
              {message.choices && message.choices.length > 0 && (
                <div className="filters chat-choices">
                  {message.choices.map((choice) => (
                    <button key={choice.key} className="chip" disabled={sending}
                            onClick={() => {
                              const previous = [...messages].reverse()
                                .find((m) => m.role === 'user')?.text ?? '';
                              send(`${previous} ${choice.query}`.trim());
                            }}>
                      {currentLang() === 'en' ? choice.labelEn : choice.labelId}
                    </button>
                  ))}
                </div>
              )}
              {(message.suggestionGroups?.length
                ? message.suggestionGroups
                : message.suggestions?.length
                  ? [{ label: '', suggestions: message.suggestions }]
                  : []).map((group, groupIndex, allGroups) => (
                <div className="chat-suggestion-group" key={`${group.label}-${groupIndex}`}>
                  {allGroups.length > 1 && (
                    <h4>{L('Untuk kebutuhan:')} {group.label}</h4>
                  )}
                <div className="chat-tool-grid">
                  {group.suggestions.map((suggestion) => {
                    const tool = tools.find((t) => t.id === suggestion.toolId);
                    if (!tool) return null;
                    const studio = studios.find((s) => s.id === tool.studio);
                    return (
                      <button key={suggestion.toolId} className="chat-tool-card"
                              style={{ '--accent': studio?.color } as React.CSSProperties}
                              onClick={() => go({ kind: 'tool', id: tool.id })}>
                        <span>{studio?.icon} {studio?.name}</span>
                        <strong>{tool.name}</strong>
                        <small>{suggestion.reason || toolDescription(tool)}</small>
                        <b aria-hidden="true">→</b>
                      </button>
                    );
                  })}
                </div>
                </div>
              ))}
              {message.actions && message.actions.length > 0 && (
                <div className="actions wrap chat-actions">
                  {message.actions.filter((action) => edition !== 'public' || action === 'docs').map(actionButton)}
                </div>
              )}
            </div>
          </article>
        ))}
        {sending && (
          <div className="chat-row assistant" role="status">
            <span className="home-chat-avatar small" aria-hidden="true">✦</span>
            <div className="chat-bubble chat-typing">
              <span>{L('Sedang menyiapkan balasan')}</span>
              <span className="typing-dots" aria-hidden="true"><i /><i /><i /></span>
            </div>
          </div>
        )}
      </div>

      {messages.length > 0 && (
        <div className="filters home-chat-examples-row">
          {examples.map((example) => (
            <button key={example} className="chip" disabled={sending}
                    onClick={() => send(example)}>“{example}”</button>
          ))}
        </div>
      )}

      <form className="home-chat-composer"
            onSubmit={(e) => { e.preventDefault(); send(draft); }}>
        <label className="sr-only" htmlFor="home-chat-input">
          {L('Tulis pesanmu')}
        </label>
        <textarea id="home-chat-input" ref={composerRef} rows={2}
                  value={draft} disabled={sending}
                  placeholder={L('Mis. aku mau jualan di tiktok…')}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send(draft);
                    }
                  }} />
        <button className="btn primary home-chat-send" type="submit"
                disabled={sending || !draft.trim()}>
          {sending ? L('Mengirim…') : L('Kirim pesan')}
          <span aria-hidden="true">↑</span>
        </button>
      </form>
      <div className="home-chat-foot">
        <span>{L('Enter untuk kirim · Shift+Enter untuk baris baru')}</span>
        <span>{L('Riwayat chat hanya tersimpan di browser ini; hilang bila data browser dibersihkan, dan orang lain di browser bersama dapat melihatnya.')}</span>
      </div>
    </section>
  );
}
