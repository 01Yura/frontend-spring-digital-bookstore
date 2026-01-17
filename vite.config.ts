import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // Слушать на всех сетевых интерфейсах (локальная сеть + интернет)
    port: 3000,
    origin: 'http://it-local.ddns.net:3000', // DDNS домен для доступа из интернета
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
        ws: true,
      }
    }
  }
})

