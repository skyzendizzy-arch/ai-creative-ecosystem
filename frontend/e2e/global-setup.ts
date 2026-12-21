import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Fail-fast sebelum tes pertama: backend yang menjawab harus versi
// yang sama dengan frontend dan edisi lokal tanpa kunci auth, supaya
// server basi/salah edisi tidak mencemari seluruh suite diam-diam.
// webServer Playwright (reuseExistingServer: false) menjamin server
// baru; pemeriksaan ini menangkap ketidakcocokan versi/edisi.
export default async function globalSetup() {
  const here = dirname(fileURLToPath(import.meta.url));
  const pkg = JSON.parse(
    readFileSync(join(here, '..', 'package.json'), 'utf8')) as
    { version: string };

  const deadline = Date.now() + 60_000;
  let health: { version?: string; edition?: string } | null = null;
  while (Date.now() < deadline) {
    try {
      const resp = await fetch('http://127.0.0.1:8000/api/health');
      if (resp.ok) {
        health = await resp.json() as { version?: string; edition?: string };
        break;
      }
    } catch { /* backend belum siap, coba lagi */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!health) {
    throw new Error('E2E: backend tidak menjawab /api/health dalam 60 detik.');
  }
  if (health.version !== pkg.version) {
    throw new Error(
      `E2E: versi backend (${health.version ?? '?'}) tidak sama dengan `
      + `frontend (${pkg.version}) — kemungkinan server basi. `
      + 'Hentikan server lama lalu jalankan ulang.');
  }
  const authResp = await fetch('http://127.0.0.1:8000/api/auth/status');
  if (!authResp.ok) {
    throw new Error(`E2E: /api/auth/status menjawab ${authResp.status}.`);
  }
  const auth = await authResp.json() as {
    auth_enabled?: boolean; edition?: string; user?: unknown;
  };
  if (auth.edition && auth.edition !== 'local') {
    throw new Error(
      `E2E: edisi backend "${auth.edition}", suite ini menguji edisi lokal `
      + '(edisi publik di-mock per tes). Periksa ACE_EDITION.');
  }
  if (auth.auth_enabled && !auth.user) {
    throw new Error(
      'E2E: auth aktif dan terkunci pada folder data baru — '
      + 'suite mengasumsikan edisi lokal terbuka.');
  }
}
