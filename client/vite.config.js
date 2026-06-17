import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Proxy API requests to your Node Server during local development
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true,
      },
      '/upload': 'http://localhost:3000',
      '/upload-audio': 'http://localhost:3000',
      '/upload-video': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000'
    }
  }
})