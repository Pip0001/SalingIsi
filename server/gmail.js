import nodemailer from 'nodemailer'

export const sendScope = 'https://www.googleapis.com/auth/gmail.send'
const endpoint = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'

// Keep credentials out of URLs, redirects, browser bundles and error messages.
export async function googleToken(env, grant, request = fetch) {
  const response = await request('https://oauth2.googleapis.com/token', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000),
    body: new URLSearchParams({
      client_id: env.GMAIL_CLIENT_ID, client_secret: env.GMAIL_CLIENT_SECRET, ...grant,
    }),
  })
  if (!response.ok) throw Error('Google menolak OAuth. Periksa klien dan izin akun pengirim.')
  const data = await response.json()
  if (!data.access_token || (data.scope && data.scope !== sendScope))
    throw Error('Gunakan klien OAuth khusus dengan izin gmail.send saja.')
  return data
}

export function gmailSender(env, request = fetch) {
  const from = env.GMAIL_FROM
  if (!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(from || ''))
    throw Error('Periksa GMAIL_FROM.')
  // Nodemailer only constructs MIME bytes. Delivery uses Gmail REST.
  const encoder = nodemailer.createTransport({
    streamTransport: true, buffer: true, newline: 'windows',
    disableFileAccess: true, disableUrlAccess: true,
  })
  let cached, pending
  async function token() {
    if (cached && cached.until > Date.now()) return cached.value
    if (!pending) {
      pending = googleToken(env, {
        grant_type: 'refresh_token', refresh_token: env.GMAIL_REFRESH_TOKEN,
      }, request).then(data => {
        cached = { value: data.access_token, until: Date.now() + (data.expires_in - 60) * 1000 }
        return cached.value
      }).finally(() => { pending = undefined })
    }
    return pending
  }
  return async (to, code, purpose) => {
    if (!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(to) || !/^[0-9]{6}$/.test(code))
      throw Error('Alamat atau kode tidak valid.')
    const title = purpose === 'reset' ? 'Atur ulang kata sandi' : 'Verifikasi email kampus'
    const warning = 'Berlaku 10 menit. Jangan bagikan kode ini, termasuk kepada pengelola. Abaikan jika kamu tidak memintanya.'
    const { message } = await encoder.sendMail({
      from: { name: 'SalingIsi', address: from }, to,
      subject: title + ' SalingIsi',
      text: title + '\nOTP SalingIsi: ' + code + '\n' + warning,
      html: `<div lang="id" style="max-width:480px;margin:auto;padding:24px;font:16px/1.6 Arial,sans-serif;color:#173d36">
        <strong style="color:#146252">SalingIsi</strong>
        <h2>${title}</h2><p>Masukkan OTP 6 digit ini di halaman SalingIsi yang kamu buka.</p>
        <div style="padding:16px;background:#e8faf2;text-align:center;font:bold 22px monospace;letter-spacing:2px">${code}</div>
        <p>${warning}</p></div>`,
    })
    const body = JSON.stringify({ raw: message.toString('base64url') })
    // Only retry a rejected token. Ambiguous network failures may already have sent mail.
    for (let attempt = 0; attempt < 2; attempt++) {
      const access = await token()
      const response = await request(endpoint, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
        headers: { Authorization: 'Bearer ' + access, 'Content-Type': 'application/json' }, body,
      })
      if (response.status === 401 && !attempt) {
        if (cached?.value === access) cached = undefined
        continue
      }
      if (response.ok && (await response.json()).id) return
      throw Error('Gmail API menolak pengiriman.')
    }
  }
}
