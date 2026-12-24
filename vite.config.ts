import { defineConfig } from 'vite';

// GitHub Pages serves the site from /mazes-and-magic/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/mazes-and-magic/' : '/',
  // A session's worktree uses the packages of the main folder, three levels up (scripts/deps.mjs).
  server: { fs: { allow: ['.', '../../../node_modules'] } },
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
}));
