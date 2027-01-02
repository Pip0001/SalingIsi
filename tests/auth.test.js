import test from 'node:test'
import assert from 'node:assert/strict'
import { isolated, testStore } from './database.js'
import { Invalid } from '../server/store.js'
import { digest } from '../server/auth.js'

async function setup(t) {
  const inbox = {}
  const store = await testStore(t, { send: async (email, code) => { inbox[email] = code } })
  const { domain, departments, programCodes } = store.auth.config
  const program = programCodes['5530']
  const department = Object.keys(departments).find(d => departments[d].includes(program))
  const student = {
    name: 'Ayu Sari', nim: '2555309001', email: 'ayu@' + domain,
    department, program,
    password: 'sandi-uji-2026', confirm: 'sandi-uji-2026',
  }
  const auth = async (action, body, token = '') => {
    const result = await store.auth.authenticate(action, body, token)
    if (!result.verification) return result
    return store.auth.authenticate(action, { ...body, code: inbox[body.email] }, token)
  }
  return { store, student, auth, inbox }
}

test('Registrasi, privasi, login email dan NIM, sesi, serta keluar', async t => {
  const { store, student, auth } = await setup(t)
  const created = await auth('register', student)
  const token = digest(created.token)
  const uid = await store.getUser(token)
  assert.ok(uid > 17)
  assert.equal(await store.getUser(created.token), undefined)
  const me = (await store.state(uid)).users.find(u => u.id === uid)
  assert.equal(me.nim, student.nim)
  const peer = (await store.state(1)).users.find(u => u.id === uid)
  for (const key of ['email', 'nim', 'hash', 'salt', 'recovery']) assert.equal(peer[key], undefined)
  await assert.rejects(() => store.act(token, 'switch', { as: uid, uid: 1 }), Invalid)
  await assert.rejects(auth('demo', { uid: 1 }), Invalid)
  await assert.rejects(auth('login', { identifier: student.email, password: 'salah' }), Invalid)
  const login = await auth('login', {
    identifier: student.email.toUpperCase(), password: student.password, remember: true,
  }, token)
  assert.equal(login.seconds, 2592000)
  assert.equal(await store.getUser(token), undefined)
  await auth('logout', {}, digest(login.token))
  assert.equal(await store.getUser(digest(login.token)), undefined)
  const next = await auth('login', { identifier: student.nim, password: student.password })
  assert.equal(next.seconds, null)
  assert.equal(await store.getUser(digest(next.token)), uid)
})

test('Tolak identitas ganda, domain, prodi, dan konfirmasi yang salah', async t => {
  const { auth, student } = await setup(t)
  await auth('register', student)
  for (const change of [
    { email: 'lain@' + student.email.split('@')[1] },
    { nim: '2555309002', email: student.email.toUpperCase() },
    { email: 'a@wrong.invalid', nim: '2555309002' },
    { program: 'Tidak sesuai' }, { confirm: 'berbeda' },
  ]) await assert.rejects(auth('register', { ...student, ...change }), Invalid)
})

test('OTP reset ke email tersimpan, sekali pakai dan mencabut semua sesi', async t => {
  const { store, student, auth, inbox } = await setup(t)
  const first = await auth('register', student)
  assert.equal(first.recovery, undefined)
  const old = { identifier: student.nim, password: student.password }
  const other = await auth('login', old)
  const reset = { identifier: student.email, password: 'baru-untuk-tes', confirm: 'baru-untuk-tes' }
  await assert.rejects(auth('reset', { ...reset, recovery: 'lama' }), Invalid)
  await assert.rejects(auth('reset', { ...reset, code: inbox[student.email] }), Invalid)
  delete inbox[student.email]
  assert.deepEqual(await auth('request-reset', { identifier: 'unknown' }), {})
  assert.deepEqual(inbox, {})
  await auth('request-reset', { identifier: student.nim, email: 'other@mahasiswa.pcr.ac.id' })
  reset.code = inbox[student.email]
  assert.match(reset.code, /^[0-9]{6}$/)
  assert.equal(Object.keys(inbox).length, 1)
  const wrong = reset.code === '000000' ? '000001' : '000000'
  await assert.rejects(auth('reset', { ...reset, code: wrong }), Invalid)
  assert.ok(await store.getUser(digest(first.token)))
  assert.deepEqual(await auth('reset', reset), {})
  for (const session of [first, other]) assert.equal(await store.getUser(digest(session.token)), undefined)
  await assert.rejects(auth('reset', reset), Invalid)
  await assert.rejects(auth('login', old), Invalid)
  assert.ok((await auth('login', reset)).token)
})

test('OTP reset kedaluwarsa dan batas percobaan tetap berlaku', async t => {
  const { open, url, schema } = await isolated(t)
  const { connect } = await import('../server/database.js')
  const db = connect(url, schema)
  t.after(() => db.end())
  const { student } = await setup(t)
  const issued = []
  const store = await open({ send: async (_, code, purpose) => issued.push({ code, purpose }) })
  const auth = (action, fields) => store.auth.authenticate(action, fields, '')
  await auth('register', student)
  await auth('register', { ...student, code: issued[0].code })
  const fields = { identifier: student.nim, password: 'reset-password', confirm: 'reset-password' }
  await auth('request-reset', fields)
  await auth('request-reset', fields)
  assert.equal(issued.length, 2)
  assert.equal(issued[1].purpose, 'reset')
  await db`UPDATE email_codes SET sent=sent-610000`
  await assert.rejects(auth('reset', { ...fields, code: issued[1].code }), Invalid)
  await auth('request-reset', fields)
  const wrong = issued[2].code === '000000' ? '000001' : '000000'
  for (let i = 0; i < 5; i++) await assert.rejects(auth('reset', { ...fields, code: wrong }), Invalid)
  await assert.rejects(auth('reset', { ...fields, code: issued[2].code }), Invalid)
  const local = await open({ local: true, send: async () => issued.push('unexpected') })
  await db`UPDATE email_codes SET sent=sent-610000`
  await local.auth.authenticate('request-reset', fields, '')
  assert.equal(issued.length, 3)
})

test('PCR menerima NIM sepuluh angka dan memeriksa kode yang sudah diketahui', async t => {
  const { store, auth, student } = await setup(t)
  const config = store.auth.config
  assert.equal(config.campus, 'Politeknik Caltex Riau')
  assert.equal(config.programCodes['5530'], 'Teknik Informatika')
  assert.equal(config.domain, 'mahasiswa.pcr.ac.id')
  for (const change of [
    { nim: '255530900' }, { nim: '25A5309001' }, { nim: '2566669001' },
    { email: 'uji@pcr.ac.id' }, { program: 'Sistem Informasi' },
    { department: 'Teknologi Industri' },
  ]) await assert.rejects(auth('register', { ...student, ...change }), Invalid)
  const result = await auth('register', {
    ...student, nim: '2599990001', program: 'Sistem Informasi',
  })
  assert.ok(result.token)
})

test('Kode terikat email, dibatasi, sekali pakai dan tidak ada sesi sebelum konfirmasi', async t => {
  const { store, student, inbox } = await setup(t)
  const register = changes => store.auth.authenticate('register', { ...student, ...changes }, '')
  assert.deepEqual(await register({}), { verification: true, local: false })
  const code = inbox[student.email]
  assert.match(code, /^[0-9]{6}$/)
  await assert.rejects(register({ resend: true }), /60 detik/)
  await assert.rejects(register({ code, email: 'other@mahasiswa.pcr.ac.id' }), Invalid)
  await assert.rejects(store.auth.authenticate('login', { identifier: student.email, password: student.password }, ''), Invalid)
  const results = await Promise.allSettled([register({ code }), register({ code })])
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  await assert.rejects(register({ code }), Invalid)
})

test('Lima tebakan salah menutup kode', async t => {
  const { store, student, inbox } = await setup(t)
  const submit = code => store.auth.authenticate('register', { ...student, code }, '')
  await submit()
  const wrong = inbox[student.email] === '000000' ? '000001' : '000000'
  for (let i = 0; i < 5; i++) await assert.rejects(submit(wrong), Invalid)
  await assert.rejects(submit(inbox[student.email]), Invalid)
})

test('Kedaluwarsa, pengiriman ulang, kegagalan pengiriman, dan pemisahan sesi lokal', async t => {
  const { open, url, schema } = await isolated(t)
  const { connect } = await import('../server/database.js')
  const db = connect(url, schema)
  t.after(() => db.end())
  const { student } = await setup(t)
  let code
  const capture = async (_, c) => { code = c }
  const local = await open({ local: true, send: capture })
  const real = await open({ send: capture })
  const broken = await open({ send: async () => { throw Error('SMTP') } })
  const register = (store, fields = {}) => store.auth.authenticate('register', { ...student, ...fields }, '')
  await assert.rejects(register(broken), /gagal dikirim/)
  await register(local)
  const previous = code
  await db`UPDATE email_codes SET sent=sent-61000`
  await register(local, { resend: true })
  await assert.rejects(register(local, { code: previous }), Invalid)
  await assert.rejects(register(real, { code }), Invalid)
  await db`UPDATE email_codes SET sent=sent-600001`
  await assert.rejects(register(local, { code }), Invalid)
  await register(local)
  const session = await register(local, { code })
  assert.ok(await local.getUser(digest(session.token)))
  assert.equal(await real.getUser(digest(session.token)), undefined)
  const credentials = { identifier: student.email, password: student.password }
  assert.equal((await real.auth.authenticate('login', credentials, '')).verification, true)
  assert.ok((await real.auth.authenticate('login', { ...credentials, code }, '')).token)
  assert.equal(await real.getUser(digest(session.token)), undefined)
})

test('Mode terminal hanya untuk loopback pengembangan tanpa pengirim', async () => {
  const { mailChannel } = await import('../server/mail.js')
  assert.throws(() => mailChannel('0.0.0.0', true, {}))
  assert.throws(() => mailChannel('127.0.0.1', true, { NODE_ENV: 'production' }))
  assert.throws(() => mailChannel('127.0.0.1', true, { SMTP_HOST: 'smtp.invalid' }))
  assert.equal(mailChannel('127.0.0.1', false, {}), null)
})
