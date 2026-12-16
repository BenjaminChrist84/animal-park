import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the build also works under a GitHub Pages sub-path.
  base: './',
  // Three.js alone is about 600 kB; one bundle is fine for this app.
  build: { chunkSizeWarningLimit: 800 },
  // Agent worktrees under .claude/ hold copies of the tests; run only our own.
  test: { exclude: ['**/node_modules/**', '.claude/**'] },
});
