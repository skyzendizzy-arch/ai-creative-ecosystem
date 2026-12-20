import { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { L, Lf } from './i18n';

// "Model AI dari internet (opsional)" (v5.51.0): pasang kunci API
// (mis. Gemini gratis) dari Pengaturan tanpa environment variable.
// Kunci hanya dikirim sekali ke mesin aplikasi lokal saat disimpan/
// dites; status yang kembali tidak pernah memuat kunci (hanya
// "sudah terpasang ••••"). Kolom kunci selalu kosong sesudah simpan.

interface ExternalStatus {
  configured: boolean;
  source: 'environment' | 'settings' | 'none';
  service: string;
  service_label: string;
  base_url: string;
  model: string;
  key_installed: boolean;
  key_masked: string;
  prefer_external: boolean;
  saved_in_settings: boolean;
  gemini_base_url: string;
  gemini_default_model: string;
  can_edit: boolean;
}

interface TestResult {
  ok: boolean;
  code: string;
  message: string;
  service_label: string;
  model: string;
}

const TEST_MESSAGES: Record<string, string> = {
  invalid_key: 'Kunci API ditolak layanan. Periksa kuncinya sudah tersalin utuh, atau buat kunci baru di Google AI Studio.',
  quota: 'Kuota layanan sedang habis atau terlalu sering dipakai. Tunggu sebentar lalu coba lagi; kuota gratis memang ada batasnya.',
  model_not_found: 'Nama modelnya tidak ditemukan di layanan itu. Periksa nama modelnya, atau ganti ke model yang tersedia di akunmu.',
  network: 'Tidak bisa menghubungi layanan. Periksa koneksi internet perangkat ini, lalu coba lagi.',
  provider_error: 'Layanan menjawab dengan error. Coba lagi sebentar lagi; kalau tetap gagal, periksa alamat layanan dan nama modelnya.',
  not_configured: 'Belum ada layanan internet yang terpasang. Tempel kunci API dulu, lalu simpan.',
};

export function ExternalProviderPanel({ focused }: { focused?: boolean }) {
  const [status, setStatus] = useState<ExternalStatus | null>(null);
  const [loadError, setLoadError] = useState('');
  const [service, setService] = useState<'gemini' | 'custom'>('gemini');
  const [baseUrl, setBaseUrl] = useState('');
  // Model bawaan terisi sejak awal supaya form siap dipakai bahkan
  // sebelum status dari mesin aplikasi tiba.
  const [model, setModel] = useState('gemini-3.8-flash');
  const [apiKey, setApiKey] = useState('');
  const [preferExternal, setPreferExternal] = useState(false);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Bila status awal tiba sesudah pengguna mulai mengetik (mesin
  // lambat), jangan timpa isian pengguna — terutama kunci yang
  // baru ditempel tidak boleh hilang diam-diam.
  const dirtyRef = useRef(false);
  const markDirty = () => { dirtyRef.current = true; };

  const applyStatus = (s: ExternalStatus, fromLoad = false) => {
    setStatus(s);
    if (fromLoad && dirtyRef.current) return;
    if (s.configured && s.source === 'settings') {
      setService(s.service === 'custom' ? 'custom' : 'gemini');
      setBaseUrl(s.service === 'custom' ? s.base_url : '');
      setModel(s.model);
      setPreferExternal(s.prefer_external);
    } else if (!model) {
      setModel(s.gemini_default_model);
    }
    setApiKey('');
  };

  useEffect(() => {
    api<ExternalStatus>('/api/settings/external-provider')
      .then((s) => applyStatus(s, true))
      .catch(() => setLoadError(L('Mesin aplikasi belum menyala, jadi bagian ini belum bisa dipakai. Nyalakan lewat file mulai di folder proyek, lalu muat ulang halaman ini.')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const payload = () => ({
    service,
    base_url: service === 'custom' ? baseUrl.trim() : '',
    model: model.trim(),
    api_key: apiKey.trim(),
    prefer_external: preferExternal,
  });

  const save = async () => {
    setBusy('save'); setError(''); setNotice('');
    try {
      const s = await api<ExternalStatus>('/api/settings/external-provider', {
        method: 'PUT', body: JSON.stringify(payload()),
      });
      applyStatus(s);
      setNotice(L('Tersimpan di mesin ini. Kuncinya tidak ditampilkan lagi di halaman ini — statusnya hanya menunjukkan sudah terpasang.'));
    } catch (e) {
      setError(e instanceof Error ? e.message : L('Gagal menyimpan. Coba lagi sebentar lagi.'));
    } finally { setBusy(''); }
  };

  const test = async () => {
    setBusy('test'); setError(''); setNotice('');
    try {
      const r = await api<TestResult>('/api/settings/external-provider/test', {
        method: 'POST', body: JSON.stringify(payload()),
      });
      if (r.ok) {
        setNotice(Lf('Berhasil terhubung ke {0} (model {1}). Tool AI siap memakai layanan ini sesuai pilihan urutan pakaimu.',
          L(r.service_label), r.model));
      } else {
        setError(L(TEST_MESSAGES[r.code] ?? r.message));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : L('Tes koneksi gagal. Coba lagi sebentar lagi.'));
    } finally { setBusy(''); }
  };

  const remove = async () => {
    setBusy('delete'); setError(''); setNotice('');
    try {
      const s = await api<ExternalStatus>('/api/settings/external-provider', {
        method: 'DELETE',
      });
      applyStatus(s);
      setConfirmDelete(false);
      setNotice(s.source === 'environment'
        ? L('Simpanan halaman ini dihapus. Layanan dari pengaturan mesin (environment) masih aktif, jadi tool AI tetap bisa memakainya.')
        : L('Kunci dihapus dari mesin ini. Tool AI kembali memakai Ollama lokal, atau menampilkan prompt siap pakai bila belum ada model.'));
    } catch (e) {
      setError(e instanceof Error ? e.message : L('Gagal menghapus. Coba lagi sebentar lagi.'));
    } finally { setBusy(''); }
  };

  const canEdit = status?.can_edit ?? true;

  return (
    <div className={`panel${focused ? ' focused-panel' : ''}`}
         id="settings-external-provider" tabIndex={-1}>
      <h3>{L('Model AI dari internet (opsional)')}</h3>
      <p className="muted small">{L('Tidak wajib. Aplikasi ini tetap gratis dan bisa dipakai penuh dengan Ollama lokal di perangkatmu. Bagian ini hanya kalau kamu mau mencoba layanan AI internet, misalnya Gemini dengan kunci gratis dari Google — tempel kuncinya di sini, tanpa utak-atik pengaturan teknis.')}</p>
      {loadError && <div className="banner warn">{loadError}</div>}
      {status && status.configured && (
        <p>
          <span className="mode-badge local">{L('sudah terpasang')}</span>{' '}
          <strong>{L(status.service_label)}</strong>
          {' · '}{L('model')} <code>{status.model}</code>
          {status.key_installed && <> {' · '}{L('kunci')} {status.key_masked}</>}
          {' · '}{status.prefer_external
            ? L('dipakai lebih dulu daripada Ollama lokal')
            : L('Ollama lokal tetap dipakai lebih dulu')}
        </p>
      )}
      {status && status.source === 'environment' && (
        <div className="banner warn">
          {L('Layanan yang sedang dipakai diatur lewat pengaturan mesin aplikasi (environment) dan mengalahkan simpanan halaman ini.')}
          {status.saved_in_settings
            ? L(' Simpanan halaman ini tetap ada, tetapi belum dipakai selama pengaturan mesin itu aktif.')
            : L(' Kalau mau memakai simpanan halaman ini, kosongkan pengaturan mesin itu dulu lalu nyalakan ulang mesin aplikasi.')}
        </div>
      )}
      {status && !canEdit && (
        <div className="banner warn">{L('Hanya admin yang boleh mengubah bagian ini. Masuk sebagai admin dulu ya.')}</div>
      )}
      <ol className="muted small">
        <li>{L('Ambil kunci gratis: buka')}{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>
          {L(', masuk dengan akun Google, lalu klik "Create API key". Jangan kirim kuncimu ke siapa pun.')}</li>
        <li>{L('Tempel kuncinya di kolom di bawah, lalu klik Simpan.')}</li>
        <li>{L('Klik Tes koneksi untuk memastikan berhasil, lalu coba tool AI mana pun.')}</li>
      </ol>
      <label className="field"><span>{L('Layanan')}</span>
        <select value={service} disabled={!canEdit}
                onChange={(e) => {
                  markDirty();
                  const v = e.target.value as 'gemini' | 'custom';
                  setService(v);
                  if (v === 'gemini' && status && !model) {
                    setModel(status.gemini_default_model);
                  }
                }}>
          <option value="gemini">{L('Gemini (Google) — siap pakai')}</option>
          <option value="custom">{L('Layanan lain yang kompatibel')}</option>
        </select></label>
      {service === 'custom' && (
        <label className="field"><span>{L('Alamat layanan')}</span>
          <input value={baseUrl} disabled={!canEdit}
                 onChange={(e) => { markDirty(); setBaseUrl(e.target.value); }}
                 placeholder="https://contoh-layanan.com/v1" /></label>
      )}
      <label className="field"><span>{L('Nama model')}</span>
        <input value={model} disabled={!canEdit}
               onChange={(e) => { markDirty(); setModel(e.target.value); }}
               placeholder={status?.gemini_default_model ?? 'gemini-3.8-flash'} />
        <span className="muted small">{L('Boleh diganti bila Google mengganti nama modelnya atau akunmu memakai model lain.')}</span></label>
      <label className="field"><span>{L('Kunci API')}</span>
        <input type="password" value={apiKey} disabled={!canEdit}
               autoComplete="off"
               onChange={(e) => { markDirty(); setApiKey(e.target.value); }}
               placeholder={status?.configured && status.source === 'settings'
                 ? L('Sudah terpasang •••• — isi hanya kalau mau mengganti')
                 : L('Tempel kunci API di sini')} /></label>
      <label className="field"><span>{L('Urutan pakai untuk tool AI')}</span>
        <select value={preferExternal ? 'external' : 'auto'} disabled={!canEdit}
                onChange={(e) => { markDirty(); setPreferExternal(e.target.value === 'external'); }}>
          <option value="auto">{L('Otomatis — Ollama lokal dulu (paling privat)')}</option>
          <option value="external">{L('Layanan internet ini dulu — untuk mencoba Gemini')}</option>
        </select></label>
      <div className="actions wrap">
        <button className="btn primary" disabled={!canEdit || busy !== ''}
                onClick={save}>
          {busy === 'save' ? L('Menyimpan…') : L('Simpan')}</button>
        <button className="btn" disabled={!canEdit || busy !== ''}
                onClick={test}>
          {busy === 'test' ? L('Menghubungi layanan…') : L('Tes koneksi')}</button>
        {status?.saved_in_settings && !confirmDelete && (
          <button className="btn" disabled={!canEdit || busy !== ''}
                  onClick={() => setConfirmDelete(true)}>
            {L('Hapus kunci dari mesin ini')}</button>
        )}
      </div>
      {confirmDelete && (
        <div className="banner warn">
          <p>{L('Kunci yang tersimpan di mesin ini akan dihapus dan tidak bisa dikembalikan. Tool AI tetap bisa memakai Ollama lokal. Lanjutkan?')}</p>
          <div className="actions wrap">
            <button className="btn primary" disabled={busy !== ''} onClick={remove}>
              {busy === 'delete' ? L('Menghapus…') : L('Ya, hapus kunci')}</button>
            <button className="btn" disabled={busy !== ''}
                    onClick={() => setConfirmDelete(false)}>{L('Batal')}</button>
          </div>
        </div>
      )}
      {notice && <div className="banner ok">{notice}</div>}
      {error && <div className="banner warn">{error}</div>}
      <p className="muted small">{L('Yang perlu kamu tahu, apa adanya: kuota gratis layanan internet ada batasnya dan bisa berubah; saat layanan ini dipakai, brief yang kamu tulis terkirim ke penyedia itu (Ollama lokal tidak mengirim apa pun). Tanya Dokumenku tetap tidak mengirim potongan dokumenmu ke layanan internet.')}</p>
      <p className="muted small">{L('Kuncimu disimpan hanya di folder data mesin aplikasi di perangkat ini, tidak di halaman web, tidak ikut file cadangan, dan tidak pernah ditampilkan lagi. Batas jujurnya: simpanan itu tidak dienkripsi tambahan, jadi siapa pun yang bisa membuka folder data perangkat ini bisa membacanya — jaga perangkatmu seperti menjaga kuncinya.')}</p>
    </div>
  );
}
