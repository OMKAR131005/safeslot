import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Same origin for the browser, so the login cookie works without CORS.
    proxy: { '/api': 'http://127.0.0.1:5050' },
  },
});
