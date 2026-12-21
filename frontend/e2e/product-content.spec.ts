import { expect, test, type Page } from '@playwright/test';

const product = {
  id: 'product-1', name: 'Botol minum lipat',
  facts: 'botolnya bisa dilipat, tutupnya rapat, isinya 500 ml',
  experience: 'kmrn kubawa ke kantor, ga tumpah di tas',
  price: 'Rp49rb', price_recorded_at: '2026-12-21T03:30:00+00:00',
  link: '', audience: 'anak kos dan pekerja', platform: 'TikTok',
  tone: 'santai kayak ngobrol sama teman', language: 'Bahasa Indonesia',
  created_at: '2026-12-21T03:30:00+00:00',
  updated_at: '2026-12-21T03:30:00+00:00',
};
const packageData = {
  script_scenes: [
    { time: '0–3 detik', spoken: 'Botol minum kok bisa dilipat?', on_screen: 'Bisa dilipat', visual: 'Tunjukkan botol' },
    { time: '3–15 detik', spoken: 'Isinya 500 ml dan tutupnya rapat.', on_screen: '500 ml', visual: 'Tuang air' },
    { time: '15–32 detik', spoken: 'Kemarin kubawa ke kantor dan tidak tumpah di tas.', on_screen: 'Pengalamanku', visual: 'Masukkan ke tas' },
    { time: '32–45 detik', spoken: 'Harganya Rp49rb saat kucatat, cek tautannya.', on_screen: 'Cek harga terbaru', visual: 'Tunjuk tautan' },
  ],
  caption: 'Botol lipat buat tas yang sempit.',
  cta: 'Cek tautan produknya ya.',
  hashtags: ['#botollipat', '#anakkos'],
  disclosure: 'Disclosure: tautan affiliate, saya dapat komisi tanpa biaya tambahan untukmu.',
};
const cleanReport = {
  method: 'rule-based', is_ai: false,
  label: 'Pemeriksaan aturan tetap, bukan AI', findings: [],
  critical_count: 0, warning_count: 0, ok: true,
};

async function mockProductContent(page: Page, mode: 'model' | 'no-model',
    opts: { delayHooks?: number; delayPackage?: number } = {}) {
  const state = {
    products: [] as typeof product[],
    packages: [] as Record<string, unknown>[],
    events: [] as Record<string, unknown>[],
    hookCalls: 0,
  };
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const body = request.postDataJSON?.() ?? {};
    const json = (value: unknown, status = 200) => route.fulfill({
      status, contentType: 'application/json', body: JSON.stringify(value),
    });
    // Gerbang klaim backend: simpan ready/posted ditolak 422 bila
    // ada klaim kritis/disclosure kosong (detail bahasa awam).
    const gateReject = () => {
      const text = JSON.stringify(body).toLowerCase();
      const blocked = text.includes('janji backend')
        || text.includes('diskon 50%')
        || !String(body.package?.disclosure ?? '').trim();
      return blocked ? json({
        detail: 'Paket belum bisa ditandai siap posting: ada klaim kritis atau disclosure kosong. Perbaiki dulu ya.',
      }, 422) : null;
    };
    if (url.pathname === '/api/auth/status') {
      return json({ auth_enabled: false, edition: 'local', user: null, usage: null });
    }
    if (url.pathname === '/api/health') return json({ ok: true, edition: 'local', version: '5.56.0' });
    if (url.pathname === '/api/system') return json({ ollama: { available: mode === 'model', models: mode === 'model' ? ['fake'] : [] } });
    if (url.pathname === '/api/projects') return json({ projects: [] });
    if (url.pathname === '/api/readiness') {
      return json({ parts: [], ready_count: 0, total_count: 0 });
    }
    if (url.pathname === '/api/models') {
      return json({
        ollama: { available: mode === 'model', models: mode === 'model' ? ['fake'] : [] },
        external: { available: false, models: [] },
        ram_gb: 8, recommendations: [],
      });
    }
    if (url.pathname === '/api/executions/patterns') return json({ enabled: true, patterns: [] });
    if (url.pathname === '/api/product-content' && request.method() === 'GET') {
      const summary: Record<string, { total: number; avg_duration_seconds: null }> = {};
      for (const event of state.events) {
        const type = String(event.event_type);
        summary[type] = { total: (summary[type]?.total ?? 0) + 1, avg_duration_seconds: null };
      }
      return json({ products: state.products, packages: state.packages, validation_summary: summary });
    }
    if (url.pathname === '/api/product-content/products' && request.method() === 'POST') {
      state.products = [product];
      return json(product);
    }
    if (url.pathname === '/api/product-content/hooks') {
      state.hookCalls += 1;
      if (opts.delayHooks) {
        await new Promise((resolve) => setTimeout(resolve, opts.delayHooks));
      }
      if (mode === 'no-model') {
        return json({
          ok: false, code: 'no_model', options: [],
          message: 'Belum ada model AI yang siap, jadi tidak ada hasil AI karangan. Kamu bisa menyalin prompt di bawah atau melanjutkan secara manual.',
          prompt: 'Prompt uji Paket Konten Produk', provider: '', model: '',
        });
      }
      const variation = (body.exclude_angles ?? []).length > 0;
      return json({
        ok: true, code: 'ok', provider: 'ollama', model: 'fake-local',
        options: variation ? [
          { angle: 'Rutinitas kantor', hook: 'Botol ini ikut rutinitas kantorku', why: 'Variasi' },
          { angle: 'Tas sempit', hook: 'Tas sempit masih muat botol?', why: 'Masalah' },
          { angle: 'Pertanyaan lipat', hook: 'Sudah minum, botolnya dilipat', why: 'Penasaran' },
        ] : [
          { angle: 'Masalah tas penuh', hook: 'Tasmu penuh gara-gara botol?', why: 'Masalah' },
          { angle: 'Pengalaman kantor', hook: 'Kemarin botol ini kubawa ke kantor', why: 'Pribadi' },
          { angle: 'Pertanyaan lipat', hook: 'Botol minum kok bisa dilipat?', why: 'Penasaran' },
        ],
      });
    }
    if (url.pathname === '/api/product-content/packages/generate') {
      if (opts.delayPackage) {
        await new Promise((resolve) => setTimeout(resolve, opts.delayPackage));
      }
      if (mode === 'no-model') {
        return json({
          ok: false, code: 'no_model',
          message: 'Belum ada model AI yang siap, jadi tidak ada hasil AI karangan.',
          prompt: 'Prompt paket uji',
          package: {
            script_scenes: packageData.script_scenes.map((scene) => ({
              ...scene, spoken: '', on_screen: '', visual: '',
            })),
            caption: '', cta: '', hashtags: [],
            disclosure: packageData.disclosure,
          },
          claim_report: cleanReport, provider: '', model: '',
        });
      }
      return json({
        ok: true, code: 'ok', package: packageData,
        claim_report: cleanReport, provider: 'ollama', model: 'fake-local',
      });
    }
    if (url.pathname === '/api/product-content/claim-check') {
      const text = JSON.stringify({ hook: body.hook ?? '', package: body.package ?? {} });
      if (text.toLowerCase().includes('diskon 50%')) {
        return json({
          ...cleanReport, ok: false, critical_count: 1,
          findings: [{
            section: 'caption', excerpt: 'Diskon 50% hari ini!',
            kind: 'discount', severity: 'critical',
            reason: 'Diskon/promo disebut tanpa dukungan fakta yang kamu masukkan.',
          }],
        });
      }
      return json(cleanReport);
    }
    if (url.pathname === '/api/product-content/packages' && request.method() === 'POST') {
      const rejectedPost = body.status !== 'draft' ? gateReject() : null;
      if (rejectedPost) return rejectedPost;
      const saved = {
        id: 'package-1', product_id: product.id, angle: body.angle,
        hook: body.hook, package: body.package, claim_report: cleanReport,
        status: body.status, posted_at: body.status === 'posted' ? product.created_at : '',
        source: body.source, provider: body.provider, model: body.model,
        created_at: product.created_at, updated_at: product.updated_at,
      };
      state.packages = [saved];
      return json(saved);
    }
    if (url.pathname === '/api/product-content/packages/package-1' && request.method() === 'PUT') {
      const rejectedPost = body.status !== 'draft' ? gateReject() : null;
      if (rejectedPost) return rejectedPost;
      const saved = {
        ...state.packages[0], angle: body.angle, hook: body.hook,
        package: body.package, status: body.status,
        posted_at: body.status === 'posted' ? product.created_at : '',
      };
      state.packages = [saved];
      return json(saved);
    }
    if (url.pathname === '/api/product-content/validation-events') {
      if (body.consent) state.events.push(body);
      return json({ ok: true, recorded: Boolean(body.consent) });
    }
    return json({});
  });
  return state;
}

test('Paket Konten Produk: 3 hook, paket, klaim, simpan, posting, variasi', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const state = await mockProductContent(page, 'model');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Mau menyelesaikan/ })).toBeVisible();
  await page.getByRole('button', { name: /Buat paket konten produk/ }).click();
  await expect(page.getByRole('heading', { name: 'Ubah fakta produk jadi konten siap posting.' })).toBeVisible();
  await expect(page.getByPlaceholder(/Cari hasil atau tool/)).toBeHidden();
  await expect(page.locator('.pc-example-head').getByText('Contoh hasil', { exact: true })).toBeVisible();
  await expect(page.getByLabel(/Pengalaman pribadi/)).toBeHidden();
  await page.getByRole('button', { name: 'Pakai contoh' }).click();
  await page.getByText('Bantu uji alur ini (opsional)').click();
  await page.getByLabel(/Catat hanya mulai/).check();
  await page.getByRole('button', { name: 'Buat 3 pilihan hook' }).click();

  await expect(page.locator('.pc-hook-card')).toHaveCount(3);
  await page.getByRole('radio', { name: /Botol minum kok bisa dilipat/ }).click();
  await page.getByRole('button', { name: /Buat paketku/ }).click();
  await expect(page.getByRole('heading', { name: 'Paketmu siap posting.' })).toBeVisible();
  await expect(page.locator('.pc-caption-text')).toHaveText('Botol lipat buat tas yang sempit.');
  await page.getByText('Sunting caption').click();
  await expect(page.getByLabel('Caption', { exact: true })).toHaveValue(
    'Botol lipat buat tas yang sempit.');

  await page.getByLabel('Caption', { exact: true }).fill('Diskon 50% hari ini!');
  await page.getByRole('button', { name: 'Periksa klaim', exact: true }).click();
  await expect(page.getByText('Perlu diperbaiki', { exact: true })).toBeVisible();
  await expect(page.getByText(/Diskon\/promo disebut tanpa dukungan/)).toBeVisible();
  await page.getByLabel('Caption', { exact: true }).fill(
    'Botol lipat buat tas yang sempit.');
  await page.getByRole('button', { name: 'Periksa klaim', exact: true }).click();
  await expect(page.getByText('Tidak ada klaim bermasalah terdeteksi.')).toBeVisible();

  await page.getByRole('button', { name: 'Salin paket', exact: true }).click();
  await expect(page.getByText('Seluruh paket tersalin.')).toBeVisible();
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByText('Paket tersimpan dan bisa dipakai lagi.')).toBeVisible();
  await page.getByRole('button', { name: 'Sudah kuposting' }).click();
  await expect(page.getByText(/Status: sudah diposting/)).toBeVisible();
  await page.getByRole('button', { name: 'Buat variasi berikutnya' }).click();
  await expect(page.getByRole('radio', { name: /Botol ini ikut rutinitas kantorku/ })).toBeVisible();
  expect(state.events.map((event) => event.event_type)).toEqual(
    expect.arrayContaining(['started', 'copied', 'completed', 'posted', 'variation']));
  expect(JSON.stringify(state.events)).not.toContain('Botol minum lipat');
});

test('Paket Konten Produk tanpa model jujur dan tetap bisa manual', async ({ page }) => {
  await mockProductContent(page, 'no-model');
  await page.goto('/');
  await page.getByRole('button', { name: /Paket Konten Produk/ }).first().click();
  await page.getByRole('button', { name: 'Pakai contoh' }).click();
  await page.getByRole('button', { name: 'Buat 3 pilihan hook' }).click();
  await expect(page.getByRole('heading', { name: 'Belum ada hook dari AI.' })).toBeVisible();
  await page.getByText('Prompt siap salin', { exact: true }).click();
  await expect(page.getByText('Prompt uji Paket Konten Produk')).toBeVisible();
  await expect(page.locator('.pc-hook-card')).toHaveCount(0);
  await page.getByLabel('Sudut', { exact: true }).fill('Pengalamanku');
  await page.getByLabel('Hook', { exact: true }).fill('Botol ini kubawa ke kantor');
  await page.getByRole('button', { name: /Buat paketku/ }).click();
  await expect(page.getByText('Diisi manual. Tidak ada hasil AI karangan.')).toBeVisible();
  await page.getByText('Sunting caption').click();
  await expect(page.getByLabel('Disclosure affiliate')).toHaveValue(/tautan affiliate/);
  await page.getByLabel('Caption', { exact: true }).fill('Caption manualku.');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByText('Paket tersimpan dan bisa dipakai lagi.')).toBeVisible();
});

test('Product Content Package English on 360px phone without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await mockProductContent(page, 'model');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /What do you want/ })).toBeVisible();
  await page.getByRole('button', { name: /Create a product content package/ }).click();
  await expect(page.getByRole('heading', { name: 'Turn product facts into ready-to-post content.' })).toBeVisible();
  await expect(page.locator('.pc-mobile-preview').getByText('Example result', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Use an example' }).click();
  await page.getByRole('button', { name: 'Create 3 hook options' }).click();
  await expect(page.locator('.pc-hook-card')).toHaveCount(3);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('Paket: tanda menunggu jujur saat model bekerja (hook + paket)', async ({ page }) => {
  await mockProductContent(page, 'model', { delayHooks: 2500, delayPackage: 2500 });
  await page.goto('/');
  await page.getByRole('button', { name: /Buat paket konten produk/ }).click();
  await page.getByRole('button', { name: 'Pakai contoh' }).click();
  await page.getByRole('button', { name: 'Buat 3 pilihan hook' }).click();
  const waiting = page.locator('.pc-waiting');
  await expect(waiting).toBeVisible();
  await expect(waiting).toHaveAttribute('aria-live', 'polite');
  await expect(waiting).toContainText('Model sedang membuat pilihan hook');
  await expect(waiting).toContainText(/Sudah berjalan \d\d:\d\d/);
  await expect(waiting).toContainText(/beberapa menit/);
  await expect(waiting).toContainText(/bukan macet/);
  await expect(waiting).not.toContainText('%');
  await expect(page.locator('.pc-hook-card')).toHaveCount(3);
  await expect(waiting).toBeHidden();

  await page.getByRole('radio', { name: /Botol minum kok bisa dilipat/ }).click();
  await page.getByRole('button', { name: /Buat paketku/ }).click();
  await expect(waiting).toBeVisible();
  await expect(waiting).toContainText('Model sedang membuat paketmu');
  await expect(waiting).toContainText(/Sudah berjalan \d\d:\d\d/);
  await expect(waiting).not.toContainText('%');
  await expect(page.getByRole('heading', { name: 'Paketmu siap posting.' })).toBeVisible();
});

test('Paket: gerbang klaim menahan siap/posting sampai bersih', async ({ page }) => {
  await mockProductContent(page, 'model');
  await page.goto('/');
  await page.getByRole('button', { name: /Buat paket konten produk/ }).click();
  await page.getByRole('button', { name: 'Pakai contoh' }).click();
  await page.getByRole('button', { name: 'Buat 3 pilihan hook' }).click();
  await page.getByRole('radio', { name: /Botol minum kok bisa dilipat/ }).click();
  await page.getByRole('button', { name: /Buat paketku/ }).click();
  await expect(page.getByRole('heading', { name: 'Paketmu siap posting.' })).toBeVisible();
  const ready = page.getByRole('button', { name: 'Tandai siap posting' });
  const posted = page.getByRole('button', { name: 'Sudah kuposting' });
  await expect(ready).toBeEnabled();
  await expect(posted).toBeEnabled();

  // Temuan kritis: kedua tombol nonaktif + penjelasan, draf tetap boleh.
  await page.getByText('Sunting caption').click();
  await page.getByLabel('Caption', { exact: true }).fill('Diskon 50% hari ini!');
  await page.getByRole('button', { name: 'Periksa klaim', exact: true }).click();
  await expect(page.locator('.pc-gate-note')).toContainText('klaim kritis');
  await expect(ready).toBeDisabled();
  await expect(posted).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Simpan', exact: true })).toBeEnabled();

  // Diperbaiki tapi belum diperiksa ulang: tetap tertahan (stale).
  await page.getByLabel('Caption', { exact: true }).fill(
    'Botol lipat buat tas yang sempit.');
  await expect(page.locator('.pc-gate-note')).toContainText('berubah sejak pemeriksaan');
  await expect(posted).toBeDisabled();
  await page.getByRole('button', { name: 'Periksa klaim', exact: true }).click();
  await expect(page.getByText('Tidak ada klaim bermasalah terdeteksi.')).toBeVisible();
  await expect(ready).toBeEnabled();
  await expect(posted).toBeEnabled();

  // Disclosure kosong: tertahan lagi dengan penjelasan disclosure.
  await page.getByLabel('Disclosure affiliate').fill('');
  await expect(page.locator('.pc-gate-note')).toContainText('Disclosure affiliate masih kosong');
  await expect(ready).toBeDisabled();
  await expect(posted).toBeDisabled();
});

test('Paket: error 422 backend ditampilkan apa adanya', async ({ page }) => {
  await mockProductContent(page, 'model');
  await page.goto('/');
  await page.getByRole('button', { name: /Buat paket konten produk/ }).click();
  await page.getByRole('button', { name: 'Pakai contoh' }).click();
  await page.getByRole('button', { name: 'Buat 3 pilihan hook' }).click();
  await page.getByRole('radio', { name: /Botol minum kok bisa dilipat/ }).click();
  await page.getByRole('button', { name: /Buat paketku/ }).click();
  await expect(page.getByRole('heading', { name: 'Paketmu siap posting.' })).toBeVisible();
  // Klaim yang hanya backend yang menolak: gerbang UI lolos sesudah
  // periksa klaim, lalu 422 backend tampil apa adanya bahasa awam.
  await page.getByText('Sunting caption').click();
  await page.getByLabel('Caption', { exact: true }).fill('Janji backend untukmu.');
  await page.getByRole('button', { name: 'Periksa klaim', exact: true }).click();
  await expect(page.getByText('Tidak ada klaim bermasalah terdeteksi.')).toBeVisible();
  await page.getByRole('button', { name: 'Sudah kuposting' }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Paket belum bisa ditandai siap posting: ada klaim kritis atau disclosure kosong. Perbaiki dulu ya.');
});
