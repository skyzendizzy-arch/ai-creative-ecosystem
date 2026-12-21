import { useEffect, useRef, useState } from 'react';
import { ApiError, api } from './api';
import { L, Lf } from './i18n';

// "Model AI dari internet (opsional)" (v5.51.0): pasang kunci API
// (mis. Gemini gratis) dari Pengaturan tanpa environment variable.
// Kunci hanya dikirim sekali ke mesin aplikasi lokal saat disimpan/
// dites; status yang kembali tidak pernah memuat kunci (hanya
// "sudah terpasang ••••"). Kolom kunci selalu kosong sesudah simpan.
// v5.52.0: form terkunci sampai status mesin lokal terbukti termuat;
// di alamat web tanpa mesin lokal, kunci tidak bisa diisi/dikirim ke
// origin hosting (bug 405 dari screenshot pengguna). Tes koneksi
// yang berhasil atas isian yang belum disimpan juga dinyatakan
// apa adanya sebagai baru tes — tool AI hanya memakai simpanan,
// jadi pesan sukses tes tidak boleh terdengar seperti sudah aktif
// (kebingungan nyata pengguna sesudah tes model Lite berhasil).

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

const OFFLINE_MESSAGE =
  'Bagian ini terkunci karena mesin aplikasi lokal belum menyala. Jangan isi kunci API di alamat web ini. Buka aplikasi lokal lewat file mulai di folder proyek, lalu pasang kuncinya di sana — kunci hanya dikirim ke mesin lokalmu.';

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
  const [engineState, setEngineState] =
    useState<'loading' | 'online' | 'offline'>('loading');
  const [service, setService] = useState<'gemini' | 'custom'>('gemini');
  const [baseUrl, setBaseUrl] = useState('');
  // Model bawaan terisi sejak awal supaya form siap dipakai bahkan
  // sebelum status dari mesin aplikasi tiba.
  const [model, setModel] = useState('gemini-3.5-flash-lite');
  const [apiKey, setApiKey] = useState('');
  const [preferExternal, setPreferExternal] = useState(false);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Konfirmasi eksplisit memakai kunci tersimpan ke tujuan berbeda
  // (layanan/alamat lain). Tanpa konfirmasi ini tidak ada yang
  // dikirim; backend juga menolak 409 sebagai pengaman kedua.
  const [pendingKeyReuse, setPendingKeyReuse] =
    useState<'save' | 'test' | null>(null);

  // Bila status awal tiba sesudah pengguna mulai mengetik (mesin
  // lambat), jangan timpa isian pengguna — terutama kunci yang
  // baru ditempel tidak boleh hilang diam-diam.
  const dirtyRef = useRef(false);
  const markDirty = () => { dirtyRef.current = true; };

  const applyStatus = (s: ExternalStatus, fromLoad = false) => {
    setStatus(s);
    setEngineState('online');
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

  // Mesin lokal bisa mati di tengah jalan (atau halaman ini dibuka
  // dari hosting web statis): kunci form, buang kunci yang belum
  // terkirim dari memori halaman, dan jangan tampilkan kode mentah
  // seperti 405 dari origin web.
  const markOffline = () => {
    setEngineState('offline');
    setApiKey('');
    setConfirmDelete(false);
    setError('');
    setNotice('');
  };

  useEffect(() => {
    api<ExternalStatus>('/api/settings/external-provider')
      .then((s) => applyStatus(s, true))
      .catch(markOffline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const payload = (confirmKeyReuse = false) => ({
    service,
    base_url: service === 'custom' ? baseUrl.trim() : '',
    model: model.trim(),
    api_key: apiKey.trim(),
    prefer_external: preferExternal,
    confirm_key_reuse: confirmKeyReuse,
  });

  const normUrl = (u: string) => u.trim().replace(/\/+$/, '');
  // Kunci kosong + ada kunci tersimpan + tujuan (layanan/alamat)
  // berbeda dari simpanan: kunci lama akan terkirim ke tujuan baru,
  // jadi wajib konfirmasi eksplisit dulu.
  const keyReuseNeedsConfirm = Boolean(
    status?.key_installed && status.saved_in_settings
    && apiKey.trim() === ''
    && (service !== status.service
      || (service === 'custom'
        && normUrl(baseUrl) !== normUrl(status.base_url))));
  const destinationLabel = service === 'gemini'
    ? L('Gemini (Google)') : (baseUrl.trim() || L('layanan lain'));

  const handleActionError = (
    e: unknown, fallback: string, action?: 'save' | 'test') => {
    // Backend menolak pemakaian kunci tersimpan ke tujuan berbeda
    // tanpa konfirmasi: tampilkan konfirmasinya, jangan kirim ulang
    // diam-diam.
    if (e instanceof ApiError && e.status === 409 && action) {
      setPendingKeyReuse(action);
      setError(e.message || L('Kunci tersimpan akan dipakai ke tujuan yang berbeda. Periksa konfirmasi di bawah.'));
      return;
    }
    // 404/405 dari hosting statis / mesin mati bukan pesan untuk
    // pengguna: kunci form dan jelaskan dengan bahasa awam.
    if (!(e instanceof ApiError) || e.status === 404 || e.status === 405) {
      markOffline();
      return;
    }
    setError(e.message || L(fallback));
  };

  const save = async (confirmKeyReuse = false) => {
    if (!canEdit) return;
    setBusy('save'); setError(''); setNotice('');
    try {
      const s = await api<ExternalStatus>('/api/settings/external-provider', {
        method: 'PUT', body: JSON.stringify(payload(confirmKeyReuse)),
      });
      applyStatus(s);
      setNotice(L('Tersimpan di mesin ini. Kuncinya tidak ditampilkan lagi di halaman ini — statusnya hanya menunjukkan sudah terpasang.'));
    } catch (e) {
      handleActionError(e, 'Gagal menyimpan. Coba lagi sebentar lagi.', 'save');
    } finally { setBusy(''); }
  };

  const test = async (confirmKeyReuse = false) => {
    if (!canEdit) return;
    const unsaved = hasUnsavedChanges;
    const envOverride = status?.source === 'environment';
    setBusy('test'); setError(''); setNotice('');
    try {
      const r = await api<TestResult>('/api/settings/external-provider/test', {
        method: 'POST', body: JSON.stringify(payload(confirmKeyReuse)),
      });
      if (r.ok && unsaved && envOverride) {
        setNotice(Lf('Berhasil terhubung ke {0} (model {1}). Tapi yang barusan diuji bukan pengaturan mesin (environment) yang sedang dipakai tool AI, jadi tool tetap memakai pengaturan mesin itu.',
          L(r.service_label), r.model));
      } else if (r.ok && unsaved) {
        setNotice(Lf('Berhasil terhubung ke {0} (model {1}). Tapi ini baru tes — belum tersimpan, jadi tool AI belum bisa memakainya. Klik Simpan sekarang, lalu coba tool AI-nya.',
          L(r.service_label), r.model));
      } else if (r.ok) {
        setNotice(Lf('Berhasil terhubung ke {0} (model {1}). Tool AI siap memakai layanan ini sesuai pilihan urutan pakaimu.',
          L(r.service_label), r.model));
      } else {
        setError(L(TEST_MESSAGES[r.code] ?? r.message));
      }
    } catch (e) {
      handleActionError(e, 'Tes koneksi gagal. Coba lagi sebentar lagi.', 'test');
    } finally { setBusy(''); }
  };

  const requestSave = () => {
    if (keyReuseNeedsConfirm) { setPendingKeyReuse('save'); return; }
    void save(false);
  };
  const requestTest = () => {
    if (keyReuseNeedsConfirm) { setPendingKeyReuse('test'); return; }
    void test(false);
  };
  const confirmKeyReuse = () => {
    const action = pendingKeyReuse;
    setPendingKeyReuse(null);
    if (action === 'save') void save(true);
    else if (action === 'test') void test(true);
  };

  const remove = async () => {
    if (!canEdit) return;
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
      handleActionError(e, 'Gagal menghapus. Coba lagi sebentar lagi.');
    } finally { setBusy(''); }
  };

  // Terkunci selama status belum terbukti termuat dari mesin lokal,
  // dan tetap terkunci bila pemuatan/aksi gagal karena mesin mati.
  const canEdit = engineState === 'online' && (status?.can_edit ?? false);
  const offline = engineState === 'offline';
  // Isian form berbeda dari konfigurasi yang benar-benar dipakai
  // tool AI (simpanan Pengaturan, atau environment yang mengalahkan
  // simpanan): kunci baru yang belum disimpan, atau layanan/alamat/
  // model/urutan yang diubah sesudah simpan terakhir.
  const hasUnsavedChanges = canEdit && status !== null && (
    apiKey.trim() !== '' ||
    (status.configured && (
      service !== status.service ||
      model.trim() !== status.model ||
      preferExternal !== status.prefer_external ||
      (service === 'custom' &&
        baseUrl.trim().replace(/\/$/, '') !==
          status.base_url.replace(/\/$/, '')))));

  return (
    <div className={`panel${focused ? ' focused-panel' : ''}`}
         id="settings-external-provider" tabIndex={-1}>
      <h3>{L('Model AI dari internet (opsional)')}</h3>
      <p className="muted small">{L('Tidak wajib. Aplikasi ini tetap gratis dan bisa dipakai penuh dengan Ollama lokal di perangkatmu. Bagian ini hanya kalau kamu mau mencoba layanan AI internet, misalnya Gemini dengan kunci gratis dari Google — tempel kuncinya di sini, tanpa utak-atik pengaturan teknis.')}</p>
      {offline && (
        <div className="banner warn" role="alert">{L(OFFLINE_MESSAGE)}</div>
      )}
      {engineState === 'loading' && (
        <p className="muted small">{L('Memeriksa mesin aplikasi lokal…')}</p>
      )}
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
      {status && engineState === 'online' && !status.can_edit && (
        <div className="banner warn">{L('Hanya admin yang boleh mengubah bagian ini. Masuk sebagai admin dulu ya.')}</div>
      )}
      {!offline && (
      <ol className="muted small">
        <li>{L('Ambil kunci gratis: buka')}{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>
          {L(', masuk dengan akun Google, lalu klik "Create API key". Jangan kirim kuncimu ke siapa pun.')}</li>
        <li>{L('Tempel kuncinya di kolom di bawah.')}</li>
        <li>{L('Klik Tes koneksi untuk memastikan berhasil. Kalau berhasil, klik Simpan — tool AI hanya memakai yang sudah disimpan. Sesudah tersimpan, coba tool AI mana pun.')}</li>
      </ol>
      )}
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
               placeholder={status?.gemini_default_model ?? 'gemini-3.5-flash-lite'} />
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
      {hasUnsavedChanges && status?.source !== 'environment' && (
        <div className="banner warn" role="alert">
          {L('Ada isian yang belum disimpan. Tes koneksi yang berhasil belum membuat tool AI bisa memakainya — klik Simpan dulu ya.')}
        </div>
      )}
      {hasUnsavedChanges && status?.source === 'environment' && (
        <div className="banner warn" role="alert">
          {L('Isian di halaman ini berbeda dari pengaturan mesin (environment) yang sedang dipakai tool AI. Selama pengaturan mesin itu aktif, tool tetap memakai pengaturan mesin, bukan isian halaman ini.')}
        </div>
      )}
      {pendingKeyReuse && (
        <div className="banner warn" role="alert">
          <p>{Lf('Kolom kunci kosong, jadi kunci yang sudah tersimpan akan dipakai — tetapi tujuannya berubah ke {0}, berbeda dari tujuan simpanan sebelumnya. Kunci itu akan terkirim ke tujuan baru tersebut. Kuncinya sendiri tidak ditampilkan di sini. Lanjutkan hanya kalau kamu memang memercayai tujuan baru itu.', destinationLabel)}</p>
          <div className="actions wrap">
            <button className="btn primary" disabled={!canEdit || busy !== ''}
                    onClick={confirmKeyReuse}>
              {L('Ya, pakai kunci tersimpan ke tujuan baru')}</button>
            <button className="btn" disabled={!canEdit || busy !== ''}
                    onClick={() => setPendingKeyReuse(null)}>{L('Batal')}</button>
          </div>
        </div>
      )}
      <div className="actions wrap">
        <button className="btn primary" disabled={!canEdit || busy !== ''}
                onClick={requestSave}>
          {busy === 'save' ? L('Menyimpan…') : L('Simpan')}</button>
        <button className="btn" disabled={!canEdit || busy !== ''}
                onClick={requestTest}>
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
            <button className="btn primary" disabled={!canEdit || busy !== ''} onClick={remove}>
              {busy === 'delete' ? L('Menghapus…') : L('Ya, hapus kunci')}</button>
            <button className="btn" disabled={!canEdit || busy !== ''}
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
