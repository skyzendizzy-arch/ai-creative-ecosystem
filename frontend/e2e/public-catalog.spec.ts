import { expect, test, type Page } from '@playwright/test';

const usage = {
  requests_used: 1,
  requests_limit: 10,
  requests_remaining: 9,
  units_used: 100,
  units_limit: 10000,
  units_remaining: 9900,
};

async function mockPublic(page: Page, executeRequests: string[]) {
  await page.addInitScript(() => {
    localStorage.setItem('ace-fav-tools', JSON.stringify([
      'clipper-subtitle-generator', 'creator-hashtag-generator']));
    localStorage.setItem('ace-recent-tools', JSON.stringify([
      'clipper-subtitle-generator']));
    localStorage.setItem('ace-home-chat-v1', JSON.stringify([{
      id: 'old-media', role: 'assistant',
      text: 'Saran lama dari edisi lokal.',
      suggestions: [{ toolId: 'clipper-subtitle-generator', reason: 'lama' }],
      actions: ['models', 'settings'],
    }]));
  });
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes('/execute')) {
      executeRequests.push(url.pathname);
    }
    const json = (body: unknown) => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify(body),
    });
    if (url.pathname === '/api/auth/status') {
      return json({
        auth_enabled: true, edition: 'public', usage,
        user: { id: 'u1', username: 'sky', role: 'user' },
      });
    }
    if (url.pathname === '/api/health') {
      return json({ ok: true, edition: 'public', version: '5.54.0' });
    }
    if (url.pathname === '/api/usage') return json({ usage });
    if (url.pathname === '/api/projects') return json({ projects: [] });
    if (url.pathname === '/api/projects/templates/list') {
      return json({ templates: [] });
    }
    if (url.pathname === '/api/executions') {
      return json({ executions: [], total: 0, matched: 0, studio_counts: {} });
    }
    if (url.pathname === '/api/habits/patterns') {
      return json({ enabled: true, patterns: [{
        from_tool_id: 'creator-hook-generator',
        to_tool_id: 'clipper-subtitle-generator', count: 3,
      }] });
    }
    if (url.pathname === '/api/skills') return json({ skills: [] });
    if (url.pathname === '/api/workflows') return json({ workflows: [] });
    if (url.pathname === '/api/workflows/templates') {
      return json({ templates: [] });
    }
    if (url.pathname === '/api/schedules') return json({ schedules: [] });
    return json({});
  });
}

test('katalog publik jujur: 73 siap, 24 media belum tersedia', async ({ page }) => {
  const executeRequests: string[] = [];
  await mockPublic(page, executeRequests);
  await page.goto('/');

  await expect(page.getByText('73 dari 97 tools siap di edisi publik.')).toBeVisible();
  await expect(page.getByPlaceholder('Cari hasil atau 73 tools siap…')).toBeVisible();
  await expect(page.getByRole('button', { name: /Buat video pendek/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Subtitle otomatis/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Tanya isi dokumenku/ })).toHaveCount(0);
  await expect(page.getByText('Saran lama dari edisi lokal.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Subtitle Generator/ })).toHaveCount(0);

  await page.getByRole('button', { name: /Semua Tools/ }).first().click();
  await expect(page.getByText(/Menampilkan 73 dari 73 tools yang siap/)).toBeVisible();
  await expect(page.locator('.tool-card:not(.unavailable-tool-card)')).toHaveCount(73);
  await expect(page.locator('.unavailable-tool-card')).toHaveCount(24);
  await expect(page.getByText('Segera — worker media beta')).toBeVisible();
  await expect(page.locator('.unavailable-tool-card button')).toHaveCount(0);

  await page.getByPlaceholder('Cari hasil atau 73 tools siap…').fill('subtitle');
  await expect(page.getByText(/Tidak ada tool siap yang cocok/)).toBeVisible();
  await expect(page.locator('.unavailable-tool-card')).toHaveCount(1);
  await expect(page.locator('.unavailable-tool-card button')).toHaveCount(0);
  expect(executeRequests).toEqual([]);
});

test('tool browser publik menghasilkan output tanpa API eksekusi', async ({ page }) => {
  const executeRequests: string[] = [];
  await mockPublic(page, executeRequests);
  await page.goto('/');
  await page.getByPlaceholder('Cari hasil atau 73 tools siap…').fill('hashtag');
  await page.getByRole('button', { name: /AI Hashtag Generator/ }).first().click();
  await page.getByLabel(/Brief/).fill(
    'bikinin hasteg buat jualan kopi rumahan yg lucu2 dong');
  await page.getByRole('button', { name: 'Buat Hasilnya' }).click();

  await expect(page.getByText('#jualanKopi')).toBeVisible();
  await expect(page.getByText(/Dibuat langsung di browsermu.*bukan AI/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Simpan ke Proyek/ })).toHaveCount(0);
  expect(executeRequests).toEqual([]);
});

test('chat kebutuhan media publik tidak menyarankan media sebagai siap', async ({ page }) => {
  const executeRequests: string[] = [];
  await mockPublic(page, executeRequests);
  await page.goto('/');
  const composer = page.getByLabel('Tulis pesanmu');
  await composer.fill('tolong buat subtitle otomatis dari video saya');
  await composer.press('Enter');

  await expect(page.getByText(/Tool media untuk kebutuhan itu belum tersedia/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Subtitle Generator/ })).toHaveCount(0);
  expect(executeRequests).toEqual([]);
});

test('katalog publik HP 360px tanpa overflow', async ({ page }) => {
  const executeRequests: string[] = [];
  await page.setViewportSize({ width: 360, height: 800 });
  await mockPublic(page, executeRequests);
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka menu' }).click();
  await page.getByRole('button', { name: /Semua Tools/ }).first().click();
  await expect(page.locator('.unavailable-tool-card')).toHaveCount(24);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('teks Proyek/Riwayat/Panduan sadar edisi publik', async ({ page }) => {
  const executeRequests: string[] = [];
  await mockPublic(page, executeRequests);
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: /Navigasi utama/ });

  await nav.getByRole('button', { name: /Proyek Saya/ }).click();
  await expect(page.getByText(/tersimpan di server edisi publik/)).toBeVisible();
  await expect(page.getByText(/terkirim ke layanan AI/)).toBeVisible();
  await expect(page.locator('body'))
    .not.toContainText('tidak ada yang dikirim ke internet');

  await nav.getByRole('button', { name: /Riwayat/ }).click();
  await expect(page.getByText(/tersimpan di server edisi publik/)).toBeVisible();
  await expect(page.getByText(/Brief yang kamu kirim ke AI terpusat/))
    .toBeVisible();
  await expect(page.locator('body'))
    .not.toContainText('Riwayat eksekusi skill di perangkat ini');

  await nav.locator('.nav-more summary').click();
  await nav.getByRole('button', { name: /Panduan/ }).click();
  await expect(page.getByText(/73 tools siap pakai dari browser/)).toBeVisible();
  await expect(page.getByText(/tidak perlu memasang Ollama/)).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Klik dua kali file');
  await expect(page.locator('body')).not.toContainText('Ada 97 tools');
});
