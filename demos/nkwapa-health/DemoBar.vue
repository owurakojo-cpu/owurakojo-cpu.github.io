<script setup>
import { computed } from 'vue';
import { useUserStore } from '@/stores/user';
import { become, reset } from './server.js';

const store = useUserStore();
const people = [['ama', 'Patient'], ['kwame', 'Doctor'], ['efua', 'Preceptor']];
const current = computed(() => store.user?.id);

function reopen(hash) {
  location.hash = hash;
  location.reload();
}
function use(id) {
  become(id);
  reopen('#/main');
}
function startOver() {
  reset();
  reopen('#/');
}
</script>

<template>
  <aside class="demo-bar" aria-label="Demo controls">
    <a href="../../work/nkwapa-health/">Back to portfolio</a>
    <p>This is a demo with made-up people. Nothing you type is sent anywhere.</p>
    <div>
      <span>Use it as</span>
      <button v-for="[userId, label] in people" :key="userId" :aria-pressed="current === userId" @click="use(userId)">{{ label }}</button>
      <button class="plain" @click="startOver">Start over</button>
    </div>
  </aside>
</template>

<style scoped>
.demo-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 24px; padding: 10px 16px; background: #1d1029; color: #fff; font: 500 14px/1.4 Inter, system-ui, sans-serif; }
p { margin: 0; }
a { color: #fff; }
div { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
button { font: inherit; padding: 6px 12px; border: 1px solid #fff; border-radius: 6px; background: transparent; color: #fff; cursor: pointer; }
button:hover, button[aria-pressed="true"] { background: #ffc531; border-color: #ffc531; color: #1d1029; }
.plain { border-color: transparent; text-decoration: underline; }
a:focus-visible, button:focus-visible { outline: 3px solid #ffc531; outline-offset: 2px; }
</style>
