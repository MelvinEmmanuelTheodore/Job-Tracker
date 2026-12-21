import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use relative base path ('./') by default so the app works seamlessly on
// GitHub Pages project sites (/<repo>/), custom domains, and local preview.
// Can be overridden via VITE_BASE_PATH if needed.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});

