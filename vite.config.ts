import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/examples/jsm') || id.includes('node_modules/three/addons')) {
            return 'three-addons'
          }
          if (id.includes('node_modules/three')) {
            return 'three-core'
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
})
