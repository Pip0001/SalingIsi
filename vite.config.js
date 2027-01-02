import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ mode }) => {
  const demo = mode === 'portfolio'
  return {
    plugins: [
      {
        name: 'ux-instrument',
        configureServer(server) {
          server.middlewares.use('/ux.js', (_req, res) => {
            res.setHeader('Content-Type', 'text/javascript')
            res.end(readFileSync('shared/ux.js'))
          })
        },
        generateBundle() {
          this.emitFile({ type: 'asset', fileName: 'ux.js', source: readFileSync('shared/ux.js') })
        },
      },
      react(),
      demo && {
        name: 'portfolio-store',
        enforce: 'pre',
        resolveId(id, importer) {
          if (!importer?.endsWith('/server/store.js')) return
          if (
            ['./database.js', './auth.js', './posters.js', 'node:crypto', 'node:util'].includes(id)
          )
            return fileURLToPath(new URL('./demo/database.js', import.meta.url))
        },
      },
    ],
    ...(demo && {
      base: '/SalingIsi/',
      envPrefix: 'PUBLIC_DEMO_ONLY_',
      define: { 'process.env.CAMPUS_EMAIL_DOMAIN': 'undefined' },
    }),
  }
})
