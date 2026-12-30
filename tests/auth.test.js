import test from 'node:test'
import assert from 'node:assert/strict'
import { testStore } from './database.js'
import { Invalid } from '../server/store.js'
import { digest } from '../server/auth.js'

async function setup(t) {
  const store = await testStore(t)
  const { domain, departments } = store.auth.config
  const department = Object.keys(departments)[0]
  const student = {
    name: 'Ayu Sari', nim: '202612345', email: 'ayu@' + domain,
    department, program: departments[department][0],
    password: 'sandi-uji-2026', confirm: 'sandi-uji-2026',
  }
  const auth = (action, body, token = '') => store.auth.authenticate(action, body, token)
  return { store, student, auth }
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
    { nim: '999999', email: student.email.toUpperCase() },
    { email: 'a@wrong.invalid', nim: '999999' },
    { program: 'Tidak sesuai' }, { confirm: 'berbeda' },
  ]) await assert.rejects(auth('register', { ...student, ...change }), Invalid)
})

test('Pemulihan mengganti kode sekali pakai dan mencabut semua sesi', async t => {
  const { store, student, auth } = await setup(t)
  const first = await auth('register', student)
  const old = { identifier: student.nim, password: student.password }
  const other = await auth('login', old)
  const reset = { identifier: student.email, recovery: first.recovery,
    password: 'baru-untuk-tes', confirm: 'baru-untuk-tes' }
  await assert.rejects(auth('reset', { ...reset, recovery: 'salah' }), Invalid)
  const next = await auth('reset', reset)
  assert.notEqual(next.recovery, first.recovery)
  for (const session of [first, other]) assert.equal(await store.getUser(digest(session.token)), undefined)
  await assert.rejects(auth('reset', reset), Invalid)
  await assert.rejects(auth('login', old), Invalid)
  assert.ok((await auth('login', reset)).token)
})
