import test from 'node:test'
import assert from 'node:assert/strict'
import { Invalid } from '../server/store.js'
import { isolated, testStore } from './database.js'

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
async function setup(t) {
  const store = await testStore(t)
  const accounts = [1, 2, 3, 5, 9, 12, 13, 14, 17]
  for (const uid of accounts) {
    await store.start('client' + uid)
    await store.act('client' + uid, 'switch', { as: 1, uid })
  }
  function act(as, op, args = {}) {
    return store.act('client' + as, op, { as, ...args })
  }
  const state = (uid) => store.state(uid)
  const offer = async () => (await act(1, 'offer', proposal)).exchanges[0].id
  const exchange = async () => {
    const id = await offer()
    await act(2, 'accept', { id })
    return id
  }
  return { act, state, offer, exchange }
}
test('Jawaban hanya terbuka setelah kedua pihak mengirim. Hasil hanya untuk pemilik.', async (t) => {
  const { state, exchange, act } = await setup(t)
  const id = await exchange()
  const count = (await state(1)).studies[0].count
  const held = (await state(1)).studies[0].held
  await act(2, 'submit', { id, ...good })
  for (const u of [1, 2, 3]) {
    assert.ok(!JSON.stringify(await state(u)).includes(good.answers[2]))
  }
  await assert.rejects(() => act(2, 'submit', { id, ...good }), Invalid)
  const ready = await act(1, 'submit', { id, ...good, answers: ['Sesekali', '5', 'Mempercepat riset.'] })
  assert.equal(ready.studies[0].results[0].values[2], good.answers[2])
  assert.equal(ready.studies[0].count, count + 1)
  assert.equal(ready.studies[0].held, held - 1)
  assert.equal(ready.exchanges.find((x) => x.id === id).status, 'done')
  assert.equal((await state(2)).studies[1].results[0].values[2], 'Mempercepat riset.')
  assert.equal((await state(3)).studies[0].results, undefined)
  await assert.rejects(() => act(1, 'cancel', { id }), Invalid)
  await assert.rejects(() => act(1, 'offer', proposal), Invalid)
  await assert.rejects(() => act(2, 'offer', { id: 1, own: 2 }), Invalid)
})
test('Validasi identitas, kepemilikan, prodi, dan persetujuan', async (t) => {
  const { act, offer } = await setup(t)
  await assert.rejects(() => act(1, 'offer', { own: 1, id: 1 }), Invalid)
  await assert.rejects(() => act(1, 'offer', { own: 5, id: 2 }), Invalid)
  await assert.rejects(() => act(1, 'offer', { own: 1, id: 2, as: 3 }), Invalid)
  await assert.rejects(() => act(2, 'offer', { own: 2, id: 9 }), Invalid)
  await assert.rejects(() => act(9, 'offer', { own: 9, id: 2 }), Invalid)
  await assert.rejects(() => act(1, 'pause', { id: 2, paused: true }), Invalid)
  const id = await offer()
  await assert.rejects(offer, Invalid)
  await assert.rejects(() => act(2, 'offer', { own: 2, id: 1 }), Invalid)
  await assert.rejects(() => act(1, 'accept', { id }), Invalid)
  await assert.rejects(() => act(3, 'accept', { id }), Invalid)
  await assert.rejects(() => act(1, 'submit', { id, ...good }), Invalid)
  await act(2, 'accept', { id })
  await assert.rejects(() => act(1, 'submit', { id, ...good, consent: false }), Invalid)
  for (const answers of [
    [],
    ['Asal', '2', 'Banyak membantu.'],
    ['Sesekali', '7', 'Banyak membantu.'],
    ['Setiap hari', '1', '   '],
  ]) {
    await assert.rejects(() => act(1, 'submit', { id, answers, consent: true }), Invalid)
  }
})
test('Pembatalan melepaskan kuota dan menghapus jawaban yang terkunci', async (t) => {
  const { act, state, exchange } = await setup(t)
  const before = (await state(1)).studies[0].held
  const id = await exchange()
  await act(1, 'submit', { id, ...good })
  await assert.rejects(act(2, 'cancel', { id }), Invalid)
  await act(2, 'requestCancel', { id })
  await assert.rejects(act(2, 'approveCancel', { id }), Invalid)
  await assert.rejects(act(3, 'approveCancel', { id }), Invalid)
  const pending = (await state(1)).exchanges.find(x => x.id === id)
  assert.equal(pending.cancellation, 'received')
  assert.ok(pending.submitted)
  await act(1, 'approveCancel', { id })
  const x = (await state(1)).exchanges.find((x) => x.id === id)
  assert.equal(x.status, 'cancelled')
  assert.equal(x.submitted, false)
  assert.equal((await state(1)).studies[0].held, before)
  await assert.rejects(() => act(2, 'submit', { id, ...good }), Invalid)
  assert.ok(await exchange() > id)
})
test('Satu slot tidak dapat dipakai oleh dua ajakan', async (t) => {
  const { act, state } = await setup(t)
  const own = (await act(1, 'create', study)).studies[0].id
  const id = (await act(1, 'offer', { id: 2, own })).exchanges[0].id
  const competing = (await act(1, 'offer', { id: 3, own })).exchanges[0].id
  await act(2, 'accept', { id })
  assert.equal((await state(1)).studies[0].open, false)
  assert.equal((await state(3)).exchanges.find((x) => x.id === competing).status, 'cancelled')
  await assert.rejects(() => act(3, 'accept', { id: competing }), Invalid)
  await act(1, 'submit', { id, ...good })
  await act(2, 'submit', { id, answers: ['Ya'], consent: true })
  assert.equal((await state(1)).studies[0].count, 1)
  assert.equal((await state(1)).studies[0].open, false)
})
test('Arsip membatalkan ajakan tertunda, pertukaran aktif tetap boleh selesai', async (t) => {
  const { act, offer, state } = await setup(t)
  const id = await offer()
  await act(1, 'pause', { id: 1, paused: true })
  assert.equal((await state(2)).exchanges.find((x) => x.id === id).status, 'cancelled')
  await assert.rejects(offer, Invalid)
  const active = (await state(1)).exchanges.find((x) => x.peer === 13).id
  await act(1, 'submit', { id: active, ...good })
  assert.equal((await state(1)).exchanges.find((x) => x.id === active).status, 'done')
  await act(1, 'pause', { id: 1, paused: false })
  assert.ok(await offer() > id)
})
test('Uji aplikasi butuh tautan yang valid dan konfirmasi pernah dibuka', async (t) => {
  const { act } = await setup(t)
  const app = { ...study, type: 'app', url: 'https://example.org/', task: 'Pilih menu favorit.' }
  for (const url of [
    'javascript:alert(1)',
    'file:///home/demo',
    'salah',
    'https://me:pass@example.com',
  ])
    await assert.rejects(() => act(1, 'create', { ...app, url }), Invalid)
  for (const params of [
    { target: 0 },
    { minutes: 80 },
    { target: 17 },
    { audience: 'Lainnya' },
    { questions: [] },
    { questions: [{ text: 'Contoh', type: 'choice', options: ['ya', 'YA'] }] },
  ]) {
    await assert.rejects(() => act(1, 'create', { ...study, ...params }), Invalid)
  }
  const own = (await act(1, 'create', app)).studies[0].id
  const id = (await act(1, 'offer', { id: 2, own })).exchanges[0].id
  await act(2, 'accept', { id })
  const response = { id, answers: ['Ya'], consent: true }
  await assert.rejects(() => act(2, 'submit', response), Invalid)
  await act(2, 'submit', { ...response, visited: true })
  assert.equal((await act(1, 'submit', { id, ...good })).studies[0].results[0].values[0], 'Ya')
})
test('Penolakan dan penarikan ajakan tercatat', async (t) => {
  const { act, offer, state } = await setup(t)
  const id = await offer()
  await act(2, 'reject', { id })
  assert.equal((await state(1)).exchanges.find((x) => x.id === id).status, 'rejected')
  const next = await offer()
  await act(1, 'cancel', { id: next })
  assert.equal((await state(2)).exchanges.find((x) => x.id === next).status, 'cancelled')
})
test('PostgreSQL menyimpan riset, akun dan penanda saat server dijalankan kembali', async (t) => {
  const { open } = await isolated(t)
  let db = await open()
  await db.start('browser')
  await db.act('browser', 'switch', { as: 1, uid: 2 })
  await db.act('browser', 'create', { as: 2, ...study })
  await db.act('browser', 'save', { as: 2, id: 1, saved: true })
  await db.close()
  db = await open()
  assert.equal(await db.getUser('browser'), 2)
  assert.equal((await db.state(2)).studies[0].title, study.title)
  assert.ok((await db.state(2)).saved.includes(1))
  await db.close()
})

test('Akun tanpa riset bisa mengisi sukarela dan hasil langsung tersedia bagi peneliti', async (t) => {
  const { act, state } = await setup(t)
  assert.ok(!(await state(17)).studies.some((s) => s.owner === 17))
  const before = (await state(1)).studies[0]
  await act(17, 'volunteer', { id: 1, ...good })
  const after = (await state(1)).studies[0]
  assert.equal(after.count, before.count + 1)
  assert.equal(after.voluntary, 1)
  assert.equal(after.results[0].mode, 'volunteer')
  assert.deepEqual(after.results[0].values, good.answers)
  assert.equal((await state(17)).exchanges.length, 0)
  assert.equal((await state(17)).studies[0].volunteered, true)
  assert.equal((await state(3)).studies[0].results, undefined)
  await assert.rejects(() => act(17, 'volunteer', { id: 1, ...good }), Invalid)
})
test('Pengisian sukarela memeriksa pemilik, prodi, izin, tugas aplikasi dan status riset', async (t) => {
  const { act } = await setup(t)
  await assert.rejects(() => act(1, 'volunteer', { id: 1, ...good }), Invalid)
  await assert.rejects(() => act(2, 'volunteer', { id: 9, ...good }), Invalid)
  await assert.rejects(() => act(17, 'volunteer', { id: 1, ...good, consent: false }), Invalid)
  const response = {
    id: 3,
    consent: true,
    answers: ['Ya, tanpa kendala', '4', 'Pesanan diproses dengan mudah.'],
  }
  await assert.rejects(() => act(17, 'volunteer', response), Invalid)
  await act(17, 'volunteer', { ...response, visited: true })
  await act(1, 'pause', { id: 1, paused: true })
  await assert.rejects(() => act(17, 'volunteer', { id: 1, ...good }), Invalid)
})
test('Kedua cara pengisian mencegah respons ganda dan melindungi kuota aktif', async (t) => {
  const { act, offer, state } = await setup(t)
  const id = await offer()
  await assert.rejects(() => act(1, 'volunteer', { id: 2, ...good }), Invalid)
  await act(1, 'cancel', { id })
  await act(1, 'volunteer', { id: 2, ...good })
  await assert.rejects(offer, Invalid)
  await assert.rejects(() => act(2, 'offer', { id: 1, own: 2 }), Invalid)
  const own = (await act(1, 'create', study)).studies[0].id
  const swap = (await act(1, 'offer', { id: 3, own })).exchanges[0].id
  await act(3, 'accept', { id: swap })
  const answer = { id: own, consent: true, answers: ['Ya'] }
  await assert.rejects(() => act(17, 'volunteer', answer), Invalid)
  await act(1, 'requestCancel', { id: swap })
  await act(3, 'approveCancel', { id: swap })
  const pending = (await act(1, 'offer', { id: 3, own })).exchanges[0].id
  await act(17, 'volunteer', answer)
  assert.equal((await state(1)).exchanges.find((x) => x.id === pending).status, 'cancelled')
  await assert.rejects(() => act(3, 'volunteer', answer), Invalid)
})

test('Tautan bertahan saat restart dan hanya memuat formulir yang dituju', async (t) => {
  const { open } = await isolated(t)
  let db = await open()
  await db.start('owner')
  const original = (await db.state(1)).studies[0]
  const created = (await db.act('owner', 'create', { as: 1, ...study })).studies[0]
  assert.ok(created.share_key && created.share_key !== original.share_key)
  await db.close()
  db = await open()
  for (const s of [original, created]) {
    const info = await db.linkedStudy(s.share_key, null, 'browser')
    assert.equal(info.study.title, s.title)
    assert.equal(info.study.results, undefined)
    assert.equal(info.users, undefined)
    assert.equal(info.exchanges, undefined)
  }
  await assert.rejects(() => db.linkedStudy('invalid', null, 'browser'), Invalid)
  assert.match((await db.linkedStudy(created.share_key, 'owner', 'b')).reason, /pemilik/)
  const answer = { answers: ['Ya'], account: null, campusConfirmed: true, consent: true }
  await assert.rejects(() => db.submitLinked(created.share_key, 'owner', 'b', answer), Invalid)
  await db.act('owner', 'pause', { id: created.id, as: 1, paused: true })
  await assert.rejects(() => db.submitLinked(created.share_key, null, 'b', answer), Invalid)
  await db.act('owner', 'pause', { id: created.id, as: 1, paused: false })
  await db.submitLinked(created.share_key, null, 'b', answer)
  await assert.rejects(() => db.submitLinked(created.share_key, null, 'other', answer), Invalid)
  assert.equal((await db.state(1)).studies[0].results[0].mode, 'volunteer')
})
test('Tamu dan akun menggunakan validasi sukarela, batas prodi, dan kuota bersama', async (t) => {
  const db = await testStore(t)
  await db.start('a')
  const audience = 'Teknik Informatika'
  const s = (await db.act('a', 'create', { as: 1, ...study, audience, target: 3 })).studies[0]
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
    await assert.rejects(() => db.submitLinked(key, null, 'guest', { ...data, ...missing }), Invalid)
  }
  await db.submitLinked(key, null, 'guest', data)
  await assert.rejects(() => db.submitLinked(key, null, 'guest', data), Invalid)
  await db.start('user')
  await db.act('user', 'switch', { as: 1, uid: 17 })
  await db.submitLinked(key, 'user', 'second', { ...data, account: 17 })
  await assert.rejects(() => db.act('user', 'volunteer', { ...data, as: 17, id: s.id }), Invalid)
  assert.equal((await db.state(1)).studies[0].voluntary, 2)
})

test('Ajakan lewat tautan terikat pada akun, riset tujuan dan syarat kedua pihak', async (t) => {
  const db = await testStore(t)
  await db.start('a', 1)
  await db.start('b', 2)
  await db.start('empty', 17)
  const key = (await db.state(1)).studies.find((s) => s.id === 2).share_key
  const offer = { action: 'offer', own: 1, account: 1, id: 3 }
  const submit = (token, body) => db.submitLinked(key, token, 'browser', body)
  await assert.rejects(() => submit(null, { ...offer, account: null }), Invalid)
  await assert.rejects(() => submit('b', offer), Invalid)
  await assert.rejects(() => submit('a', { ...offer, own: 2 }), Invalid)
  assert.deepEqual((await db.linkedStudy(key, 'empty', 'browser')).offers, [])
  assert.ok((await db.linkedStudy(key, 'a', 'browser')).offers.some((s) => s.id === 1))
  await db.act('a', 'pause', { as: 1, id: 1, paused: true })
  await assert.rejects(() => submit('a', offer), Invalid)
  await db.act('a', 'pause', { as: 1, id: 1, paused: false })
  assert.ok((await submit('a', offer)).offered)
  await assert.rejects(() => submit('a', offer), Invalid)
  assert.match((await db.linkedStudy(key, 'a', 'browser')).reason, /ajakan/)
  const x = (await db.state(2)).exchanges[0]
  assert.equal(x.own, 2)
  assert.equal(x.theirs, 1)
  assert.equal(x.status, 'pending')
  assert.ok(x.incoming)
})

test('Dua koneksi yang memperebutkan slot terakhir hanya menyimpan satu respons', async t => {
  const { open } = await isolated(t)
  const a = await open()
  const b = await open()
  await a.start('owner')
  const { share_key } = (await a.act('owner', 'create', { ...study, as: 1 })).studies[0]
  const body = { account: null, campusConfirmed: true, consent: true, answers: ['Ya'] }
  const results = await Promise.allSettled([
    a.submitLinked(share_key, null, 'first', body),
    b.submitLinked(share_key, null, 'second', body),
  ])
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  assert.ok(results.find(r => r.status === 'rejected').reason instanceof Invalid)
  assert.equal((await b.state(1)).studies[0].count, 1)
})

test('Prodi tanpa akun tetap bisa menjadi target melalui tautan sukarela', async t => {
  const { act } = await setup(t)
  const data = await act(1, 'create', { ...study, audience: 'Bisnis Digital' })
  assert.deepEqual(data.studies[0].audience, ['Bisnis Digital'])
})

test('Multi-prodi diterapkan pada tamu, akun, dan dua sisi pertukaran', async t => {
  const { act } = await setup(t)
  const audience = ['Sistem Informasi', 'Teknik Informatika']
  const s = (await act(1, 'create', { ...study, audience, target: 6 })).studies[0]
  const answer = { id: s.id, consent: true, answers: ['Ya'] }
  await assert.rejects(act(5, 'volunteer', answer), Invalid)
  await assert.rejects(act(5, 'offer', { id: s.id, own: 5 }), Invalid)
  await assert.rejects(act(1, 'offer', { id: 5, own: s.id }), Invalid)
  await act(2, 'volunteer', answer)
  await act(17, 'volunteer', answer)
  await act(3, 'offer', { id: s.id, own: 3 })
  await assert.rejects(act(1, 'create', { ...study, audience: [...audience, 'Asal'] }), Invalid)
})

test('Edit menjaga tautan, versi jawaban lama, akses pemilik, serta konflik penyimpanan', async t => {
  const db = await testStore(t)
  await db.start('owner', 1)
  await db.start('peer', 2)
  const info = { ...study, target: 4, audience: ['Sistem Informasi','Teknik Informatika'] }
  const s = (await db.act('owner', 'create', { as: 1, ...info })).studies[0]
  const answer = { account: null, campusConfirmed: true, consent: true, answers: ['Ya'], program: 'Sistem Informasi' }
  const send = (guest, args) => db.submitLinked(s.share_key, null, guest, { ...answer, ...args })
  await assert.rejects(send('guest', { program: 'Animasi' }), Invalid)
  await send('guest')
  const edit = { ...info, id: s.id, revision: 1, questions: [{ type:'short', text:'Saranmu?' }] }
  await assert.rejects(db.act('peer','edit',{ ...edit, as:2 }), Invalid)
  const modified = (await db.act('owner','edit',{ ...edit, as:1 })).studies[0]
  assert.equal(modified.share_key, s.share_key)
  assert.equal(modified.archive[0].questions[0].text, study.questions[0].text)
  assert.equal(modified.results[0].version, 1)
  assert.equal(modified.version, 2)
  await assert.rejects(db.act('owner','edit',{ ...edit, as:1 }), Invalid)
  await assert.rejects(send('next', { version:1 }), /berubah/)
  await send('next', { version:2, program:'Teknik Informatika', answers:['Lebih cepat'] })
  const state = await db.state(1)
  assert.equal(state.studies[0].count, 2)
  assert.ok(state.studies[0].results.some(r => r.version === 2 && r.values[0] === 'Lebih cepat'))
  assert.equal((await db.state(2)).studies[0].archive, undefined)
  await assert.rejects(db.act('owner','edit',{ ...edit, revision:2, target:1, as:1 }), /minimal/)
})

test('Pertukaran aktif tetap memenuhi syarat dan jawaban terkunci tetap memakai versi awal', async t => {
  const { act, state } = await setup(t)
  const s = (await state(1)).studies.find(row => row.id === 1)
  const form = { id:1, title:s.title, desc:s.desc, minutes:s.minutes, target:s.target,
    type:s.type, revision:1, questions:study.questions }
  await assert.rejects(act(1,'edit',{ ...form, audience:['Sistem Informasi'] }), /aktif/)
  const edited = await act(1,'edit',{ ...form, audience:['Teknik Informatika'] })
  const pending = edited.exchanges.find(x => x.peer === 12 && x.own === 1)
  assert.equal(pending.status, 'cancelled')
  const { id } = edited.exchanges.find(x => x.status === 'active' && x.own === 1)
  const updated = await act(1,'submit',{ ...good, id })
  assert.equal(updated.studies.find(s => s.id === 1).results[0].version, 1)
})

const deletion = s => ({ id: s.id, confirmed: true, deleteState: s.deleteState })

test('Hapus hanya oleh pemilik setelah konfirmasi terbaru, tetap hilang setelah restart', async t => {
  const { open } = await isolated(t)
  let store = await open()
  await store.start('owner', 1)
  await store.start('guest', 2)
  const s = (await store.act('owner', 'create', { ...study, as: 1 })).studies[0]
  const remove = args => store.act('owner', 'delete', { as: 1, ...args })
  await assert.rejects(remove({ id: s.id }), Invalid)
  await assert.rejects(store.act('guest', 'delete', { as: 2, ...deletion(s) }), Invalid)
  await store.act('guest', 'save', { as: 2, id: s.id, saved: true })
  await store.act('guest', 'volunteer', { as: 2, id: s.id, answers: ['Ya'], consent: true })
  await assert.rejects(remove(deletion(s)), /berubah/)
  const current = (await store.state(1)).studies[0]
  await remove(deletion(current))
  await store.close()
  store = await open()
  assert.ok(!(await store.state(1)).studies.some(x => x.id === s.id))
  assert.ok(!(await store.state(2)).saved.includes(s.id))
  await assert.rejects(store.linkedStudy(s.share_key, null, 'browser'), Invalid)
  await assert.rejects(store.submitLinked(s.share_key, null, 'browser', {}), Invalid)
  await assert.rejects(remove(deletion(current)), Invalid)
})

test('Hapus diblokir sampai kedua pihak setuju, ajakan tertunda ditutup dan hasil pasangan tetap ada', async t => {
  const { act, state } = await setup(t)
  const before = (await state(14)).studies.find(s => s.id === 14)
  const owner = await state(1)
  const { id } = owner.exchanges.find(x => x.peer === 13)
  const remove = async () => act(1, 'delete', deletion((await state(1)).studies.find(s => s.id === 1)))
  await assert.rejects(remove(), /pertukaran aktif/)
  await act(1, 'requestCancel', { id })
  await assert.rejects(remove(), /pertukaran aktif/)
  await act(13, 'declineCancel', { id })
  await assert.rejects(remove(), /pertukaran aktif/)
  assert.ok((await state(13)).exchanges.find(x => x.id === id).submitted)
  await act(13, 'requestCancel', { id })
  await act(1, 'approveCancel', { id })
  const after = await remove()
  assert.ok(!after.studies.some(x => x.id === 1))
  const peer = await state(12)
  assert.equal(peer.exchanges.find(x => x.theirs === 1).status, 'cancelled')
  assert.match(peer.notices[0].body, /dihapus/)
  const remaining = (await state(14)).studies.find(s => s.id === 14)
  assert.deepEqual(remaining.results, before.results)
  assert.ok(remaining.results.length > 0)
})

test('Arsip menjaga hasil dan pertukaran, pengiriman menutup permintaan pembatalan', async t => {
  const { act, state } = await setup(t)
  const before = (await state(1)).studies.find(s => s.id === 1)
  const archived = await act(1, 'pause', { id: 1, paused: true })
  const s = archived.studies.find(s => s.id === 1)
  assert.deepEqual(s.results, before.results)
  assert.equal(s.open, false)
  await assert.rejects(act(1, 'delete', deletion(s)), /pertukaran aktif/)
  const { id } = archived.exchanges.find(x => x.peer === 13)
  await act(13, 'requestCancel', { id })
  const done = await act(1, 'submit', { id, ...good })
  assert.equal(done.exchanges.find(x => x.id === id).cancellation, null)
  await assert.rejects(act(1, 'approveCancel', { id }), Invalid)
  const finished = done.studies.find(s => s.id === 1)
  assert.equal(finished.results.length, s.results.length + 1)
  assert.equal(finished.open, false)
  await act(1, 'delete', deletion(finished))
})

test('Poster riset aman, tersedia lewat tautan dan bisa diganti tanpa mengubah versi jawaban', async t => {
  const sharp = (await import('sharp')).default
  const image = await sharp({ create: { width: 800, height: 1200, channels: 3, background: 'blue' } }).png().toBuffer()
  const posterUpload = 'data:image/png;base64,' + image.toString('base64')
  const db = await testStore(t)
  await db.start('owner', 1)
  const create = upload => db.act('owner', 'create', { ...study, as: 1, posterUpload: upload })
  await assert.rejects(create('data:image/png;base64,ZmFrZQ=='), Invalid)
  await assert.rejects(create('https://example.org/photo.jpg'), Invalid)
  const first = (await create(posterUpload)).studies[0]
  assert.ok(first.poster)
  assert.equal((await db.linkedStudy(first.share_key, null, 'guest')).study.poster, first.poster)
  assert.equal((await sharp(await db.poster(first.poster, true)).metadata()).height, 720)
  assert.equal((await sharp(await db.poster(first.poster)).metadata()).format, 'webp')
  const edit = async (s, upload) => (await db.act('owner', 'edit', {
    ...study, as: 1, id: s.id, revision: s.revision, posterUpload: upload,
  })).studies[0]
  const unchanged = await edit(first)
  assert.equal(unchanged.poster, first.poster)
  const replaced = await edit(unchanged, posterUpload)
  assert.equal(replaced.version, first.version)
  assert.notEqual(replaced.poster, first.poster)
  assert.equal(await db.poster(first.poster), undefined)
  const removed = await edit(replaced, null)
  assert.equal(removed.poster, undefined)
  assert.equal(await db.poster(replaced.poster), undefined)
  const restored = await edit(removed, posterUpload)
  await db.act('owner', 'delete', { as: 1, ...deletion(restored) })
  assert.equal(await db.poster(restored.poster), undefined)
})

test('Kategori tersedia di kartu dan tautan, tervalidasi dan dapat diganti tanpa versi baru', async t => {
  const db = await testStore(t)
  await db.start('owner', 1)
  const create = topic => db.act('owner', 'create', { ...study, as: 1, topic })
  await assert.rejects(create(''), /kategori/)
  await assert.rejects(create('Tidak ada'), /kategori/)
  assert.equal((await create()).studies[0].topic, 'Lainnya')
  const s = (await create('Pendidikan')).studies[0]
  assert.equal((await db.state(2)).studies.find(x => x.id === s.id).topic, 'Pendidikan')
  const edit = topic => db.act('owner', 'edit', { ...study, as: 1, id: s.id, revision: s.revision, topic })
  await assert.rejects(edit(['Teknologi']), /kategori/)
  const updated = (await edit('Teknologi')).studies[0]
  assert.equal(updated.version, s.version)
  assert.equal((await db.linkedStudy(s.share_key, null, 'guest')).study.topic, 'Teknologi')
})

test('Filter Teknologi mencakup bidang khusus dan teknologi umum tanpa mengubah kategori lain', async t => {
  const { techTopics, topics, matchesTopic } = await import('../shared/topics.js')
  const db = await testStore(t)
  await db.start('owner', 1)
  const topic = 'Internet of Things (IoT)'
  const s = (await db.act('owner', 'create', { ...study, as: 1, topic })).studies[0]
  assert.equal((await db.linkedStudy(s.share_key, null, 'guest')).study.topic, topic)
  for (const field of techTopics) {
    assert.ok(matchesTopic(field, 'Teknologi'))
    assert.ok(matchesTopic(field, field))
    assert.equal(matchesTopic(field, topic), field === topic)
  }
  for (const category of topics) {
    assert.ok(matchesTopic(category, ''))
    assert.ok(matchesTopic(category, category))
    assert.equal(matchesTopic(category, 'Teknologi'), category === 'Teknologi')
    assert.ok(!matchesTopic(category, topic))
  }
})

test('Beberapa kategori dan bidang tersimpan bersama, termasuk setelah edit dan restart', async t => {
  const { open } = await isolated(t)
  let db = await open()
  await db.start('owner', 1)
  const create = topics => db.act('owner', 'create', { ...study, as: 1, topics })
  for (const bad of [[], null, 'Teknologi', ['Pendidikan', 'Salah'], [['Karier']]])
    await assert.rejects(create(bad), /kategori/)
  const selected = ['Pendidikan', 'Kesehatan', 'Machine Learning', 'Aplikasi Mobile']
  const s = (await create([...selected, 'Teknologi', 'Pendidikan'])).studies[0]
  assert.deepEqual(s.topics, selected)
  await db.close()
  db = await open()
  assert.deepEqual((await db.linkedStudy(s.share_key, null, 'guest')).study.topics, selected)
  const topics = ['Karier', 'Jaringan Komputer']
  const edited = await db.act('owner', 'edit', { ...study, id: s.id, as: 1, revision: s.revision, topics })
  assert.deepEqual(edited.studies[0].topics, topics)
  assert.equal(edited.studies[0].version, s.version)
  assert.deepEqual((await db.state(2)).studies.find(item => item.id === s.id).topics, topics)
})

test('Filter cocok jika salah satu kategori atau bidang cocok', async () => {
  const { matchesTopics } = await import('../shared/topics.js')
  const selected = ['Kesehatan', 'Machine Learning', 'Aplikasi Mobile']
  assert.ok(matchesTopics(selected, []))
  assert.ok(matchesTopics(selected, ['Karier', 'Teknologi']))
  assert.ok(matchesTopics(selected, ['Lingkungan', 'Kesehatan']))
  assert.ok(matchesTopics(selected, ['Jaringan Komputer', 'Aplikasi Mobile']))
  assert.ok(!matchesTopics(selected, ['Karier', 'Jaringan Komputer']))
  assert.ok(!matchesTopics(['Teknologi'], ['Machine Learning']))
})
