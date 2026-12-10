/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En producción la web y la API viven bajo el mismo host (docs/GUIA-DESARROLLO.md §4.3):
//   https://<host>/SegurosOnlineRe/      → web
//   https://<host>/SegurosOnlineRe/api/  → API
// Por eso las llamadas son relativas y la base se fija con VITE_BASE al compilar.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: process.env.ARTEMISA_API_URL ?? 'http://127.0.0.1:8080', changeOrigin: false } },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/pruebas.setup.ts'],
  },
})
