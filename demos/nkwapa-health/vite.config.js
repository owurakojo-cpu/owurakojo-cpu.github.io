import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// Builds the real app's screens. Only the server is swapped for server.js.
export default defineConfig({
  root: here('.'),
  base: './',
  publicDir: false,
  plugins: [vue()],
  define: { 'import.meta.env.VITE_HASH_ROUTES': 'true' },
  resolve: {
    alias: { '@': here('../../../honors-project/honors-project/frontend/src') },
    dedupe: ['vue', 'pinia', 'vue-router'],
  },
  build: { outDir: here('../../public/demo/nkwapa-health'), emptyOutDir: true },
});
