import { expect, test } from '@playwright/test';

const job = {
  id: 'job-uji',
  source_host: 'media.example',
  source_name: 'video-saya.mp4',
  duration_seconds: 90,
  size_bytes: 123456,
  transcript_status: 'ready',
  transcript_language: 'id',
  method: 'transcript-rule-based',
  metadata: { transcript_note: '', retention_hours: 24 },
  expires_at: '2026-12-22T00:00:00Z',
  suggestions: [{
    rank: 1,
    start: 10,
    end: 48,
    duration: 38,
    score: 86.5,
    score_breakdown: {
      hook: 18, completeness: 14, energy: 7, clarity: 18,
      rhythm: 9, duration: 14, context: 6.5,
    },
    score_weights: {
      hook: 20, completeness: 15, energy: 10, clarity: 20,
      rhythm: 10, duration: 15, context: 10,
    },
    reasons: ['Dibuka dengan pertanyaan', 'Berakhir di akhir kalimat'],
    reason_codes: [
      { code: 'opening_question', value: '' },
      { code: 'complete_ending', value: '' },
    ],
    title: 'Kenapa 90 persen kreator gagal di awal?',
    transcript: 'Kenapa 90 persen kreator gagal di awal? Karena hook pertamanya tidak jelas.',
    srt: '1\n00:00:00,000 --> 00:00:03,000\nKenapa gagal?\n',
    has_captions: true,
    method: 'transcript-rule-based',
  }],
};

function readinessBody(ffmpegReady: boolean, transcriptionReady: boolean) {
  return {
    ram_gb: 8, disk_free_gb: 50,
    ready_count: Number(ffmpegReady) + Number(transcriptionReady),
    total_count: 2,
    parts: [
      {
        key: 'ffmpeg', name: 'FFmpeg', ready: ffmpegReady,
        detail: ffmpegReady ? 'FFmpeg terdeteksi.' : 'FFmpeg belum terdeteksi.',
        next_step: ffmpegReady ? ''
          : 'Klik dua kali pasang-media.bat di folder aplikasi, lalu nyalakan ulang aplikasi.',
      },
      {
        key: 'transcription', name: 'Transkripsi', ready: transcriptionReady,
        detail: transcriptionReady
          ? 'Transkripsi lokal siap.' : 'Transkripsi lokal belum terpasang.',
        next_step: transcriptionReady ? ''
          : 'Klik dua kali pasang-media.bat di folder aplikasi, lalu nyalakan ulang aplikasi.',
      },
    ],
  };
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/readiness', async (route) => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify(readinessBody(true, true)),
    });
  });
  await page.route('**/api/media/url-clipper/analyze', async (route) => {
    const body = route.request().postDataJSON() as { url: string };
    if (body.url.includes('youtube.com')) {
      await route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify({
          detail: 'Tautan halaman YouTube/TikTok/Instagram dan platform sejenis belum didukung.',
        }),
      });
      return;
    }
    // Kontrak baru: analyze mengembalikan job segera dengan tahap
    // nyata; hasil siap diambil lewat polling GET.
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...job, status: 'transcribing', stage: 'transcribing',
        suggestions: [],
      }),
    });
  });
  let polls = 0;
  await page.route('**/api/media/url-clipper/job-uji', async (route) => {
    if (route.request().method() === 'DELETE') {
      await route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
      return;
    }
    if (route.request().method() === 'GET') {
      polls += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(polls < 2
          ? { ...job, status: 'scoring', stage: 'scoring', suggestions: [] }
          : { ...job, status: 'ready', stage: 'ready' }),
      });
      return;
    }
    await route.continue();
  });
  await page.route('**/api/media/url-clipper/job-uji/render', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'video/mp4',
      headers: {
        'Content-Disposition': 'attachment; filename="ace-url-clip-1.mp4"',
      },
      body: Buffer.from('fake-mp4-for-preview-download'),
    });
  });
});

test('home video path opens URL clipper and ranked result renders', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Video & Clipper/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Clipper dari URL' })).toBeVisible();
  // Status kesiapan media bahasa awam tampil sebelum form/tombol.
  await expect(page.getByText('Kesiapan media di komputer ini')).toBeVisible();
  await expect(page.getByText('FFmpeg siap', { exact: true })).toBeVisible();
  await expect(page.getByText('Transkripsi siap', { exact: true })).toBeVisible();
  const readinessBox = await page.locator('.media-readiness').boundingBox();
  const formBoxEarly = await page.locator('.url-clipper-form').boundingBox();
  expect(readinessBox).not.toBeNull();
  expect(formBoxEarly).not.toBeNull();
  expect(readinessBox!.y).toBeLessThan(formBoxEarly!.y);
  await expect(page.getByText('Pembuat video kita sendiri')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Video generatif AI dari teks' })).toBeVisible();
  await expect(page.getByText(/bukan video generatif AI dari teks/)).toBeVisible();

  const analyze = page.getByRole('button', { name: 'Analisis video' });
  await page.getByLabel('Tautan file video langsung').fill('https://media.example/video-saya.mp4');
  await expect(analyze).toBeDisabled();
  await page.getByLabel(/Video ini milik saya/).check();
  await expect(analyze).toBeEnabled();
  // Form URL tepat sesudah lead, di atas kartu Buat Video/generatif.
  const formBox = await page.locator('.url-clipper-form').boundingBox();
  const gridBox = await page.locator('.video-maker-grid').boundingBox();
  expect(formBox).not.toBeNull();
  expect(gridBox).not.toBeNull();
  expect(formBox!.y).toBeLessThan(gridBox!.y);
  await analyze.click();

  // Progres tahap nyata + waktu berjalan + peringatan jangan tutup,
  // tanpa persen palsu, sebelum hasil siap.
  const progress = page.locator('[aria-live="polite"]');
  await expect(progress).toContainText(/Membuat transkrip ucapan|Menilai bagian/);
  await expect(progress).toContainText(/Sudah berjalan \d\d:\d\d/);
  await expect(progress).toContainText(/beberapa menit/);
  await expect(progress).toContainText(/Jangan tutup halaman ini/);
  await expect(progress).not.toContainText('%');

  await expect(page.getByRole('heading', { name: 'Klip berperingkat' })).toBeVisible();
  await expect(page.getByText('Skor potensi, bukan jaminan viral.')).toBeVisible();
  await expect(page.getByText('Hook pembuka')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Kenapa 90 persen kreator gagal di awal?' })).toBeVisible();
  await page.getByRole('button', { name: 'Pratinjau & render 9:16' }).click();
  await expect(page.getByRole('link', { name: 'Unduh hasil' })).toBeVisible();
});

test('make video page starts directly at step one', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Video & Clipper/ }).first().click();
  await page.getByRole('button', { name: 'Buat dari naskah & gambar' }).click();
  const start = page.getByRole('button', {
    name: 'Mulai Langkah 1 — Tulis Naskah',
  });
  await expect(start).toBeVisible();
  await start.click();
  await expect(page.locator('#sv-langkah1 textarea')).toBeFocused();
});

test('platform link is rejected honestly and upload alternative stays visible', async ({ page }) => {
  await page.goto('/');
  const search = page.getByPlaceholder(/Cari hasil atau tool/);
  await search.click();
  await page.getByRole('option', { name: /Clipper dari URL/ }).click();
  await page.getByLabel('Tautan file video langsung')
    .fill('https://www.youtube.com/watch?v=abc');
  await page.getByLabel(/Video ini milik saya/).check();
  await page.getByRole('button', { name: 'Analisis video' }).click();
  await expect(page.getByRole('alert')).toContainText('belum didukung');
  await expect(page.getByRole('button', { name: 'Unggah file saja' })).toBeVisible();
});

test('FFmpeg belum siap: Analisis nonaktif + arahan pasang-media.bat', async ({ page }) => {
  await page.route('**/api/readiness', async (route) => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify(readinessBody(false, true)),
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Video & Clipper/ }).first().click();
  await expect(page.getByText('FFmpeg belum siap', { exact: true })).toBeVisible();
  await expect(page.getByText(/Klik dua kali pasang-media\.bat di folder aplikasi/)).toBeVisible();
  await expect(page.getByText(/nyalakan ulang aplikasi\. Tidak perlu restart komputer/)).toBeVisible();
  await expect(page.locator('body')).not.toContainText('pip install');
  await expect(page.locator('body')).not.toContainText('ffmpeg.org');
  await page.getByLabel('Tautan file video langsung')
    .fill('https://media.example/video-saya.mp4');
  await page.getByLabel(/Video ini milik saya/).check();
  await expect(page.getByRole('button', { name: 'Analisis video' })).toBeDisabled();
});

test('transkripsi belum siap: tetap boleh analisis tanpa transkrip', async ({ page }) => {
  await page.route('**/api/readiness', async (route) => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify(readinessBody(true, false)),
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Video & Clipper/ }).first().click();
  await expect(page.getByText('FFmpeg siap', { exact: true })).toBeVisible();
  await expect(page.getByText('Transkripsi belum siap', { exact: true })).toBeVisible();
  await expect(page.getByText(/Kamu tetap bisa menganalisis: klip dinilai tanpa transkrip/)).toBeVisible();
  await expect(page.getByText(/isi ucapan belum dinilai/)).toBeVisible();
  await page.getByLabel('Tautan file video langsung')
    .fill('https://media.example/video-saya.mp4');
  await page.getByLabel(/Video ini milik saya/).check();
  await expect(page.getByRole('button', { name: 'Analisis video' })).toBeEnabled();
});

test('URL clipper fits phone width and English mode', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('ace-lang', 'en'));
  await page.reload();
  await page.getByRole('button', { name: /Video & Clipper/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Clipper from URL' })).toBeVisible();
  await expect(page.getByText('Media readiness on this computer')).toBeVisible();
  await expect(page.getByText('FFmpeg is ready', { exact: true })).toBeVisible();
  await expect(page.getByText('Transcription is ready', { exact: true })).toBeVisible();
  await expect(page.getByText('Our own video maker')).toBeVisible();
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
});

test('edisi publik fail-closed: tanpa form dan tanpa cek kesiapan', async ({ page }) => {
  let readinessCalls = 0;
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const json = (body: unknown) => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify(body),
    });
    if (url.pathname === '/api/readiness') {
      readinessCalls += 1;
      return json(readinessBody(true, true));
    }
    if (url.pathname === '/api/auth/status') {
      return json({
        auth_enabled: true, edition: 'public',
        usage: {
          requests_used: 0, requests_limit: 10, requests_remaining: 10,
          units_used: 0, units_limit: 10000, units_remaining: 10000,
        },
        user: { id: 'u1', username: 'sky', role: 'user' },
      });
    }
    if (url.pathname === '/api/health') {
      return json({ ok: true, edition: 'public', version: '5.62.1' });
    }
    if (url.pathname === '/api/projects') return json({ projects: [] });
    if (url.pathname === '/api/executions') {
      return json({ executions: [], total: 0, matched: 0, studio_counts: {} });
    }
    if (url.pathname === '/api/skills') return json({ skills: [] });
    if (url.pathname === '/api/workflows') return json({ workflows: [] });
    if (url.pathname === '/api/schedules') return json({ schedules: [] });
    return json({});
  });
  await page.goto('/');
  await expect(page.getByText('Edisi publik · AI terpusat')).toBeVisible();
  // Clipper tidak ditawarkan di navigasi/pencarian publik, jadi tidak
  // ada form, tombol analisis, panel kesiapan, atau cek kesiapan.
  await expect(page.getByRole('button', { name: 'Clipper dari URL' })).toHaveCount(0);
  const search = page.getByPlaceholder(/Cari hasil atau/);
  await search.click();
  await search.fill('Clipper dari URL');
  await expect(page.getByRole('option', { name: /Clipper dari URL/ })).toHaveCount(0);
  await expect(page.getByLabel('Tautan file video langsung')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Analisis video' })).toHaveCount(0);
  await expect(page.locator('.media-readiness')).toHaveCount(0);
  expect(readinessCalls).toBe(0);
});
