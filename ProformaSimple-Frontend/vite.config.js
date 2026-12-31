import { cwd } from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const { PROFORMASIMPLE_BACKEND_URL } = loadEnv(mode, cwd(), 'PROFORMASIMPLE_')

  return {
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/react-router')) {
              return 'react-vendor'
            }
            if (id.includes('node_modules/pdfjs-dist/')) {
              return 'pdf-viewer'
            }
            if (id.includes('node_modules/jspdf/') || id.includes('node_modules/html2canvas/')) {
              return 'pdf-generator'
            }
          },
        },
      },
    },
    server: {
      allowedHosts: true,
      proxy: {
        '/api': {
          target: PROFORMASIMPLE_BACKEND_URL || 'http://127.0.0.1:3010',
          changeOrigin: true,
        },
      },
    },
  }
})
