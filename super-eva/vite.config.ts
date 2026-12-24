import { defineConfig } from 'vite';

// Relative base so the game works at any GitHub Pages path, e.g.
// https://<user>.github.io/<repo>/ or https://<user>.github.io/web-games/super-eva/
export default defineConfig({
  base: './',
  server: {
    host: true,
  },
  preview: {
    host: true,
  },
  build: {
    target: 'es2022',
    // Phaser is one large bundle; the warning is not useful for this single-page game.
    chunkSizeWarningLimit: 1400,
  },
});
