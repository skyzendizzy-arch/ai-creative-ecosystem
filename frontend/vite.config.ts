import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The catalog lives in ../shared (single source of truth with the backend),
// so the dev server is allowed to read one level up.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    fs: { allow: ['..'] },
    proxy: { '/api': 'http://localhost:8000' },
  },
});
