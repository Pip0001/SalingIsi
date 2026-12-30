import test from 'node:test'
import assert from 'node:assert/strict'
import { isolated } from './database.js'
import { day, hour } from '../server/deadlines.js'

const answers = ['Setiap hari', '4', 'Materinya mudah dipahami.']
async function fixture(t) {
  const start = Date.now()
  let time = start
  t.mock.method(Date, 'now', () => time)
  const { open } = await isolated(t)
  let db = await open()
  let seq = 0
  async function act(as, action, params) {
    const token = 'session' + ++seq
    await db.start(token, as)
    return db.act(token, action, { as, ...params })
  }
  const id = (await act(1, 'offer', { id: 2, own: 1 })).exchanges[0].id
  await act(2, 'accept', { id })
  const swap = async () => (await db.state(1)).exchanges.find(x => x.id === id)
  assert.equal((await swap()).deadline, start + 72 * hour)
  return {
    start, act, swap, id,
    advance: hours => { time = start + hours * hour },
    tick: () => db.tick(),
    restart: async () => { await db.close(); db = await open() },
    notices: async uid => (await db.state(uid)).notices.map(n => n.body),
    study: async uid => (await db.state(uid)).studies.find(s => s.id === uid),
  }
}

test('Tenggat 72 jam tetap setelah restart, pengingat sekali, kompensasi hanya untuk pengisi', async t => {
  const { start, act, swap, id, advance, tick, restart, notices, study } = await fixture(t)
  const before = await study(1)
  advance(12)
  await act(2, 'submit', { id, answers, consent: true })
  advance(48)
  await restart()
  await tick()
  assert.equal((await notices(1)).filter(n => n.includes('Sisa waktu')).length, 2) // termasuk demo
  assert.ok(!(await notices(2)).some(n => n.includes('Sisa waktu')))
  assert.equal((await swap()).deadline, start + 3 * day)
  advance(72)
  await assert.rejects(act(1, 'submit', { id, answers, consent: true }), /tidak aktif/)
  await Promise.all([tick(), tick()])
  assert.equal((await swap()).status, 'expired')
  assert.equal((await swap()).peerSubmitted, false)
  assert.deepEqual((await study(1)).results, before.results)
  assert.equal((await study(1)).priority, false)
  assert.equal((await study(2)).priority_until, start + 4 * day)
  assert.equal((await notices(2)).filter(n => n.includes('prioritas')).length, 1)
  advance(96)
  assert.equal((await study(2)).priority, false)
  await act(1, 'delete', { id: 1, confirmed: true, deleteState: (await study(1)).deleteState })
})

test('Permintaan tanpa respons berakhir setelah 24 jam dan prioritas menunggu aktivasi arsip', async t => {
  const { start, act, swap, id, advance, tick, notices, study } = await fixture(t)
  await act(1, 'submit', { id, answers, consent: true })
  await act(1, 'pause', { id: 1, paused: true })
  await act(1, 'requestCancel', { id })
  assert.equal((await swap()).cancelDue, start + day)
  advance(18)
  await tick()
  await tick()
  assert.equal((await notices(2)).filter(n => n.includes('6 jam')).length, 1)
  assert.equal((await swap()).status, 'active')
  advance(24)
  assert.equal((await swap()).status, 'cancelled')
  assert.equal((await study(1)).priority_left, day)
  assert.equal((await study(2)).priority, false)
  advance(50)
  await act(1, 'pause', { id: 1, paused: false })
  assert.equal((await study(1)).priority_until, start + 74 * hour)
})

test('Penolakan dan permintaan baru tidak memperpanjang tenggat awal, tanpa jawaban tidak ada prioritas', async t => {
  const { act, swap, id, advance, study } = await fixture(t)
  await act(2, 'requestCancel', { id })
  await act(1, 'declineCancel', { id })
  advance(60)
  await act(2, 'requestCancel', { id })
  advance(73)
  assert.equal((await swap()).status, 'expired')
  assert.equal((await study(2)).held, 0)
  assert.equal((await study(2)).priority, false)
  assert.equal((await study(1)).priority, false)
})
