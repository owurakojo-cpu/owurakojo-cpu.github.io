import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: here('.'),
  base: './',
  publicDir: false,
  plugins: [vue()],
  resolve: {
    alias: {
      '@/services/firestoreService': here('./server.js'),
      'firebase/firestore': here('./firestore.js'),
      '@': here('./app/src'),
    },
    dedupe: ['vue', 'pinia', 'vue-router'],
  },
  build: { outDir: here('../../public/demo/mailroom'), emptyOutDir: true },
});
