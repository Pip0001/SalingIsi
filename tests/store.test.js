import test from 'node:test'
import assert from 'node:assert/strict'
import { createStore, Invalid } from '../server/store.js'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const proposal = { id: 2, own: 1 }
const good = { consent: true, answers: ['Setiap hari', '4', 'Materinya mudah dipahami.'] }
const study = {
  type: 'survey',
  target: 1,
  title: 'Koneksi Internet Mahasiswa',
  minutes: 2,
  desc: 'Evaluasi akses jaringan kampus.',
  questions: [{ type: 'choice', text: 'Koneksi stabil?', options: ['Ya', 'Tidak'] }],
}
function setup(t) {
  const store = createStore(':memory:')
  t.after(() => store.close())
  const accounts = [1, 2, 3, 5, 9, 12, 13, 17]
  for (const uid of accounts) {
    store.start('client' + uid)
    store.act('client' + uid, 'switch', { as: 1, uid })
  }
  function act(as, op, args = {}) {
    return store.act('client' + as, op, { as, ...args })
  }
  const state = (uid) => store.state(uid)
  const offer = () => act(1, 'offer', proposal).exchanges[0].id
  const exchange = () => {
    const id = offer()
    act(2, 'accept', { id })
    return id
  }
  return { act, state, offer, exchange }
}
test('Jawaban hanya terbuka setelah kedua pihak mengirim. Hasil hanya untuk pemilik.', (t) => {
  const { state, exchange, act } = setup(t)
  const id = exchange()
  const count = state(1).studies[0].count
  const held = state(1).studies[0].held
  act(2, 'submit', { id, ...good })
  for (const u of [1, 2, 3]) {
    assert.ok(!JSON.stringify(state(u)).includes(good.answers[2]))
  }
  assert.throws(() => act(2, 'submit', { id, ...good }), Invalid)
  const ready = act(1, 'submit', { id, ...good, answers: ['Sesekali', '5', 'Mempercepat riset.'] })
  assert.equal(ready.studies[0].results[0].values[2], good.answers[2])
  assert.equal(ready.studies[0].count, count + 1)
  assert.equal(ready.studies[0].held, held - 1)
  assert.equal(ready.exchanges.find((x) => x.id === id).status, 'done')
  assert.equal(state(2).studies[1].results[0].values[2], 'Mempercepat riset.')
  assert.equal(state(3).studies[0].results, undefined)
  assert.throws(() => act(1, 'cancel', { id }), Invalid)
  assert.throws(() => act(1, 'offer', proposal), Invalid)
  assert.throws(() => act(2, 'offer', { id: 1, own: 2 }), Invalid)
})
test('Validasi identitas, kepemilikan, prodi, dan persetujuan', (t) => {
  const { act, offer } = setup(t)
  assert.throws(() => act(1, 'offer', { own: 1, id: 1 }), Invalid)
  assert.throws(() => act(1, 'offer', { own: 5, id: 2 }), Invalid)
  assert.throws(() => act(1, 'offer', { own: 1, id: 2, as: 3 }), Invalid)
  assert.throws(() => act(2, 'offer', { own: 2, id: 9 }), Invalid)
  assert.throws(() => act(9, 'offer', { own: 9, id: 2 }), Invalid)
  assert.throws(() => act(1, 'pause', { id: 2, paused: true }), Invalid)
  const id = offer()
  assert.throws(offer, Invalid)
  assert.throws(() => act(2, 'offer', { own: 2, id: 1 }), Invalid)
  assert.throws(() => act(1, 'accept', { id }), Invalid)
  assert.throws(() => act(3, 'accept', { id }), Invalid)
  assert.throws(() => act(1, 'submit', { id, ...good }), Invalid)
  act(2, 'accept', { id })
  assert.throws(() => act(1, 'submit', { id, ...good, consent: false }), Invalid)
  for (const answers of [
    [],
    ['Asal', '2', 'Banyak membantu.'],
    ['Sesekali', '7', 'Banyak membantu.'],
    ['Setiap hari', '1', '   '],
  ]) {
    assert.throws(() => act(1, 'submit', { id, answers, consent: true }), Invalid)
  }
})
test('Pembatalan melepaskan kuota dan menghapus jawaban yang terkunci', (t) => {
  const { act, state, exchange } = setup(t)
  const before = state(1).studies[0].held
  const id = exchange()
  act(1, 'submit', { id, ...good })
  act(2, 'cancel', { id })
  const x = state(1).exchanges.find((x) => x.id === id)
  assert.equal(x.status, 'cancelled')
  assert.equal(x.submitted, false)
  assert.equal(state(1).studies[0].held, before)
  assert.throws(() => act(2, 'submit', { id, ...good }), Invalid)
  assert.ok(exchange() > id)
})
test('Satu slot tidak dapat dipakai oleh dua ajakan', (t) => {
  const { act, state } = setup(t)
  const own = act(1, 'create', study).studies[0].id
  const id = act(1, 'offer', { id: 2, own }).exchanges[0].id
  const competing = act(1, 'offer', { id: 3, own }).exchanges[0].id
  act(2, 'accept', { id })
  assert.equal(state(1).studies[0].open, false)
  assert.equal(state(3).exchanges.find((x) => x.id === competing).status, 'cancelled')
  assert.throws(() => act(3, 'accept', { id: competing }), Invalid)
  act(1, 'submit', { id, ...good })
  act(2, 'submit', { id, answers: ['Ya'], consent: true })
  assert.equal(state(1).studies[0].count, 1)
  assert.equal(state(1).studies[0].open, false)
})
test('Jeda membatalkan ajakan tertunda, pertukaran aktif tetap boleh selesai', (t) => {
  const { act, offer, state } = setup(t)
  const id = offer()
  act(1, 'pause', { id: 1, paused: true })
  assert.equal(state(2).exchanges.find((x) => x.id === id).status, 'cancelled')
  assert.throws(offer, Invalid)
  const active = state(1).exchanges.find((x) => x.peer === 13).id
  act(1, 'submit', { id: active, ...good })
  assert.equal(state(1).exchanges.find((x) => x.id === active).status, 'done')
  act(1, 'pause', { id: 1, paused: false })
  assert.ok(offer() > id)
})
test('Uji aplikasi butuh tautan yang valid dan konfirmasi pernah dibuka', (t) => {
  const { act } = setup(t)
  const app = { ...study, type: 'app', url: 'https://example.org/', task: 'Pilih menu favorit.' }
  for (const url of [
    'javascript:alert(1)',
    'file:///home/demo',
    'salah',
    'https://me:pass@example.com',
  ])
    assert.throws(() => act(1, 'create', { ...app, url }), Invalid)
  for (const params of [
    { target: 0 },
    { minutes: 80 },
    { target: 17 },
    { audience: 'Lainnya' },
    { questions: [] },
    { questions: [{ text: 'Contoh', type: 'choice', options: ['ya', 'YA'] }] },
  ]) {
    assert.throws(() => act(1, 'create', { ...study, ...params }), Invalid)
  }
  const own = act(1, 'create', app).studies[0].id
  const id = act(1, 'offer', { id: 2, own }).exchanges[0].id
  act(2, 'accept', { id })
  const response = { id, answers: ['Ya'], consent: true }
  assert.throws(() => act(2, 'submit', response), Invalid)
  act(2, 'submit', { ...response, visited: true })
  assert.equal(act(1, 'submit', { id, ...good }).studies[0].results[0].values[0], 'Ya')
})
test('Penolakan dan penarikan ajakan tercatat', (t) => {
  const { act, offer, state } = setup(t)
  const id = offer()
  act(2, 'reject', { id })
  assert.equal(state(1).exchanges.find((x) => x.id === id).status, 'rejected')
  const next = offer()
  act(1, 'cancel', { id: next })
  assert.equal(state(2).exchanges.find((x) => x.id === next).status, 'cancelled')
})
test('SQLite menyimpan riset, akun dan penanda saat server dijalankan kembali', (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'salingisi-test-'))
  t.after(() => rmSync(tmp, { recursive: true, force: true }))
  const path = join(tmp, 'sample.db')
  let db = createStore(path)
  db.start('browser')
  db.act('browser', 'switch', { as: 1, uid: 2 })
  db.act('browser', 'create', { as: 2, ...study })
  db.act('browser', 'save', { as: 2, id: 1, saved: true })
  db.close()
  db = createStore(path)
  assert.equal(db.getUser('browser'), 2)
  assert.equal(db.state(2).studies[0].title, study.title)
  assert.ok(db.state(2).saved.includes(1))
  db.close()
})

test('Akun tanpa riset bisa mengisi sukarela dan hasil langsung tersedia bagi peneliti', (t) => {
  const { act, state } = setup(t)
  assert.ok(!state(17).studies.some((s) => s.owner === 17))
  const before = state(1).studies[0]
  act(17, 'volunteer', { id: 1, ...good })
  const after = state(1).studies[0]
  assert.equal(after.count, before.count + 1)
  assert.equal(after.voluntary, 1)
  assert.equal(after.results[0].mode, 'volunteer')
  assert.deepEqual(after.results[0].values, good.answers)
  assert.equal(state(17).exchanges.length, 0)
  assert.equal(state(17).studies[0].volunteered, true)
  assert.equal(state(3).studies[0].results, undefined)
  assert.throws(() => act(17, 'volunteer', { id: 1, ...good }), Invalid)
})
test('Pengisian sukarela memeriksa pemilik, prodi, izin, tugas aplikasi dan status riset', (t) => {
  const { act } = setup(t)
  assert.throws(() => act(1, 'volunteer', { id: 1, ...good }), Invalid)
  assert.throws(() => act(2, 'volunteer', { id: 9, ...good }), Invalid)
  assert.throws(() => act(17, 'volunteer', { id: 1, ...good, consent: false }), Invalid)
  const response = {
    id: 3,
    consent: true,
    answers: ['Ya, tanpa kendala', '4', 'Pesanan diproses dengan mudah.'],
  }
  assert.throws(() => act(17, 'volunteer', response), Invalid)
  act(17, 'volunteer', { ...response, visited: true })
  act(1, 'pause', { id: 1, paused: true })
  assert.throws(() => act(17, 'volunteer', { id: 1, ...good }), Invalid)
})
test('Kedua cara pengisian mencegah respons ganda dan melindungi kuota aktif', (t) => {
  const { act, offer, state } = setup(t)
  const id = offer()
  assert.throws(() => act(1, 'volunteer', { id: 2, ...good }), Invalid)
  act(1, 'cancel', { id })
  act(1, 'volunteer', { id: 2, ...good })
  assert.throws(offer, Invalid)
  assert.throws(() => act(2, 'offer', { id: 1, own: 2 }), Invalid)
  const own = act(1, 'create', study).studies[0].id
  const swap = act(1, 'offer', { id: 3, own }).exchanges[0].id
  act(3, 'accept', { id: swap })
  const answer = { id: own, consent: true, answers: ['Ya'] }
  assert.throws(() => act(17, 'volunteer', answer), Invalid)
  act(1, 'cancel', { id: swap })
  const pending = act(1, 'offer', { id: 3, own }).exchanges[0].id
  act(17, 'volunteer', answer)
  assert.equal(state(1).exchanges.find((x) => x.id === pending).status, 'cancelled')
  assert.throws(() => act(3, 'volunteer', answer), Invalid)
})

test('Tautan bertahan saat restart dan hanya memuat formulir yang dituju', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'salingisi-links-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'test.db')
  let db = createStore(file)
  db.start('owner')
  const original = db.state(1).studies[0]
  const created = db.act('owner', 'create', { as: 1, ...study }).studies[0]
  assert.ok(created.share_key && created.share_key !== original.share_key)
  db.close()
  db = createStore(file)
  t.after(() => db.close())
  for (const s of [original, created]) {
    const info = db.linkedStudy(s.share_key, null, 'browser')
    assert.equal(info.study.title, s.title)
    assert.equal(info.study.results, undefined)
    assert.equal(info.users, undefined)
    assert.equal(info.exchanges, undefined)
  }
  assert.throws(() => db.linkedStudy('invalid', null, 'browser'), Invalid)
  assert.match(db.linkedStudy(created.share_key, 'owner', 'b').reason, /pemilik/)
  const answer = { answers: ['Ya'], account: null, campusConfirmed: true, consent: true }
  assert.throws(() => db.submitLinked(created.share_key, 'owner', 'b', answer), Invalid)
  db.act('owner', 'pause', { id: created.id, as: 1, paused: true })
  assert.throws(() => db.submitLinked(created.share_key, null, 'b', answer), Invalid)
  db.act('owner', 'pause', { id: created.id, as: 1, paused: false })
  db.submitLinked(created.share_key, null, 'b', answer)
  assert.throws(() => db.submitLinked(created.share_key, null, 'other', answer), Invalid)
  assert.equal(db.state(1).studies[0].results[0].mode, 'volunteer')
})
test('Tamu dan akun menggunakan validasi sukarela, batas prodi, dan kuota bersama', (t) => {
  const db = createStore(':memory:')
  t.after(() => db.close())
  db.start('a')
  const audience = db.state(1).programs[0]
  const s = db.act('a', 'create', { as: 1, ...study, audience, target: 3 }).studies[0]
  const key = s.share_key
  const data = {
    consent: true,
    answers: ['Ya'],
    account: null,
    campusConfirmed: true,
    program: audience,
  }
  for (const missing of [
    { campusConfirmed: false },
    { program: 'Lainnya' },
    { consent: false },
    { answers: ['X'] },
  ]) {
    assert.throws(() => db.submitLinked(key, null, 'guest', { ...data, ...missing }), Invalid)
  }
  db.submitLinked(key, null, 'guest', data)
  assert.throws(() => db.submitLinked(key, null, 'guest', data), Invalid)
  db.start('user')
  db.act('user', 'switch', { as: 1, uid: 17 })
  db.submitLinked(key, 'user', 'second', { ...data, account: 17 })
  assert.throws(() => db.act('user', 'volunteer', { ...data, as: 17, id: s.id }), Invalid)
  assert.equal(db.state(1).studies[0].voluntary, 2)
})

test('Ajakan lewat tautan terikat pada akun, riset tujuan dan syarat kedua pihak', (t) => {
  const db = createStore(':memory:')
  t.after(() => db.close())
  db.start('a', 1)
  db.start('b', 2)
  db.start('empty', 17)
  const key = db.state(1).studies.find((s) => s.id === 2).share_key
  const offer = { action: 'offer', own: 1, account: 1, id: 3 }
  const submit = (token, body) => db.submitLinked(key, token, 'browser', body)
  assert.throws(() => submit(null, { ...offer, account: null }), Invalid)
  assert.throws(() => submit('b', offer), Invalid)
  assert.throws(() => submit('a', { ...offer, own: 2 }), Invalid)
  assert.deepEqual(db.linkedStudy(key, 'empty', 'browser').offers, [])
  assert.ok(db.linkedStudy(key, 'a', 'browser').offers.some((s) => s.id === 1))
  db.act('a', 'pause', { as: 1, id: 1, paused: true })
  assert.throws(() => submit('a', offer), Invalid)
  db.act('a', 'pause', { as: 1, id: 1, paused: false })
  assert.ok(submit('a', offer).offered)
  assert.throws(() => submit('a', offer), Invalid)
  assert.match(db.linkedStudy(key, 'a', 'browser').reason, /ajakan/)
  const x = db.state(2).exchanges[0]
  assert.equal(x.own, 2)
  assert.equal(x.theirs, 1)
  assert.equal(x.status, 'pending')
  assert.ok(x.incoming)
})
