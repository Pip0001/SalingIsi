import test from 'node:test'
import assert from 'node:assert/strict'
import { gmailSender, sendScope } from '../server/gmail.js'
import { mailChannel } from '../server/mail.js'

const env = {
  GMAIL_FROM: 'sender@example.invalid', GMAIL_CLIENT_ID: 'test-client',
  GMAIL_CLIENT_SECRET: 'test-secret', GMAIL_REFRESH_TOKEN: 'test-refresh',
}
const to = 'student@example.invalid'
const code = '012345'
const access = value => Response.json({ access_token: value, expires_in: 3600, scope: sendScope })

test('Gmail API memakai satu token untuk pengiriman serentak dan MIME per penerima', async () => {
  let tokens = 0
  const messages = []
  const send = gmailSender(env, async (url, options) => {
    assert.equal(options.redirect, 'error')
    assert.equal(options.method, 'POST')
    if (url === 'https://oauth2.googleapis.com/token') {
      tokens++
      assert.equal(options.body.get('grant_type'), 'refresh_token')
      assert.equal(options.body.get('refresh_token'), env.GMAIL_REFRESH_TOKEN)
      return access('temporary')
    }
    assert.equal(url, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send')
    assert.equal(options.headers.Authorization, 'Bearer temporary')
    const { raw } = JSON.parse(options.body)
    assert.match(raw, /^[\w-]+$/)
    const mime = Buffer.from(raw, 'base64url').toString()
    assert.match(mime, /From: SalingIsi <sender@example.invalid>/)
    assert.match(mime, /text\/plain/)
    assert.match(mime, /text\/html/)
    assert.ok(mime.includes(code))
    assert.ok(!mime.includes(env.GMAIL_CLIENT_SECRET))
    messages.push(mime)
    return Response.json({ id: 'sent' })
  })
  await Promise.all([send(to, code), send('b@example.invalid', code, 'reset')])
  assert.equal(tokens, 1)
  assert.ok(messages.some(m => m.includes('Subject: Atur ulang kata sandi SalingIsi')))
  assert.ok(messages.some(m => m.includes('Subject: Verifikasi email kampus SalingIsi')))
  assert.equal(messages.filter(m => m.includes('To: ' + to)).length, 1)
})

test('Token ditolak diperbarui sekali, kegagalan kuota tidak dikirim ulang', async () => {
  for (const status of [401, 403, 429, 500]) {
    let tokens = 0, calls = 0
    const send = gmailSender(env, async url => {
      if (url.includes('oauth2')) return access(String(++tokens))
      calls++
      if (calls === 2) return Response.json({ id: 'ok' })
      return new Response('secret-error', { status })
    })
    if (status === 401) await send(to, code)
    else await assert.rejects(send(to, code), /^Error: Gmail API menolak pengiriman\.$/)
    assert.equal(tokens, status === 401 ? 2 : 1)
    assert.equal(calls, tokens)
  }
})

test('Tolak kredensial parsial, simulasi bercampur dan izin berlebih', async () => {
  const host = '127.0.0.1'
  assert.throws(() => mailChannel(host, false, { NODE_ENV: 'production' }))
  assert.throws(() => mailChannel(host, false, { SMTP_HOST: 'old.invalid' }))
  assert.throws(() => mailChannel(host, false, { ...env, GMAIL_CLIENT_SECRET: '' }))
  assert.throws(() => mailChannel(host, true, env))
  const send = gmailSender(env, async () => Response.json({ access_token: 'x', scope: 'other' }))
  await assert.rejects(send(to, code), /gmail.send/)
  await assert.rejects(send(to + '\r\nBcc: evil@example.invalid', code), /tidak valid/)
})
