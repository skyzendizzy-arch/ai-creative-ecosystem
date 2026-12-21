import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

// Navigasi selalu ditunggu sampai aplikasi benar-benar siap dan klik
// di-scope ke <nav>: helper lama memakai count() lalu no-op sebelum
// app termuat, sehingga klik berikutnya mengenai kartu Beranda.
function mainNav(page: Page) {
  return page.getByRole('navigation',
    { name: /Navigasi utama|Main navigation/ });
}

async function openNavMore(page: Page) {
  const nav = mainNav(page);
  await expect(nav).toBeVisible();
  const details = nav.locator('.nav-more');
  await expect(details).toBeVisible();
  if (!(await details.evaluate((el) => (el as HTMLDetailsElement).open))) {
    await details.locator('summary').click();
    await expect(details).toHaveJSProperty('open', true);
  }
}

async function clickNav(page: Page, name: RegExp) {
  const nav = mainNav(page);
  await expect(nav).toBeVisible();
  const button = nav.getByRole('button', { name }).first();
  await expect(button).toBeVisible();
  await button.click();
}

test('dashboard loads with studios and stats', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('AI Creative')).toBeVisible();
  await expect(page.getByText('97').first()).toBeVisible();
});

test('explore tools and open a tool workspace', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await expect(page.getByPlaceholder(/Cari hasil atau tool/)).toBeVisible();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('hashtag');
  await page.getByText('Hashtag Generator').first().click();
  await expect(page.getByRole('button', { name: /Buat Hasilnya/ }).first()).toBeVisible();
});

test('local hashtag tool runs without a model', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('hashtag');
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

test('only Indonesian and English languages remain', async ({ page }) => {
  await page.goto('/');
  const options = page.locator('.sidebar-foot select option');
  await expect(options).toHaveCount(2);
  await expect(options.nth(0)).toHaveText('Bahasa Indonesia');
  await expect(options.nth(1)).toHaveText('English');
  await page.locator('.sidebar-foot select').selectOption('en');
  await expect(page.getByRole('heading', { name: /What do you want/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /All Tools/ })).toBeVisible();
});

test('saved old language falls back to Indonesian', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('ace-lang', 'ja'));
  await page.reload();
  await expect(page.getByRole('heading', { name: /Mau menyelesaikan/ })).toBeVisible();
  await expect(page.locator('.sidebar-foot select')).toHaveValue('id');
});

test('media lab opens with search', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  await expect(page.getByPlaceholder(/Ketik kata kunci/)).toBeVisible();
});

test('recently used tool appears on home', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('hashtag');
  await page.getByText('Hashtag Generator').first().click();
  await page.getByRole('button', { name: 'Beranda', exact: true }).click();
  await expect(page.getByText('Tool terakhir dipakai')).toBeVisible();
  await expect(page.getByRole('button', { name: /Hashtag Generator/ }).first()).toBeVisible();
});

test('favorite tool appears on home', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('hashtag');
  await page.getByText('Hashtag Generator').first().click();
  await page.getByRole('button', { name: /Jadikan favorit/ }).click();
  await page.getByRole('button', { name: 'Beranda', exact: true }).click();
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

test('empty states give a next step', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Riwayat/);
  await page.getByPlaceholder(/Cari riwayat/).fill('zzzqqq');
  await expect(page.getByText(/Tidak ada riwayat yang cocok|Belum ada riwayat/)).toBeVisible();
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await expect(page.getByText('Menampilkan 97 dari 97 tools')).toBeVisible();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('zzzqqq');
  await expect(page.getByText('Tidak ada tool yang cocok')).toBeVisible();
  await expect(page.getByRole('button', { name: /Tampilkan semua studio/ })).toBeVisible();
});

test('dashboard shows device readiness and browser image studio', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Kesiapan perangkatmu')).toBeVisible();
  await expect(page.getByText(/bagian siap/)).toBeVisible();
  await expect(page.getByText('Edit Gambar Cepat — langsung di browser')).toBeVisible();
});

test('short video flow previews scenes and gates rendering on checklist', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await expect(page.getByText('Langkah 1 — Naskah')).toBeVisible();
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Halo, ini video pertamaku.\nDibuat dari naskah dan gambarku sendiri.');
  await expect(page.getByText(/2 adegan/)).toBeVisible();
  const render = page.getByRole('button', { name: /Buat Videonya/ });
  await expect(render).toBeDisabled();
  const boxes = page.locator('input[type="checkbox"]');
  await expect(boxes).toHaveCount(3);
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  // Still disabled until an image is chosen — the gate is honest.
  await expect(render).toBeDisabled();
});

test('media lab shows batch queue and pre-publish review', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  await expect(page.getByText('Antrean Banyak File')).toBeVisible();
  await expect(page.getByText('Periksa Hasil Sebelum Posting')).toBeVisible();
});

test('script tool result sends to short video with music choices', async ({ page }) => {
  // Stand-in for a real local-model result (the render itself is covered
  // by backend tests): markdown table script with stage directions.
  await page.route('**/api/skills/skill-creator-video-script-generator/execute',
    async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          output: [
            '# Kopi Rumahan untuk Pemula',
            '',
            '| Detik | Visual | Narasi |',
            '| --- | --- | --- |',
            '| 0-3 | Close-up cangkir | **Halo, ini kopi rumahan pertamaku.** |',
            '| 3-8 | Tuang air perlahan | Tuang airnya pelan-pelan saja, tidak perlu alat mahal. |',
            '',
            'Visual: logo muncul di akhir',
          ].join('\n'),
          provider: 'ollama', model: 'qwen-test',
        }),
      });
    });
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('Video Script');
  await page.getByText('AI Video Script Generator').first().click();
  await page.locator('textarea').first()
    .fill('Video 30 detik tentang kopi rumahan untuk pemula');
  await page.getByRole('button', { name: /Buat Hasilnya/ }).first().click();
  const send = page.getByRole('button', { name: /Kirim ke Video Pendek/ });
  await expect(send).toBeVisible();
  await send.click();
  await expect(page.getByText(/sudah terisi di Langkah 1/)).toBeVisible();
  const scriptBox = page.getByPlaceholder(/Halo, ini video pertamaku/);
  await expect(scriptBox).toHaveValue(/Halo, ini kopi rumahan pertamaku\./);
  await expect(scriptBox).toHaveValue(/Tuang airnya pelan-pelan/);
  await expect(scriptBox).not.toHaveValue(/Close-up|Visual/);
  await expect(page.getByText(/2 adegan/)).toBeVisible();
  // Music choices: pick a mood, preview the locally generated track.
  await page.getByLabel(/Musik latar — dibuat/).selectOption('lofi');
  await expect(page.getByText(/Volume musik latar: 25%/)).toBeVisible();
  await page.getByRole('button', { name: /Dengarkan Contoh Musiknya/ }).click();
  await expect(page.locator('audio')).toBeVisible({ timeout: 30_000 });
});

test('prompt-only script result offers no send button', async ({ page }) => {
  await page.route('**/api/skills/skill-creator-video-script-generator/execute',
    async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          detail: {
            detail: 'Model AI lokal belum terpasang.',
            rendered_prompt: { system: 'sistem', user: 'pengguna' },
          },
        }),
      });
    });
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('Video Script');
  await page.getByText('AI Video Script Generator').first().click();
  await page.locator('textarea').first().fill('Video tentang kopi rumahan');
  await page.getByRole('button', { name: /Buat Hasilnya/ }).first().click();
  await expect(page.getByText(/baru prompt panduannya, belum naskah jadi/))
    .toBeVisible();
  await expect(page.getByRole('button', { name: /Kirim ke Video Pendek/ }))
    .toHaveCount(0);
});

test('old short-video recipe without music still opens', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  const oldRecipe = JSON.stringify({
    title: 'Resep Lama',
    script: 'Baris pertama resep lama.\nBaris kedua resep lama.',
    aspect: '9:16',
  });
  await page.getByLabel(/Buka Resep/).setInputFiles({
    name: 'resep-video-pendek.json',
    mimeType: 'application/json',
    buffer: Buffer.from(oldRecipe),
  });
  await expect(page.getByPlaceholder(/Halo, ini video pertamaku/))
    .toHaveValue(/Baris pertama resep lama/);
  await expect(page.getByLabel(/Musik latar — dibuat/)).toHaveValue('none');
  // A new recipe carries its music choice back in.
  const newRecipe = JSON.stringify({
    title: 'Resep Baru',
    script: 'Baris pertama resep baru.\nBaris kedua resep baru.',
    aspect: '1:1',
    music: { style: 'pop', tempo: 'cepat', volume: 40, seed: 9 },
    captions: ['Caption dari resep baru', ''],
  });
  await page.getByLabel(/Buka Resep/).setInputFiles({
    name: 'resep-video-pendek.json',
    mimeType: 'application/json',
    buffer: Buffer.from(newRecipe),
  });
  await expect(page.getByLabel(/Musik latar — dibuat/)).toHaveValue('pop');
  await expect(page.getByText(/Volume musik latar: 40%/)).toBeVisible();
  await expect(page.getByLabel(/Teks caption adegan 1/))
    .toHaveValue('Caption dari resep baru');
  await expect(page.getByLabel(/Teks caption adegan 2/)).toHaveValue('');
});

test('short video editable captions, render, then review in place', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Halo, ini video pertamaku.\nDibuat dari naskah dan gambarku sendiri.');
  const caption1 = page.getByLabel(/Teks caption adegan 1/);
  await expect(caption1).toHaveValue('Halo, ini video pertamaku.');
  await caption1.fill('Caption ubahan saya');
  await expect(page.getByRole('button',
    { name: /Kembalikan Caption seperti Naskah/ })).toBeVisible();
  // 1x1 PNG stand-in for the user's own image.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto.png', mimeType: 'image/png', buffer: png,
  });
  const boxes = page.locator('input[type="checkbox"]');
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByRole('link', { name: /Unduh Video/ }))
    .toBeVisible({ timeout: 45_000 });
  await page.getByRole('button', { name: /Periksa Hasilnya/ }).click();
  await expect(page.getByText(/Siap posting|hal yang sebaiknya dicek/))
    .toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Durasi', { exact: true })).toBeVisible();
  await expect(page.getByText(/bukan AI/).last()).toBeVisible();
});

test('short video caption placement, review, one-click volume fix, re-review', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  // Old recipes open with the long-standing caption look; new recipes
  // carry their placement choices back in.
  const oldRecipe = JSON.stringify({
    title: 'Resep Lama', aspect: '9:16',
    script: 'Baris pertama resep lama.\nBaris kedua resep lama.',
  });
  await page.getByLabel(/Buka Resep/).setInputFiles({
    name: 'resep-video-pendek.json', mimeType: 'application/json',
    buffer: Buffer.from(oldRecipe),
  });
  await expect(page.getByLabel(/Posisi teks caption/)).toHaveValue('bawah');
  await expect(page.getByLabel(/Ukuran teks caption/)).toHaveValue('sedang');
  const newRecipe = JSON.stringify({
    title: 'Resep Baru', aspect: '9:16',
    script: 'Halo, ini video pertamaku.\nDibuat dari naskah dan gambarku sendiri.',
    captionPosition: 'atas', captionSize: 'besar',
  });
  await page.getByLabel(/Buka Resep/).setInputFiles({
    name: 'resep-video-pendek.json', mimeType: 'application/json',
    buffer: Buffer.from(newRecipe),
  });
  await expect(page.getByLabel(/Posisi teks caption/)).toHaveValue('atas');
  await expect(page.getByLabel(/Ukuran teks caption/)).toHaveValue('besar');
  // The placement preview in Langkah 1 follows the choices instantly.
  const preview = page.getByTestId('caption-preview');
  await expect(preview).toHaveAttribute('data-position', 'atas');
  await expect(preview).toHaveAttribute('data-size', 'besar');
  await expect(page.getByText(/Pratinjau penempatan caption/)).toBeVisible();
  const bandTop = async () => {
    const frame = await preview.boundingBox();
    const band = await page.getByTestId('caption-preview-band')
      .boundingBox();
    if (!frame || !band) throw new Error('preview not laid out');
    return (band.y - frame.y) / frame.height;
  };
  expect(await bandTop()).toBeLessThan(0.35);
  await page.getByLabel(/Posisi teks caption/).selectOption('bawah');
  await page.getByLabel(/Ukuran teks caption/).selectOption('kecil');
  await expect(preview).toHaveAttribute('data-position', 'bawah');
  await expect(preview).toHaveAttribute('data-size', 'kecil');
  expect(await bandTop()).toBeGreaterThan(0.6);
  await page.getByLabel(/Posisi teks caption/).selectOption('atas');
  await page.getByLabel(/Ukuran teks caption/).selectOption('besar');
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto.png', mimeType: 'image/png', buffer: png,
  });
  // Very quiet voice stand-in (220 Hz sine at 1% volume) so the review
  // measures "too quiet" and offers the one-click volume repair.
  const rate = 8000; const seconds = 8; const samples = rate * seconds;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) {
    wav.writeInt16LE(Math.round(
      Math.sin(2 * Math.PI * 220 * i / rate) * 0.01 * 32767), 44 + i * 2);
  }
  await page.locator('input[accept="audio/*"]').first().setInputFiles({
    name: 'suara-pelan.wav', mimeType: 'audio/wav', buffer: wav,
  });
  const boxes = page.locator('input[type="checkbox"]');
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByRole('link', { name: /Unduh Video/ }))
    .toBeVisible({ timeout: 45_000 });
  await page.getByRole('button', { name: /Periksa Hasilnya/ }).click();
  await expect(page.getByText(/Suara sangat pelan/))
    .toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: /Naikkan Volume & Buat Ulang/ })
    .click();
  // The repaired file is measured right away: an honest before/after
  // comparison and the fresh review appear without another click.
  await expect(page.getByText(/Sebelum → sesudah/))
    .toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(/Suara: sangat pelan \(-?\d+ dB\) → wajar \(-?\d+ dB\)/))
    .toBeVisible();
  await expect(page.getByText(/Level suara wajar/)).toBeVisible();
});

test('short video series: next video keeps settings, history re-downloads and re-reviews', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await page.getByLabel(/Judul video/).fill('Seri Hari Pertama');
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Halo, ini episode pertama seriku.\nBesok lanjut episode kedua.');
  await page.getByLabel(/Posisi teks caption/).selectOption('atas');
  await page.getByLabel(/Ukuran teks caption/).selectOption('besar');
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto-seri.png', mimeType: 'image/png', buffer: png,
  });
  await page.getByLabel(/Musik latar — dibuat/).selectOption('pop');
  const boxes = page.locator('input[type="checkbox"]');
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByRole('link', { name: /Unduh Video/ }))
    .toBeVisible({ timeout: 45_000 });
  // The render is recorded in the history on the same page.
  await expect(page.getByRole('heading', { name: /Hasil Render Terakhir/ }))
    .toBeVisible();
  await expect(page.getByText('Seri Hari Pertama').last()).toBeVisible();
  await expect(page.getByText(/tersimpan di browser perangkat ini/).first())
    .toBeVisible();
  // History survives a reload (stored in this browser), and the stored
  // file can be re-reviewed and re-downloaded without rendering again.
  await page.reload();
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await expect(page.getByText('Seri Hari Pertama').last())
    .toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: /Periksa Ulang/ }).first().click();
  await expect(page.getByText('Durasi', { exact: true }))
    .toBeVisible({ timeout: 30_000 });
  // Riwayat render bisa diputar inline dari blob tersimpan, tanpa
  // render ulang dan tanpa mengunduh dulu.
  await page.getByRole('button', { name: /Putar \/ Lihat/ }).first().click();
  const historyVideo = page.locator('#sv-hasil video');
  await expect(historyVideo).toBeVisible();
  await expect(historyVideo).toHaveJSProperty('controls', true);
  await page.getByRole('button', { name: /Tutup Pemutar/ }).click();
  await expect(historyVideo).toHaveCount(0);
  // Restore that render's settings: caption controls appear once a
  // script exists, so write one, change placement, then apply.
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Naskah baru untuk memakai pengaturan lama.');
  await page.getByLabel(/Posisi teks caption/).selectOption('bawah');
  await page.getByLabel(/Ukuran teks caption/).selectOption('kecil');
  await page.getByRole('button',
    { name: /Pakai Pengaturan Render Ini/ }).first().click();
  await expect(page.getByLabel(/Posisi teks caption/)).toHaveValue('atas');
  await expect(page.getByLabel(/Ukuran teks caption/)).toHaveValue('besar');
  await expect(page.getByLabel(/Musik latar — dibuat/)).toHaveValue('pop');
  await expect(page.getByText(/Pengaturan dari render/)).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Unduh Lagi/ }).first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('ace-video-pendek.mp4');
  // Make the next episode: render again quickly from a fresh script,
  // then use the series button and confirm only the script is cleared.
  await page.getByLabel(/Judul video/).fill('Seri Hari Kedua');
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Episode kedua dimulai sekarang.\nPengaturannya tetap sama seperti kemarin.');
  await page.getByLabel(/Posisi teks caption/).selectOption('atas');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto-seri.png', mimeType: 'image/png', buffer: png,
  });
  await page.getByLabel(/Musik latar — dibuat/).selectOption('pop');
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByRole('button',
    { name: /Buat Video Berikutnya dengan Pengaturan Sama/ }))
    .toBeVisible({ timeout: 45_000 });
  await page.getByRole('button',
    { name: /Buat Video Berikutnya dengan Pengaturan Sama/ }).click();
  await expect(page.getByPlaceholder(/Halo, ini video pertamaku/))
    .toHaveValue('');
  await expect(page.getByText(/Siap untuk video berikutnya/)).toBeVisible();
  await expect(page.getByText(/1 gambar dipilih/)).toBeVisible();
  await expect(page.getByLabel(/Judul video/))
    .toHaveValue('Seri Hari Kedua');
  await expect(page.getByLabel(/Musik latar — dibuat/)).toHaveValue('pop');
  // Caption placement is retained too, visible once a new script exists.
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Episode ketiga, naskah baru.');
  await expect(page.getByLabel(/Posisi teks caption/)).toHaveValue('atas');
  await expect(page.getByTestId('caption-preview'))
    .toHaveAttribute('data-position', 'atas');
  // Past renders are still in the history.
  await expect(page.getByText('Seri Hari Pertama').last()).toBeVisible();
});

test('short video series preset survives reload and episode number advances', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await page.getByLabel(/Judul video/).fill('Seri Tips Harian');
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Tips pertama hari ini sederhana.\nCoba praktikkan sekarang juga.');
  await page.getByLabel(/Posisi teks caption/).selectOption('atas');
  await page.getByLabel(/Ukuran teks caption/).selectOption('besar');
  await page.getByLabel(/Musik latar — dibuat/).selectOption('pop');
  await page.getByLabel(/Nomor episode otomatis/).selectOption('nyala');
  await page.getByLabel(/Nomor episode berikutnya/).fill('3');
  await expect(page.getByText(/Seri Tips Harian — Episode 3/).first()).toBeVisible();
  await page.getByLabel(/Nama preset/).fill('Seri Tips Harian');
  await page.getByRole('button', { name: /Simpan Preset/ }).click();
  await expect(page.getByText(/Preset “Seri Tips Harian” tersimpan/))
    .toBeVisible();
  // The preset lives in this browser: after a reload it can be picked
  // again and every saved setting comes back.
  await page.reload();
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await page.getByLabel(/Preset tersimpan/).selectOption('Seri Tips Harian');
  await expect(page.getByLabel(/Judul video/)).toHaveValue('Seri Tips Harian');
  await expect(page.getByLabel(/Musik latar — dibuat/)).toHaveValue('pop');
  await expect(page.getByLabel(/Nomor episode otomatis/)).toHaveValue('nyala');
  await expect(page.getByLabel(/Nomor episode berikutnya/)).toHaveValue('3');
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Tips episode ketiga untukmu.\nSimpan supaya tidak lupa.');
  await expect(page.getByLabel(/Posisi teks caption/)).toHaveValue('atas');
  await expect(page.getByLabel(/Ukuran teks caption/)).toHaveValue('besar');
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto-preset.png', mimeType: 'image/png', buffer: png,
  });
  const boxes = page.locator('input[type="checkbox"]');
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByRole('link', { name: /Unduh Video/ }))
    .toBeVisible({ timeout: 45_000 });
  // History carries the episode title, and the counter moved to 4.
  await expect(page.getByText('Seri Tips Harian — Episode 3').last())
    .toBeVisible();
  await expect(page.getByLabel(/Nomor episode berikutnya/)).toHaveValue('4');
  await expect(page.getByText(/Seri Tips Harian — Episode 4/).first()).toBeVisible();
});

test('series preset file downloads, imports back, and shows schedule reminder', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await page.getByLabel(/Judul video/).fill('Seri Pindah Perangkat');
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Episode untuk perangkat lain.\nPengaturannya ikut file preset.');
  await page.getByLabel(/Posisi teks caption/).selectOption('tengah');
  await page.getByLabel(/Ukuran teks caption/).selectOption('kecil');
  await page.getByLabel(/Musik latar — dibuat/).selectOption('lofi');
  await page.getByLabel(/Nama preset/).fill('Seri Pindah Perangkat');
  await page.getByLabel(/Pengingat jadwal seri/)
    .fill('tiap hari, besok pagi');
  await page.getByRole('button', { name: /Simpan Preset/ }).click();
  await expect(page.getByText(
    /Preset “Seri Pindah Perangkat” tersimpan/)).toBeVisible();
  // Download the preset as its own small file (no script inside).
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Unduh File Preset/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(
    'preset-seri-seri-pindah-perangkat.json');
  const presetPath = await download.path();
  expect(presetPath).toBeTruthy();
  // Delete the preset and change the settings, as on a new device.
  await page.getByRole('button', { name: /Hapus Preset/ }).click();
  await expect(page.getByText(/dihapus dari browser ini/)).toBeVisible();
  await page.getByLabel(/Posisi teks caption/).selectOption('bawah');
  await page.getByLabel(/Musik latar — dibuat/).selectOption('none');
  // A wrong file is explained in plain words and changes nothing.
  const presetInput = page.getByLabel(/Impor File Preset/);
  await presetInput.setInputFiles({
    name: 'salah.json', mimeType: 'application/json',
    buffer: Buffer.from('{"bukan":"preset"}'),
  });
  await expect(page.getByText(/tidak bisa dibaca sebagai preset seri/))
    .toBeVisible();
  await expect(page.getByLabel(/Posisi teks caption/)).toHaveValue('bawah');
  // Importing the real file restores settings and the reminder.
  await presetInput.setInputFiles(presetPath as string);
  await expect(page.getByText(/berhasil diimpor/)).toBeVisible();
  await expect(page.getByLabel(/Posisi teks caption/)).toHaveValue('tengah');
  await expect(page.getByLabel(/Ukuran teks caption/)).toHaveValue('kecil');
  await expect(page.getByLabel(/Musik latar — dibuat/)).toHaveValue('lofi');
  await expect(page.getByText(
    /Pengingat jadwal seri “Seri Pindah Perangkat”: tiap hari, besok pagi/))
    .toBeVisible();
  await expect(page.getByText(/bukan\s+notifikasi yang berbunyi/))
    .toBeVisible();
  // Importing again does not overwrite: the copy gets a marker.
  await presetInput.setInputFiles(presetPath as string);
  await expect(page.getByText(/Namanya diberi penanda/)).toBeVisible();
  await expect(page.getByLabel(/Preset tersimpan/))
    .toHaveValue('Seri Pindah Perangkat (impor)');
});

test('short video posting checklist copies title and captions', async ({ page }) => {
  await page.context().grantPermissions(
    ['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await page.getByLabel(/Judul video/).fill('Seri Siap Posting');
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Caption adegan pertama untuk videoku hari ini.\nCaption adegan kedua untuk videoku hari ini.');
  await page.getByLabel(/Pengingat jadwal seri/)
    .fill('tiap hari, besok pagi');
  await page.getByLabel(/Nomor episode otomatis/)
    .selectOption('nyala');
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto.png', mimeType: 'image/png', buffer: png,
  });
  const boxes = page.locator('input[type="checkbox"]');
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByText(/Siap Posting — Daftar Periksa/))
    .toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(
    /Judul final: “Seri Siap Posting — Episode 1”/)).toBeVisible();
  await expect(page.getByText(/Belum diperiksa/)).toBeVisible();
  await expect(page.locator('div.muted.small',
    { hasText: 'Adegan 2:' }).first())
    .toContainText('Caption adegan kedua untuk videoku hari ini.');
  await expect(page.getByText(/tiap hari, besok pagi/).first())
    .toBeVisible();
  await page.getByRole('button', { name: /Salin Caption \+ Judul/ })
    .first().click();
  await expect(page.getByText(/Judul \+ caption tersalin/)).toBeVisible();
  const copied = await page.evaluate(
    () => navigator.clipboard.readText());
  expect(copied).toContain('Seri Siap Posting — Episode 1');
  expect(copied).toContain('Caption adegan pertama untuk videoku hari ini.');
  expect(copied).toContain('Caption adegan kedua untuk videoku hari ini.');
  // After the review runs, the checklist stops saying "belum".
  await page.getByRole('button', { name: /Periksa Hasilnya/ }).click();
  await expect(page.getByText(/Sudah diperiksa —/))
    .toBeVisible({ timeout: 30_000 });
  // The posting text is saved with the render history: after a
  // reload the episode is still there, marked not posted yet, and
  // its title + captions can be copied again without re-rendering.
  await page.reload();
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await expect(page.getByText('Seri Siap Posting — Episode 1',
    { exact: true })).toBeVisible();
  await expect(page.getByText(/⏳ Belum diposting/)).toBeVisible();
  await expect(page.getByText(
    /Penanda itu catatanmu sendiri/)).toBeVisible();
  await page.getByRole('button', { name: /Salin Caption \+ Judul/ })
    .click();
  await expect(page.getByText(
    /tersalin dari riwayat/)).toBeVisible();
  const copiedFromHistory = await page.evaluate(
    () => navigator.clipboard.readText());
  expect(copiedFromHistory).toContain('Seri Siap Posting — Episode 1');
  expect(copiedFromHistory)
    .toContain('Caption adegan kedua untuk videoku hari ini.');
  // Marking it posted is the user's own note and survives a reload;
  // it can also be undone.
  await page.getByRole('button', { name: /Tandai Sudah Diposting/ })
    .click();
  await expect(page.getByText(/✅ Sudah diposting \(kamu tandai/))
    .toBeVisible();
  await page.reload();
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await expect(page.getByText(/✅ Sudah diposting \(kamu tandai/))
    .toBeVisible();
  await page.getByRole('button', { name: /Batalkan Tanda Posting/ })
    .click();
  await expect(page.getByText(/⏳ Belum diposting/)).toBeVisible();
});

test('series summary counts posted and unposted episodes', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  // Empty state first: no invented numbers, a next step instead.
  await expect(page.getByText(/Ringkasan Seri — posisi serimu/))
    .toBeVisible();
  await expect(page.getByText(/Belum ada render di riwayat browser ini/))
    .toBeVisible();
  await page.getByLabel(/Judul video/).fill('Seri Ringkasan');
  await page.getByLabel(/Pengingat jadwal seri/)
    .fill('tiap hari, besok pagi');
  await page.getByLabel(/Nomor episode otomatis/)
    .selectOption('nyala');
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Episode pertama seri ringkasan.\nIsinya sederhana saja.');
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto.png', mimeType: 'image/png', buffer: png,
  });
  const boxes = page.locator('input[type="checkbox"]');
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByText(
    /Judul final: “Seri Ringkasan — Episode 1”/))
    .toBeVisible({ timeout: 45_000 });
  // Second episode with the same settings.
  await page.getByRole('button',
    { name: /Buat Video Berikutnya dengan Pengaturan Sama/ }).click();
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Episode kedua seri ringkasan.\nMasih sederhana saja.');
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByText(
    /Judul final: “Seri Ringkasan — Episode 2”/))
    .toBeVisible({ timeout: 45_000 });
  // Summary counts from the real history: nothing posted yet, and
  // the next episode number has advanced past both renders.
  await expect(page.getByText(/0 episode sudah diposting/)).toBeVisible();
  await expect(page.getByText(/2 belum diposting/)).toBeVisible();
  await expect(page.getByText(/Episode berikutnya: Episode 3/))
    .toBeVisible();
  await expect(page.getByText(/hanya sejauh data itu/)).toBeVisible();
  // Marking one episode posted moves exactly one count.
  await page.getByRole('button', { name: /Tandai Sudah Diposting/ })
    .first().click();
  await expect(page.getByText(/1 episode sudah diposting/)).toBeVisible();
  await expect(page.getByText(/1 belum diposting/)).toBeVisible();
});

test('history filters per series and summary downloads as text', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  const boxes = page.locator('input[type="checkbox"]');
  // Episode of series A, with its preset active at render time.
  await page.getByLabel(/Judul video/).fill('Seri Alfa');
  await page.getByLabel(/Nama preset/).fill('Seri Alfa');
  await page.getByRole('button', { name: /Simpan Preset/ }).click();
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Episode seri alfa.\nIsinya sederhana saja.');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto.png', mimeType: 'image/png', buffer: png,
  });
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByText(/Judul final: “Seri Alfa”/))
    .toBeVisible({ timeout: 45_000 });
  // Episode of series B.
  await page.getByLabel(/Judul video/).fill('Seri Beta');
  await page.getByLabel(/Nama preset/).fill('Seri Beta');
  await page.getByRole('button', { name: /Simpan Preset/ }).click();
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Episode seri beta.\nIsinya juga sederhana.');
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByText(/Judul final: “Seri Beta”/))
    .toBeVisible({ timeout: 45_000 });
  // Filter to series A: only its render stays in the history list,
  // and the summary counts only that series.
  const historyPanel = page.locator('.panel',
    { hasText: 'Hasil Render Terakhir' });
  await page.getByLabel(/Saring riwayat per seri/)
    .selectOption('Seri Alfa');
  await expect(historyPanel.locator('strong', { hasText: 'Seri Alfa' }))
    .toBeVisible();
  await expect(historyPanel.locator('strong', { hasText: 'Seri Beta' }))
    .toHaveCount(0);
  await expect(page.getByText(/Menampilkan 1 dari 2 render/))
    .toBeVisible();
  await expect(page.getByText(/Seri “Seri Alfa”: /)).toBeVisible();
  await expect(page.getByText(/1 belum diposting/)).toBeVisible();
  // The downloaded text summary carries the same real data and its
  // stated limit.
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Unduh Ringkasan Seri/ }).click();
  const download = await downloadPromise;
  const path = await download.path();
  const text = await readFile(path as string, 'utf8');
  expect(text).toContain('Ringkasan Seri — Seri Alfa');
  expect(text).toContain('Belum diposting: 1 episode');
  expect(text).toContain('- Seri Alfa — belum diposting');
  expect(text).not.toContain('Seri Beta');
  expect(text).toContain('hanya sejauh');
});

test('series summary imports back after history is cleared', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  const boxes = page.locator('input[type="checkbox"]');
  await page.getByLabel(/Judul video/).fill('Seri Impor');
  await page.getByLabel(/Nama preset/).fill('Seri Impor');
  await page.getByRole('button', { name: /Simpan Preset/ }).click();
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Episode seri impor.\nIsinya sederhana saja.');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto.png', mimeType: 'image/png', buffer: png,
  });
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByText(/Judul final: “Seri Impor”/))
    .toBeVisible({ timeout: 45_000 });
  await page.getByRole('button', { name: /Tandai Sudah Diposting/ })
    .click();
  await expect(page.getByText(/✅ Sudah diposting \(kamu tandai/))
    .toBeVisible();
  // Download the summary, then wipe the history like cleared
  // browser data would.
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Unduh Ringkasan Seri/ }).click();
  const download = await downloadPromise;
  const summaryPath = await download.path();
  const summaryText = await readFile(summaryPath as string, 'utf8');
  expect(summaryText).toContain('ACE-RINGKASAN-SERI/1');
  await page.evaluate(() => new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase('ace-video-pendek');
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  }));
  await page.reload();
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await expect(page.getByText(/Belum ada hasil render/)).toBeVisible();
  // A wrong file is refused and changes nothing.
  const importInput = page.locator('input[accept="text/plain,.txt"]');
  await importInput.setInputFiles({
    name: 'bukan-ringkasan.txt', mimeType: 'text/plain',
    buffer: Buffer.from('ini bukan file ringkasan seri'),
  });
  await expect(page.getByText(/bukan ringkasan seri yang terbaca/))
    .toBeVisible();
  await expect(page.getByText(/Belum ada hasil render/)).toBeVisible();
  // The real summary restores the record and its posted marker,
  // honestly without the video file.
  await importInput.setInputFiles({
    name: 'ringkasan-seri.txt', mimeType: 'text/plain',
    buffer: Buffer.from(summaryText),
  });
  await expect(page.getByText(/1 catatan episode dipulihkan/))
    .toBeVisible();
  const historyPanel = page.locator('.panel',
    { hasText: 'Hasil Render Terakhir' });
  await expect(historyPanel.locator('strong', { hasText: 'Seri Impor' }))
    .toBeVisible();
  await expect(page.getByText(/catatan hasil impor ringkasan/))
    .toBeVisible();
  await expect(page.getByText(/✅ Sudah diposting \(kamu tandai/))
    .toBeVisible();
  await expect(page.getByText(/1 episode sudah diposting/)).toBeVisible();
  // Importing the same file again does not duplicate the episode.
  await importInput.setInputFiles({
    name: 'ringkasan-seri.txt', mimeType: 'text/plain',
    buffer: Buffer.from(summaryText),
  });
  await expect(page.getByText(/dilewati supaya tidak dobel/))
    .toBeVisible();
  await expect(historyPanel.locator('strong', { hasText: 'Seri Impor' }))
    .toHaveCount(1);
  // The plain v5.20.0 format (no structured block) imports too.
  const legacy = [
    'Ringkasan Seri — Seri Lama',
    'Dibuat: 18/12/2026, 20.15.30',
    '',
    'Sudah diposting: 0 episode',
    'Belum diposting: 1 episode',
    'Total render tercatat: 1',
    '',
    'Daftar episode (terbaru dulu):',
    '- Seri Lama — Episode 1 — belum diposting · dibuat 18/12/2026, 20.10.05',
    '',
    'Catatan: ringkasan ini hanya sejauh data itu.',
    '',
  ].join('\n');
  await importInput.setInputFiles({
    name: 'ringkasan-seri.txt', mimeType: 'text/plain',
    buffer: Buffer.from(legacy),
  });
  await expect(page.getByText(/Ringkasan seri “Seri Lama” diimpor/))
    .toBeVisible();
  await expect(historyPanel.locator('strong',
    { hasText: 'Seri Lama — Episode 1' })).toBeVisible();
});

test('one-file series backup restores preset, recipe, and episode records', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  const boxes = page.locator('input[type="checkbox"]');
  await page.getByLabel(/Judul video/).fill('Seri Cadangan');
  await page.getByLabel(/Nama preset/).fill('Seri Cadangan');
  await page.getByRole('button', { name: /Simpan Preset/ }).click();
  await page.getByPlaceholder(/Halo, ini video pertamaku/).fill(
    'Episode seri cadangan.\nIsinya sederhana saja.');
  await page.locator('input[accept="image/*"]').first().setInputFiles({
    name: 'foto.png', mimeType: 'image/png', buffer: png,
  });
  for (let i = 0; i < 3; i += 1) await boxes.nth(i).check();
  await page.getByRole('button', { name: /Buat Videonya/ }).click();
  await expect(page.getByText(/Judul final: “Seri Cadangan”/))
    .toBeVisible({ timeout: 45_000 });
  await page.getByRole('button', { name: /Tandai Sudah Diposting/ })
    .click();
  await expect(page.getByText(/✅ Sudah diposting \(kamu tandai/))
    .toBeVisible();
  // One download carries preset + recipe + episode record, and the
  // file itself states that media files are not inside.
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Unduh Cadangan Seri/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename())
    .toBe('cadangan-seri-video-pendek.json');
  const backupPath = await download.path();
  const backupText = await readFile(backupPath as string, 'utf8');
  const backup = JSON.parse(backupText) as {
    kind: string; catatan: string;
    presets: { name: string }[];
    resep: { script: string };
    episode: { judul: string; sudahDiposting: boolean }[];
  };
  expect(backup.kind).toBe('ace-cadangan-seri');
  expect(backup.catatan).toContain('TIDAK ikut cadangan');
  expect(backup.presets.map((p) => p.name)).toContain('Seri Cadangan');
  expect(backup.resep.script).toContain('Episode seri cadangan.');
  expect(backup.episode).toHaveLength(1);
  expect(backup.episode[0].sudahDiposting).toBe(true);
  // Wipe presets and history like a fresh browser would look.
  await page.evaluate(() => new Promise<void>((resolve) => {
    localStorage.clear();
    const req = indexedDB.deleteDatabase('ace-video-pendek');
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  }));
  await page.reload();
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  await expect(page.getByText(/Belum ada hasil render/)).toBeVisible();
  await expect(page.getByLabel(/Preset tersimpan/)
    .locator('option', { hasText: 'Seri Cadangan' })).toHaveCount(0);
  // A wrong file is refused and changes nothing.
  const backupInput = page.getByLabel(/Impor Cadangan Seri/);
  await backupInput.setInputFiles({
    name: 'bukan-cadangan.json', mimeType: 'application/json',
    buffer: Buffer.from('{"bukan":"cadangan"}'),
  });
  await expect(page.getByText(/bukan cadangan seri yang terbaca/))
    .toBeVisible();
  await expect(page.getByText(/Belum ada hasil render/)).toBeVisible();
  // The real backup restores preset, recipe, record, posted marker.
  await backupInput.setInputFiles({
    name: 'cadangan-seri-video-pendek.json',
    mimeType: 'application/json',
    buffer: Buffer.from(backupText),
  });
  await expect(page.getByText(/Cadangan seri diimpor: 1 preset/))
    .toBeVisible();
  await expect(page.getByText(/resep dari cadangan diterapkan/))
    .toBeVisible();
  await expect(page.getByText(/1 catatan episode dipulihkan/))
    .toBeVisible();
  await expect(page.getByLabel(/Preset tersimpan/)
    .locator('option', { hasText: 'Seri Cadangan' })).toHaveCount(1);
  await expect(page.getByPlaceholder(/Halo, ini video pertamaku/))
    .toHaveValue(/Episode seri cadangan\./);
  const historyPanel = page.locator('.panel',
    { hasText: 'Hasil Render Terakhir' });
  await expect(historyPanel.locator('strong',
    { hasText: 'Seri Cadangan' })).toBeVisible();
  await expect(page.getByText(/✅ Sudah diposting \(kamu tandai/))
    .toBeVisible();
  await expect(page.getByText(/1 episode sudah diposting/)).toBeVisible();
  // Importing again: preset kept side by side with a marker, the
  // episode is skipped instead of duplicated.
  await backupInput.setInputFiles({
    name: 'cadangan-seri-video-pendek.json',
    mimeType: 'application/json',
    buffer: Buffer.from(backupText),
  });
  await expect(page.getByText(/diberi penanda “\(impor\)”/))
    .toBeVisible();
  await expect(page.getByText(
    /episode yang sudah ada di riwayat dilewati/)).toBeVisible();
  await expect(historyPanel.locator('strong',
    { hasText: 'Seri Cadangan' })).toHaveCount(1);
});

test('backup reminder appears only when series data is not backed up', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  // No series data yet: the reminder stays quiet.
  await expect(page.getByText(/Pengingat cadangan/)).toHaveCount(0);
  // Saving a preset creates data that has never been backed up.
  await page.getByLabel(/Nama preset/).fill('Seri Pengingat');
  await page.getByRole('button', { name: /Simpan Preset/ }).click();
  await expect(page.getByText(/Pengingat cadangan/)).toBeVisible();
  await expect(page.getByText(/belum pernah dicadangkan/)).toBeVisible();
  await expect(page.getByText(/1 preset, 0 catatan episode/))
    .toBeVisible();
  await expect(page.getByText(/bukan notifikasi di luar aplikasi/))
    .toBeVisible();
  // Downloading from the reminder itself clears it.
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Unduh Cadangan Sekarang/ })
    .click();
  await downloadPromise;
  await expect(page.getByText(/Pengingat cadangan/)).toHaveCount(0);
  await expect(page.getByText(/masih sama dengan data seri sekarang/))
    .toBeVisible();
  // New data after the backup brings the reminder back.
  await page.getByLabel(/Nama preset/).fill('Seri Kedua');
  await page.getByRole('button', { name: /Simpan Preset/ }).click();
  await expect(page.getByText(/berubah sejak cadangan terakhir/))
    .toBeVisible();
  await expect(page.getByText(/2 preset, 0 catatan episode/))
    .toBeVisible();
  // The reminder speaks English in English mode.
  await page.evaluate(() => localStorage.setItem('ace-lang', 'en'));
  await page.reload();
  await openNavMore(page);
  await clickNav(page, /Make a short video/);
  await expect(page.getByText(/Backup reminder/)).toBeVisible();
  await expect(page.getByText(/Download Backup Now/)).toBeVisible();
});

test('audit: tool page fits a 360px phone without sideways scroll', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('summarizer');
  await page.getByText('Summarizer').first().click();
  await expect(page.getByRole('button', { name: /Buat Hasilnya/ }).first()).toBeVisible();
  await page.setViewportSize({ width: 360, height: 740 });
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(360);
});

test('audit: empty brief shows an in-app plain message on both buttons', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('hashtag');
  await page.getByText('Hashtag Generator').first().click();
  await page.getByRole('button', { name: /Buat \+ Simpan ke Proyek/ }).click();
  await expect(page.getByText('Isi dulu kolom brief')).toBeVisible();
});

test('audit: media tool directs to Media Lab instead of inventing results', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('Automatic Video Clipper');
  await page.getByText('Automatic Video Clipper').first().click();
  await page.locator('textarea').first()
    .fill('Saya punya file podcast.mp4 durasi 45 menit tentang kuliner.');
  await page.getByRole('button', { name: /Buat Hasilnya/ }).first().click();
  await expect(page.getByText('Olah file-mu di Media Lab')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Brief-mu tersimpan di Riwayat')).toBeVisible();
});

test('search understands casual words, abbreviations, and light typos', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  const search = page.getByPlaceholder(/Cari hasil atau tool/);
  await search.fill('bikin vidio pendek');
  await expect(page.getByText('Long Video to Short Video').first())
    .toBeVisible();
  await search.fill('hilangin background');
  await expect(page.getByText('Image Background Remover').first())
    .toBeVisible();
  await search.fill('caption ig');
  await expect(page.getByText('AI Caption Generator').first())
    .toBeVisible();
  await search.fill('hasteg');
  await expect(page.getByText('AI Hashtag Generator').first())
    .toBeVisible();
  // Media Lab operation search speaks the same casual language.
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  await page.getByPlaceholder(/Ketik kata kunci/).fill('bikin vidio tegak');
  await expect(page.locator('option', { hasText: /vertikal 9:16/ }))
    .toHaveCount(1);
});

test('brief check reads casual writing and suggests what is missing', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('caption ig');
  await page.getByText('AI Caption Generator').first().click();
  await page.locator('textarea').first()
    .fill('bikinin caption buat jualan kopi dong, yg lucu2 aja');
  await page.getByRole('button', { name: /Bantu periksa tulisanku/ })
    .click();
  await expect(page.getByText(/Pemahaman dari tulisanmu/)).toBeVisible();
  await expect(page.getByText(/aturan tetap, bukan AI/)).toBeVisible();
  await expect(page.getByText(/Gaya\/bahasa — sudah kamu sebutkan/))
    .toBeVisible();
  await expect(page.getByText(/[Mm]au diposting di mana/)).toBeVisible();
  await expect(page.getByText(/tulisanmu tidak diubah/)).toBeVisible();
});

test('home suggests tools from a free-form need sentence', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  await box.fill('aku mau jualan di tiktok');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.getByText('Affiliate Caption Generator').first()).toBeVisible();
  await expect(page.getByText(/Caption jualan yang siap posting/)).toBeVisible();
  await expect(page.getByText(/aturan tetap.*bukan AI/)).toBeVisible();
  // Santai + typo tetap terbaca, saran bisa diklik menuju tool-nya.
  await box.fill('vidio panjangku mau dipotong jadi klip');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await page.getByText('Long Video to Short Video').first().click();
  await expect(page.getByRole('button', { name: /Buat Hasilnya/ }).first())
    .toBeVisible();
});

test('home need finder helps instead of dead-ending', async ({ page }) => {
  await page.goto('/');
  await page.getByPlaceholder(/aku mau jualan di tiktok/).fill('asdf qwer zxcv');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.getByText(/Belum terbaca maksudnya/)).toBeVisible();
  // Contoh kalimat bisa diklik dan langsung memberi saran.
  await page.getByRole('button', { name: /pengen bikin lagu buat ultah pacar/ }).click();
  await expect(page.getByText('Lyrics Generator').first()).toBeVisible();
});

test('home need finder works in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await page.getByPlaceholder(/I want to sell on TikTok/)
    .fill('cut my long video into clips');
  await page.getByRole('button', { name: /Send message/ }).click();
  await expect(page.getByText('Long Video to Short Video').first()).toBeVisible();
  await expect(page.getByText(/fixed rules.*not AI/)).toBeVisible();
});

test('home need finder splits two needs into labeled groups', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  await box.fill('mau jualan di tiktok sekalian bikin lagu ultah');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*mau jualan di tiktok/))
    .toBeVisible();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*bikin lagu ultah/))
    .toBeVisible();
  await expect(page.getByText('Affiliate Caption Generator').first())
    .toBeVisible();
  await expect(page.getByText('Lyrics Generator').first()).toBeVisible();
});

test('media lab suggests operations from a free-form sentence', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  const box = page.getByPlaceholder(/vidio ku kegedean/);
  await box.fill('vidio ku kegedean mau dikecilin');
  await page.getByRole('button', { name: /Carikan operasinya/ }).click();
  await expect(page.getByText(/ukuran file-nya jauh lebih kecil/))
    .toBeVisible();
  await expect(page.getByText(/Klik saran untuk langsung memilih/)).toBeVisible();
  // Klik saran langsung memilih operasinya di daftar bawah.
  await page.getByRole('button', { name: /Kompres video/ }).first().click();
  await expect(page.locator('select:has(option[value="compress-video"])'))
    .toHaveValue('compress-video');
  // Kalimat santai lain: rekaman berisik -> kurangi noise.
  await box.fill('suara rekamanku berisik banget');
  await page.getByRole('button', { name: /Carikan operasinya/ }).click();
  await page.getByRole('button', { name: /Kurangi noise audio/ }).first().click();
  await expect(page.locator('select:has(option[value="compress-video"])'))
    .toHaveValue('denoise-audio-mp3');
  // Belum terbaca: diberi contoh, bukan jalan buntu.
  await box.fill('asdf qwer zxcv');
  await page.getByRole('button', { name: /Carikan operasinya/ }).click();
  await expect(page.getByText(/Belum terbaca maksudnya/)).toBeVisible();
});

test('media lab operation finder works in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await openNavMore(page);
  await page.getByRole('button', { name: /Process files & media/ }).first().click();
  await page.getByPlaceholder(/my video is too big/)
    .fill('my video is too big, shrink it');
  await page.getByRole('button', { name: /Find the operation/ }).click();
  await expect(page.getByText(/file gets much smaller/)).toBeVisible();
  await expect(page.getByText(/Tap a suggestion to select/)).toBeVisible();
});

test('home need finder splits two needs without a connecting word', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  // Tanpa kata penghubung: dua kelompok berlabel potongan pengguna.
  await box.fill('jualan tiktok lagu ultah');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*jualan tiktok/)).toBeVisible();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*lagu ultah/)).toBeVisible();
  await expect(page.getByText('Affiliate Caption Generator').first()).toBeVisible();
  await expect(page.getByText('Lyrics Generator').first()).toBeVisible();
  // Kata kerja pembuat yang diulang juga memisah dua kebutuhan.
  await box.fill('bikin caption jualan bikin lagu ultah');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*bikin caption jualan/))
    .toBeVisible();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*bikin lagu ultah/))
    .toBeVisible();
  // Kasus negatif: "buat ultah pacar" adalah tujuan satu kebutuhan,
  // tidak boleh salah pecah jadi dua kelompok.
  await box.fill('jualan di tiktok buat ultah pacar');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.getByText('Affiliate Caption Generator').first()).toBeVisible();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
  // Satu kebutuhan caption jualan juga tidak dipecah.
  await box.fill('bikin caption jualan di tiktok');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
});

test('home need finder splits two needs without a connector in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await page.getByPlaceholder(/I want to sell on TikTok/)
    .fill('sell on tiktok birthday song');
  await page.getByRole('button', { name: /Send message/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:.*sell on tiktok/)).toBeVisible();
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:.*birthday song/)).toBeVisible();
  await expect(page.getByText('Affiliate Caption Generator').first()).toBeVisible();
  await expect(page.getByText('Lyrics Generator').first()).toBeVisible();
});

test('media lab sentence finder opens dedicated panels', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  const box = page.getByPlaceholder(/vidio ku kegedean/);
  // Transkripsi: klik saran membuka + memfokuskan panel transkripsi.
  await box.fill('rekaman rapatku mau jadi tulisan');
  await page.getByRole('button', { name: /Carikan operasinya/ }).click();
  await page.getByRole('button', { name: /Transkripsi & Subtitle Lokal/ })
    .first().click();
  await expect(page.locator('#media-panel-transcription')).toBeFocused();
  await expect(page.locator('#media-panel-transcription'))
    .toContainText('Transkripsi & Subtitle Lokal');
  // Hapus latar: klik saran membuka panel hapus latar.
  await box.fill('foto produkku latarnya mau dihilangin');
  await page.getByRole('button', { name: /Carikan operasinya/ }).click();
  await page.getByRole('button', { name: /Hapus Latar Gambar Lokal/ })
    .first().click();
  await expect(page.locator('#media-panel-remove-background')).toBeFocused();
  await expect(page.locator('#media-panel-remove-background'))
    .toContainText('PNG transparan');
  // Watermark: klik saran memfokuskan kolom teks watermark.
  await box.fill('kasih tanda air di videoku');
  await page.getByRole('button', { name: /Carikan operasinya/ }).click();
  await page.getByRole('button', { name: /Watermark teks/ }).first().click();
  await expect(page.locator('#media-watermark-text')).toBeFocused();
  await page.locator('#media-watermark-text').fill('@tokoku');
  await expect(page.locator('#media-watermark-text')).toHaveValue('@tokoku');
});

test('media lab panel finder works in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Process files & media/);
  const box = page.getByPlaceholder(/my video is too big/);
  await box.fill('remove the background from my product photo');
  await page.getByRole('button', { name: /Find the operation/ }).click();
  await page.getByRole('button', { name: /Local Image Background Removal/ })
    .first().click();
  await expect(page.locator('#media-panel-remove-background')).toBeFocused();
  await box.fill('add a watermark to my video');
  await page.getByRole('button', { name: /Find the operation/ }).click();
  await page.getByRole('button', { name: /Text watermark/ }).first().click();
  await expect(page.locator('#media-watermark-text')).toBeFocused();
});

test('local tools understand casual key and color words', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  const search = page.getByPlaceholder(/Cari hasil atau tool/);
  await search.fill('akor gitar');
  await page.getByText('Chord Progression Assistant').first().click();
  await page.locator('textarea').first().fill('akor gitar la minor yg galau');
  await page.getByRole('button', { name: /Buat Hasilnya/ }).first().click();
  await expect(page.locator('body')).toContainText('kunci A minor', { timeout: 15_000 });
  await expect(page.locator('body')).toContainText('Saya pahami maksudmu');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  await search.fill('warna pastel');
  await page.getByText('Color Palette Generator').first().click();
  await page.locator('textarea').first().fill('warna biru pastel buat logo toko');
  await page.getByRole('button', { name: /Buat Hasilnya/ }).first().click();
  await expect(page.locator('body')).toContainText('Saya pahami maksudmu: biru, pastel/lembut', { timeout: 15_000 });
});

test('search understands more everyday words', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Semua Tools/ }).click();
  const search = page.getByPlaceholder(/Cari hasil atau tool/);
  await search.fill('rangkumin artikel');
  await expect(page.getByText('AI Summarizer').first()).toBeVisible();
  await search.fill('lagu ultah');
  await expect(page.getByText('AI Songwriter').first()).toBeVisible();
  await search.fill('jualan olshop');
  await expect(page.getByText('Product Description Generator').first()).toBeVisible();
  await search.fill('terjemahin');
  await expect(page.getByText('AI Translator').first()).toBeVisible();
});

test('english mode covers the main pages without Indonesian leftovers', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  const idWords = /\b(yang|dan|untuk|dengan|tidak|bisa|kamu|anda|dari|pada|akan|sudah|belum|juga|agar|karena|bila|jika|saat|setelah|sebelum|dalam|hanya|saja|masih|setiap|semua|ada|jadi|buat|gunakan|pilih|isi|klik|hasil|perangkat|langsung|kembali|simpan|hapus|unduh|unggah|buka|lihat|coba|lagi|langkah|cara|nama|judul|contoh|seperti|tentang|tanpa|perlu|harus|mau|cari|gagal|berhasil|selesai|tambah|ubah|salin|periksa|tampil|kosong|besar|kecil|baru|lama|baik|cepat|aman|mudah|penting|wajib|tersedia|terpasang|menyala|jalan|kirim|terima|posisi|ukuran|durasi|jeda|hening|suara|gambar|musik|teks|kata|kolom|pastikan|dulu|sedang|naskah|jadwal|berikutnya|terakhir|halaman|tombol|pengaturan|riwayat|proyek|panduan|beranda|gratis|sendiri)\b/i;
  const checkPage = async (label: string) => {
    const text = (await page.locator('body').innerText())
      .replace(/Bahasa Indonesia/g, '');
    const placeholders = await page.evaluate(() =>
      Array.from(document.querySelectorAll('input, textarea'))
        .map((el) => (el as HTMLInputElement).placeholder || '')
        .join(' '));
    const hit = `${text} ${placeholders}`.match(idWords);
    expect(hit, `${label}: Indonesian leftover "${hit?.[0]}"`).toBeNull();
  };
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /What do you want/ })).toBeVisible();
  await expect(page.getByText('Quick Local Utilities')).toBeVisible();
  await checkPage('home');

  await page.getByRole('button', { name: /All Tools/ }).click();
  await expect(page.getByText('Showing 97 of 97 tools')).toBeVisible();
  await expect(page.getByText(
    'Generate content ideas from niche, audience, and goals.')).toBeVisible();
  await checkPage('all tools');

  await openNavMore(page);
  await clickNav(page, /Content & captions/);
  await expect(page.getByText(
    'Ideas, scripts, hooks, and content calendars')).toBeVisible();
  await checkPage('studio');

  await page.getByRole('button', { name: /All Tools/ }).click();
  await page.getByPlaceholder(/Search outcomes or tools/).fill('hashtag');
  await page.getByText('Hashtag Generator').first().click();
  await expect(page.getByText('What you get:')).toBeVisible();
  await expect(page.getByText('Brief / topic / main material')).toBeVisible();
  await expect(page.getByRole('button', { name: /Create \+ Save to Projects/ }))
    .toBeVisible();
  await page.getByRole('button', { name: /Create Result/ }).first().click();
  await expect(page.getByText(
    'Fill in the brief / topic / main material field first.')).toBeVisible();
  await checkPage('tool page');

  await openNavMore(page);
  await clickNav(page, /Process files & media/);
  await expect(page.getByText('What should happen to this file?')).toBeVisible();
  await expect(page.getByText('Check the Result Before Posting')).toBeVisible();
  await expect(page.getByText('Many-File Queue')).toBeVisible();
  await checkPage('media lab');

  await openNavMore(page);
  await clickNav(page, /Make a short video/);
  await expect(page.getByText('Make Video from Your Script & Images'))
    .toBeVisible();
  await expect(page.getByText('Step 1 — Script')).toBeVisible();
  await expect(page.getByText('Series Summary — your series position at a glance')).toBeVisible();
  await checkPage('short video');

  await clickNav(page, /Auto Workflow/);
  await expect(page.getByText('ready-made flow examples').first()).toBeVisible();
  await expect(page.getByText('Viral Content Package')).toBeVisible();
  await checkPage('workflow');

  await page.getByRole('button', { name: /Tool Instructions/ }).click();
  await expect(page.getByText('Export All Skills')).toBeVisible();
  // Tunggu daftar skill termuat penuh sebelum memeriksa sisa teks
  // Indonesia (deskripsi skill ikut diperiksa, bukan balapan muat).
  await expect(page.getByText(/97 declarative skills/)).toBeVisible();
  await expect(page.getByText('Rate your caption, script'))
    .toBeVisible();
  await checkPage('tool instructions');

  await page.getByRole('button', { name: /My Projects/ }).click();
  await expect(page.getByText('Start a new project from an example:'))
    .toBeVisible();
  await checkPage('projects');

  // Stored results from other tests are user content, not interface
  // text; serve an empty history to this page instead of deleting
  // shared data other tests may still need.
  await page.route('**/api/executions**', (route) =>
    route.fulfill({ json: { executions: [] } }),
  );
  await page.locator('nav').getByRole('button', { name: /History/ }).click();
  await expect(page.getByText('Skill execution history on this device.'))
    .toBeVisible();
  await checkPage('history');

  await page.getByRole('button', { name: /AI Models/ }).click();
  await expect(page.getByText('Choose a model size')).toBeVisible();
  await checkPage('models');

  await page.getByRole('button', { name: /Settings/ }).click();
  await expect(page.getByText('Web mode — app engine address')).toBeVisible();
  await expect(page.getByText('Project principles')).toBeVisible();
  await checkPage('settings');

  await page.getByRole('button', { name: /Guide/ }).click();
  await expect(page.getByText('If something does not work')).toBeVisible();
  await checkPage('guide');
});

test('home need finder splits three needs with guards', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  // Tiga kebutuhan tanpa kata penghubung, ketiganya kuat.
  await box.fill('jualan tiktok lagu ultah caption ig');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*jualan tiktok/)).toBeVisible();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*lagu ultah/)).toBeVisible();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*caption ig/)).toBeVisible();
  await expect(page.getByText('Affiliate Caption Generator').first()).toBeVisible();
  await expect(page.getByText('Lyrics Generator').first()).toBeVisible();
  // Campuran: satu kata penghubung + dua kebutuhan tanpa penghubung.
  await box.fill('jualan tiktok sekalian lagu ultah caption ig');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(3);
  // Pengaman anti salah-pecah: tujuan "buat ultah pacar" bukan
  // kebutuhan kedua/ketiga.
  await box.fill('jualan di tiktok buat ultah pacar');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
});

test('home need finder splits three needs in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await page.getByPlaceholder(/I want to sell on TikTok/)
    .fill('sell on tiktok birthday song make a logo');
  await page.getByRole('button', { name: /Send message/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:.*sell on tiktok/)).toBeVisible();
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:.*birthday song/)).toBeVisible();
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:.*make a logo/)).toBeVisible();
});

test('media lab sentence finder opens more dedicated panels', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  const box = page.getByPlaceholder(/vidio ku kegedean/);
  const find = async (sentence: string, chip: RegExp, target: string) => {
    await box.fill(sentence);
    await page.getByRole('button', { name: /Carikan operasinya/ }).click();
    await page.getByRole('button', { name: chip }).first().click();
    await expect(page.locator(target)).toBeFocused();
  };
  await find('pdf ku mau diringkas', /PDF Assistant Lokal/, '#media-panel-pdf');
  await find('screenshot ini tulisannya mau diambil jadi teks',
    /OCR Gambar Lokal/, '#media-panel-ocr');
  await find('bikin meme dari foto ini', /Teks Meme/, '#media-panel-merge-video');
  await find('foto-foto jadi slideshow dong', /Slideshow dari beberapa gambar/,
    '#media-panel-slideshow');
  await find('gabungin dua vidio jadi satu', /Gabung dengan video kedua/,
    '#media-panel-merge-video');
  await find('potong vidio dari detik 5 sampai 20', /Potong segmen/,
    '#media-panel-trim-segment');
  await find('cariin klip terbaik dari vidio panjangku', /Auto-Clipper/,
    '#media-panel-auto-clipper');
  await find('buatin musik bebas lisensi buat vidio', /Generator Musik Lokal/,
    '#media-panel-music-generator');
});

test('media lab more panels finder works in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Process files & media/);
  const box = page.getByPlaceholder(/my video is too big/);
  await box.fill('summarize my pdf please');
  await page.getByRole('button', { name: /Find the operation/ }).click();
  await page.getByRole('button', { name: /Local PDF Assistant/ }).first().click();
  await expect(page.locator('#media-panel-pdf')).toBeFocused();
  await box.fill('make a meme from this photo');
  await page.getByRole('button', { name: /Find the operation/ }).click();
  await page.getByRole('button', { name: /Meme Text/ }).first().click();
  await expect(page.locator('#media-panel-merge-video')).toBeFocused();
});

test('home need finder splits four needs with guards', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  // Empat kebutuhan tanpa kata penghubung, semuanya kuat.
  await box.fill('jualan tiktok lagu ultah caption ig logo toko');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(4);
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*logo toko/)).toBeVisible();
  // Campuran: satu penghubung + tiga kebutuhan tanpa penghubung.
  await box.fill('jualan tiktok sekalian lagu ultah caption ig logo toko');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(4);
  // Pengaman: kalimat satu kebutuhan tetap tidak dipecah.
  await box.fill('jualan di tiktok buat ultah pacar');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
});

test('home need finder splits four needs in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await page.getByPlaceholder(/I want to sell on TikTok/)
    .fill('sell on tiktok birthday song make a logo write an email');
  await page.getByRole('button', { name: /Send message/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:/)).toHaveCount(4);
});

test('media lab sentence finder opens remaining sections', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  const box = page.getByPlaceholder(/vidio ku kegedean/);
  const find = async (sentence: string, chip: RegExp, target: string) => {
    await box.fill(sentence);
    await page.getByRole('button', { name: /Carikan operasinya/ }).click();
    await page.getByRole('button', { name: chip }).first().click();
    await expect(page.locator(target)).toBeFocused();
  };
  await find('file banyak mau diproses sekaligus', /Antrean Banyak File/,
    '#media-panel-batch-queue');
  await find('cek vidio sebelum posting dong', /Periksa Hasil Sebelum Posting/,
    '#media-panel-review-result');
  await find('vidio kecil di pojok buat reaction', /PiP \(video kecil di pojok\)/,
    '#media-panel-merge-video');
  await find('podcast jadi vidio buat youtube', /Audiogram/,
    '#media-panel-merge-video');
  await find('siapa yang ngomong di rekaman ini', /Transkripsi \+ Label Pembicara/,
    '#media-panel-smart-crop');
  await find('subtitle telat setengah detik', /Geser Waktu Subtitle/,
    '#media-panel-shift-subtitle');
  await find('tambah musik latar buat vidio ini', /Musik latar untuk video/,
    '#media-panel-background-music');
});

test('media lab remaining sections finder works in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Process files & media/);
  const box = page.getByPlaceholder(/my video is too big/);
  const find = async (sentence: string, chip: RegExp, target: string) => {
    await box.fill(sentence);
    await page.getByRole('button', { name: /Find the operation/ }).click();
    await page.getByRole('button', { name: chip }).first().click();
    await expect(page.locator(target)).toBeFocused();
  };
  await find('process many files at once', /Batch Queue|Many Files/,
    '#media-panel-batch-queue');
  await find('who is speaking in this recording', /Speaker Labels/,
    '#media-panel-smart-crop');
  await find('subtitles out of sync', /Shift Subtitle/,
    '#media-panel-shift-subtitle');
});

test('short video sentence finder opens the right sections', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  const box = page.getByPlaceholder(/captionnya pengen di atas/);
  const find = async (sentence: string, chip: RegExp, target: string) => {
    await box.fill(sentence);
    await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
    await page.getByRole('button', { name: chip }).first().click();
    await expect(page.locator(target)).toBeFocused();
  };
  await find('mau bikin seri tiktok tiap hari', /Preset Seri/, '#sv-preset');
  await find('captionnya pengen di atas', /Buka Langkah 1/, '#sv-langkah1');
  await find('musik latar yg santai', /Langkah 2/, '#sv-langkah2');
  await find('cadangin data seriku', /Cadangan Seri/, '#sv-cadangan');
  await find('episode kemarin udah kuposting', /Hasil Render Terakhir/,
    '#sv-hasil');
});

test('short video sentence finder unreadable gives clickable examples',
  async ({ page }) => {
    await page.goto('/');
    await openNavMore(page);
    await clickNav(page, /Buat video pendek/);
    const box = page.getByPlaceholder(/captionnya pengen di atas/);
    await box.fill('asdf qwer zxcv');
    await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
    await expect(page.getByText(/Belum terbaca maksudnya/)).toBeVisible();
    await page.getByRole('button',
      { name: 'cadangin data seriku' }).click();
    await page.getByRole('button', { name: /Cadangan Seri/ }).first().click();
    await expect(page.locator('#sv-cadangan')).toBeFocused();
  });

test('short video sentence finder works in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Make a short video/);
  const box = page.getByPlaceholder(/captions on top/);
  const find = async (sentence: string, chip: RegExp, target: string) => {
    await box.fill(sentence);
    await page.getByRole('button', { name: /Find the section/ }).click();
    await page.getByRole('button', { name: chip }).first().click();
    await expect(page.locator(target)).toBeFocused();
  };
  await find('I want a daily series', /Series Preset/, '#sv-preset');
  await find('back up my series', /Series Backup/, '#sv-cadangan');
  await find('captions on top please', /Open Step 1/, '#sv-langkah1');
});

test('audit final: every one of the 97 tool pages opens with its form', async ({ page }) => {
  test.setTimeout(600_000);
  const catalog = JSON.parse(
    await readFile(new URL('../../shared/tools.json', import.meta.url), 'utf8'));
  expect(catalog.tools).toHaveLength(97);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto('/');
  for (const tool of catalog.tools) {
    await page.getByRole('button', { name: /Semua Tools/ }).click();
    await page.getByPlaceholder(/Cari hasil atau tool/).fill(tool.name);
    await page.getByText(tool.name, { exact: true }).first().click();
    await expect(page.getByRole('button', { name: /Buat Hasilnya/ }).first(),
      tool.name).toBeVisible();
    await expect(page.locator('textarea').first(), tool.name).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('audit final: english leftovers in guide, workflow, models, media tool', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Guide/);
  await expect(page.getByText('1. Start the app engine')).toBeVisible();
  await expect(page.getByText('3. Tell us what you need')).toBeVisible();

  await page.route('**/api/workflows', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: { workflows: [{
          id: 'wf-uji', name: 'Alur Uji', steps: [{ skill_id: 'x' }] }] } })
      : route.continue());
  await clickNav(page, /Auto Workflow/);
  await expect(page.getByRole('button', { name: 'Run', exact: true }).first())
    .toBeVisible();
  await page.unroute('**/api/workflows');

  await page.getByRole('button', { name: /AI Models/ }).click();
  await expect(page.getByRole('button', { name: /Speed Test \(optional\)/ }))
    .toBeVisible();

  // Tool media mode English: langkahnya English, bukan campuran Indonesia.
  await page.getByRole('button', { name: /All Tools/ }).click();
  await page.getByPlaceholder(/Search outcomes or tools/).fill('Automatic Video Clipper');
  await page.getByText('Automatic Video Clipper', { exact: true }).first().click();
  await page.locator('textarea').first().fill('my long podcast video');
  await page.getByRole('button', { name: /Create Result/ }).first().click();
  await expect(page.getByText(/Automatic Clip Suggestions/)).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Unggah video panjangmu');
});

test('projects sentence finder opens the right sections', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Proyek Saya/ }).click();
  const box = page.getByPlaceholder(/unduh proyekku jadi pdf/);
  const find = async (sentence: string, chip: RegExp, target: string) => {
    await box.fill(sentence);
    await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
    await page.getByRole('button', { name: chip }).first().click();
    await expect(page.locator(target)).toBeFocused();
  };
  await find('proyek lamaku mana ya', /kotak cari proyek/, '#proj-cari');
  await find('mulai proyek baru dari contoh', /contoh proyek/,
    '#proj-contoh');
  await find('edit judul proyekku', /panel editor — klik Buka/,
    '#proj-editor');
  await find('hapus proyek yang lama', /daftar proyekmu/, '#proj-daftar');
  // v5.36.0: unduh langsung dari daftar — saran memfokuskan tombol
  // Unduh proyek pertama yang tampil dan membuka pilihan formatnya,
  // tanpa proyek dibuka dulu (panel tidak mengunduh sendiri).
  await page.locator('#proj-contoh button').first().click();
  await expect(page.locator('#proj-unduh')).toBeVisible();
  await find('mau unduh proyekku jadi pdf', /tombol Unduh di daftar proyek/,
    '#proj-unduh');
  await expect(page.getByText('Unduh sebagai:')).toBeVisible();
  await expect(page.getByRole('link', { name: /sebagai \.pdf/ }))
    .toBeVisible();
});

test('project downloads directly from the list without opening it',
  async ({ page, request }) => {
    const title = `Proyek Unduh Langsung ${Date.now()}`;
    const created = await request.post('http://127.0.0.1:8000/api/projects', {
      data: { title, studio: 'creator', tool_id: 'uji',
        content: '# Isi uji\n\nHalo dari daftar proyek.', tags: ['uji'] } });
    expect(created.ok()).toBeTruthy();
    const project = await created.json() as { id: string };
    try {
      await page.goto('/');
      await page.getByRole('button', { name: /Proyek Saya/ }).click();
      await page.getByPlaceholder(/Cari proyek/).fill(title);
      await expect(page.getByText(title)).toBeVisible();
      // Belum dibuka: panel editor masih kosong, tapi Unduh tersedia.
      await expect(page.getByText(/tidak perlu dibuka dulu/)).toBeVisible();
      await page.getByRole('button',
        { name: `Unduh proyek ${title}` }).click();
      await expect(page.getByText('Unduh sebagai:')).toBeVisible();
      for (const fmt of ['md', 'txt', 'json', 'docx', 'pdf']) {
        await expect(page.getByRole('link',
          { name: `Unduh ${title} sebagai .${fmt}` }))
          .toHaveAttribute('href',
            new RegExp(`/api/projects/${project.id}/export\\?format=${fmt}$`));
      }
      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('link',
        { name: `Unduh ${title} sebagai .pdf` }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/\.pdf$/);
      // Menu bisa ditutup lagi dengan tombol yang sama.
      await page.getByRole('button',
        { name: `Unduh proyek ${title}` }).click();
      await expect(page.getByText('Unduh sebagai:')).toHaveCount(0);
    } finally {
      await request.delete(
        `http://127.0.0.1:8000/api/projects/${project.id}`);
    }
  });

test('project list download works in English', async ({ page, request }) => {
  const title = `Direct Download Project ${Date.now()}`;
  const created = await request.post('http://127.0.0.1:8000/api/projects', {
    data: { title, studio: 'creator', tool_id: 'uji',
      content: '# Test content', tags: [] } });
  expect(created.ok()).toBeTruthy();
  const project = await created.json() as { id: string };
  try {
    await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
    await page.goto('/');
    await page.getByRole('button', { name: /My Projects/ }).click();
    await page.getByPlaceholder(/Search projects/).fill(title);
    await expect(page.getByText(title)).toBeVisible();
    await page.getByRole('button',
      { name: `Download project ${title}` }).click();
    await expect(page.getByText('Download as:')).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link',
      { name: `Download ${title} as .md` }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.md$/);
    // Kalimat bebas English mengarahkan ke tombol Download yang nyata.
    const box = page.getByPlaceholder(/download my project as pdf/);
    await box.fill('download my project as pdf');
    await page.getByRole('button', { name: /Find the section/ }).click();
    await page.getByRole('button',
      { name: /Download button in the project list/ }).first().click();
    await expect(page.locator('#proj-unduh')).toBeFocused();
  } finally {
    await request.delete(
      `http://127.0.0.1:8000/api/projects/${project.id}`);
  }
});

test('history sentence finder opens the right sections', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Riwayat/);
  const box = page.getByPlaceholder(/hapus riwayat lama/);
  const find = async (sentence: string, chip: RegExp, target: string) => {
    await box.fill(sentence);
    await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
    await page.getByRole('button', { name: chip }).first().click();
    await expect(page.locator(target)).toBeFocused();
  };
  await find('hasil kemarin mana ya', /kotak cari riwayat/, '#hist-cari');
  await find('cari riwayat caption', /kotak cari riwayat/, '#hist-cari');
  await find('buka lagi toolnya', /Buka Tool/, '#hist-daftar');
  // v5.35.0: hapus terpilih/semua kini nyata — saran mengarahkan ke
  // tombol hapusnya (panel sendiri tidak menghapus).
  await find('hapus riwayat lama', /tombol hapus riwayat/, '#hist-hapus');
  await find('riwayatku mau dibersihin', /tombol hapus riwayat/,
    '#hist-hapus');
  await find('hapus semua riwayat', /Hapus semua riwayat/, '#hist-hapus');
  // Saran saring per studio langsung memasang saringannya.
  await find('riwayat musik aja', /riwayat Musik saja/, '#hist-studio');
  await expect(page.getByRole('button', { name: /Musik \(\d+\)/ }))
    .toHaveClass(/active/);
});

test('workflow sentence finder opens the right sections', async ({ page }) => {
  await page.goto('/');
  await clickNav(page, /Workflow Otomatis/);
  const box = page.getByPlaceholder(/bikin workflow sendiri/);
  const find = async (sentence: string, chip: RegExp, target: string) => {
    await box.fill(sentence);
    await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
    await page.getByRole('button', { name: chip }).first().click();
    await expect(page.locator(target)).toBeFocused();
  };
  await find('contoh alur siap pakai dong', /contoh alur siap pakai/,
    '#wf-contoh');
  await find('bikin workflow sendiri', /pembuat alur sendiri/, '#wf-buat');
  await find('mau alurku jalan otomatis tiap hari', /tombol Jadwalkan/,
    '#wf-jalankan');
  await find('lihat antrean terjadwal', /Antrean terjadwal — jadwal/,
    '#wf-antrean');
  await find('jalankan alurku', /bagian Jalankan alur/, '#wf-jalankan');
  await find('pengen setujui tiap langkah dulu', /Cara menjalankan: Manual/,
    '#wf-jalankan');
});

test('page sentence finders unreadable gives clickable examples',
  async ({ page }) => {
    await page.goto('/');
    const unreadable = async (nav: RegExp, placeholder: RegExp,
      example: string, chip: RegExp, target: string) => {
      await page.getByRole('button', { name: nav }).click();
      const box = page.getByPlaceholder(placeholder);
      await box.fill('asdf qwer zxcv');
      await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
      await expect(page.getByText(/Belum terbaca maksudnya/)).toBeVisible();
      await page.getByRole('button', { name: example }).click();
      await page.getByRole('button', { name: chip }).first().click();
      await expect(page.locator(target)).toBeFocused();
    };
    await unreadable(/Proyek Saya/, /unduh proyekku jadi pdf/,
      'proyek lamaku mana ya', /kotak cari proyek/, '#proj-cari');
    await unreadable(/Riwayat/, /hapus riwayat lama/,
      'hasil kemarin mana ya', /kotak cari riwayat/, '#hist-cari');
    await unreadable(/Workflow Otomatis/, /bikin workflow sendiri/,
      'lihat antrean terjadwal', /Antrean terjadwal — jadwal/,
      '#wf-antrean');
  });

test('page sentence finders work in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  const findOn = async (nav: RegExp, placeholder: RegExp,
    sentence: string, chip: RegExp, target: string) => {
    await page.getByRole('button', { name: nav }).click();
    const box = page.getByPlaceholder(placeholder);
    await box.fill(sentence);
    await page.getByRole('button', { name: /Find the section/ }).click();
    await page.getByRole('button', { name: chip }).first().click();
    await expect(page.locator(target)).toBeFocused();
  };
  await findOn(/My Projects/, /download my project as pdf/,
    'where is my old project', /project search box/, '#proj-cari');
  // v5.36.0: saran unduh memfokuskan tombol Download di daftar.
  await page.locator('#proj-contoh button').first().click();
  await expect(page.locator('#proj-unduh')).toBeVisible();
  await findOn(/My Projects/, /download my project as pdf/,
    'download my project as pdf', /Download button in the project list/,
    '#proj-unduh');
  await findOn(/History/, /clear my history/,
    'find my old result', /history search box/, '#hist-cari');
  await findOn(/History/, /clear my history/,
    'clear my history', /history delete buttons/, '#hist-hapus');
  await findOn(/History/, /clear my history/,
    'music history only', /Music history only/, '#hist-studio');
  await expect(page.getByRole('button', { name: /Music \(\d+\)/ }))
    .toHaveClass(/active/);
  await findOn(/Auto Workflow/, /create my own workflow/,
    'run my workflow automatically every day', /Schedule button/,
    '#wf-jalankan');
  await findOn(/Auto Workflow/, /create my own workflow/,
    'create my own workflow', /build-your-own workflow/, '#wf-buat');
  await findOn(/Auto Workflow/, /create my own workflow/,
    'see my scheduled queue', /Scheduled queue — running/, '#wf-antrean');
});

test('history filters by studio and deletes selected/all with confirmation',
  async ({ page }) => {
    // Data riwayat terkendali: studio tercatat, entri lama tanpa
    // studio tapi tool dikenal, dan entri lama yang tool-nya sudah
    // tidak dikenal (studio tidak ditebak).
    let entries = [
      { id: 'h-musik', skill_id: 'skill-music-lyrics-generator',
        tool_id: 'music-lyrics-generator', studio: 'music',
        output: 'lirik lagu ultah', status: 'completed',
        provider: 'local-rule-based', model: '-',
        created_at: '2026-12-19T10:00:00Z', inputs: {} },
      { id: 'h-desain', skill_id: 'skill-design-color-palette-generator',
        tool_id: 'design-color-palette-generator', studio: 'design',
        output: 'palet biru pastel', status: 'completed',
        provider: 'local-rule-based', model: '-',
        created_at: '2026-12-19T11:00:00Z', inputs: {} },
      { id: 'h-lama-creator', skill_id: 'skill-creator-hashtag-generator',
        tool_id: 'creator-hashtag-generator',
        output: '#kopi #rumahan', status: 'completed',
        provider: 'local-rule-based', model: '-',
        created_at: '2026-12-18T10:00:00Z', inputs: {} },
      { id: 'h-lama-asing', skill_id: 'skill-lama-xyz',
        tool_id: 'tool-lama-xyz',
        output: 'hasil dari tool lama', status: 'completed',
        provider: 'local-rule-based', model: '-',
        created_at: '2026-12-17T10:00:00Z', inputs: {} },
    ];
    const deleteCalls: unknown[] = [];
    await page.route('**/api/executions**', async (route) => {
      const req = route.request();
      if (req.method() === 'POST' && req.url().includes('/delete')) {
        const body = req.postDataJSON() as
          { ids?: string[]; all?: boolean };
        deleteCalls.push(body);
        const before = entries.length;
        entries = body.all ? []
          : entries.filter((e) => !(body.ids ?? []).includes(e.id));
        await route.fulfill({ json: { deleted: before - entries.length } });
        return;
      }
      await route.fulfill({
        json: { executions: entries, total: entries.length } });
    });
    await page.goto('/');
    await openNavMore(page);
    await clickNav(page, /Riwayat/);
    await expect(page.getByRole('button', { name: /Semua \(4\)/ }))
      .toBeVisible();
    await expect(page.getByRole('button', { name: /Musik \(1\)/ }))
      .toBeVisible();
    await expect(page.getByRole('button', { name: /Desain \(1\)/ }))
      .toBeVisible();
    await expect(page.getByRole('button', { name: /Creator \(1\)/ }))
      .toBeVisible();
    await expect(page.getByRole('button',
      { name: /Studio tidak tercatat \(1\)/ })).toBeVisible();
    await expect(page.getByText(/tidak kami tebak studionya/))
      .toBeVisible();

    // Saring per studio: hanya riwayat musik yang tampil.
    await page.getByRole('button', { name: /Musik \(1\)/ }).click();
    await expect(page.getByText('Lyrics Generator')).toBeVisible();
    await expect(page.getByText('Color Palette Generator'))
      .toHaveCount(0);
    await expect(page.getByText(/Menampilkan 1 dari 4 riwayat/))
      .toBeVisible();
    // Kelompok studio tidak tercatat hanya berisi entri lama asing.
    await page.getByRole('button',
      { name: /Studio tidak tercatat \(1\)/ }).click();
    await expect(page.getByText('hasil dari tool lama')).toBeVisible();
    await expect(page.getByText('Lyrics Generator')).toHaveCount(0);
    await page.getByRole('button', { name: /Semua \(4\)/ }).click();
    await expect(page.getByText('Color Palette Generator'))
      .toBeVisible();

    // Hapus terpilih: konfirmasi menyebut jumlah, Batal tidak
    // menghapus apa pun.
    await page.getByLabel(/Pilih riwayat Color Palette Generator/)
      .check();
    await page.getByLabel(/Pilih riwayat skill-lama-xyz/).check();
    await page.getByRole('button', { name: /Hapus yang dipilih \(2\)/ })
      .click();
    await expect(page.getByText(/Hapus 2 riwayat yang dipilih\?/))
      .toBeVisible();
    await expect(page.getByText(/tidak bisa dikembalikan/))
      .toBeVisible();
    await page.getByRole('button', { name: 'Batal', exact: true })
      .click();
    await expect(page.getByText('Color Palette Generator'))
      .toBeVisible();
    expect(deleteCalls).toEqual([]);

    // Konfirmasi sungguhan: hanya dua yang dipilih yang terhapus.
    await page.getByRole('button', { name: /Hapus yang dipilih \(2\)/ })
      .click();
    await page.getByRole('button', { name: /Ya, hapus 2 riwayat/ })
      .click();
    await expect(page.getByText('2 riwayat terhapus.')).toBeVisible();
    await expect(page.getByText('Color Palette Generator'))
      .toHaveCount(0);
    await expect(page.getByText('Lyrics Generator')).toBeVisible();
    expect(deleteCalls).toEqual([
      { ids: ['h-desain', 'h-lama-asing'] }]);

    // Hapus semua riwayat yang tersisa, juga dengan konfirmasi.
    await page.getByRole('button', { name: /Hapus semua riwayat \(2\)/ })
      .click();
    await expect(page.getByText(/Hapus 2 riwayat semua riwayatmu\?/))
      .toBeVisible();
    await page.getByRole('button', { name: /Ya, hapus 2 riwayat/ })
      .click();
    await expect(page.getByText(/Belum ada riwayat/)).toBeVisible();
    expect(deleteCalls).toEqual([
      { ids: ['h-desain', 'h-lama-asing'] }, { all: true }]);
  });

test('history studio filter and delete all work in English',
  async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
    let entries = [
      { id: 'h-musik', skill_id: 'skill-music-lyrics-generator',
        tool_id: 'music-lyrics-generator', studio: 'music',
        output: 'birthday lyrics', status: 'completed',
        provider: 'local-rule-based', model: '-',
        created_at: '2026-12-19T10:00:00Z', inputs: {} },
      { id: 'h-desain', skill_id: 'skill-design-color-palette-generator',
        tool_id: 'design-color-palette-generator', studio: 'design',
        output: 'pastel palette', status: 'completed',
        provider: 'local-rule-based', model: '-',
        created_at: '2026-12-19T11:00:00Z', inputs: {} },
    ];
    await page.route('**/api/executions**', async (route) => {
      const req = route.request();
      if (req.method() === 'POST' && req.url().includes('/delete')) {
        const body = req.postDataJSON() as
          { ids?: string[]; all?: boolean };
        const before = entries.length;
        entries = body.all ? []
          : entries.filter((e) => !(body.ids ?? []).includes(e.id));
        await route.fulfill({ json: { deleted: before - entries.length } });
        return;
      }
      await route.fulfill({
        json: { executions: entries, total: entries.length } });
    });
    await page.goto('/');
    await clickNav(page, /History/);
    await expect(page.getByRole('button', { name: /All \(2\)/ }))
      .toBeVisible();
    await page.getByRole('button', { name: /Music \(1\)/ }).click();
    await expect(page.getByText('Lyrics Generator')).toBeVisible();
    await expect(page.getByText('Color Palette Generator'))
      .toHaveCount(0);
    await page.getByRole('button', { name: /All \(2\)/ }).click();
    await page.getByRole('button', { name: /Delete all history \(2\)/ })
      .click();
    await expect(page.getByText(
      /Delete 2 history entries — all of your history\?/)).toBeVisible();
    await expect(page.getByText(/cannot be brought back/)).toBeVisible();
    await page.getByRole('button', { name: /Yes, delete 2 entries/ })
      .click();
    await expect(page.getByText('2 history entries deleted.'))
      .toBeVisible();
    await expect(page.getByText(/No history yet/)).toBeVisible();
  });

test('home need finder splits five needs with guards', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  // Lima kebutuhan tanpa kata penghubung, semuanya kuat.
  await box.fill(
    'jualan tiktok lagu ultah caption ig logo toko email kantor');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(5);
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*email kantor/))
    .toBeVisible();
  // Campuran: satu penghubung + empat kebutuhan tanpa penghubung.
  await box.fill(
    'jualan tiktok sekalian lagu ultah caption ig logo toko email kantor');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(5);
  // Pengaman anti salah-pecah tetap berlaku.
  await box.fill('jualan di tiktok buat ultah pacar');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
  await box.fill('bikin caption jualan di tiktok');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
});

test('home need finder splits five needs in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await page.getByPlaceholder(/I want to sell on TikTok/)
    .fill('sell on tiktok birthday song make a logo write an email ' +
      'hashtag ig');
  await page.getByRole('button', { name: /Send message/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:/)).toHaveCount(5);
});

test('home need finder splits six needs with guards', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  // Enam kebutuhan tanpa kata penghubung, semuanya kuat.
  await box.fill('jualan tiktok lagu ultah caption ig logo toko ' +
    'email kantor artikel blog');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(6);
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*artikel blog/))
    .toBeVisible();
  // Campuran: satu penghubung + lima kebutuhan tanpa penghubung.
  await box.fill('jualan tiktok sekalian lagu ultah caption ig logo ' +
    'toko email kantor artikel blog');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(6);
  // Pengaman anti salah-pecah tetap berlaku.
  await box.fill('jualan di tiktok buat ultah pacar');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
  await box.fill('bikin caption jualan di tiktok');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
});

test('home need finder splits six needs in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await page.getByPlaceholder(/I want to sell on TikTok/)
    .fill('sell on tiktok birthday song make a logo write an email ' +
      'hashtag ig color palette');
  await page.getByRole('button', { name: /Send message/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:/)).toHaveCount(6);
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:.*color palette/))
    .toBeVisible();
});

test('history studio counts stay accurate beyond loaded rows',
  async ({ page }) => {
    // Server melaporkan hitungan seluruh riwayat (1.010) walau baris
    // yang tampil hanya sebagian; tombol studio dan hapus yang cocok
    // memakai angka sebenarnya itu.
    let counts: Record<string, number> =
      { music: 1005, design: 3, unknown: 2 };
    const entries = [
      { id: 'h-musik', skill_id: 'skill-music-lyrics-generator',
        tool_id: 'music-lyrics-generator', studio: 'music',
        output: 'lirik lagu ultah', status: 'completed',
        provider: 'local-rule-based', model: '-',
        created_at: '2026-12-19T10:00:00Z', inputs: {} },
      { id: 'h-desain', skill_id: 'skill-design-color-palette-generator',
        tool_id: 'design-color-palette-generator', studio: 'design',
        output: 'palet biru pastel', status: 'completed',
        provider: 'local-rule-based', model: '-',
        created_at: '2026-12-19T11:00:00Z', inputs: {} },
    ];
    const deleteCalls: unknown[] = [];
    await page.route('**/api/executions**', async (route) => {
      const req = route.request();
      if (req.method() === 'POST' && req.url().includes('/delete')) {
        const body = req.postDataJSON() as
          { studio?: string; q?: string; all?: boolean };
        deleteCalls.push(body);
        const deleted = body.studio ? (counts[body.studio] ?? 0) : 0;
        if (body.studio) delete counts[body.studio];
        await route.fulfill({ json: { deleted } });
        return;
      }
      const url = new URL(req.url());
      const studio = url.searchParams.get('studio') ?? '';
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      const shown = studio
        ? entries.filter((e) => e.studio === studio &&
            (counts[studio] ?? 0) > 0)
        : entries.filter((e) => (counts[e.studio] ?? 0) > 0);
      await route.fulfill({ json: {
        executions: shown, total,
        matched: studio ? (counts[studio] ?? 0) : total,
        studio_counts: counts } });
    });
    await page.goto('/');
    await openNavMore(page);
    await clickNav(page, /Riwayat/);
    await expect(page.getByRole('button', { name: /Semua \(1010\)/ }))
      .toBeVisible();
    await expect(page.getByRole('button', { name: /Musik \(1005\)/ }))
      .toBeVisible();
    await expect(page.getByRole('button', { name: /Desain \(3\)/ }))
      .toBeVisible();
    await expect(page.getByRole('button',
      { name: /Studio tidak tercatat \(2\)/ })).toBeVisible();
    await expect(page.getByText(/Ada 1010 riwayat yang cocok/))
      .toBeVisible();

    // Saring Musik: hapus yang cocok menyebut 1.005 sebenarnya,
    // bukan hanya baris yang tampil; Batal tidak menghapus apa pun.
    await page.getByRole('button', { name: /Musik \(1005\)/ }).click();
    await expect(page.getByText('Lyrics Generator')).toBeVisible();
    await page.getByRole('button',
      { name: /Hapus semua yang cocok \(1005\)/ }).click();
    await expect(page.getByText(
      /Hapus 1005 riwayat yang cocok dengan saringan\/pencarianmu\?/))
      .toBeVisible();
    await page.getByRole('button', { name: 'Batal', exact: true })
      .click();
    expect(deleteCalls).toEqual([]);
    await page.getByRole('button',
      { name: /Hapus semua yang cocok \(1005\)/ }).click();
    await page.getByRole('button', { name: /Ya, hapus 1005 riwayat/ })
      .click();
    await expect(page.getByText('1005 riwayat terhapus.')).toBeVisible();
    expect(deleteCalls).toEqual([{ studio: 'music', q: '' }]);
    await expect(page.getByRole('button', { name: /Musik \(0\)/ }))
      .toBeVisible();
    await expect(page.getByRole('button', { name: /Semua \(5\)/ }))
      .toBeVisible();
  });

test('home need finder splits seven needs with guards', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  // Tujuh kebutuhan tanpa kata penghubung, semuanya kuat.
  await box.fill('jualan tiktok lagu ultah caption ig logo toko ' +
    'email kantor artikel blog palet warna');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(7);
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:.*palet warna/))
    .toBeVisible();
  // Campuran: satu penghubung + enam kebutuhan tanpa penghubung.
  await box.fill('jualan tiktok sekalian lagu ultah caption ig logo ' +
    'toko email kantor artikel blog palet warna');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(7);
  // Pengaman anti salah-pecah tetap berlaku.
  await box.fill('jualan di tiktok buat ultah pacar');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
  await box.fill('bikin caption jualan di tiktok');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
});

test('home need finder splits seven needs in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await page.getByPlaceholder(/I want to sell on TikTok/)
    .fill('sell on tiktok birthday song make a logo write an email ' +
      'hashtag ig color palette blog article');
  await page.getByRole('button', { name: /Send message/ }).click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:/)).toHaveCount(7);
  await expect(page.locator('.chat-row.assistant').last().getByText(/For this need:.*blog article/))
    .toBeVisible();
});

test('history loads older entries in batches beyond 1000',
  async ({ page }) => {
    // 1.010 riwayat: tampil 200 dulu, tombol muat berikutnya
    // menambah 200 yang lebih lama sampai yang terlama terjangkau.
    const entries = Array.from({ length: 1010 }, (_, i) => ({
      id: `h-${i}`, skill_id: 'skill-music-lyrics-generator',
      tool_id: 'music-lyrics-generator', studio: 'music',
      output: `lirik nomor ${i}`, status: 'completed',
      provider: 'local-rule-based', model: '-',
      created_at: '2026-12-19T10:00:00Z', inputs: {} }));
    await page.route('**/api/executions**', async (route) => {
      const url = new URL(route.request().url());
      const limit = Number(url.searchParams.get('limit') ?? 50);
      const offset = Number(url.searchParams.get('offset') ?? 0);
      await route.fulfill({ json: {
        executions: entries.slice(offset, offset + limit),
        total: entries.length, matched: entries.length,
        offset, has_more: offset + limit < entries.length,
        studio_counts: { music: entries.length } } });
    });
    await page.goto('/');
    await openNavMore(page);
    await clickNav(page, /Riwayat/);
    await expect(page.getByText('Menampilkan 200 dari 1010 riwayat.'))
      .toBeVisible();
    await expect(page.getByText(/Ada 1010 riwayat yang cocok/))
      .toBeVisible();
    const more = page.getByRole('button',
      { name: /Muat 200 riwayat berikutnya \(sisa 810\)/ });
    await expect(more).toBeVisible();
    await more.click();
    await expect(page.getByText('Menampilkan 400 dari 1010 riwayat.'))
      .toBeVisible();
    // Lanjutkan sampai kelompok terakhir (10 riwayat terlama).
    for (const shown of [600, 800, 1000, 1010]) {
      await page.getByRole('button',
        { name: /Muat \d+ riwayat berikutnya/ }).click();
      await expect(page.getByText(
        `Menampilkan ${shown} dari 1010 riwayat.`))
        .toBeVisible({ timeout: 15_000 });
    }
    await expect(page.getByText('Menampilkan 1010 dari 1010 riwayat.'))
      .toBeVisible();
    await expect(page.getByText('lirik nomor 1009')).toBeVisible();
    await expect(page.getByRole('button',
      { name: /Muat \d+ riwayat berikutnya/ })).toHaveCount(0);
  });

test('history load more works in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  const entries = Array.from({ length: 250 }, (_, i) => ({
    id: `h-${i}`, skill_id: 'skill-music-lyrics-generator',
    tool_id: 'music-lyrics-generator', studio: 'music',
    output: `lyric number ${i}`, status: 'completed',
    provider: 'local-rule-based', model: '-',
    created_at: '2026-12-19T10:00:00Z', inputs: {} }));
  await page.route('**/api/executions**', async (route) => {
    const url = new URL(route.request().url());
    const limit = Number(url.searchParams.get('limit') ?? 50);
    const offset = Number(url.searchParams.get('offset') ?? 0);
    await route.fulfill({ json: {
      executions: entries.slice(offset, offset + limit),
      total: entries.length, matched: entries.length,
      offset, has_more: offset + limit < entries.length,
      studio_counts: { music: entries.length } } });
  });
  await page.goto('/');
  await clickNav(page, /History/);
  await expect(page.getByText(/250 history entries match/)).toBeVisible();
  await page.getByRole('button',
    { name: /Load the next 50 history entries \(50 remaining\)/ })
    .click();
  await expect(page.getByText('lyric number 249')).toBeVisible();
  await expect(page.getByRole('button',
    { name: /Load the next/ })).toHaveCount(0);
});

test('schedule a workflow without saving it first (template and builder)',
  async ({ page }) => {
    // v5.39.0: belum punya alur tersimpan tidak lagi mentok — tombol
    // Jadwalkan ada di contoh alur dan Simpan & Jadwalkan di pembuat
    // alur, dengan konfirmasi jelas sebelum apa pun berjalan.
    await page.goto('/');
    await clickNav(page, /Workflow Otomatis/);
    const cleanup = async () => {
      await page.locator('#wf-antrean')
        .getByRole('button', { name: 'Hapus' }).first().click();
      await page.locator('#wf-jalankan .list-row')
        .filter({ hasText: 'Paket Konten Viral' })
        .getByRole('button', { name: 'Hapus' }).first().click();
    };
    // Dari contoh alur: Batal tidak menyimpan/menjadwalkan apa pun.
    await page.locator('#wf-contoh .list-row').first()
      .getByRole('button', { name: 'Jadwalkan' }).click();
    const form = page.locator('#wf-form-jadwal');
    await expect(form).toContainText('Jadwalkan "Paket Konten Viral"');
    await expect(form).toContainText('disimpan dulu, lalu dijadwalkan');
    await expect(form).toContainText(
      'Jadwal hanya berjalan saat mesin aplikasi menyala');
    // Bahan kosong: tombol konfirmasi mati, alasannya dinyatakan.
    await expect(form.getByRole('button', { name: 'Ya, jadwalkan' }))
      .toBeDisabled();
    await expect(form).toContainText('Isi bahannya dulu ya');
    await form.locator('textarea').fill('ide konten kopi rumahan');
    await form.getByRole('button', { name: 'Batal' }).click();
    await expect(page.locator('#wf-form-jadwal')).toHaveCount(0);
    await expect(page.locator('#wf-antrean'))
      .not.toContainText('Paket Konten Viral');
    // Konfirmasi sungguhan: jadwal tiap hari tersimpan dan tampil.
    await page.locator('#wf-contoh .list-row').first()
      .getByRole('button', { name: 'Jadwalkan' }).click();
    await form.locator('textarea').fill('ide konten kopi rumahan');
    await form.locator('select').selectOption('1440');
    await form.getByRole('button', { name: 'Ya, jadwalkan' }).click();
    await expect(page.getByText(/Jadwal tersimpan: "Paket Konten Viral" berjalan tiap hari/))
      .toBeVisible();
    await expect(page.locator('#wf-antrean'))
      .toContainText('Paket Konten Viral');
    await expect(page.locator('#wf-antrean')).toContainText('tiap hari');
    await cleanup();
    await expect(page.locator('#wf-antrean'))
      .not.toContainText('Paket Konten Viral');
    // Dari pembuat alur: Pakai contoh mengisi langkah, lalu
    // Simpan & Jadwalkan menyimpan + menjadwalkan sekali konfirmasi.
    await page.locator('#wf-contoh .list-row').first()
      .getByRole('button', { name: 'Pakai' }).click();
    await page.getByRole('button', { name: /Simpan & Jadwalkan/ }).click();
    await expect(form).toContainText('Jadwalkan "Paket Konten Viral"');
    await form.locator('textarea').fill('ide konten kopi rumahan');
    await form.locator('select').selectOption('10080');
    await form.getByRole('button', { name: 'Ya, jadwalkan' }).click();
    await expect(page.getByText(/berjalan tiap minggu/)).toBeVisible();
    await expect(page.locator('#wf-antrean')).toContainText('tiap minggu');
    await cleanup();
  });

test('schedule from a template works in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await clickNav(page, /Auto Workflow/);
  await page.locator('#wf-contoh .list-row').first()
    .getByRole('button', { name: 'Schedule' }).click();
  const form = page.locator('#wf-form-jadwal');
  await expect(form).toContainText('saved first, then scheduled');
  await expect(form).toContainText(
    'Schedules only run while the app engine is running');
  await form.locator('textarea').fill('homemade coffee content ideas');
  await form.locator('select').selectOption('360');
  await form.getByRole('button', { name: 'Yes, schedule it' }).click();
  await expect(page.getByText(/Schedule saved: .* runs every 6 hours/))
    .toBeVisible();
  await expect(page.locator('#wf-antrean')).toContainText('every 6 hours');
  await page.locator('#wf-antrean')
    .getByRole('button', { name: 'Delete' }).first().click();
  // Nama alur tersimpan apa adanya dari contohnya (data pengguna).
  await page.locator('#wf-jalankan .list-row')
    .filter({ hasText: 'Paket Konten Viral' })
    .getByRole('button', { name: 'Delete' }).first().click();
});

test('vague home sentence asks a clarifying question with clickable choices', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  const find = page.getByRole('button', { name: /Kirim pesan/ });
  // Kalimat samar: ditanya dulu, pilihan nyata bisa diklik.
  await box.fill('mau bikin konten');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await expect(page.getByText(/aturan tetap, bukan AI/)).toBeVisible();
  await page.getByRole('button', { name: 'Konten video pendek' }).last().click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByText('AI Video Script Generator').first())
    .toBeVisible();
  await expect(page.locator('.chat-row.user').last()).toContainText('mau bikin konten');
  await expect(box).toHaveValue('');
  // Kata pengguna yang sudah ada ikut digabung: "pengen promosi"
  // + pilihan video -> saran video promosi.
  await box.fill('pengen promosi');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Konten video pendek' }).last().click();
  await expect(page.getByText('AI Video Script Generator').first())
    .toBeVisible();
  await expect(page.locator('.chat-row.user').last()).toContainText('pengen promosi');
  await expect(box).toHaveValue('');
  // Samar lain juga ditanya, pilihan jualan memberi saran jualan.
  for (const vague of ['bantuin dong buat sosmed', 'buat usaha kecilku',
    'mau jualan', 'pengen ngonten']) {
    await box.fill(vague);
    await find.click();
    await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas, kamu mau yang mana/))
      .toBeVisible();
  }
  await page.getByRole('button', { name: 'Jualan / promosi produk' }).last().click();
  await expect(page.getByText('Affiliate Caption Generator').first())
    .toBeVisible();
  // Kamus baru yang sudah jelas langsung disarankan, tanpa ditanya,
  // dan tanpa menjanjikan viral.
  await box.fill('konten viral');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByText('AI Hook Generator').first()).toBeVisible();
  await expect(page.getByText(/tidak ada tool yang bisa menjanjikan viral/))
    .toBeVisible();
  await box.fill('jualan di wa');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByText('Affiliate Caption Generator').first())
    .toBeVisible();
  await box.fill('branding usaha');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByText('Brand Identity Assistant').first())
    .toBeVisible();
});

test('vague home sentence asks a clarifying question in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  const box = page.getByPlaceholder(/I want to sell on TikTok/);
  const find = page.getByRole('button', { name: /Send message/ });
  await box.fill('help me promote my business');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/which one do you mean/)).toBeVisible();
  await expect(page.getByText(/fixed rules, not AI/i)).toBeVisible();
  await page.getByRole('button', { name: 'Short video content' }).last().click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/which one do you mean/)).toHaveCount(0);
  await expect(page.getByText('AI Video Script Generator').first())
    .toBeVisible();
  await box.fill('i want to make content');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/which one do you mean/)).toBeVisible();
  await page.getByRole('button', { name: 'Caption & hashtags' }).last().click();
  await expect(page.getByText('AI Caption Generator').first()).toBeVisible();
});

test('clear home sentence is not interrupted by a clarifying question', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  const find = page.getByRole('button', { name: /Kirim pesan/ });
  for (const clear of ['aku mau jualan di tiktok',
    'pengen bikin lagu buat ultah pacar',
    'jualan di tiktok buat ultah pacar',
    'bikin caption jualan di tiktok']) {
    await box.fill(clear);
    await find.click();
    await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas/)).toHaveCount(0);
  }
  await expect(page.locator('.chat-row.assistant').last().getByText(/Untuk kebutuhan:/)).toHaveCount(0);
  // Sama sekali belum terbaca: tetap contoh bisa diklik, bukan
  // pertanyaan penjelas.
  await box.fill('asdf qwer zxcv');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByText(/Belum terbaca maksudnya/)).toBeVisible();
  await page.getByRole('button', { name: /pengen bikin lagu buat ultah pacar/ })
    .click();
  await expect(page.getByText('Lyrics Generator').first()).toBeVisible();
});

test('vague panel sentences ask clarifying question with choices', async ({ page }) => {
  await page.goto('/');
  // Media Lab: kalimat samar ditanya dulu, pilihan nyata.
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  const mediaBox = page.getByPlaceholder(/kegedean mau dikecilin/);
  await mediaBox.fill('fileku mau diapakan ya');
  await page.getByRole('button', { name: /Carikan operasinya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await expect(page.getByText(/aturan tetap, bukan AI/)).toBeVisible();
  await page.getByRole('button', { name: 'Kecilkan ukuran file-nya' }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Kompres video/ }).first())
    .toBeVisible();
  await expect(mediaBox).toHaveValue(
    'fileku mau diapakan ya vidio ku kegedean mau dikecilin');
  // Kalimat Media Lab yang sudah jelas tidak diganggu.
  await mediaBox.fill('vidio ku kegedean mau dikecilin');
  await page.getByRole('button', { name: /Carikan operasinya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas/)).toHaveCount(0);
  // Video Pendek.
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  const svBox = page.getByPlaceholder(/captionnya pengen di atas/);
  await svBox.fill('videoku gimana ya');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Bikin seri tiap hari' }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas/)).toHaveCount(0);
  await page.getByRole('button', { name: /Preset Seri/ }).first().click();
  await expect(page.locator('#sv-preset')).toBeFocused();
  // Proyek Saya.
  await page.getByRole('button', { name: /Proyek Saya/ }).first().click();
  const projBox = page.getByPlaceholder(/unduh proyekku jadi pdf/);
  await projBox.fill('proyekku gimana ya');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Cari proyek lamaku' }).click();
  await page.getByRole('button', { name: /kotak cari proyek/ }).first().click();
  await expect(page.locator('#proj-cari')).toBeFocused();
  // Riwayat.
  await openNavMore(page);
  await clickNav(page, /Riwayat/);
  const histBox = page.getByPlaceholder(/hapus riwayat lama/);
  await histBox.fill('riwayatku gimana');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Riwayat musik saja' }).click();
  await page.getByRole('button', { name: /riwayat Musik saja/ }).first().click();
  await expect(page.locator('#hist-studio')).toBeFocused();
  await expect(page.getByRole('button', { name: /Musik \(\d+\)/ }))
    .toHaveClass(/active/);
  // Workflow Otomatis.
  await clickNav(page, /Workflow Otomatis/);
  const wfBox = page.getByPlaceholder(/bikin workflow sendiri/);
  await wfBox.fill('alurku gimana ya');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Jalan otomatis tiap hari' }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas/)).toHaveCount(0);
  await page.getByRole('button', { name: /tombol Jadwalkan/ }).first().click();
  await expect(page.locator('#wf-jalankan')).toBeFocused();
  // Kalimat jelas di panel tidak diganggu pertanyaan.
  await wfBox.fill('mau alurku jalan otomatis tiap hari');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas/)).toHaveCount(0);
  // Sama sekali belum terbaca: tetap contoh bisa diklik.
  await wfBox.fill('asdf qwer zxcv');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByText(/Belum terbaca maksudnya/)).toBeVisible();
});

test('vague panel sentences ask clarifying question in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Process files & media/);
  const mediaBox = page.getByPlaceholder(/my video is too big/);
  await mediaBox.fill('my file please');
  await page.getByRole('button', { name: /Find the operation/ }).click();
  await expect(page.locator('.clarify-box').getByText(/which one do you want/)).toBeVisible();
  await expect(page.getByText(/fixed rules, not AI/i)).toBeVisible();
  await page.getByRole('button', { name: 'Make the file smaller' }).click();
  await expect(page.locator('.clarify-box').getByText(/which one do you want/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Compress/ }).first())
    .toBeVisible();
  await page.getByRole('button', { name: /Workflow/ }).first().click();
  const wfBox = page.getByPlaceholder(/create my own workflow/);
  await wfBox.fill('my workflow please');
  await page.getByRole('button', { name: /Find the section/ }).click();
  await expect(page.locator('.clarify-box').getByText(/which one do you want/)).toBeVisible();
  await page.getByRole('button',
    { name: 'Run automatically every day' }).click();
  await expect(page.locator('.clarify-box').getByText(/which one do you want/)).toHaveCount(0);
  await page.getByRole('button', { name: /Schedule button/ }).first().click();
  await expect(page.locator('#wf-jalankan')).toBeFocused();
});

test('very vague help-only sentence asks clarifying choices everywhere', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  const find = page.getByRole('button', { name: /Kirim pesan/ });
  // Beranda: hanya minta bantuan, tanpa kata kebutuhan apa pun.
  for (const vague of ['bantuin dong', 'tolong dong',
    'bingung nih mau mulai dari mana', 'ga tau mau apa', 'gimana ya']) {
    await box.fill(vague);
    await find.click();
    await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas, kamu mau yang mana/))
      .toBeVisible();
  }
  await page.getByRole('button', { name: 'Lagu / musik' }).last().click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByText('Lyrics Generator').first()).toBeVisible();
  await expect(page.locator('.chat-row.user').last()).toContainText('gimana ya');
  await expect(box).toHaveValue('');
  // Minta bantuan + kebutuhan jelas: tidak diganggu pertanyaan.
  await box.fill('bantuin bikin caption ig');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByText('AI Caption Generator').first()).toBeVisible();
  // Media Lab.
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  const mediaBox = page.getByPlaceholder(/kegedean mau dikecilin/);
  await mediaBox.fill('bantuin dong');
  await page.getByRole('button', { name: /Carikan operasinya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Kecilkan ukuran file-nya' }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Kompres video/ }).first())
    .toBeVisible();
  await expect(mediaBox).toHaveValue(
    'bantuin dong vidio ku kegedean mau dikecilin');
  // Video Pendek.
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  const svBox = page.getByPlaceholder(/captionnya pengen di atas/);
  await svBox.fill('bingung nih');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Bikin seri tiap hari' }).click();
  await page.getByRole('button', { name: /Preset Seri/ }).first().click();
  await expect(page.locator('#sv-preset')).toBeFocused();
  // Proyek Saya.
  await page.getByRole('button', { name: /Proyek Saya/ }).first().click();
  const projBox = page.getByPlaceholder(/unduh proyekku jadi pdf/);
  await projBox.fill('tolong dong');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Cari proyek lamaku' }).click();
  await page.getByRole('button', { name: /kotak cari proyek/ }).first().click();
  await expect(page.locator('#proj-cari')).toBeFocused();
  // Riwayat.
  await openNavMore(page);
  await clickNav(page, /Riwayat/);
  const histBox = page.getByPlaceholder(/hapus riwayat lama/);
  await histBox.fill('ga tau mau apa');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Riwayat musik saja' }).click();
  await page.getByRole('button', { name: /riwayat Musik saja/ }).first().click();
  await expect(page.locator('#hist-studio')).toBeFocused();
  // Workflow Otomatis.
  await clickNav(page, /Workflow Otomatis/);
  const wfBox = page.getByPlaceholder(/bikin workflow sendiri/);
  await wfBox.fill('gimana ya');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas, kamu mau yang mana/))
    .toBeVisible();
  await page.getByRole('button', { name: 'Jalan otomatis tiap hari' }).click();
  await expect(page.locator('.clarify-box').getByText(/Biar sarannya pas/)).toHaveCount(0);
  await page.getByRole('button', { name: /tombol Jadwalkan/ }).first().click();
  await expect(page.locator('#wf-jalankan')).toBeFocused();
});

test('very vague help-only sentence asks clarifying choices in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  const box = page.getByPlaceholder(/I want to sell on TikTok/);
  const find = page.getByRole('button', { name: /Send message/ });
  await box.fill('help me please');
  await find.click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/which one do you mean/)).toBeVisible();
  await expect(page.getByText(/fixed rules, not AI/i)).toBeVisible();
  await page.getByRole('button', { name: 'Song / music' }).last().click();
  await expect(page.locator('.chat-row.assistant').last().getByText(/which one do you mean/)).toHaveCount(0);
  await expect(page.getByText('Lyrics Generator').first()).toBeVisible();
  await openNavMore(page);
  await clickNav(page, /Process files & media/);
  const mediaBox = page.getByPlaceholder(/my video is too big/);
  await mediaBox.fill('i need help');
  await page.getByRole('button', { name: /Find the operation/ }).click();
  await expect(page.locator('.clarify-box').getByText(/which one do you want/)).toBeVisible();
  await page.getByRole('button', { name: 'Make the file smaller' }).click();
  await expect(page.getByRole('button', { name: /Compress/ }).first())
    .toBeVisible();
  await page.getByRole('button', { name: /Workflow/ }).first().click();
  const wfBox = page.getByPlaceholder(/create my own workflow/);
  await wfBox.fill('where do i start');
  await page.getByRole('button', { name: /Find the section/ }).click();
  await expect(page.locator('.clarify-box').getByText(/which one do you want/)).toBeVisible();
  await page.getByRole('button',
    { name: 'Run automatically every day' }).click();
  await expect(page.locator('.clarify-box').getByText(/which one do you want/)).toHaveCount(0);
  await page.getByRole('button', { name: /Schedule button/ }).first().click();
  await expect(page.locator('#wf-jalankan')).toBeFocused();
});

test('habit panel learns from own history and forget persists', async ({ page }) => {
  await page.route('**/api/executions/patterns', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      patterns: [
        { from_tool_id: 'creator-caption-generator',
          to_tool_id: 'creator-hashtag-generator',
          count: 4, days: 3, last_at: '2026-12-19T10:00:00+00:00' },
        { from_tool_id: 'design-logo-concept-generator',
          to_tool_id: 'design-color-palette-generator',
          count: 3, days: 2, last_at: '2026-12-18T10:00:00+00:00' },
      ],
      last_tool_id: 'creator-caption-generator', based_on: 14,
    }),
  }));
  await page.goto('/');
  await expect(page.getByText('🔁 Belajar dari caramu')).toBeVisible();
  await expect(page.getByText(
    /Terakhir kamu pakai AI Caption Generator\. Biasanya setelah itu kamu lanjut ke AI Hashtag Generator — sudah 4 kali di 3 hari berbeda/))
    .toBeVisible();
  await expect(page.getByText(
    /Rutinitas terseringmu: setelah AI Logo Concept Generator kamu biasanya lanjut ke Color Palette Generator — sudah 3 kali di 2 hari berbeda/))
    .toBeVisible();
  await expect(page.getByText(/aturan tetap, bukan AI/)).toBeVisible();
  await expect(page.getByText(/isi tulisanmu tidak dibaca/)).toBeVisible();
  await expect(page.getByText(/Menghapus riwayat akan menghapus pola ini/))
    .toBeVisible();
  // Buka tool tujuan langsung dari kartu langkah berikutnya.
  await page.getByRole('button', { name: 'Buka AI Hashtag Generator' })
    .click();
  await expect(page.getByRole('button', { name: /Buat Hasilnya/ }).first())
    .toBeVisible();
  await page.getByRole('button', { name: 'Beranda', exact: true }).click();
  await expect(page.getByText('🔁 Belajar dari caramu')).toBeVisible();
  // Lupakan pola langkah berikutnya: kartu rutinitas tetap tampil,
  // pola yang dilupakan tetap hilang setelah reload.
  await page.getByRole('button', { name: 'Lupakan pola ini' }).first()
    .click();
  await expect(page.getByText(/Terakhir kamu pakai/)).toHaveCount(0);
  await expect(page.getByText(/Rutinitas terseringmu/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Terakhir kamu pakai/)).toHaveCount(0);
  await expect(page.getByText(/Rutinitas terseringmu/)).toBeVisible();
});

test('habit panel turns pattern into workflow without running it', async ({ page }) => {
  await page.route('**/api/executions/patterns', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      patterns: [
        { from_tool_id: 'creator-caption-generator',
          to_tool_id: 'creator-hashtag-generator',
          count: 4, days: 3, last_at: '2026-12-19T10:00:00+00:00' },
      ],
      last_tool_id: 'creator-caption-generator', based_on: 9,
    }),
  }));
  let posted: { name?: string; steps?: { skill_id: string }[] } | null = null;
  let postCalls = 0;
  let runCalls = 0;
  await page.route('**/api/workflows/*/run', (route) => {
    runCalls += 1;
    return route.fulfill({ contentType: 'application/json', body: '{}' });
  });
  await page.route('**/api/workflows', (route) => {
    if (route.request().method() === 'POST') {
      postCalls += 1;
      posted = route.request().postDataJSON();
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ id: 'wf-uji-pola', name: posted?.name }),
      });
    }
    return route.continue();
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Jadikan workflow' }).click();
  await expect(page.getByText(/tersimpan\. Belum dijalankan/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Buka Workflow' }))
    .toBeVisible();
  expect(postCalls).toBe(1);
  expect(posted?.name).toBe(
    'Cara kerjaku: AI Caption Generator → AI Hashtag Generator');
  expect(posted?.steps?.map((s) => s.skill_id)).toEqual([
    'skill-creator-caption-generator',
    'skill-creator-hashtag-generator']);
  expect(runCalls).toBe(0);
  // Setelah reload tombol tetap Buka Workflow (tidak membuat ganda).
  await page.reload();
  await expect(page.getByRole('button', { name: 'Buka Workflow' }))
    .toBeVisible();
  await expect(page.getByRole('button', { name: 'Jadikan workflow' }))
    .toHaveCount(0);
  expect(postCalls).toBe(1);
  await page.getByRole('button', { name: 'Buka Workflow' }).click();
  await expect(page.getByPlaceholder(/bikin workflow sendiri/)).toBeVisible();
  expect(runCalls).toBe(0);
});

test('habit panel in English, hidden when no pattern or engine off', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.route('**/api/executions/patterns', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      patterns: [
        { from_tool_id: 'creator-caption-generator',
          to_tool_id: 'creator-hashtag-generator',
          count: 4, days: 3, last_at: '2026-12-19T10:00:00+00:00' },
      ],
      last_tool_id: 'creator-caption-generator', based_on: 9,
    }),
  }));
  await page.goto('/');
  await expect(page.getByText('🔁 Learning from how you work'))
    .toBeVisible();
  await expect(page.getByText(
    /Last time you used AI Caption Generator\. Usually after that you continue to AI Hashtag Generator — 4 times on 3 different days so far/))
    .toBeVisible();
  await expect(page.getByText(/fixed rules, not AI/i)).toBeVisible();
  await expect(page.getByRole('button',
    { name: 'Open AI Hashtag Generator' })).toBeVisible();
  await expect(page.getByRole('button',
    { name: 'Turn into a workflow' })).toBeVisible();
  await expect(page.getByRole('button',
    { name: 'Forget this pattern' })).toBeVisible();
  await expect(page.getByRole('button',
    { name: 'Turn off this suggestion' })).toBeVisible();
  const panelText = await page.locator('.habit-panel').innerText();
  expect(panelText).not.toMatch(
    /Belajar|Biasanya|Lupakan|Matikan|riwayat|tulisanmu|terseringmu/);
  // Pola kosong: panel tidak tampil sama sekali.
  await page.unroute('**/api/executions/patterns');
  await page.route('**/api/executions/patterns', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ patterns: [], last_tool_id: null, based_on: 0 }),
  }));
  await page.reload();
  await expect(page.locator('.habit-panel')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /What do you want/ }))
    .toBeVisible();
  // Mesin aplikasi mati: panel tidak tampil, tanpa error baru.
  await page.unroute('**/api/executions/patterns');
  await page.route('**/api/executions/patterns', (route) => route.abort());
  await page.reload();
  await expect(page.locator('.habit-panel')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /What do you want/ }))
    .toBeVisible();
});

test('habit panel can be turned back on and forgotten patterns restored', async ({ page }) => {
  await page.route('**/api/executions/patterns', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      patterns: [
        { from_tool_id: 'creator-caption-generator',
          to_tool_id: 'creator-hashtag-generator',
          count: 4, days: 3, last_at: '2026-12-19T10:00:00+00:00' },
        { from_tool_id: 'design-logo-concept-generator',
          to_tool_id: 'design-color-palette-generator',
          count: 3, days: 2, last_at: '2026-12-18T10:00:00+00:00' },
      ],
      last_tool_id: 'creator-caption-generator', based_on: 14,
    }),
  }));
  await page.goto('/');
  await expect(page.getByText('🔁 Belajar dari caramu')).toBeVisible();
  // Lupakan kedua pola: panel kecil tetap tampil dengan jalan kembali.
  await page.getByRole('button', { name: 'Lupakan pola ini' }).first().click();
  await expect(page.getByRole('button',
    { name: 'Tampilkan lagi pola yang dilupakan (1)' })).toBeVisible();
  await page.getByRole('button', { name: 'Lupakan pola ini' }).click();
  await expect(page.getByText(/Semua pola yang terbukti/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Semua pola yang terbukti/)).toBeVisible();
  // Tampilkan lagi atas keinginan pengguna: kedua kartu kembali.
  await page.getByRole('button',
    { name: 'Tampilkan lagi pola yang dilupakan (2)' }).click();
  await expect(page.getByText(/Terakhir kamu pakai/)).toBeVisible();
  await expect(page.getByText(/Rutinitas terseringmu/)).toBeVisible();
  // Matikan: baris kecil apa adanya + tombol nyalakan lagi, awet reload.
  await page.getByRole('button', { name: 'Matikan saran ini' }).click();
  await expect(page.getByText(/sedang mati di browser ini/)).toBeVisible();
  await expect(page.getByText(/Terakhir kamu pakai/)).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(/sedang mati di browser ini/)).toBeVisible();
  await page.getByRole('button', { name: 'Nyalakan lagi saran ini' }).click();
  await expect(page.getByText(/Terakhir kamu pakai/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Terakhir kamu pakai/)).toBeVisible();
  // HP 360px: panel kendali tidak meluber.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole('button', { name: 'Matikan saran ini' }).click();
  await expect(page.getByRole('button',
    { name: 'Nyalakan lagi saran ini' })).toBeVisible();
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth
      - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  // English: baris mati + tombol nyalakan lagi diterjemahkan.
  await page.evaluate(() => localStorage.setItem('ace-lang', 'en'));
  await page.reload();
  await expect(page.getByText(
    /suggestion is turned off in this browser/)).toBeVisible();
  await page.getByRole('button',
    { name: 'Turn this suggestion back on' }).click();
  await expect(page.getByText('🔁 Learning from how you work'))
    .toBeVisible();
});

test('konteksku saves once, joins AI tools transparently, can be turned off and deleted', async ({ page }) => {
  await page.goto('/');
  const panel = page.locator('.konteksku-panel');
  await expect(panel.getByRole('heading', { name: /Konteksku/ })).toBeVisible();
  const inputs = panel.locator('.konteksku-form input');
  await inputs.nth(0).fill('Kedai Kopiku');
  await inputs.nth(1).fill('santai dan hangat');
  await inputs.nth(2).fill('mahasiswa');
  await inputs.nth(3).fill('kopi susu Rp18.000');
  await panel.getByRole('button', { name: /Simpan Konteksku/ }).click();
  await expect(panel.getByText('Sedang dipakai')).toBeVisible();
  await expect(panel.getByText(/tersimpan dan langsung dipakai/)).toBeVisible();
  // Buka tool model AI: konteks terlihat, isi bisa dilihat, ikut prompt.
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('caption ig');
  await page.getByText('AI Caption Generator').first().click();
  await expect(page.getByText(/Ikutkan Konteksku "Kedai Kopiku"/)).toBeVisible();
  await page.getByText('Lihat isi latar yang ikut').click();
  await expect(page.locator('.konteksku-isi')).toContainText('kopi susu Rp18.000');
  await page.locator('textarea').first().fill('caption promo kopi susu buat mahasiswa');
  await page.getByRole('button', { name: /Lihat Prompt/ }).click();
  await expect(page.locator('body')).toContainText('Konteksku (latar dari pengguna)');
  await expect(page.locator('body')).toContainText('Kedai Kopiku');
  // Matikan sekali pakai: prompt berikutnya tanpa latar.
  await page.locator('.konteksku-check input').uncheck();
  await page.getByRole('button', { name: /Lihat Prompt/ }).click();
  await expect(page.locator('.prompt-box')).not.toContainText('Kedai Kopiku');
  // Hapus dengan konfirmasi di Beranda.
  await page.getByRole('button', { name: 'Beranda', exact: true }).click();
  await panel.getByRole('button', { name: /^Hapus$/ }).click();
  await expect(panel.getByText(/Hapus Konteksku "Kedai Kopiku"\?/)).toBeVisible();
  await panel.getByRole('button', { name: /Batal/ }).click();
  await expect(panel.getByText('Kedai Kopiku').first()).toBeVisible();
  await panel.getByRole('button', { name: /^Hapus$/ }).click();
  await panel.getByRole('button', { name: /Ya, hapus/ }).click();
  await expect(panel.getByText(/dihapus/)).toBeVisible();
  await expect(panel.getByText('Sedang dipakai')).toHaveCount(0);
});

test('home panel and search understand new tool categories in casual words', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  const cases: [string, string][] = [
    ['ambil intisari artikel ini', 'Ambil Wawasan'],
    ['cek klaim ini bener ga', 'Bedah Klaim'],
    ['nilai captionku dong', 'Nilai Kontenku'],
    ['rapikan tulisanku', 'Perbaiki Tulisanku'],
    ['rapikan promptku', 'Perbaiki Promptku'],
  ];
  for (const [sentence, toolName] of cases) {
    await box.fill(sentence);
    await page.getByRole('button', { name: /Kirim pesan/ }).click();
    await expect(page.getByText(toolName).first()).toBeVisible();
  }
  // Klik saran terakhir membuka tool-nya.
  await page.getByText('Perbaiki Promptku').first().click();
  await expect(page.getByRole('button', { name: /Buat Hasilnya/ }).first()).toBeVisible();
  // Pencarian kata awam juga menemukan tool baru.
  await page.getByPlaceholder(/Cari hasil atau tool/).fill('nilai captionku');
  await expect(page.getByText('Nilai Kontenku').first()).toBeVisible();
});

test('konteksku panel is fully English in English mode', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ace-lang', 'en'));
  await page.goto('/');
  const panel = page.locator('.konteksku-panel');
  await expect(panel.getByRole('heading', { name: /My Context/ })).toBeVisible();
  await expect(panel.getByRole('button', { name: /Save My Context/ })).toBeVisible();
  const panelText = await panel.innerText();
  expect(panelText).not.toMatch(/Simpan latar|Sedang dipakai|Nama konteks|Gaya brand|Catatan lain/);
});

test('moving caption text styles: choice, preview, recipe round-trip', async ({ page }) => {
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Buat video pendek/);
  // Resep lama tanpa gaya teks terbuka sebagai Diam, seperti dulu.
  const oldRecipe = JSON.stringify({
    title: 'Resep Lama', aspect: '9:16',
    script: 'Halo dunia ini caption bergerak\nAdegan kedua tampil di sini',
  });
  await page.getByLabel(/Buka Resep/).setInputFiles({
    name: 'resep-video-pendek.json', mimeType: 'application/json',
    buffer: Buffer.from(oldRecipe),
  });
  await expect(page.getByLabel(/Gaya teks caption/)).toHaveValue('diam');
  await expect(page.getByTestId('caption-preview'))
    .toHaveAttribute('data-style', 'diam');
  // Pilih Sorot kata per kata: pratinjau mengikuti dan satu kata
  // benar-benar tersorot kuning.
  await page.getByLabel(/Gaya teks caption/).selectOption('kata');
  await expect(page.getByTestId('caption-preview'))
    .toHaveAttribute('data-style', 'kata');
  await expect(page.getByText(/template gerakan tetap/)).toBeVisible();
  await expect(page.getByText(/bukan AI/).first()).toBeVisible();
  const lit = page.getByTestId('caption-preview-band')
    .locator('span[style*="255, 209, 102"]');
  await expect(lit).toHaveCount(1);
  // Gaya lain juga tercermin di pratinjau.
  await page.getByLabel(/Gaya teks caption/).selectOption('naik');
  await expect(page.getByTestId('caption-preview'))
    .toHaveAttribute('data-style', 'naik');
  await expect(page.getByTestId('caption-preview-band'))
    .toHaveClass(/caption-anim-naik/);
  // Resep baru membawa gayanya kembali saat dibuka.
  const newRecipe = JSON.stringify({
    title: 'Resep Bergerak', aspect: '9:16',
    script: 'Halo dunia ini caption bergerak\nAdegan kedua tampil di sini',
    captionStyle: 'muncul',
  });
  await page.getByLabel(/Buka Resep/).setInputFiles({
    name: 'resep-video-pendek.json', mimeType: 'application/json',
    buffer: Buffer.from(newRecipe),
  });
  await expect(page.getByLabel(/Gaya teks caption/)).toHaveValue('muncul');
  await expect(page.getByTestId('caption-preview-band'))
    .toHaveClass(/caption-anim-muncul/);
  // Kalimat bebas soal teks bergerak mengarahkan ke Langkah 1.
  await page.getByPlaceholder(/captionnya pengen di atas/)
    .fill('captionnya pengen kata per kata');
  await page.getByRole('button', { name: /Carikan bagiannya/ }).click();
  await expect(page.getByText(/gaya gerak caption/)).toBeVisible();
});

test('tanya dokumenku: unggah, tanya, sumber tampil, tidak ditemukan jujur', async ({ page }) => {
  await page.goto('/');
  // Kalimat bebas di Beranda mengarahkan ke halaman Tanya Dokumenku.
  await page.getByPlaceholder(/aku mau jualan di tiktok/)
    .fill('chat sama pdfku dong');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.getByRole('button', { name: /Tanya Dokumenku/ }).last())
    .toBeVisible();
  await page.getByRole('button', { name: /Tanya Dokumenku/ }).last().click();
  await expect(page.getByRole('heading', { name: /Tanya Dokumenku/ }))
    .toBeVisible();
  await expect(page.getByText(/tidak disimpan di mana pun/)).toBeVisible();
  await expect(page.getByText(/aturan tetap kata kunci \(bukan AI\)/))
    .toBeVisible();
  // Unggah dokumen teks contoh.
  const doc = [
    'Kedai Kopiku buka setiap hari jam tujuh pagi sampai sepuluh malam.',
    '',
    'Menu andalan kami kopi susu gula aren seharga delapan belas ribu rupiah.',
    '',
    'Alamat kedai di Jalan Kenanga nomor 12, dekat kampus dan stasiun.',
  ].join('\n');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'kedai.txt', mimeType: 'text/plain', buffer: Buffer.from(doc),
  });
  await expect(page.getByText(/siap ditanya/)).toBeVisible();
  // Tanya yang ada di dokumen: sumber potongan tampil apa adanya.
  await page.getByPlaceholder(/apa poin penting dokumen ini/)
    .fill('jam berapa kedai buka?');
  await page.getByRole('button', { name: /^Tanya$/ }).click();
  await expect(page.getByText(/Jawaban dan sumbernya/)).toBeVisible();
  await expect(page.getByText(/Sumber dari dokumenmu/)).toBeVisible();
  await expect(page.getByText(/jam tujuh pagi/).first()).toBeVisible();
  // Tanpa model: prompt siap pakai, bukan jawaban karangan.
  // Dengan model: jawaban model + catatan sumber. Keduanya jujur.
  await expect(page.locator('body')).toContainText(
    /Belum ada model AI lokal|Dijawab model lokal/);
  // Kata awam sinonim (v5.48.0): "duit" menemukan potongan
  // "seharga", kata cocoknya ditampilkan transparan.
  await page.getByPlaceholder(/apa poin penting dokumen ini/)
    .fill('berapa duit kopi susu gula aren?');
  await page.getByRole('button', { name: /^Tanya$/ }).click();
  await expect(page.getByText(/delapan belas ribu/).first())
    .toBeVisible();
  await expect(page.getByText(/Kata di dokumen yang cocok/))
    .toBeVisible();
  await expect(page.getByText(/seharga/).first()).toBeVisible();
  // English pada dokumen Indonesia juga menemukan potongannya.
  await page.getByPlaceholder(/apa poin penting dokumen ini/)
    .fill('what is the price of the coffee?');
  await page.getByRole('button', { name: /^Tanya$/ }).click();
  await expect(page.getByText(/kopi susu gula aren/).first())
    .toBeVisible();
  // Umpan sinonim di luar isi dokumen tetap tidak ditemukan.
  await page.getByPlaceholder(/apa poin penting dokumen ini/)
    .fill('berapa harga roket ke bulan?');
  await page.getByRole('button', { name: /^Tanya$/ }).click();
  await expect(page.getByText(/Tidak ditemukan di dokumen ini/))
    .toBeVisible();
  // Pertanyaan di luar isi dokumen: dinyatakan tidak ditemukan.
  await page.getByPlaceholder(/apa poin penting dokumen ini/)
    .fill('siapa presiden pertama Indonesia?');
  await page.getByRole('button', { name: /^Tanya$/ }).click();
  await expect(page.getByText(/Tidak ditemukan di dokumen ini/))
    .toBeVisible();
  // File salah ditolak bahasa awam.
  await page.locator('input[type="file"]').setInputFiles({
    name: 'jahat.exe', mimeType: 'application/octet-stream',
    buffer: Buffer.from('MZ bukan dokumen'),
  });
  await expect(page.getByText(/belum didukung/)).toBeVisible();
  // HP 360px tidak meluber ke samping.
  await page.setViewportSize({ width: 360, height: 740 });
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(360);
});

test('tanya dokumenku: simpan opt-in di browser, lanjutkan, hapus, batas 3', async ({ page }) => {
  const openDocQa = async () => {
    await openNavMore(page);
    await clickNav(page, /Tanya Dokumenku/);
    await expect(page.getByRole('heading', { name: /Tanya Dokumenku/ }))
      .toBeVisible();
  };
  const upload = async (name: string, text: string) => {
    await page.locator('input[type="file"]').setInputFiles({
      name, mimeType: 'text/plain', buffer: Buffer.from(text),
    });
    await expect(page.getByText(/siap ditanya/)).toBeVisible();
  };
  await page.goto('/');
  await openDocQa();
  await expect(page.getByText(/Bawaannya dokumenmu tidak disimpan/))
    .toBeVisible();
  // Bawaan: unggah tanpa menyimpan -> muat ulang -> tidak ada
  // daftar tersimpan, harus unggah lagi.
  await upload('kedai.txt',
    'Menu andalan kami kopi susu gula aren seharga delapan belas ribu rupiah. Kedai buka jam tujuh pagi.');
  await expect(page.getByText(/hanya potongan teksnya \(bukan file asli\)/))
    .toBeVisible();
  await expect(page.getByText(/di komputer bersama/)).toBeVisible();
  await page.reload();
  await openDocQa();
  await expect(page.getByText(/Dokumen tersimpan di browser ini/))
    .toHaveCount(0);
  // Simpan eksplisit -> muat ulang -> lanjutkan tanpa unggah ulang.
  await upload('kedai.txt',
    'Menu andalan kami kopi susu gula aren seharga delapan belas ribu rupiah. Kedai buka jam tujuh pagi.');
  await page.getByRole('button', { name: /Simpan di browser ini/ }).click();
  await expect(page.getByText(/tersimpan di browser ini\. Lain kali/))
    .toBeVisible();
  await expect(page.getByText(/Tersimpan di browser ini ✓/)).toBeVisible();
  // HP 360px: badge dokumen + daftar tersimpan tidak meluber.
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(
    () => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  await openDocQa();
  await expect(page.getByText(/Dokumen tersimpan di browser ini/))
    .toBeVisible();
  await expect(page.getByText(/kedai\.txt/)).toBeVisible();
  await page.getByRole('button', { name: /Lanjutkan dokumen ini/ }).click();
  await expect(page.getByText(/dibuka lagi/)).toBeVisible();
  await page.getByPlaceholder(/apa poin penting dokumen ini/)
    .fill('berapa duit kopi susu gula aren?');
  await page.getByRole('button', { name: /^Tanya$/ }).click();
  await expect(page.getByText(/Sumber dari dokumenmu/)).toBeVisible();
  await expect(page.getByText(/delapan belas ribu/).first()).toBeVisible();
  // Isi sampai batas 3; yang keempat ditolak jujur, tidak ada yang
  // terhapus diam-diam.
  await upload('sop.txt',
    'SOP dapur: cuci tangan sebelum masak dan catat stok tiap malam hari.');
  await page.getByRole('button', { name: /Simpan di browser ini/ }).click();
  await expect(page.getByText('Dokumen "sop.txt" tersimpan di browser ini.'))
    .toBeVisible();
  await upload('catatan.txt',
    'Catatan rapat: promo akhir pekan mulai Jumat dan berakhir Minggu malam.');
  await page.getByRole('button', { name: /Simpan di browser ini/ }).click();
  await expect(page.getByText('Dokumen "catatan.txt" tersimpan di browser ini.'))
    .toBeVisible();
  await upload('lain.txt',
    'Dokumen lain tentang jadwal piket karyawan setiap hari Senin pagi.');
  await page.getByRole('button', { name: /Simpan di browser ini/ }).click();
  await expect(page.getByText(/Sudah ada 3 dokumen tersimpan/))
    .toBeVisible();
  await expect(page.getByRole('button',
    { name: /Lanjutkan dokumen ini/ })).toHaveCount(3);
  // Hapus dengan konfirmasi -> muat ulang -> benar-benar hilang.
  await page.getByRole('button', { name: /Hapus dari browser ini/ })
    .first().click();
  await expect(page.getByText(/tidak bisa dikembalikan/)).toBeVisible();
  await page.getByRole('button', { name: /Ya, hapus/ }).click();
  await expect(page.getByText(/dihapus dari browser ini/)).toBeVisible();
  await page.reload();
  await openDocQa();
  await expect(page.getByRole('button',
    { name: /Lanjutkan dokumen ini/ })).toHaveCount(2);
  // HP 360px tidak meluber dengan daftar tersimpan tampil.
  await page.setViewportSize({ width: 360, height: 740 });
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(360);
});

test('pasang api gemini dari pengaturan tanpa kunci tampil', async ({ page }) => {
  // Kalimat bebas Beranda mengarahkan ke Pengaturan bagian ini.
  await page.goto('/');
  await page.getByPlaceholder(/aku mau jualan di tiktok/)
    .fill('pasang api gemini');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await page.getByRole('button',
    { name: /Pasang Gemini di Pengaturan/ }).click();
  await expect(page.getByRole('heading',
    { name: 'Model AI dari internet (opsional)' })).toBeVisible();
  await expect(page.getByText(/Tidak wajib/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Google AI Studio' }))
    .toBeVisible();
  // Tempel kunci contoh palsu -> simpan -> status tersamar, kunci
  // tidak tampil di mana pun di halaman.
  const keyField = page.getByPlaceholder(/Tempel kunci API di sini/);
  await keyField.fill('kunci-contoh-palsu-e2e');
  await page.getByRole('button', { name: /^Simpan$/ }).click();
  await expect(page.getByText(/Tersimpan di mesin ini/)).toBeVisible();
  await expect(page.getByText(/sudah terpasang/).first()).toBeVisible();
  await expect(page.getByText(/kunci ••••/)).toBeVisible();
  await expect(page.locator('body'))
    .not.toContainText('kunci-contoh-palsu-e2e');
  await expect(page.getByPlaceholder(/Sudah terpasang ••••/))
    .toHaveValue('');
  // Muat ulang: status tetap terpasang, kunci tetap tidak tampil.
  await page.reload();
  await page.getByRole('button', { name: 'Pengaturan', exact: true }).click();
  await expect(page.getByText(/kunci ••••/)).toBeVisible();
  await expect(page.locator('body'))
    .not.toContainText('kunci-contoh-palsu-e2e');
  // HP 360px tidak meluber.
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(
    () => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.setViewportSize({ width: 1280, height: 720 });
  // Hapus berkonfirmasi -> status hilang.
  await page.getByRole('button',
    { name: /Hapus kunci dari mesin ini/ }).click();
  await expect(page.getByText(/tidak bisa dikembalikan/)).toBeVisible();
  await page.getByRole('button', { name: /Ya, hapus kunci/ }).click();
  await expect(page.getByText(/Kunci dihapus dari mesin ini/))
    .toBeVisible();
  await expect(page.getByText(/kunci ••••/)).toHaveCount(0);
  // English: panel yang sama tampil berbahasa Inggris.
  await page.locator('.sidebar-foot select').selectOption('en');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading',
    { name: 'Internet AI model (optional)' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Test connection/ }))
    .toBeVisible();
});

test('panel api terkunci saat mesin lokal mati, kunci tidak terkirim', async ({ page }) => {
  // Tiru alamat web statis (GitHub Pages): status mesin lokal gagal
  // dimuat dengan 405. Form harus terkunci dan tidak boleh ada
  // request simpan/tes/hapus yang membawa kunci ke origin web.
  const requests: { method: string; body: string }[] = [];
  await page.route('**/api/settings/external-provider**', async (route) => {
    const req = route.request();
    requests.push({ method: req.method(), body: req.postData() ?? '' });
    await route.fulfill({
      status: 405, contentType: 'text/html', body: 'Method Not Allowed',
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Pengaturan/ }).click();
  const panel = page.locator('#settings-external-provider');
  await expect(panel.getByText(/Bagian ini terkunci karena mesin aplikasi lokal belum menyala/))
    .toBeVisible();
  await expect(panel.getByText(/Jangan isi kunci API di alamat web ini/))
    .toBeVisible();
  await expect(panel).not.toContainText('405');
  await expect(panel).not.toContainText('Permintaan gagal');
  // Seluruh form terkunci: layanan, nama model, kunci, urutan pakai,
  // Simpan, dan Tes koneksi. Alamat layanan tidak bisa dibuka karena
  // pilihan layanannya sendiri terkunci.
  await expect(panel.locator('select').nth(0)).toBeDisabled();
  await expect(panel.locator('select').nth(1)).toBeDisabled();
  await expect(panel.locator('input').nth(0)).toBeDisabled();
  await expect(panel.locator('input[type="password"]')).toBeDisabled();
  await expect(panel.getByRole('button', { name: /^Simpan$/ })).toBeDisabled();
  await expect(panel.getByRole('button', { name: /Tes koneksi/ })).toBeDisabled();
  // Klik paksa lewat DOM pun tidak mengirim apa pun.
  await panel.evaluate((el) => {
    el.querySelectorAll('button').forEach((b) => b.click());
  });
  await page.waitForTimeout(300);
  expect(requests.filter((r) => r.method !== 'GET')).toEqual([]);
  expect(requests.map((r) => r.body).join(' '))
    .not.toContain('kunci-contoh-palsu-offline');
  // HP 360px: pesan terkunci tidak meluber.
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(
    () => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.setViewportSize({ width: 1280, height: 720 });
  // English: pesan yang sama, tetap terkunci.
  await page.locator('.sidebar-foot select').selectOption('en');
  await page.getByRole('button', { name: /Settings/ }).click();
  await expect(panel.getByText(/This section is locked because the local app engine is not running yet/))
    .toBeVisible();
  await expect(panel.locator('input[type="password"]')).toBeDisabled();
  await expect(panel.getByRole('button', { name: /Test connection/ }))
    .toBeDisabled();
  expect(requests.filter((r) => r.method !== 'GET')).toEqual([]);
});

test('mesin mati di tengah jalan mengunci alamat dan hapus, tanpa 405 mentah', async ({ page }) => {
  // Status awal termuat (layanan custom terpasang), lalu tes koneksi
  // dijawab 405 seperti hosting statis/mesin mati: panel beralih
  // terkunci, kunci yang belum terkirim dibuang dari kolom, dan kode
  // mentah tidak ditampilkan.
  await page.route('**/api/settings/external-provider**', async (route) => {
    const req = route.request();
    if (req.method() === 'GET') {
      await route.fulfill({ json: {
        configured: true, source: 'settings', service: 'custom',
        service_label: 'Layanan lain yang kompatibel',
        base_url: 'https://contoh.invalid/v1', model: 'model-contoh',
        key_installed: true, key_masked: '••••', prefer_external: false,
        saved_in_settings: true,
        gemini_base_url: 'https://generativelanguage.googleapis.com/v1beta/openai',
        gemini_default_model: 'gemini-3.5-flash-lite', can_edit: true,
      } });
    } else {
      await route.fulfill({
        status: 405, contentType: 'text/html', body: 'Method Not Allowed',
      });
    }
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Pengaturan/ }).click();
  const panel = page.locator('#settings-external-provider');
  await expect(panel.getByText(/sudah terpasang/).first()).toBeVisible();
  const keyField = panel.locator('input[type="password"]');
  await keyField.fill('kunci-contoh-palsu-transisi');
  await panel.getByRole('button', { name: /Tes koneksi/ }).click();
  await expect(panel.getByText(/Bagian ini terkunci karena mesin aplikasi lokal belum menyala/))
    .toBeVisible();
  await expect(panel).not.toContainText('405');
  await expect(panel).not.toContainText('Permintaan gagal');
  await expect(keyField).toHaveValue('');
  // Layanan, alamat, model, kunci, urutan, simpan, tes, hapus: semua
  // terkunci.
  await expect(panel.locator('select').nth(0)).toBeDisabled();
  await expect(panel.locator('select').nth(1)).toBeDisabled();
  for (const input of await panel.locator('input').all()) {
    await expect(input).toBeDisabled();
  }
  await expect(panel.getByRole('button', { name: /^Simpan$/ })).toBeDisabled();
  await expect(panel.getByRole('button', { name: /Tes koneksi/ })).toBeDisabled();
  await expect(panel.getByRole('button',
    { name: /Hapus kunci dari mesin ini/ })).toBeDisabled();
});

test('tes koneksi berhasil sebelum simpan dinyatakan baru tes', async ({ page }) => {
  // Kebingungan nyata: tes model berhasil, tetapi tool masih bilang
  // belum ada model karena isian belum disimpan. Pesan sukses tes
  // atas isian belum tersimpan harus menyuruh klik Simpan, bukan
  // terdengar seperti layanan sudah aktif dipakai tool.
  let saved = false;
  await page.route('**/api/settings/external-provider**', async (route) => {
    const req = route.request();
    const status = saved ? {
      configured: true, source: 'settings', service: 'gemini',
      service_label: 'Gemini (Google)',
      base_url: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: 'gemini-3.5-flash-lite', key_installed: true,
      key_masked: '••••', prefer_external: true,
      saved_in_settings: true,
      gemini_base_url: 'https://generativelanguage.googleapis.com/v1beta/openai',
      gemini_default_model: 'gemini-3.5-flash-lite', can_edit: true,
    } : {
      configured: false, source: 'none', service: '', service_label: '',
      base_url: '', model: '', key_installed: false, key_masked: '',
      prefer_external: false, saved_in_settings: false,
      gemini_base_url: 'https://generativelanguage.googleapis.com/v1beta/openai',
      gemini_default_model: 'gemini-3.5-flash-lite', can_edit: true,
    };
    if (req.method() === 'GET') {
      await route.fulfill({ json: status });
    } else if (req.url().endsWith('/test')) {
      await route.fulfill({ json: {
        ok: true, code: 'ok', message: '',
        service_label: 'Gemini (Google)',
        model: 'gemini-3.5-flash-lite',
      } });
    } else if (req.method() === 'PUT') {
      saved = true;
      await route.fulfill({ json: { ...status, configured: true,
        source: 'settings', service: 'gemini',
        service_label: 'Gemini (Google)',
        model: 'gemini-3.5-flash-lite', key_installed: true,
        key_masked: '••••', prefer_external: true,
        saved_in_settings: true } });
    } else {
      await route.fulfill({ json: status });
    }
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Pengaturan/ }).click();
  const panel = page.locator('#settings-external-provider');
  await panel.locator('input[type="password"]')
    .fill('kunci-contoh-palsu-tes-dulu');
  // Peringatan belum disimpan tampil sebelum tes pun.
  await expect(panel.getByText(/Ada isian yang belum disimpan/))
    .toBeVisible();
  await panel.getByRole('button', { name: /Tes koneksi/ }).click();
  await expect(panel.getByText(/ini baru tes — belum tersimpan/))
    .toBeVisible();
  await expect(panel.getByText(/Klik Simpan sekarang/)).toBeVisible();
  await expect(panel).not.toContainText('Tool AI siap memakai');
  await expect(page.locator('body')).not.toContainText(
    'kunci-contoh-palsu-tes-dulu');
  // Simpan: peringatan hilang, status terpasang tampil.
  await panel.getByRole('button', { name: /^Simpan$/ }).click();
  await expect(panel.getByText(/Tersimpan di mesin ini/)).toBeVisible();
  await expect(panel.getByText(/Ada isian yang belum disimpan/))
    .toHaveCount(0);
  // Tes lagi sesudah tersimpan: barulah dinyatakan siap dipakai tool.
  await panel.getByRole('button', { name: /Tes koneksi/ }).click();
  await expect(panel.getByText(/Tool AI siap memakai layanan ini/))
    .toBeVisible();
  // English: peringatan yang sama saat model diubah belum disimpan.
  await page.locator('.sidebar-foot select').selectOption('en');
  await page.getByRole('button', { name: /Settings/ }).click();
  await panel.getByLabel(/Model name/).fill('gemini-model-lain');
  await expect(panel.getByText(/You have unsaved entries/)).toBeVisible();
});


test('home chat without model suggests tools, persists, and clears', async ({ page }) => {
  await page.route('**/api/models', async (route) => {
    await route.fulfill({ json: {
      ollama: { available: false, models: [] },
      external: { available: false }, ram_gb: 8, recommendations: [],
    } });
  });
  await page.route('**/api/chat', async (route) => {
    await route.fulfill({ json: {
      ok: false, code: 'no_model', reply: '', provider: '', model: '',
      service_label: '', external: false,
      message: 'Belum ada model AI yang siap menjawab.',
    } });
  });
  await page.goto('/');
  await expect(page.getByRole('heading',
    { name: /Ngobrol dulu, mau buat apa/ })).toBeVisible();
  const box = page.getByPlaceholder(/aku mau jualan di tiktok/);
  await box.fill('aku mau jualan di tiktok');
  await box.press('Enter');
  await expect(page.locator('.chat-row.user').last())
    .toContainText('aku mau jualan di tiktok');
  await expect(page.locator('.chat-row.assistant').last())
    .toContainText('Saran aturan tetap, bukan AI');
  await expect(page.locator('.chat-row.assistant').last()
    .getByText('Affiliate Caption Generator')).toBeVisible();
  // Shift+Enter membuat baris baru, bukan mengirim.
  await box.fill('baris pertama');
  await box.press('Shift+Enter');
  await box.type('baris kedua');
  await expect(box).toHaveValue(/baris pertama\nbaris kedua/);
  await page.reload();
  await expect(page.locator('.chat-row.user').last())
    .toContainText('aku mau jualan di tiktok');
  await page.getByRole('button', { name: /Percakapan baru/ }).click();
  await page.getByRole('button', { name: /Ya, hapus/ }).click();
  await expect(page.locator('.chat-row')).toHaveCount(0);
  await expect(page.getByText(/Ceritakan kebutuhanmu/)).toBeVisible();
  // Permintaan bantuan samar mendapat pilihan penjelas yang bisa diklik.
  await page.getByRole('button', { name: /bantuin dong/ }).click();
  await expect(page.locator('.chat-row.assistant').last())
    .toContainText(/Biar sarannya pas/);
});

test('home chat labels an external model answer honestly', async ({ page }) => {
  await page.route('**/api/models', async (route) => {
    await route.fulfill({ json: {
      ollama: { available: false, models: [] },
      external: { available: true, service_label: 'Gemini (Google)' },
      ram_gb: 8, recommendations: [],
    } });
  });
  await page.route('**/api/chat', async (route) => {
    await route.fulfill({ json: {
      ok: true, code: 'ok',
      reply: 'Mulai dari hook yang jelas, lalu buka tool di bawah.',
      provider: 'openai-compatible', model: 'gemini-3.5-flash-lite',
      service_label: 'Gemini (Google)', external: true, message: '',
    } });
  });
  await page.goto('/');
  await expect(page.getByText(/Siap menjawab dengan Gemini/)).toBeVisible();
  await page.getByPlaceholder(/aku mau jualan di tiktok/)
    .fill('bikinin hook jualan kopi');
  await page.getByRole('button', { name: /Kirim pesan/ }).click();
  await expect(page.locator('.chat-row.assistant').last())
    .toContainText('Mulai dari hook yang jelas');
  await expect(page.locator('.chat-row.assistant').last())
    .toContainText('Pesanmu dikirim ke layanan internet itu');
});

test('custom theme preset and own background photo persist locally', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Pengaturan/ }).click();
  const panel = page.locator('#settings-theme');
  await expect(panel.getByText('Tema & foto latar')).toBeVisible();
  await panel.getByRole('radio', { name: /Samudra/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'ocean-dark');
  const input = panel.locator('input[type="file"]');
  await input.setInputFiles({
    name: 'bukan-gambar.txt', mimeType: 'text/plain',
    buffer: Buffer.from('ini bukan gambar'),
  });
  await expect(panel.getByText(/File itu bukan gambar/)).toBeVisible();
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await input.setInputFiles({
    name: 'foto-latar.png', mimeType: 'image/png', buffer: png,
  });
  await expect(panel.getByText(/Foto latar diterapkan/)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-custom-bg', 'on');
  await expect(panel.locator('.theme-preview img')).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'ocean-dark');
  await expect(page.locator('html')).toHaveAttribute('data-custom-bg', 'on');
  await page.getByRole('button', { name: /Pengaturan/ }).click();
  await panel.getByRole('button', { name: /Hapus foto/ }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-custom-bg', 'on');
  await panel.getByRole('button', { name: /Kembali ke bawaan/ }).click();
  await expect(page.locator('html'))
    .toHaveAttribute('data-preset', 'clean-light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('media lab previews image and audio results beside download', async ({ page }) => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  const rate = 8000; const samples = rate;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(samples * 2, 40);
  await page.route('**/api/media/convert', async (route) => {
    const body = route.request().postDataBuffer()?.toString('latin1') ?? '';
    if (body.includes('extract-audio-mp3')) {
      await route.fulfill({
        contentType: 'audio/wav', body: wav,
        headers: { 'Content-Disposition': 'attachment; filename="ace-hasil.wav"' },
      });
    } else {
      await route.fulfill({
        contentType: 'image/png', body: png,
        headers: { 'Content-Disposition': 'attachment; filename="ace-hasil.png"' },
      });
    }
  });
  await page.goto('/');
  await openNavMore(page);
  await clickNav(page, /Olah file & media/);
  await page.locator('#media-panel-main input[type="file"]').setInputFiles({
    name: 'foto.png', mimeType: 'image/png', buffer: png,
  });
  const operation = page.locator(
    'select:has(option[value="image-convert-png"])');
  await operation.selectOption('image-convert-png');
  const imageDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: /Proses & Unduh Hasil/ }).click();
  await imageDownload;
  const results = page.locator('#media-results-panel');
  await expect(results.getByText('Hasil Media Terakhir')).toBeVisible();
  await expect(results.locator('img')).toBeVisible();
  await expect(results.getByRole('link', { name: /Lihat ukuran penuh/ }))
    .toBeVisible();
  await operation.selectOption('extract-audio-mp3');
  const audioDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: /Proses & Unduh Hasil/ }).click();
  await audioDownload;
  const audio = results.locator('audio').first();
  await expect(audio).toBeVisible();
  await expect(audio).toHaveJSProperty('controls', true);
  // Antrean batch juga bisa melihat hasil tanpa mengunduh lagi.
  const batch = page.locator('#media-panel-batch-queue');
  await operation.selectOption('image-convert-png');
  await batch.locator('input[type="file"]').setInputFiles({
    name: 'foto-batch.png', mimeType: 'image/png', buffer: png,
  });
  await expect(batch.getByText('selesai')).toBeVisible();
  await batch.getByRole('button', { name: /Lihat hasil/ }).click();
  await expect(batch.locator('.media-preview img')).toBeVisible();
});

test('chat theme and media preview fit a 360px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await expect(page.locator('.home-chat')).toBeVisible();
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth
      - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: /Buka menu|Menu/ }).first().click()
    .catch(() => {});
  await page.getByRole('button', { name: /Pengaturan/ }).click();
  await expect(page.locator('#settings-theme')).toBeVisible();
  const settingsOverflow = await page.evaluate(() =>
    document.documentElement.scrollWidth
      - document.documentElement.clientWidth);
  expect(settingsOverflow).toBeLessThanOrEqual(0);
});

test('kunci tersimpan ke tujuan berbeda butuh konfirmasi eksplisit', async ({ page }) => {
  const status = {
    configured: true, source: 'settings', service: 'gemini',
    service_label: 'Gemini (Google)', base_url: '', model: 'gemini-3.5-flash-lite',
    key_installed: true, key_masked: '••••', prefer_external: false,
    saved_in_settings: true,
    gemini_base_url: 'https://generativelanguage.googleapis.com/v1beta',
    gemini_default_model: 'gemini-3.5-flash-lite', can_edit: true,
  };
  const puts: Record<string, unknown>[] = [];
  await page.route('**/api/settings/external-provider', async (route) => {
    if (route.request().method() === 'PUT') {
      puts.push(route.request().postDataJSON() as Record<string, unknown>);
      await route.fulfill({ json: { ...status, service: 'custom',
        service_label: 'Layanan lain', base_url: 'https://tujuan-baru.example/v1' } });
      return;
    }
    await route.fulfill({ json: status });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Pengaturan', exact: true }).click();
  await expect(page.getByText(/kunci ••••/)).toBeVisible();
  // Ganti tujuan ke layanan lain, kolom kunci tetap kosong.
  await page.locator('#settings-external-provider select').first()
    .selectOption('custom');
  await page.getByLabel('Alamat layanan')
    .fill('https://tujuan-baru.example/v1');
  await page.getByRole('button', { name: /^Simpan$/ }).click();
  // Konfirmasi muncul dan belum ada yang terkirim.
  await expect(page.getByText(/kunci yang sudah tersimpan akan dipakai/))
    .toBeVisible();
  await expect(page.getByText(/tujuan-baru\.example/)).toBeVisible();
  expect(puts).toEqual([]);
  // Batal: tetap tidak mengirim apa pun.
  await page.getByRole('button', { name: 'Batal', exact: true }).click();
  await expect(page.getByText(/kunci yang sudah tersimpan akan dipakai/))
    .toHaveCount(0);
  expect(puts).toEqual([]);
  // Simpan lagi lalu konfirmasi: terkirim dengan confirm_key_reuse.
  await page.getByRole('button', { name: /^Simpan$/ }).click();
  await page.getByRole('button',
    { name: /Ya, pakai kunci tersimpan ke tujuan baru/ }).click();
  await expect(page.getByText(/Tersimpan di mesin ini/)).toBeVisible();
  expect(puts).toHaveLength(1);
  expect(puts[0].confirm_key_reuse).toBe(true);
  expect(puts[0].api_key).toBe('');
});
