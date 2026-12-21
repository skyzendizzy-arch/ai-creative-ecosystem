import { expect, test } from '@playwright/test';

test('search dropdown suggests tools in casual words and opens directly', async ({ page }) => {
  await page.goto('/');
  const search = page.getByPlaceholder(/Cari hasil atau tool/);
  await search.fill('hasteg');
  const dropdown = page.locator('.search-dropdown');
  await expect(dropdown).toBeVisible();
  await expect(dropdown.getByRole('option').first()).toContainText(/Hashtag/i);
  await dropdown.getByRole('option').first().click();
  await expect(page.getByRole('heading', { name: /Hashtag/i })).toBeVisible();
});

test('search keyboard: arrow down + enter opens suggestion, escape closes', async ({ page }) => {
  await page.goto('/');
  const search = page.getByPlaceholder(/Cari hasil atau tool/);
  await search.fill('caption ig');
  await expect(page.locator('.search-dropdown')).toBeVisible();
  await search.press('ArrowDown');
  await expect(search).toHaveAttribute('aria-activedescendant', 'ace-search-opt-0');
  await search.press('Escape');
  await expect(page.locator('.search-dropdown')).toBeHidden();
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page.locator('.search-dropdown')).toBeHidden();
  await expect(page.locator('.tool-page, .page-title').first()).toBeVisible();
});

test('search focus shows quick paths; empty result and clear work', async ({ page }) => {
  await page.goto('/');
  const search = page.getByPlaceholder(/Cari hasil atau tool/);
  await search.click();
  await expect(page.getByText('Jalur cepat')).toBeVisible();
  await expect(page.getByRole('option', { name: /Paket Konten Produk/ })).toBeVisible();
  await search.fill('zzzqqq');
  await expect(page.locator('.search-dropdown')).toContainText('Tidak ada yang cocok');
  await page.getByRole('button', { name: 'Hapus pencarian' }).click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
});

test('search bar fits phone width without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  const search = page.getByPlaceholder(/Cari hasil atau tool/);
  await expect(search).toBeVisible();
  await search.fill('jualan tiktok');
  await expect(page.locator('.search-dropdown')).toBeVisible();
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
  const box = await page.locator('.search-dropdown').boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(360);
});

test('quick paths and search suggestions include Tanya Dokumenku', async ({ page }) => {
  await page.goto('/');
  const search = page.getByPlaceholder(/Cari hasil atau tool/);
  await search.click();
  await expect(page.getByRole('option', { name: /Tanya Dokumenku/ }))
    .toBeVisible();
  await search.fill('tanya isi dokumen pdf');
  const dropdown = page.locator('.search-dropdown');
  await expect(dropdown.getByRole('option', { name: /Tanya Dokumenku/ }))
    .toBeVisible();
  await dropdown.getByRole('option', { name: /Tanya Dokumenku/ }).click();
  await expect(page.getByRole('heading', { name: /Tanya Dokumenku/ }))
    .toBeVisible();
});
