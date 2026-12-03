import { createApp } from 'vue'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'
import App from './App.vue'
import './styles.css'

const vuetify = createVuetify({
  theme: {
    defaultTheme: 'pastel',
    themes: {
      pastel: {
        dark: false,
        colors: {
          background: '#fffaf7',
          surface: '#ffffff',
          primary: '#8f7bc0',
          secondary: '#e6a7bd',
          accent: '#7eb9ad',
          info: '#75a8d8',
          success: '#79b99b',
          warning: '#e7b66b',
          error: '#da7884',
        },
      },
    },
  },
})

createApp(App).use(vuetify).mount('#app')