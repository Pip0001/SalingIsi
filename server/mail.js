import nodemailer from 'nodemailer'

export function mailChannel(host, local, env = process.env) {
  if (local) {
    if (host !== '127.0.0.1' || env.NODE_ENV === 'production' || env.SMTP_HOST)
      throw Error('--local-mail hanya untuk pengujian di 127.0.0.1 tanpa SMTP.')
    return { local, send: async (_, code) => console.log('[SalingIsi lokal] ' + code) }
  }
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM } = env
  const port = Number(env.SMTP_PORT || 465)
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !SMTP_FROM || ![465, 587].includes(port))
    return null
  const transport = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465, requireTLS: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    disableFileAccess: true, disableUrlAccess: true,
  })
  return {
    local: false,
    send: (to, code) => transport.sendMail({
      from: SMTP_FROM, to, subject: 'Verifikasi email kampus SalingIsi',
      text: 'Kode verifikasi SalingIsi: ' + code +
        '\nBerlaku 10 menit. Jangan bagikan kode ini. Abaikan jika kamu tidak memintanya.',
    }),
  }
}
