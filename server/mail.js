import { gmailSender } from './gmail.js'

export function mailChannel(host, local, env = process.env) {
  const keys = ['GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_REFRESH_TOKEN', 'GMAIL_FROM']
  const configured = keys.some(key => env[key])
  if (local) {
    if (host !== '127.0.0.1' || env.NODE_ENV === 'production' || env.SMTP_HOST || configured)
      throw Error('--local-mail hanya untuk pengujian di 127.0.0.1 tanpa konfigurasi email.')
    return { local, send: async (_, code) => console.log('[SalingIsi lokal] ' + code) }
  }
  if (!configured && !env.SMTP_HOST && env.NODE_ENV !== 'production') return null
  if (keys.some(key => !env[key]?.trim()))
    throw Error('Lengkapi konfigurasi Gmail API. Lihat README dan jalankan npm run gmail:setup.')
  return { local: false, send: gmailSender(env) }
}
