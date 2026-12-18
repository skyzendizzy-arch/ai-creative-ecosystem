import { defineConfig } from '@playwright/test';

// E2E: real backend (temp data dir) + built frontend preview.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  use: { baseURL: 'http://127.0.0.1:4173', locale: 'id-ID' },
  webServer: [
    {
      command:
        'ACE_DATA_DIR=/tmp/ace-e2e-data ../backend/.venv/bin/uvicorn app.main:app --port 8000',
      cwd: '../backend',
      url: 'http://127.0.0.1:8000/api/health',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'npm run build && npm run preview -- --port 4173 --host 127.0.0.1',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
