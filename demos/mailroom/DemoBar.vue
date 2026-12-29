<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
const cards = [
  { label: 'Resident', id: '6001000000001201' },
  { label: 'Staff', id: '6001000000005501' },
  { label: 'Admin', id: '6001000000009901' },
];
const onAdmin = computed(() => route.name === 'admin');

// A card reader is a keyboard: it types the card's number very fast, then presses Enter.
function type(id) {
  document.activeElement?.blur();
  for (const key of [...`;${id}?`, 'Enter']) window.dispatchEvent(new KeyboardEvent('keydown', { key }));
}
async function swipe(id) {
  if (route.name !== 'scan') {
    await router.push('/');
    await new Promise((done) => setTimeout(done, 350));
  }
  type(id);
}
function startOver() {
  location.hash = '#/';
  location.reload();
}
</script>

<template>
  <aside class="demo-bar" aria-label="Demo controls">
    <a href="../../work/mailroom/">Back to portfolio</a>
    <p>No card reader? Swipe one of these. Everyone here is made up.</p>
    <div>
      <button v-for="card in cards" :key="card.id" @click="swipe(card.id)">{{ card.label }}</button>
      <button v-if="onAdmin" @click="type('6001000000007777')">New card</button>
      <button v-else @click="swipe('6001000000000000')">Unknown card</button>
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
