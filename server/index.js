import { networkInterfaces } from 'node:os'
import { createServer } from 'node:http'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, extname, sep } from 'node:path'
import { users } from './seed.js'
import { randomBytes, randomUUID } from 'node:crypto'
import { createStore, Invalid } from './store.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = resolve(root, 'dist')
const dev = process.argv.includes('--dev')
if (dev && process.argv.includes('--share-lan'))
  throw Error('Gunakan build produksi untuk berbagi di jaringan.')
const port = Number(process.env.PORT || 3000)
const lan = process.argv.includes('--share-lan')
const networkIp =
  lan &&
  Object.values(networkInterfaces())
    .flat()
    .find(
      (i) =>
        !i.internal &&
        i.family === 'IPv4' &&
        /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(i.address),
    )?.address
const shareOrigin = networkIp ? 'http://' + networkIp + ':' + port : null
const host =
  lan || process.argv.includes('--listen-all') ? '0.0.0.0' : process.env.HOST || '127.0.0.1'
if (!dev && !existsSync(resolve(dist, 'index.html'))) {
  console.error(
    'Jalankan npm ci lalu npm run build terlebih dahulu, atau gunakan ZIP demo siap pakai.',
  )
  process.exit(1)
}
mkdirSync(resolve(root, 'data'), { recursive: true })
const store = createStore(process.env.DB_PATH || resolve(root, 'data/demo.sqlite'))
// One short-lived code per account. Only the local dashboard can issue codes.
const codes = new Map()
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
    if (shareOrigin && value.studies) value.shareOrigin = shareOrigin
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
      const link = path.match(/^\/api\/isi\/([a-f0-9-]{36})$/)?.[1]
      const remote = lan && req.socket.remoteAddress !== '127.0.0.1'
      if (remote && !link) return json(403, { error: 'Gunakan tautan riset dari peneliti.' })
      let guest = req.headers.cookie?.match(/(?:^|; *)si_guest=([a-f0-9-]{36})(?:;|$)/)?.[1]
      let token = req.headers.cookie?.match(/(?:^|; *)si_demo=([a-f0-9-]{36})(?:;|$)/)?.[1]
      if (remote) token = req.headers.cookie?.match(/(?:^|; *)si_link=([a-f0-9-]{36})(?:;|$)/)?.[1]
      if (link && req.method === 'GET') {
        if (!guest) {
          guest = randomUUID()
          res.setHeader(
            'Set-Cookie',
            'si_guest=' + guest + '; Path=/api/isi/; HttpOnly; SameSite=Lax; Max-Age=31536000',
          )
        }
        return json(200, { ...store.linkedStudy(link, token, guest), remote })
      }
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
        (!token && !(link && guest)) ||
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
      if (path === '/api/link-code' && lan && !remote) {
        const uid = store.getUser(token)
        if (!uid || body?.as !== uid) throw new Invalid('Muat ulang halaman.')
        const code = randomBytes(6).toString('hex')
        codes.set(uid, { code, expires: Date.now() + 300000 })
        return json(200, { code })
      }
      if (link && ['accounts', 'login'].includes(body?.action)) {
        const info = store.linkedStudy(link, token, guest)
        if (info.reason || info.account || !guest)
          throw new Invalid(info.reason || 'Muat ulang halaman.')
        if (body.action === 'accounts')
          return json(200, { accounts: remote ? [] : users.map(({ id, name }) => ({ id, name })) })
        let uid = body.uid
        if (remote) {
          uid = [...codes].find(
            ([, entry]) => entry.code === body.code && entry.expires > Date.now(),
          )?.[0]
          if (!uid)
            throw new Invalid('Kode salah atau kedaluwarsa. Minta kode baru dari pengelola demo.')
        }
        if (!Number.isInteger(uid)) throw new Invalid('Pilih akun demo.')
        token = randomUUID()
        store.start(token, uid)
        if (remote) codes.delete(uid)
        res.setHeader(
          'Set-Cookie',
          (remote ? 'si_link=' : 'si_demo=') +
            token +
            (remote ? '; Path=/api/isi/' : '; Path=/') +
            '; HttpOnly; SameSite=Lax; Max-Age=604800',
        )
        return json(200, { ...store.linkedStudy(link, token, guest), remote })
      }
      if (link) return json(200, store.submitLinked(link, token, guest, body))
      return json(200, store.act(token, path.slice(5), body))
    }
    if (
      lan &&
      req.socket.remoteAddress !== '127.0.0.1' &&
      path === '/' &&
      !new URL(req.url, 'http://localhost').searchParams.has('isi')
    )
      return json(403, { error: 'Gunakan tautan riset dari peneliti.' })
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
