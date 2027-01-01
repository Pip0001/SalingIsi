import { createServer } from 'node:http'
import { createHash, randomBytes } from 'node:crypto'
import { appendFileSync, readFileSync } from 'node:fs'
import { googleToken, sendScope } from '../server/gmail.js'

const env = process.env
process.loadEnvFile('.env')
if (!env.GMAIL_CLIENT_ID || !env.GMAIL_CLIENT_SECRET || !env.GMAIL_FROM)
  throw Error('Isi GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET dan GMAIL_FROM di .env.')
function checkFile() {
  if (env.GMAIL_REFRESH_TOKEN || /^\s*(?:export\s+)?GMAIL_REFRESH_TOKEN\s*=/m.test(readFileSync('.env', 'utf8')))
    throw Error('Hapus entri GMAIL_REFRESH_TOKEN lama sebelum otorisasi ulang.')
}
checkFile()
const state = randomBytes(32).toString('base64url')
const verifier = randomBytes(48).toString('base64url')
let redirect, used = false
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  const query = new URLSearchParams(req.url.split('?')[1])
  if (used || req.method !== 'GET' || req.headers.host !== new URL(redirect).host ||
      !req.url.startsWith('/?') || query.get('state') !== state) {
    res.writeHead(400).end('Permintaan tidak valid.')
    return
  }
  used = true
  clearTimeout(timer)
  server.close()
  try {
    const code = query.get('code')
    if (!code) throw Error()
    const data = await googleToken(env, {
      code, code_verifier: verifier, redirect_uri: redirect, grant_type: 'authorization_code',
    })
    if (!data.refresh_token || data.scope !== sendScope) throw Error()
    checkFile()
    appendFileSync('.env', '\nGMAIL_REFRESH_TOKEN=' + JSON.stringify(data.refresh_token) + '\n')
    res.end('Izin pengiriman tersimpan. Tutup tab ini dan mulai ulang SalingIsi.')
    console.log('Token tersimpan di .env. Jangan bagikan file tersebut.')
  } catch {
    process.exitCode = 1
    res.end('Otorisasi gagal. Periksa izin gmail.send dan konfigurasi aplikasi Desktop.')
    console.error('Token tidak disimpan. Periksa klien OAuth dan jalankan ulang.')
  }
})
const timer = setTimeout(() => {
  server.close()
  process.exitCode = 1
  console.error('Waktu otorisasi habis. Jalankan ulang.')
}, 300000)
server.listen(0, '127.0.0.1', () => {
  redirect = 'http://127.0.0.1:' + server.address().port + '/'
  const params = new URLSearchParams({
    client_id: env.GMAIL_CLIENT_ID, redirect_uri: redirect, scope: sendScope,
    response_type: 'code', access_type: 'offline', prompt: 'consent', state,
    login_hint: env.GMAIL_FROM, code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  })
  console.log('Dalam 5 menit, buka di browser komputer ini dengan akun pengirim:')
  console.log('https://accounts.google.com/o/oauth2/v2/auth?' + params)
})
