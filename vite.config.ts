import { defineConfig } from 'vite';

// GitHub Pages serves the site from /mazes-and-magic/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/mazes-and-magic/' : '/',
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
}));
