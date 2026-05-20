import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // Ensures relative assets are loaded correctly on GitHub Pages
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
});
