import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Course files: drop the fields only the media scripts read (image search or generation prompt, photo centre, TTS voice, the one-new-word exemption). */
const SCRIPT_ONLY = new Set(['query', 'prompt', 'center', 'voice', 'chunk', 'say'])
const courseForApp = (): Plugin => ({
  name: 'course-for-app',
  enforce: 'pre',
  transform(code, id) {
    if (!/[\\/]content[\\/][a-z]+\.json$/.test(id)) return
    return { code: JSON.stringify(JSON.parse(code), (k, v) => (SCRIPT_ONLY.has(k) ? undefined : v)), map: null }
  },
})

// GitHub Pages serve em /immersio/; localmente (dev) continua na raiz.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/immersio/' : '/',
  plugins: [courseForApp(), react()],
}))
