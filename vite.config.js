import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Requests go to a relative /api, proxied to Django in dev. This keeps the
// browser origin and the API origin identical, so CORS never comes into play
// locally. Set VITE_API_URL to point a build at a deployed backend instead.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'https://hospital-management-system-backend-z38o.onrender.com', changeOrigin: true },
      '/media': { target: 'http://127.0.0.1:8000', changeOrigin: true },
    },
  },
})
