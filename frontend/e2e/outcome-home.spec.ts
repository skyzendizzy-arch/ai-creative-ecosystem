import { expect, test } from '@playwright/test';

test('home leads with outcomes and a live wallpaper', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Mau menyelesaikan/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Buat paket konten produk/ })).toBeVisible();
  await expect(page.getByTestId('live-wallpaper')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'clean-light');
  const visual = await page.evaluate(() => {
    const cta = document.querySelector('.hero-primary');
    const main = document.querySelector('.main');
    const card = document.querySelector('.outcome-card');
    return {
      ctaBackground: cta ? getComputedStyle(cta).backgroundColor : '',
      mainRadius: main ? parseFloat(getComputedStyle(main).borderTopLeftRadius) : 0,
      cardRadius: card ? parseFloat(getComputedStyle(card).borderTopLeftRadius) : 0,
    };
  });
  expect(visual.ctaBackground).toBe('rgb(17, 19, 24)');
  expect(visual.mainRadius).toBeGreaterThanOrEqual(30);
  expect(visual.cardRadius).toBeGreaterThanOrEqual(30);
  const animation = await page.locator('.live-blob-a').evaluate(
    (el) => getComputedStyle(el).animationName);
  expect(animation).toContain('live-drift-a');

  for (const label of [
    'Video & Clipper', 'Promosi & jualan', 'Konten & caption',
    'Tulis & perbaiki', 'Desain visual', 'Musik & audio',
    'Olah file & media',
  ]) {
    await expect(page.getByRole('button', { name: new RegExp(label) }).first())
      .toBeVisible();
  }

  await page.getByRole('button', { name: /Promosi & jualan/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Promosi & jualan' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Mulai paket konten/ })).toBeVisible();
});

test('catalog stays available as the second layer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Buka katalog/ }).click();
  await expect(page.getByText('Menampilkan 97 dari 97 tools')).toBeVisible();
});

test('live wallpaper motion can be turned off in settings', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Pengaturan/ }).click();
  const toggle = page.getByLabel(/Gerak menyala/);
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  const animation = await page.locator('.live-blob-a').evaluate(
    (el) => getComputedStyle(el).animationName);
  expect(animation).toBe('none');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
});

test('reduced motion stills the wallpaper and light theme stays clean', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:4173',
    locale: 'id-ID',
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 1000 },
  });
  await context.addInitScript(() => {
    localStorage.setItem('ace-theme', 'light');
    localStorage.setItem('ace-theme-preset', 'clean-light');
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const animation = await page.locator('.live-blob-a').evaluate(
    (el) => getComputedStyle(el).animationName);
  expect(animation).toBe('none');
  await expect(page.getByRole('heading', { name: /Mau menyelesaikan/ })).toBeVisible();
  await context.close();
});

test('mobile home shows the main action without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const cta = page.getByRole('button', { name: /Buat paket konten produk/ });
  await expect(cta).toBeVisible();
  const box = await cta.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y + box!.height).toBeLessThan(800);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
});

test('one black primary CTA; example result is a secondary text link', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Buat paket konten produk/ }))
    .toBeVisible();
  const colors = await page.evaluate(() => {
    const bg = (sel: string) => {
      const el = document.querySelector(sel);
      return el ? getComputedStyle(el).backgroundColor : '';
    };
    return {
      primary: bg('.hero-primary'),
      example: bg('.hero-outcome-link'),
      catalog: bg('.catalog-layer .btn'),
    };
  });
  expect(colors.primary).toBe('rgb(17, 19, 24)');
  expect(colors.example).not.toBe('rgb(17, 19, 24)');
  expect(colors.catalog).not.toBe('rgb(17, 19, 24)');
});

test('history and workflow are in main nav; nav-more state is user-owned', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: /Navigasi utama/ });
  await expect(nav.getByRole('button', { name: /Riwayat/ })).toBeVisible();
  await expect(nav.getByRole('button', { name: /Workflow Otomatis/ }))
    .toBeVisible();
  const details = nav.locator('.nav-more');
  await details.locator('summary').click();
  await expect(details).toHaveJSProperty('open', true);
  // Navigasi/render ulang tidak menutup grup yang dibuka pengguna.
  await nav.getByRole('button', { name: /Semua Tools/ }).click();
  await expect(details).toHaveJSProperty('open', true);
  await nav.getByRole('button', { name: 'Beranda', exact: true }).click();
  await expect(details).toHaveJSProperty('open', true);
  // Pengguna menutupnya sendiri: tetap tertutup sesudah render.
  await details.locator('summary').click();
  await expect(details).toHaveJSProperty('open', false);
  await nav.getByRole('button', { name: /Semua Tools/ }).click();
  await expect(details).toHaveJSProperty('open', false);
  // HP 360: menu navigasi terbuka tanpa overflow mendatar.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole('button', { name: 'Buka menu' }).click();
  await expect(nav.getByRole('button', { name: /Workflow Otomatis/ }))
    .toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
