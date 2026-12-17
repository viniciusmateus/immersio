import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'

/** Course files: drop the fields only the media scripts read (picture search, generation prompt, photo centre, speaker,
 * TTS voices and spellings, the one-new-word exemption). Concept ids never use these names. */
const SCRIPT_ONLY = new Set(['query', 'prompt', 'center', 'take', 'speaker', 'voices', 'voice', 'say', 'chunk'])
const courseForApp = (): Plugin => ({
  name: 'course-for-app',
  enforce: 'pre',
  transform(code, id) {
    if (!/[\\/]content[\\/](course|phrases[\\/][a-z]+)\.json$/.test(id)) return
    return { code: JSON.stringify(JSON.parse(code), (k, v) => (SCRIPT_ONLY.has(k) ? undefined : v)), map: null }
  },
})

/** Short content hash of every picture (public/img/it/, shared by all languages): the app asks for img?v=<hash>. */
const imageVersions = (): Plugin => ({
  name: 'image-versions',
  resolveId: (id) => (id === 'virtual:image-versions' ? '\0image-versions' : undefined),
  load(id) {
    if (id !== '\0image-versions') return
    const dir = new URL('./public/img/it/', import.meta.url)
    const v: Record<string, string> = {}
    for (const f of readdirSync(dir)) if (f.endsWith('.jpg')) v[f.slice(0, -4)] = createHash('sha1').update(readFileSync(new URL(f, dir))).digest('hex').slice(0, 8)
    return `export default ${JSON.stringify(v)}`
  },
})

// GitHub Pages serve em /immersio/; o Firebase Hosting, na raiz (npm run build:hosting); localmente (dev) também na raiz.
export default defineConfig(({ command, mode }) => ({
  base: command === 'build' && mode !== 'hosting' ? '/immersio/' : '/',
  plugins: [courseForApp(), imageVersions(), react()],
}))
