import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the build also works under a GitHub Pages sub-path.
  base: './',
  // Three.js gets a file of its own: it changes only with a Three.js update, so the
  // browser keeps it cached while our own code changes. Each mini-game is loaded
  // only at its stand (src/minigames/registry.js).
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] },
      },
    },
  },
  // Agent worktrees under .claude/ hold copies of the tests; run only our own.
  test: { exclude: ['**/node_modules/**', '.claude/**'] },
});
