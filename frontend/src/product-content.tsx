import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api';
import { currentLang } from './i18n';
import type { Edition } from './catalog-readiness';

interface ProductProfile {
  id: string; name: string; facts: string; experience: string;
  price: string; price_recorded_at: string; link: string;
  audience: string; platform: string; tone: string; language: string;
  created_at: string; updated_at: string;
}
interface Scene { time: string; spoken: string; on_screen: string; visual: string }
interface ProductPackageData {
  script_scenes: Scene[]; caption: string; cta: string;
  hashtags: string[]; disclosure: string;
}
interface SavedPackage {
  id: string; product_id: string; angle: string; hook: string;
  package: ProductPackageData; claim_report: ClaimReport;
  status: 'draft' | 'ready' | 'posted'; posted_at: string;
  source: string; provider: string; model: string;
  created_at: string; updated_at: string;
}
interface ClaimFinding {
  section: string; excerpt: string; kind: string;
  severity: 'critical' | 'warning'; reason: string;
}
interface ClaimReport {
  method: string; is_ai: boolean; label: string;
  findings: ClaimFinding[]; critical_count: number;
  warning_count: number; ok: boolean;
}
interface HookOption { angle: string; hook: string; why: string }
interface HomeData {
  products: ProductProfile[]; packages: SavedPackage[];
  validation_summary: Record<string, { total: number; avg_duration_seconds: number | null }>;
}

const emptyProduct = {
  name: '', facts: '', experience: '', price: '', link: '',
  audience: '', platform: 'TikTok', tone: '',
};
const platforms = ['TikTok', 'Instagram', 'Shopee', 'Tokopedia',
  'YouTube Shorts', 'Lainnya'];

function manualPackage(english: boolean): ProductPackageData {
  const times = english
    ? ['0–3 seconds', '3–15 seconds', '15–32 seconds', '32–45 seconds']
    : ['0–3 detik', '3–15 detik', '15–32 detik', '32–45 detik'];
  return {
    script_scenes: times.map((time) => ({
      time, spoken: '', on_screen: '', visual: '',
    })),
    caption: '', cta: '', hashtags: [],
    disclosure: english
      ? 'Disclosure: this post contains an affiliate link. I may earn a commission if you buy through it, at no extra cost to you. Check the product page for the latest price and availability.'
      : 'Disclosure: tautan di konten ini adalah tautan affiliate. Saya dapat komisi bila kamu membeli melalui tautan tersebut, tanpa biaya tambahan untukmu. Harga dan ketersediaan dapat berubah — cek halaman produk.',
  };
}

type Stage = 'product' | 'hook' | 'package';

function formatElapsed(seconds: number): string {
  const total = Math.max(Math.floor(seconds), 0);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Isi persis yang terakhir diperiksa pemeriksa klaim (hook + paket). */
function claimSnapshot(hook: string, data: ProductPackageData | null): string {
  return data ? JSON.stringify({ hook, package: data }) : '';
}

export function ProductContentPage({ edition, onExit }: {
  edition: Edition; onExit: () => void;
}) {
  const english = currentLang() === 'en';
  const tr = (id: string, en: string) => english ? en : id;
  const language = english ? 'English' : 'Bahasa Indonesia';
  const [products, setProducts] = useState<ProductProfile[]>([]);
  const [packages, setPackages] = useState<SavedPackage[]>([]);
  const [summary, setSummary] = useState<HomeData['validation_summary']>({});
  const [form, setForm] = useState(emptyProduct);
  const [productId, setProductId] = useState('');
  const [hooks, setHooks] = useState<HookOption[]>([]);
  const [angle, setAngle] = useState('');
  const [hook, setHook] = useState('');
  const [packageData, setPackageData] = useState<ProductPackageData | null>(null);
  const [claimReport, setClaimReport] = useState<ClaimReport | null>(null);
  const [savedPackage, setSavedPackage] = useState<SavedPackage | null>(null);
  const [source, setSource] = useState('manual');
  const [provider, setProvider] = useState('');
  const [model, setModel] = useState('');
  const [prompt, setPrompt] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [checkedSnapshot, setCheckedSnapshot] = useState('');
  const [modelElapsed, setModelElapsed] = useState(0);
  const [consent, setConsent] = useState(
    () => localStorage.getItem('ace-product-validation-consent') === 'yes');
  const [stage, setStage] = useState<Stage>('product');
  const startedAt = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<HomeData>('/api/product-content');
      setProducts(data.products);
      setPackages(data.packages);
      setSummary(data.validation_summary ?? {});
    } catch {
      // Mesin belum menyala: halaman tetap menjelaskan alurnya dan
      // contoh isian bisa dilihat; tindakan simpan akan memberi pesan.
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  // Tanda menunggu jujur saat model bekerja (hook/paket): waktu
  // berjalan nyata, tanpa persen palsu. Model lokal bisa butuh
  // beberapa menit; pengguna harus tahu ini bukan macet.
  const modelBusy = busy === 'hooks' || busy === 'package';
  useEffect(() => {
    if (!modelBusy) return;
    const started = Date.now();
    setModelElapsed(0);
    const timer = window.setInterval(
      () => setModelElapsed((Date.now() - started) / 1000), 1000);
    return () => window.clearInterval(timer);
  }, [modelBusy]);

  const recordEvent = useCallback(async (
    eventType: string, packageId?: string, durationSeconds?: number,
  ) => {
    if (!consent) return;
    try {
      await api('/api/product-content/validation-events', {
        method: 'POST',
        body: JSON.stringify({
          event_type: eventType,
          package_id: packageId ?? savedPackage?.id ?? null,
          duration_seconds: durationSeconds ?? null,
          consent: true,
        }),
      });
      void load();
    } catch { /* pengukuran tidak boleh menghalangi pekerjaan pengguna */ }
  }, [consent, load, savedPackage?.id]);

  const fail = (caught: unknown) => {
    // Error backend (mis. 422 gerbang klaim) ditampilkan apa adanya
    // dalam bahasa awam dari mesin aplikasi, tidak diganti generik.
    let message = caught instanceof Error ? caught.message
      : tr('Ada yang belum beres. Coba lagi ya.', 'Something went wrong. Please try again.');
    if (caught instanceof ApiError && caught.detail
        && typeof caught.detail === 'object') {
      const detail = caught.detail as { message?: unknown; detail?: unknown };
      if (typeof detail.message === 'string') message = detail.message;
      else if (typeof detail.detail === 'string') message = detail.detail;
    }
    setError(message);
    // Pengguna mungkin sedang di tombol bawah; bawa pesan ke layar.
    window.setTimeout(() => {
      document.querySelector('.pc-alert.error')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const chooseProduct = (product: ProductProfile) => {
    setProductId(product.id);
    setForm({
      name: product.name, facts: product.facts,
      experience: product.experience, price: product.price,
      link: product.link, audience: product.audience,
      platform: product.platform, tone: product.tone,
    });
    setHooks([]); setAngle(''); setHook('');
    setPackageData(null); setClaimReport(null); setCheckedSnapshot(''); setSavedPackage(null);
    setPrompt(''); setNotice(''); setError(''); setStage('product');
    startedAt.current = Date.now();
  };

  const newProduct = () => {
    setProductId(''); setForm(emptyProduct); setHooks([]); setAngle(''); setHook('');
    setPackageData(null); setClaimReport(null); setCheckedSnapshot(''); setSavedPackage(null);
    setPrompt(''); setNotice(''); setError(''); setStage('product');
    startedAt.current = Date.now();
    window.scrollTo({ top: 0 });
  };

  const saveProduct = async () => {
    setBusy('product'); setError(''); setNotice('');
    try {
      const payload = { ...form, language };
      const product = productId
        ? await api<ProductProfile>(`/api/product-content/products/${productId}`, {
            method: 'PUT', body: JSON.stringify(payload),
          })
        : await api<ProductProfile>('/api/product-content/products', {
            method: 'POST', body: JSON.stringify(payload),
          });
      setProductId(product.id);
      startedAt.current = startedAt.current ?? Date.now();
      await load();
      setNotice(tr(
        'Fakta produk tersimpan. Sekarang buat 3 pilihan hook.',
        'Product facts saved. Now create 3 hook options.'));
      void recordEvent('started');
      return product;
    } catch (caught) { fail(caught); return null; }
    finally { setBusy(''); }
  };

  const generateHooks = async (variation = false) => {
    const savedProduct = await saveProduct();
    if (!savedProduct) return;
    const activeId = savedProduct.id;
    setBusy('hooks'); setError(''); setNotice(''); setPrompt('');
    const exclude = variation
      ? [...new Set([angle, ...packages
          .filter((item) => item.product_id === activeId)
          .map((item) => item.angle)].filter(Boolean))]
      : [];
    try {
      const result = await api<{
        ok: boolean; options: HookOption[]; message: string;
        prompt?: string; provider?: string; model?: string;
      }>('/api/product-content/hooks', {
        method: 'POST',
        body: JSON.stringify({
          product_id: activeId, language, exclude_angles: exclude,
        }),
      });
      setHooks(result.options ?? []);
      setProvider(result.provider ?? '');
      setModel(result.model ?? '');
      if (!result.ok) setPrompt(result.prompt ?? '');
      setStage('hook');
      window.scrollTo({ top: 0 });
      if (variation) void recordEvent('variation');
    } catch (caught) { fail(caught); }
    finally { setBusy(''); }
  };

  const generatePackage = async () => {
    if (!productId) {
      setError(tr('Simpan fakta produk dulu ya.', 'Save the product facts first.'));
      return;
    }
    if (!hook.trim()) {
      setError(tr('Pilih atau tulis hook dulu ya.', 'Choose or write a hook first.'));
      return;
    }
    setBusy('package'); setError(''); setNotice(''); setPrompt('');
    try {
      const result = await api<{
        ok: boolean; package: ProductPackageData;
        claim_report: ClaimReport; message: string; prompt?: string;
        provider?: string; model?: string;
      }>('/api/product-content/packages/generate', {
        method: 'POST',
        body: JSON.stringify({
          product_id: productId, angle: angle || tr('Sudut pilihanku', 'My chosen angle'),
          hook, language,
        }),
      });
      setPackageData(result.package);
      setStage('package');
      window.scrollTo({ top: 0 });
      setClaimReport(result.claim_report);
      setCheckedSnapshot(claimSnapshot(hook, result.package));
      setSavedPackage(null);
      setSource(result.ok ? 'ai' : 'manual');
      setProvider(result.provider ?? '');
      setModel(result.model ?? '');
      if (!result.ok) setPrompt(result.prompt ?? '');
    } catch (caught) { fail(caught); }
    finally { setBusy(''); }
  };

  const startManualPackage = () => {
    setPackageData(manualPackage(english));
    setClaimReport(null); setCheckedSnapshot('');
    setSavedPackage(null);
    setSource('manual'); setProvider(''); setModel(''); setStage('package');
    window.scrollTo({ top: 0 });
    setNotice(tr(
      'Kerangka manual siap. Isi dengan fakta produkmu sendiri; tidak ada hasil AI karangan.',
      'Manual outline ready. Fill it with your own product facts; no AI result was invented.'));
  };

  const checkClaims = async () => {
    if (!productId || !packageData) return;
    setBusy('claims'); setError('');
    try {
      const report = await api<ClaimReport>('/api/product-content/claim-check', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, hook, package: packageData, language }),
      });
      setClaimReport(report);
      setCheckedSnapshot(claimSnapshot(hook, packageData));
      setNotice(report.critical_count
        ? tr('Ada klaim penting yang perlu diperbaiki sebelum posting.',
             'Important claims need fixing before posting.')
        : tr('Tidak ada klaim kritis yang terdeteksi aturan tetap. Tetap baca sekali lagi sebelum posting.',
             'No critical claims were detected by the fixed rules. Still read it once more before posting.'));
    } catch (caught) { fail(caught); }
    finally { setBusy(''); }
  };

  const savePackage = async (status: 'draft' | 'ready' | 'posted') => {
    if (!productId || !packageData) return null;
    setBusy('save-package'); setError(''); setNotice('');
    try {
      const saved = savedPackage
        ? await api<SavedPackage>(`/api/product-content/packages/${savedPackage.id}`, {
            method: 'PUT',
            body: JSON.stringify({ angle, hook, package: packageData, status, language }),
          })
        : await api<SavedPackage>('/api/product-content/packages', {
            method: 'POST',
            body: JSON.stringify({
              product_id: productId, angle, hook, package: packageData,
              status, source, provider, model, language,
            }),
          });
      const firstSave = !savedPackage;
      setSavedPackage(saved);
      setClaimReport(saved.claim_report);
      setCheckedSnapshot(claimSnapshot(hook, packageData));
      await load();
      setNotice(status === 'posted'
        ? tr('Ditandai sudah diposting. Kerja bagus!', 'Marked as posted. Nice work!')
        : tr('Paket tersimpan dan bisa dipakai lagi.', 'Package saved for reuse.'));
      if (firstSave) {
        const duration = startedAt.current
          ? Math.max(0, Math.round((Date.now() - startedAt.current) / 1000))
          : undefined;
        void recordEvent('completed', saved.id, duration);
      }
      if (status === 'posted') void recordEvent('posted', saved.id);
      return saved;
    } catch (caught) { fail(caught); return null; }
    finally { setBusy(''); }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(tr(`${label} tersalin.`, `${label} copied.`));
      void recordEvent('copied');
    } catch {
      setError(tr(
        'Browser belum mengizinkan salin otomatis. Blok teksnya lalu salin manual ya.',
        'The browser did not allow automatic copying. Select the text and copy it manually.'));
    }
  };

  const packageAsText = () => {
    if (!packageData) return '';
    const scenes = packageData.script_scenes.map((scene, index) => [
      `${tr('Adegan', 'Scene')} ${index + 1} (${scene.time})`,
      `${tr('Diucapkan', 'Spoken')}: ${scene.spoken}`,
      `${tr('Teks layar', 'On-screen text')}: ${scene.on_screen}`,
      `${tr('Visual', 'Visual')}: ${scene.visual}`,
    ].join('\n')).join('\n\n');
    return [
      `${tr('Hook', 'Hook')}: ${hook}`, '', scenes, '',
      `${tr('Caption', 'Caption')}:\n${packageData.caption}`, '',
      `CTA:\n${packageData.cta}`, '',
      packageData.hashtags.join(' '), '', packageData.disclosure,
    ].join('\n');
  };

  const loadPackage = (saved: SavedPackage) => {
    const product = products.find((item) => item.id === saved.product_id);
    if (product) chooseProduct(product);
    setProductId(saved.product_id);
    setAngle(saved.angle); setHook(saved.hook);
    setPackageData(saved.package); setClaimReport(saved.claim_report);
    setCheckedSnapshot(claimSnapshot(saved.hook, saved.package));
    setSavedPackage(saved); setSource(saved.source);
    setProvider(saved.provider); setModel(saved.model);
    startedAt.current = Date.now(); setStage('package');
    window.scrollTo({ top: 0 });
  };

  const deleteProduct = async () => {
    if (!productId) return;
    if (!window.confirm(tr(
      'Hapus produk ini beserta paketnya?', 'Delete this product and its packages?'))) return;
    try {
      await api(`/api/product-content/products/${productId}`, { method: 'DELETE' });
      setProductId(''); setForm(emptyProduct); setHooks([]);
      setPackageData(null); setSavedPackage(null); setClaimReport(null); setCheckedSnapshot(''); setStage('product');
      await load();
      setNotice(tr('Produk dan paketnya dihapus.', 'Product and its packages deleted.'));
    } catch (caught) { fail(caught); }
  };

  const fillExample = () => {
    setProductId('');
    setForm(english ? {
      name: 'Foldable water bottle',
      facts: 'It folds flat, the cap closes tightly, and it holds 500 ml.',
      experience: 'I took it to work yesterday and it did not leak in my bag.',
      price: 'Rp49rb', link: '', audience: 'students and office workers',
      platform: 'TikTok', tone: 'casual, like chatting with a friend',
    } : {
      name: 'Botol minum lipat',
      facts: 'botolnya bisa dilipat, tutupnya rapat, isinya 500 ml',
      experience: 'kmrn kubawa ke kantor, ga tumpah di tas',
      price: 'Rp49rb', link: '', audience: 'anak kos dan pekerja',
      platform: 'TikTok', tone: 'santai kayak ngobrol sama teman',
    });
    startedAt.current = Date.now(); setStage('product');
    setNotice(tr(
      'Ini contoh isian. Ganti dengan fakta produkmu sendiri sebelum membuat hook.',
      'This is example input. Replace it with your own product facts before creating hooks.'));
  };

  const selectedProduct = products.find((item) => item.id === productId);
  const updateScene = (index: number, field: keyof Scene, value: string) => {
    if (!packageData) return;
    setPackageData({
      ...packageData,
      script_scenes: packageData.script_scenes.map((scene, sceneIndex) =>
        sceneIndex === index ? { ...scene, [field]: value } : scene),
    });
  };

  const steps = [
    { id: 'product' as Stage, label: tr('Produk', 'Product') },
    { id: 'hook' as Stage, label: 'Hook' },
    { id: 'package' as Stage, label: tr('Paket siap posting', 'Ready-to-post package') },
  ];
  const stageIndex = steps.findIndex((step) => step.id === stage);
  const claimTone = !claimReport ? 'neutral'
    : claimReport.critical_count ? 'critical'
    : claimReport.warning_count ? 'warning' : 'ok';

  // Gerbang klaim: Tandai siap posting/Sudah kuposting hanya terbuka
  // bila isi persis ini sudah diperiksa, tidak ada temuan kritis, dan
  // disclosure affiliate tidak kosong. Simpan draf tetap selalu boleh.
  // Backend menegakkan aturan yang sama (422) sebagai pengaman kedua.
  const disclosureEmpty = !packageData?.disclosure.trim();
  const claimsStale = !claimReport
    || checkedSnapshot !== claimSnapshot(hook, packageData);
  const gateReasons: string[] = [];
  if (claimReport && claimReport.critical_count > 0) {
    gateReasons.push(tr(
      `Ada ${claimReport.critical_count} klaim kritis yang perlu diperbaiki dulu.`,
      `${claimReport.critical_count} critical claim(s) need fixing first.`));
  }
  if (packageData && disclosureEmpty) {
    gateReasons.push(tr(
      'Disclosure affiliate masih kosong — isi dulu supaya pembaca tahu ada tautan affiliate.',
      'The affiliate disclosure is still empty — fill it in so readers know there is an affiliate link.'));
  }
  if (packageData && claimsStale) {
    gateReasons.push(claimReport
      ? tr('Isi berubah sejak pemeriksaan klaim terakhir — tekan Periksa klaim lagi.',
           'The content changed since the last claim check — press Check claims again.')
      : tr('Klaim belum diperiksa — tekan Periksa klaim dulu.',
           'Claims have not been checked yet — press Check claims first.'));
  }
  const postingBlocked = gateReasons.length > 0;

  const waitingBanner = modelBusy ? (
    <div className="pc-waiting" role="status" aria-live="polite">
      <strong>{busy === 'hooks'
        ? tr('Model sedang membuat pilihan hook…', 'The model is creating hook options…')
        : tr('Model sedang membuat paketmu…', 'The model is creating your package…')}</strong>{' '}
      {tr(`Sudah berjalan ${formatElapsed(modelElapsed)}.`,
          `Running for ${formatElapsed(modelElapsed)}.`)} {' '}
      {tr('Model lokal di komputer biasa bisa butuh beberapa menit — ini bukan macet. Jangan tutup halaman ini sampai selesai.',
          'A local model on an ordinary computer can take several minutes — this is not stuck. Do not close this page until it finishes.')}
    </div>
  ) : null;

  return (
    <section className="pc-page">
      <header className="pc-topbar">
        <button className="pc-back" onClick={onExit}>
          <span aria-hidden="true">←</span> {tr('Beranda', 'Home')}
        </button>
        <div className="pc-progress" aria-label={tr('Kemajuan alur', 'Flow progress')}>
          {steps.map((step, index) => (
            <span key={step.id}
                  className={index === stageIndex ? 'current' : index < stageIndex ? 'done' : ''}
                  aria-current={index === stageIndex ? 'step' : undefined}>
              <i aria-hidden="true">{index < stageIndex ? '✓' : index + 1}</i>
              <b>{step.label}</b>
            </span>
          ))}
        </div>
        <span className="pc-topbar-spacer" aria-hidden="true" />
      </header>

      {error && <div className="pc-alert error" role="alert">{error}</div>}
      {notice && stage !== 'package' && (
        <div className="pc-alert" role="status">{notice}</div>)}

      {stage === 'product' && (
        <div className="pc-start">
          <div className="pc-start-copy">
            <p className="pc-kicker">{tr('Paket Konten Produk', 'Product Content Package')}</p>
            <h1>{tr('Ubah fakta produk jadi konten siap posting.',
                    'Turn product facts into ready-to-post content.')}</h1>
            <p className="pc-lede">
              {tr('Ceritakan produkmu apa adanya. Kami bantu jadi hook, skrip, caption, dan CTA — tanpa mengarang harga atau spesifikasi.',
                  'Describe your product as it is. We help turn it into a hook, script, caption, and CTA — without inventing prices or specs.')}
            </p>

            <div className="pc-mobile-preview" aria-label={tr('Contoh hasil akhir', 'Example final result')}>
              <span>{tr('Contoh hasil', 'Example result')}</span>
              <strong>{tr('“Botol minum kok bisa dilipat?”', '“A water bottle that folds?”')}</strong>
              <small>{tr('Skrip + caption + CTA + hashtag + disclosure', 'Script + caption + CTA + hashtags + disclosure')}</small>
            </div>

            <div className="pc-composer">
              <label>
                <span>{tr('Produkmu apa?', 'What is your product?')}</span>
                <input value={form.name} autoFocus
                       onChange={(e) => setForm({ ...form, name: e.target.value })}
                       placeholder={tr('Mis. botol minum lipat', 'E.g. foldable water bottle')} />
              </label>
              <label>
                <span>{tr('Fakta yang kamu tahu sendiri', 'Facts you know yourself')}</span>
                <textarea rows={4} value={form.facts}
                          onChange={(e) => setForm({ ...form, facts: e.target.value })}
                          placeholder={tr('Mis. bisa dilipat, tutupnya rapat, isinya 500 ml. Tulis santai saja, typo juga tidak apa-apa.',
                                          'E.g. folds flat, tight cap, holds 500 ml. Casual wording is fine.')} />
              </label>
            </div>

            <details className="pc-details">
              <summary>{tr('Tambahkan detail (opsional)', 'Add details (optional)')}</summary>
              <div className="pc-optional-grid">
                <label className="field product-wide">
                  <span>{tr('Pengalaman pribadi — terpisah dari fakta', 'Personal experience — separate from facts')}</span>
                  <textarea rows={2} value={form.experience}
                            onChange={(e) => setForm({ ...form, experience: e.target.value })}
                            placeholder={tr('Mis. kmrn kubawa ke kantor, ga tumpah di tas',
                                            'E.g. I took it to work yesterday and it did not leak')} />
                </label>
                <label className="field"><span>{tr('Harga dari kamu', 'Price from you')}</span>
                  <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Rp49rb" />
                  {selectedProduct?.price_recorded_at && (
                    <small className="muted">{tr('Dicatat', 'Recorded')}: {new Date(selectedProduct.price_recorded_at).toLocaleString(english ? 'en-US' : 'id-ID')}</small>)}
                </label>
                <label className="field"><span>{tr('Tautan produk', 'Product link')}</span>
                  <input value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="https://…" />
                </label>
                <label className="field"><span>{tr('Untuk siapa?', 'Who is it for?')}</span>
                  <input value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}
                         placeholder={tr('Mis. anak kos dan pekerja', 'E.g. students and office workers')} />
                </label>
                <label className="field"><span>Platform</span>
                  <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
                    {platforms.map((platform) => <option key={platform}>{platform}</option>)}
                  </select>
                </label>
                <label className="field product-wide"><span>{tr('Gaya bicara', 'Speaking style')}</span>
                  <input value={form.tone} onChange={(e) => setForm({ ...form, tone: e.target.value })}
                         placeholder={tr('Mis. santai kayak ngobrol sama teman', 'E.g. casual and friendly')} />
                </label>
              </div>
              <div className="pc-quiet-actions">
                <button className="pc-text-btn" disabled={busy === 'product'} onClick={saveProduct}>
                  {busy === 'product' ? tr('Menyimpan…', 'Saving…') : tr('Simpan saja', 'Just save')}
                </button>
                {productId && (
                  <button className="pc-text-btn danger" onClick={deleteProduct}>
                    {tr('Hapus produk ini', 'Delete this product')}
                  </button>)}
              </div>
            </details>

            <button className="pc-primary" disabled={busy === 'hooks' || busy === 'product'}
                    onClick={() => generateHooks(false)}>
              {busy === 'hooks' ? tr('Membuat pilihan hook…', 'Creating hook options…')
                : tr('Buat 3 pilihan hook', 'Create 3 hook options')}
              <span aria-hidden="true">→</span>
            </button>
            {waitingBanner}
            <div className="pc-start-links">
              <button className="pc-text-btn" onClick={fillExample}>
                {tr('Pakai contoh', 'Use an example')}
              </button>
              <span aria-hidden="true">·</span>
              <span>{edition === 'public'
                ? tr('AI terpusat, tanpa kunci API', 'Central AI, no API key')
                : tr('Tanpa model pun bisa lanjut manual', 'Manual flow works without a model')}</span>
            </div>

            {(products.length > 0 || packages.length > 0) && (
              <details className="pc-details pc-saved">
                <summary>{tr('Lanjutkan yang tersimpan', 'Continue saved work')}</summary>
                {products.length > 0 && (
                  <div className="pc-saved-group">
                    <h2>{tr('Produk', 'Products')}</h2>
                    <div className="filters">
                      {products.map((product) => (
                        <button key={product.id} className={product.id === productId ? 'chip active' : 'chip'}
                                onClick={() => chooseProduct(product)}>{product.name}</button>))}
                      <button className="chip" onClick={newProduct}>{tr('+ Produk baru', '+ New product')}</button>
                    </div>
                  </div>)}
                {packages.length > 0 && (
                  <div className="pc-saved-group">
                    <h2>{tr('Paket', 'Packages')}</h2>
                    {packages.map((saved) => {
                      const product = products.find((item) => item.id === saved.product_id);
                      return (
                        <button key={saved.id} className="pc-saved-row" onClick={() => loadPackage(saved)}>
                          <span><strong>{product?.name ?? tr('Produk', 'Product')}</strong>
                            <small>{saved.hook || saved.angle}</small></span>
                          <span>{saved.status === 'posted' ? tr('Sudah posting', 'Posted')
                            : saved.status === 'ready' ? tr('Siap posting', 'Ready') : tr('Draf', 'Draft')} →</span>
                        </button>);
                    })}
                  </div>)}
              </details>
            )}

            <details className="pc-details pc-consent">
              <summary>{tr('Bantu uji alur ini (opsional)', 'Help test this flow (optional)')}</summary>
              <label className="check-row">
                <input type="checkbox" checked={consent} onChange={(e) => {
                  setConsent(e.target.checked);
                  localStorage.setItem('ace-product-validation-consent', e.target.checked ? 'yes' : 'no');
                }} />
                <span>{tr('Catat hanya mulai, selesai, durasi, salin, posting, dan variasi. Isi produk/paket tidak masuk analitik; tidak ada telemetri eksternal.',
                          'Record only start, completion, duration, copy, posting, and variation. Product/package content is excluded; no external telemetry.')}</span>
              </label>
              {Object.keys(summary).length > 0 && (
                <p className="muted small">{Object.entries(summary).map(([event, value]) => `${event}: ${value.total}`).join(' · ')}</p>)}
            </details>
          </div>

          <aside className="pc-example" aria-label={tr('Contoh hasil akhir', 'Example final result')}>
            <div className="pc-example-head">
              <span>{tr('Contoh hasil', 'Example result')}</span>
              <span>{tr('Siap posting', 'Ready to post')}</span>
            </div>
            <div className="pc-phone">
              <p className="pc-phone-hook">{tr('“Botol minum kok bisa dilipat?”', '“A water bottle that folds?”')}</p>
              <div className="pc-phone-scenes">
                <p><b>0–3</b><span>{tr('Tunjukkan botolnya dilipat.', 'Show the bottle folding.')}</span></p>
                <p><b>3–15</b><span>{tr('Isinya 500 ml, tutupnya rapat.', 'Holds 500 ml, cap stays tight.')}</span></p>
                <p><b>15–32</b><span>{tr('Kemarin kubawa ke kantor, tidak tumpah.', 'I took it to work; it did not leak.')}</span></p>
              </div>
              <div className="pc-phone-caption">
                <strong>Caption</strong>
                <p>{tr('Botol lipat buat tas yang sempit. Habis minum, lipat lagi.', 'A folding bottle for a crowded bag. Drink, then fold it away.')}</p>
                <p className="pc-phone-cta">{tr('Cek tautan produknya ya.', 'Check the product link.')}</p>
                <p className="pc-hashtags">#botollipat #anakkos</p>
                <small>{tr('Disclosure affiliate ikut disertakan.', 'Affiliate disclosure included.')}</small>
              </div>
            </div>
            <p className="pc-example-note">
              {tr('Contoh tampilan saja. Paketmu dibuat dari fakta yang kamu tulis.',
                  'Display example only. Your package is made from facts you write.')}
            </p>
          </aside>
        </div>
      )}

      {stage === 'hook' && (
        <div className="pc-focus">
          <button className="pc-text-btn pc-stage-back" onClick={() => setStage('product')}>
            ← {tr('Ubah fakta produk', 'Edit product facts')}
          </button>
          <h1>{tr('Pilih hook yang paling kamu banget.',
                  'Pick the hook that sounds most like you.')}</h1>
          <p className="pc-lede">
            {form.name || tr('Produkmu', 'Your product')}
            {form.facts ? ` · ${form.facts}` : ''}
          </p>

          {hooks.length > 0 ? (
            <div className="pc-hook-list" role="radiogroup" aria-label={tr('Pilihan hook', 'Hook options')}>
              {hooks.map((option, index) => {
                const selected = hook === option.hook && angle === option.angle;
                return (
                  <button key={`${option.angle}-${option.hook}`}
                          className={`pc-hook-card hook-card ${selected ? 'selected active' : ''}`}
                          role="radio" aria-checked={selected}
                          onClick={() => { setAngle(option.angle); setHook(option.hook); }}>
                    <span className="pc-hook-number" aria-hidden="true">{selected ? '✓' : index + 1}</span>
                    <span className="pc-hook-copy">
                      <small>{option.angle}</small>
                      <strong>{option.hook}</strong>
                      {option.why && <em>{option.why}</em>}
                    </span>
                  </button>);
              })}
            </div>
          ) : (
            <div className="pc-empty-state">
              <h2>{tr('Belum ada hook dari AI.', 'No AI hooks yet.')}</h2>
              <p>{tr('Tidak apa-apa. Tulis hookmu sendiri atau pakai prompt siap salin di bawah — aplikasi tidak akan mengarang hasil AI.',
                      'That is okay. Write your own hook or use the copyable prompt below — the app will not invent AI results.')}</p>
            </div>
          )}

          <details className="pc-details pc-hook-edit" open={hooks.length === 0}>
            <summary>{hooks.length ? tr('Sunting hook sendiri', 'Edit the hook yourself')
              : tr('Tulis hook sendiri', 'Write your own hook')}</summary>
            <div className="pc-optional-grid">
              <label className="field"><span>{tr('Sudut', 'Angle')}</span>
                <input value={angle} onChange={(e) => setAngle(e.target.value)}
                       placeholder={tr('Mis. masalah tas penuh', 'E.g. crowded-bag problem')} /></label>
              <label className="field"><span>Hook</span>
                <input value={hook} onChange={(e) => setHook(e.target.value)}
                       placeholder={tr('Satu kalimat pembuka', 'One opening line')} /></label>
            </div>
          </details>

          {prompt && (
            <details className="pc-details pc-prompt">
              <summary>{tr('Prompt siap salin', 'Copyable prompt')}</summary>
              <p className="muted small">{tr('Pakai di model pilihanmu, lalu lanjutkan manual di sini.',
                                             'Use it in your chosen model, then continue manually here.')}</p>
              <pre className="prompt-box">{prompt}</pre>
              <button className="btn small" onClick={() => copyText(prompt, 'Prompt')}>
                {tr('Salin prompt', 'Copy prompt')}
              </button>
            </details>
          )}

          <div className="pc-action-bar">
            <button className="pc-primary" disabled={busy === 'package' || !hook.trim()}
                    onClick={generatePackage}>
              {busy === 'package' ? tr('Membuat paketmu…', 'Creating your package…')
                : tr('Buat paketku', 'Create my package')}
              <span aria-hidden="true">→</span>
            </button>
            <button className="pc-text-btn" onClick={startManualPackage}>
              {tr('Isi manual saja', 'Fill it manually')}
            </button>
          </div>
          {waitingBanner}
        </div>
      )}

      {stage === 'package' && packageData && (
        <div className="pc-package">
          <button className="pc-text-btn pc-stage-back" onClick={() => setStage('hook')}>
            ← {tr('Ganti hook', 'Change hook')}
          </button>
          <div className="pc-package-head">
            <div>
              <p className="pc-kicker">{form.name || tr('Paket Konten Produk', 'Product Content Package')}</p>
              <h1>{tr('Paketmu siap posting.', 'Your package is ready to post.')}</h1>
              <p className="pc-lede">
                {source === 'ai'
                  ? tr(`Dibuat dengan AI${provider ? ` (${provider}${model ? ` · ${model}` : ''})` : ''}. Baca sekali lagi sebelum posting.`,
                       `Created with AI${provider ? ` (${provider}${model ? ` · ${model}` : ''})` : ''}. Read it once more before posting.`)
                  : tr('Diisi manual. Tidak ada hasil AI karangan.', 'Filled manually. No AI result was invented.')}
              </p>
            </div>
            {savedPackage && (
              <span className="pc-status-pill">
                {savedPackage.status === 'posted' ? tr('Sudah diposting', 'Posted')
                  : savedPackage.status === 'ready' ? tr('Siap posting', 'Ready to post')
                  : tr('Tersimpan', 'Saved')}
              </span>)}
          </div>

          {notice && <div className="pc-alert" role="status">{notice}</div>}

          <div className={`pc-claim-banner ${claimTone}`}>
            <div>
              <strong>{!claimReport
                ? tr('Klaim belum diperiksa.', 'Claims not checked yet.')
                : claimReport.critical_count
                  ? tr(`${claimReport.critical_count} klaim perlu diperbaiki.`, `${claimReport.critical_count} claims need fixing.`)
                  : claimReport.warning_count
                    ? tr(`${claimReport.warning_count} klaim perlu dicek lagi.`, `${claimReport.warning_count} claims need another look.`)
                    : tr('Tidak ada klaim bermasalah terdeteksi.', 'No problematic claims detected.')}</strong>
              <span>{tr('Pemeriksaan aturan tetap, bukan AI — klaim ditelusuri ke fakta yang kamu masukkan.',
                        'Fixed-rule check, not AI — claims are traced to facts you entered.')}</span>
            </div>
            <button className="btn small" disabled={busy === 'claims'} onClick={checkClaims}>
              {busy === 'claims' ? tr('Memeriksa…', 'Checking…') : tr('Periksa klaim', 'Check claims')}
            </button>
          </div>
          {claimReport && claimReport.findings.length > 0 && (
            <ul className="pc-claim-list">
              {claimReport.findings.map((finding, index) => (
                <li key={`${finding.section}-${finding.kind}-${index}`} className={finding.severity}>
                  <strong>{finding.severity === 'critical' ? tr('Perlu diperbaiki', 'Needs fixing') : tr('Periksa lagi', 'Double-check')}</strong>
                  <span>{finding.reason}</span>
                  <q>{finding.excerpt}</q>
                </li>))}
            </ul>)}

          <div className="pc-package-grid">
            <section className="pc-script" aria-label={tr('Skrip video', 'Video script')}>
              <div className="pc-section-head">
                <h2>{tr('Skrip 30–45 detik', '30–45 second script')}</h2>
                <button className="pc-text-btn" onClick={() => copyText(
                  packageData.script_scenes.map((scene) => `${scene.time} — ${scene.spoken}`).join('\n'),
                  tr('Skrip', 'Script'))}>{tr('Salin skrip', 'Copy script')}</button>
              </div>
              <p className="pc-chosen-hook">“{hook}”</p>
              <ol className="pc-scenes">
                {packageData.script_scenes.map((scene, index) => (
                  <li key={index}>
                    <span className="pc-scene-time">{scene.time}</span>
                    <div className="pc-scene-copy">
                      <p>{scene.spoken || <em>{tr('Belum diisi', 'Not filled yet')}</em>}</p>
                      {scene.on_screen && <span className="pc-screen-text">{scene.on_screen}</span>}
                      {scene.visual && <small>{scene.visual}</small>}
                      <details className="pc-inline-edit">
                        <summary>{tr('Sunting adegan', 'Edit scene')}</summary>
                        <label className="field"><span>{tr('Waktu', 'Time')}</span>
                          <input value={scene.time} onChange={(e) => updateScene(index, 'time', e.target.value)} /></label>
                        <label className="field"><span>{tr('Diucapkan', 'Spoken')}</span>
                          <textarea rows={3} value={scene.spoken} onChange={(e) => updateScene(index, 'spoken', e.target.value)} /></label>
                        <label className="field"><span>{tr('Teks di layar', 'On-screen text')}</span>
                          <input value={scene.on_screen} onChange={(e) => updateScene(index, 'on_screen', e.target.value)} /></label>
                        <label className="field"><span>{tr('Arahan visual', 'Visual direction')}</span>
                          <textarea rows={2} value={scene.visual} onChange={(e) => updateScene(index, 'visual', e.target.value)} /></label>
                        <button className="pc-text-btn" onClick={() => copyText(
                          `${scene.spoken}\n${scene.on_screen}\n${scene.visual}`,
                          `${tr('Adegan', 'Scene')} ${index + 1}`)}>
                          {tr('Salin adegan', 'Copy scene')}
                        </button>
                      </details>
                    </div>
                  </li>))}
              </ol>
            </section>

            <aside className="pc-post-preview" aria-label={tr('Pratinjau caption', 'Caption preview')}>
              <div className="pc-section-head">
                <h2>Caption</h2>
                <button className="pc-text-btn" onClick={() => copyText(
                  `${packageData.caption}\n\n${packageData.cta}\n\n${packageData.hashtags.join(' ')}\n\n${packageData.disclosure}`,
                  tr('Caption lengkap', 'Full caption'))}>
                  {tr('Salin caption', 'Copy caption')}
                </button>
              </div>
              <p className="pc-caption-text">{packageData.caption || <em>{tr('Caption belum diisi.', 'Caption not filled yet.')}</em>}</p>
              {packageData.cta && <p className="pc-cta-text">{packageData.cta}</p>}
              {packageData.hashtags.length > 0 && <p className="pc-hashtags">{packageData.hashtags.join(' ')}</p>}
              <p className="pc-disclosure">{packageData.disclosure}</p>
              <details className="pc-inline-edit">
                <summary>{tr('Sunting caption', 'Edit caption')}</summary>
                <label className="field"><span>Caption</span>
                  <textarea aria-label="Caption" rows={4} value={packageData.caption}
                            onChange={(e) => setPackageData({ ...packageData, caption: e.target.value })} /></label>
                <label className="field"><span>CTA</span>
                  <textarea aria-label="CTA" rows={2} value={packageData.cta}
                            onChange={(e) => setPackageData({ ...packageData, cta: e.target.value })} /></label>
                <label className="field"><span>Hashtag</span>
                  <textarea aria-label="Hashtag" rows={2} value={packageData.hashtags.join(' ')}
                            onChange={(e) => setPackageData({ ...packageData, hashtags: e.target.value.split(/[\s,]+/).filter(Boolean) })} /></label>
                <label className="field"><span>Disclosure affiliate</span>
                  <textarea aria-label="Disclosure affiliate" rows={3} value={packageData.disclosure}
                            onChange={(e) => setPackageData({ ...packageData, disclosure: e.target.value })} /></label>
              </details>
              {prompt && (
                <details className="pc-inline-edit">
                  <summary>{tr('Prompt siap salin', 'Copyable prompt')}</summary>
                  <pre className="prompt-box">{prompt}</pre>
                  <button className="btn small" onClick={() => copyText(prompt, 'Prompt')}>
                    {tr('Salin prompt', 'Copy prompt')}
                  </button>
                </details>)}
            </aside>
          </div>

          {postingBlocked && (
            <div className="pc-gate-note" id="pc-claim-gate" role="status">
              <strong>{tr('Belum bisa ditandai siap posting.',
                          'Cannot be marked ready to post yet.')}</strong>
              <ul>
                {gateReasons.map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
              <span>{tr('Kamu tetap bisa menyalin paket atau menyimpannya sebagai draf.',
                        'You can still copy the package or save it as a draft.')}</span>
            </div>
          )}
          <div className="pc-final-actions">
            <button className="pc-primary" onClick={() => copyText(packageAsText(), tr('Seluruh paket', 'Whole package'))}>
              {tr('Salin paket', 'Copy package')}
            </button>
            <button className="btn" disabled={busy === 'save-package'} onClick={() => savePackage('draft')}>
              {tr('Simpan', 'Save')}
            </button>
            <button className="btn" disabled={busy === 'save-package' || postingBlocked}
                    aria-describedby={postingBlocked ? 'pc-claim-gate' : undefined}
                    onClick={() => savePackage('posted')}>
              {tr('Sudah kuposting', 'I posted it')}
            </button>
          </div>
          <div className="pc-final-links">
            <button className="pc-text-btn" disabled={busy === 'save-package' || postingBlocked}
                    aria-describedby={postingBlocked ? 'pc-claim-gate' : undefined}
                    onClick={() => savePackage('ready')}>
              {tr('Tandai siap posting', 'Mark ready to post')}
            </button>
            <button className="pc-text-btn" disabled={busy === 'hooks'} onClick={() => generateHooks(true)}>
              {tr('Buat variasi berikutnya →', 'Create next variation →')}
            </button>
            <button className="pc-text-btn" onClick={newProduct}>
              {tr('Produk lain', 'Another product')}
            </button>
          </div>
          {waitingBanner}
          {savedPackage?.status === 'posted' && (
            <p className="muted pc-posted-note">
              {tr('Status: sudah diposting', 'Status: posted')}
              {savedPackage.posted_at ? ` · ${new Date(savedPackage.posted_at).toLocaleString(english ? 'en-US' : 'id-ID')}` : ''}
            </p>)}
        </div>
      )}
    </section>
  );
}
