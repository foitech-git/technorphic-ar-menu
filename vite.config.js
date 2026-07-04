import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 4174,
    allowedHosts: ['.loca.lt'],
  },
  preview: {
    host: '0.0.0.0',
    port: 4176,
    allowedHosts: ['.loca.lt', '.tunnelmole.net'],
  },
})
