import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

// E2E deterministik: backend nyata dengan folder data sementara yang selalu
// baru (tidak mewarisi sisa run sebelumnya) + frontend hasil build.
// Server lama tidak pernah dipakai ulang, dan tes berjalan serial (workers=1)
// karena semuanya berbagi satu backend/folder data yang sama.
// Di CI, ACE_E2E_UVICORN dapat menunjuk uvicorn dari Python sistem.
const dataDir = mkdtempSync(join(tmpdir(), 'ace-e2e-data-'));
const uvicorn = process.env.ACE_E2E_UVICORN ?? '../backend/.venv/bin/uvicorn';

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  timeout: 60_000,
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4173', locale: 'id-ID' },
  webServer: [
    {
      command: `ACE_DATA_DIR=${dataDir} ${uvicorn} app.main:app --host 127.0.0.1 --port 8000`,
      cwd: '../backend',
      url: 'http://127.0.0.1:8000/api/health',
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run build && npm run preview -- --port 4173 --host 127.0.0.1',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
