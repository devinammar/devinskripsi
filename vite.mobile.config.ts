import { resolve } from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// build halaman HP (entry terpisah dari app desktop), hasilnya disajikan server laptop di port 5000
export default defineConfig({
  root: resolve('src/renderer'),
  base: '/',
  resolve: {
    alias: {
      '@renderer': resolve('src/renderer/src')
    }
  },
  plugins: [react(), tailwindcss()],
  build: {
    outDir: resolve('out/mobile'),
    emptyOutDir: true,
    rollupOptions: {
      input: resolve('src/renderer/mobile.html')
    }
  }
})