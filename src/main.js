import './assets/main.scss'
import { createApp } from 'vue';
import App from './App.vue'
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import ConfirmationService from 'primevue/confirmationservice';
import Tooltip from 'primevue/tooltip';
import theme from './assets/theme.js';
import router from './router'

const app = createApp(App);
app.use(PrimeVue, {
    theme: {
        preset: theme
    }
});

app.use(ToastService);
app.use(ConfirmationService);
app.directive('tooltip', Tooltip);


app.use(router)
app.mount('#app')
