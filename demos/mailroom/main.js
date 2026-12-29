import { createApp, h } from 'vue';
import { createPinia } from 'pinia';
import '@/style.css';
import App from '@/App.vue';
import router from '@/router';
import DemoBar from './DemoBar.vue';
import './demo.css';

createApp({ render: () => [h(DemoBar), h(App)] }).use(createPinia()).use(router).mount('#app');
