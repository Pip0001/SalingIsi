import { networkInterfaces } from 'node:os'
import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, extname, sep } from 'node:path'
import { users } from './seed.js'
import { mailChannel } from './mail.js'
import { digest } from './auth.js'
import { randomUUID } from 'node:crypto'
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
const testSchema = process.env.NODE_ENV === 'test' ? process.env.UI_TEST_SCHEMA : undefined
const mail = mailChannel(host, process.argv.includes('--local-mail'))
const store = await createStore(undefined, testSchema, mail)
setInterval(() => {
  store.tick().catch(error => console.error('Gagal memeriksa tenggat pertukaran', error.message))
}, 60000).unref()
const demoEnabled = process.argv.includes('--demo') && host === '127.0.0.1'
const formsId = process.env.GOOGLE_FORMS_CLIENT_ID?.trim() || ''
const formsClient = /^[\w-]+\.apps\.googleusercontent\.com$/.test(formsId) ? formsId : ''
const formsPolicy = formsClient
  ? "; script-src 'self' https://accounts.google.com/gsi/client; frame-src 'self' https://accounts.google.com/gsi/; connect-src 'self' https://accounts.google.com/gsi/ https://forms.googleapis.com; style-src-elem 'self' 'unsafe-inline' https://accounts.google.com/gsi/style"
  : ''
const attempts = new Map()
function limitLogin(ip) {
  const now = Date.now()
  for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key)
  const entry = attempts.get(ip) || { count: 0, until: now + 60000 }
  attempts.set(ip, entry)
  return ++entry.count <= 15
}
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
    if (value.studies) {
      for (const study of value.studies) if (!study.members.includes(value.uid)) delete study.share_key
    }
    if (shareOrigin && value.studies && req.socket.remoteAddress === '127.0.0.1') value.shareOrigin = shareOrigin
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    res.end(JSON.stringify(value))
  }
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', formsClient ? 'strict-origin' : 'no-referrer')
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    if (path.startsWith('/api/')) {
      if (req.method === 'GET' && path === '/api/forms-config')
        return json(200, { clientId: formsClient })
      const poster = path.match(/^\/api\/poster\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})(\/small)?$/)
      if (poster && req.method === 'GET') {
        const image = await store.poster(poster[1], Boolean(poster[2]))
        if (!image) return json(404, { error: 'Poster tidak ditemukan.' })
        res.writeHead(200, {
          'Content-Type': 'image/webp',
          'Cache-Control': 'private, max-age=300',
          'Cross-Origin-Resource-Policy': 'same-origin',
        })
        return res.end(image)
      }
      const link = path.match(/^\/api\/isi\/([a-f0-9-]{36})$/)?.[1]
      const auth = path.match(/^\/api\/auth\/(login|logout|register|request-reset|reset|demo)$/)?.[1]
      const rawToken = req.headers.cookie?.match(/(?:^|; *)si_session=([a-f0-9]{64})(?:;|$)/)?.[1]
      let token = rawToken ? digest(rawToken) : ''
      let uid = token && await store.getUser(token)
      if (!uid || (!demoEnabled && users.some(u => u.id === uid))) {
        token = ''
        uid = null
      }
      if (req.method === 'GET' && path === '/api/auth/config')
        return json(200, {
          ...store.auth.config,
          demo: demoEnabled ? users.map(({ id, name }) => ({ id, name })) : [],
        })
      let guest = req.headers.cookie?.match(/(?:^|; *)si_guest=([a-f0-9-]{36})(?:;|$)/)?.[1]
      if (link && req.method === 'GET') {
        if (!guest) {
          guest = randomUUID()
          res.setHeader(
            'Set-Cookie',
            'si_guest=' + guest + '; Path=/api/isi/; HttpOnly; SameSite=Lax; Max-Age=31536000',
          )
        }
        return json(200, await store.linkedStudy(link, token, guest))
      }
      if (req.method === 'GET' && path === '/api/state') {
        if (!uid) return json(401, { error: 'Masuk untuk melanjutkan.' })
        return json(200, await store.state(uid))
      }
      if (!auth && !link && !uid) return json(401, { error: 'Sesi berakhir. Silakan masuk.' })
      if (path === '/api/switch') return json(403, { error: 'Keluar dahulu untuk berganti akun.' })
      if (
        (link && !uid && !guest) ||
        (req.headers.origin && !['http://' + req.headers.host, 'https://' + req.headers.host].includes(req.headers.origin)) ||
        req.method !== 'POST' ||
        req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
        req.headers['sec-fetch-site'] === 'cross-site'
      ) {
        return json(403, { error: 'Muat ulang halaman dan coba lagi.' })
      }
      const limit = auth ? 8192 : uid && ['/api/create', '/api/edit'].includes(path) ? 9000000 : 2000000
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > limit) throw new Invalid('Data terlalu besar.')
      }
      let body
      try {
        body = JSON.parse(raw)
      } catch {
        throw new Invalid('Format data tidak valid.')
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Invalid('Format salah.')
      if (auth) {
        if (auth !== 'logout' && !limitLogin(req.socket.remoteAddress))
          return json(429, { error: 'Terlalu banyak percobaan. Coba lagi dalam satu menit.' })
        if (auth === 'request-reset') {
          if (!mail) throw new Invalid('Pengiriman email belum dikonfigurasi. Hubungi pengelola SalingIsi.')
          if (typeof body.identifier !== 'string' || !body.identifier.trim()) throw new Invalid('Masukkan email kampus atau NIM.')
          // Respond before delivery so account existence is not disclosed by Gmail latency.
          json(202, { ok: true, verification: true, local: !!mail.local })
          try {
            await store.auth.authenticate(auth, body, token)
          } catch {
            console.error('Permintaan OTP reset gagal diproses.')
          }
          return
        }
        const result = await store.auth.authenticate(auth, body, token, demoEnabled)
        if (result.verification) return json(202, { ok: true, ...result })
        if (auth !== 'reset') {
          const age = result.token ? (result.seconds ? '; Max-Age=' + result.seconds : '') : '; Max-Age=0'
          const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : ''
          res.setHeader('Set-Cookie', 'si_session=' + (result.token || '') +
            '; Path=/; HttpOnly; SameSite=Lax' + age + secure)
        }
        return json(200, { ok: true })
      }
      if (link) return json(200, await store.submitLinked(link, token, guest, body))
      return json(200, await store.act(token, path.slice(5), body))
    }
    if (vite) return vite.middlewares(req, res)
    const page = ['/', '/login', '/register', '/forgot-password'].includes(path)
    const file = resolve(dist, '.' + (page ? '/index.html' : path))
    const type = mime[extname(file)]
    if (!file.startsWith(dist + sep) || !type || !existsSync(file))
      return json(404, { error: 'Halaman tidak ditemukan.' })
    res.setHeader('Content-Type', type)
    if (['.woff2', '.webp', '.svg'].includes(extname(file)))
      res.setHeader('Cache-Control', 'private, max-age=3600')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'" + formsPolicy,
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
  vite = await createVite({
    server: {
      middlewareMode: true,
      hmr: { server },
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/client_secret*.json', '**/credentials.json', '**/token.json', '**/.git/**', '**/data/**', '**/*.sqlite*', '**/*.db*'] },
    },
  })
}
server.listen(port, host, () => {
  const url = `http://${host}:${server.address().port}`
  console.log('SalingIsi berjalan di ' + url)
  if (testSchema) process.send?.(url)
})
