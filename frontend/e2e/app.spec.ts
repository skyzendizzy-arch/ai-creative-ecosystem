import { expect, test } from '@playwright/test';

test('dashboard loads with studios and stats', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('AI Creative')).toBeVisible();
  await expect(page.getByText('92').first()).toBeVisible();
});

test('explore tools and open a tool workspace', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await expect(page.getByPlaceholder(/Cari 92 tools/)).toBeVisible();
  await page.getByPlaceholder(/Cari 92 tools/).fill('hashtag');
  await page.getByText('Hashtag Generator').first().click();
  await expect(page.getByRole('button', { name: /Buat Hasilnya/ }).first()).toBeVisible();
});

test('local hashtag tool runs without a model', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari 92 tools/).fill('hashtag');
  await page.getByText('Hashtag Generator').first().click();
  const brief = page.locator('textarea').first();
  await brief.fill('kopi rumahan untuk pemula');
  await page.getByRole('button', { name: /Buat Hasilnya/ }).first().click();
  await expect(page.locator('body')).toContainText(/#\w+/, { timeout: 15_000 });
});

test('settings shows web mode engine URL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Pengaturan/ }).click();
  await expect(page.getByText('Mode web — alamat mesin aplikasi')).toBeVisible();
});

test('language switch to Japanese', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('ace-lang', 'ja'));
  await page.reload();
  await expect(page.getByText('今日は何を作りますか？')).toBeVisible();
});

test('media lab opens with search', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Media Lab/ }).click();
  await expect(page.getByPlaceholder(/Ketik kata kunci/)).toBeVisible();
});

test('recently used tool appears on home', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari 92 tools/).fill('hashtag');
  await page.getByText('Hashtag Generator').first().click();
  await page.getByRole('button', { name: /Beranda/ }).click();
  await expect(page.getByText('Tool terakhir dipakai')).toBeVisible();
  await expect(page.getByRole('button', { name: /Hashtag Generator/ }).first()).toBeVisible();
});

test('favorite tool appears on home', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari 92 tools/).fill('hashtag');
  await page.getByText('Hashtag Generator').first().click();
  await page.getByRole('button', { name: /Jadikan favorit/ }).click();
  await page.getByRole('button', { name: /Beranda/ }).click();
  await expect(page.getByText('Tool favoritku')).toBeVisible();
});

test('ctrl+k focuses search', async ({ page }) => {
  await page.goto('/');
  await page.locator('body').click();
  await page.keyboard.down('Control');
  await page.keyboard.press('k');
  await page.keyboard.up('Control');
  await expect(page.locator('#ace-search')).toBeFocused();
});
