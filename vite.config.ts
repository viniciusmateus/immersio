import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serve em /immersio/; localmente (dev) continua na raiz.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/immersio/' : '/',
  plugins: [react()],
}))
