import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const app = here('../../../csci432-code/project2/src');

// The demo is one page, so its addresses go after a #. Changed while building; the app's own file stays as it is.
const hashAddresses = {
  name: 'statshub-demo-addresses',
  enforce: 'pre',
  transform(code, id) {
    if (id !== `${app}/router/index.js`) return;
    const from = 'createWebHistory(import.meta.env.BASE_URL)';
    if (!code.includes(from)) this.error('StatsHub changed how it handles addresses, so the demo needs updating.');
    return code.replace(from, 'createWebHashHistory()').replace('createWebHistory', 'createWebHashHistory');
  },
};

export default defineConfig({
  root: here('.'),
  base: './',
  publicDir: false,
  plugins: [hashAddresses, vue()],
  resolve: { alias: { '@': app }, dedupe: ['vue', 'pinia', 'vue-router'] },
  build: { outDir: here('../../public/demo/statshub'), emptyOutDir: true },
});
