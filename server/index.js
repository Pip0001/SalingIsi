import { createServer } from 'node:http'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, extname, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createStore, Invalid } from './store.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = resolve(root, 'dist')
const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 3000)
const host = process.argv.includes('--listen-all') ? '0.0.0.0' : process.env.HOST || '127.0.0.1'
if (!dev && !existsSync(resolve(dist, 'index.html'))) {
  console.error(
    'Jalankan npm ci lalu npm run build terlebih dahulu, atau gunakan ZIP demo siap pakai.',
  )
  process.exit(1)
}
mkdirSync(resolve(root, 'data'), { recursive: true })
const store = createStore(process.env.DB_PATH || resolve(root, 'data/demo.sqlite'))
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
let vite
const server = createServer(async (req, res) => {
  const json = (status, value) => {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    res.end(JSON.stringify(value))
  }
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    if (path.startsWith('/api/')) {
      let token = req.headers.cookie?.match(/(?:^|; *)si_demo=([a-f0-9-]{36})(?:;|$)/)?.[1]
      if (req.method === 'GET' && path === '/api/state') {
        if (!token || !store.getUser(token)) {
          token = randomUUID()
          store.start(token)
          res.setHeader(
            'Set-Cookie',
            'si_demo=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800',
          )
        }
        return json(200, store.state(store.getUser(token)))
      }
      if (
        !token ||
        req.method !== 'POST' ||
        !req.headers['content-type']?.startsWith('application/json') ||
        req.headers['sec-fetch-site'] === 'cross-site'
      ) {
        return json(403, { error: 'Muat ulang halaman dan coba lagi.' })
      }
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 2000000) throw new Invalid('Data terlalu besar.')
      }
      let body
      try {
        body = JSON.parse(raw)
      } catch {
        throw new Invalid('Format data tidak valid.')
      }
      return json(200, store.act(token, path.slice(5), body))
    }
    if (vite) return vite.middlewares(req, res)
    const file = resolve(dist, '.' + (path === '/' ? '/index.html' : path))
    const type = mime[extname(file)]
    if (!file.startsWith(dist + sep) || !type || !existsSync(file))
      return json(404, { error: 'Halaman tidak ditemukan.' })
    res.setHeader('Content-Type', type)
    if (['.woff2', '.webp', '.svg'].includes(extname(file)))
      res.setHeader('Cache-Control', 'private, max-age=3600')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    )
    res.end(readFileSync(file))
  } catch (err) {
    if (err instanceof Invalid) return json(400, { error: err.message })
    console.error(err)
    json(500, { error: 'Terjadi masalah pada server.' })
  }
})
if (dev) {
  const { createServer: createVite } = await import('vite')
  vite = await createVite({ server: { middlewareMode: true, hmr: { server } } })
}
server.listen(port, host, () => console.log('SalingIsi berjalan di http://' + host + ':' + port))
