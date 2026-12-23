import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: '0.0.0.0',
  },
  preview: {
    host: '0.0.0.0',
  },
  build: {
    target: 'es2022',
    // three.js je jedan veliki chunk; upozorenje o veličini nam nije korisno.
    chunkSizeWarningLimit: 800,
  },
});
