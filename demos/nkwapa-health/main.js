import './server.js';
import { createApp, h } from 'vue';
import { createPinia } from 'pinia';
import '@/assets/main.css';
import './demo.css';
import App from '@/App.vue';
import router from '@/router';
import DemoBar from './DemoBar.vue';

createApp({ render: () => [h(DemoBar), h(App)] }).use(createPinia()).use(router).mount('#app');
