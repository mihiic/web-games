import { defineConfig } from "vite";

export default defineConfig({
  // Relative base so the built game can be served from any directory or sub-path.
  base: "./",
  build: {
    // The PixiJS + Pixi3D engine baseline is already ~635 kB minified; keep the
    // build output clean without hiding real growth above that.
    chunkSizeWarningLimit: 750,
  },
});
