import { cwd } from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const { PROFORMASIMPLE_BACKEND_URL } = loadEnv(mode, cwd(), 'PROFORMASIMPLE_')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: PROFORMASIMPLE_BACKEND_URL || 'http://127.0.0.1:3010',
          changeOrigin: true,
        },
      },
    },
  }
})
