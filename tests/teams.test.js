import test from 'node:test'
import assert from 'node:assert/strict'
import { testStore } from './database.js'
import { Invalid } from '../server/store.js'

const form = {
  type: 'survey', title: 'Pengalaman proyek kelompok', desc: 'Evaluasi kerja kelompok.', minutes: 3,
  target: 6, questions: [{ type: 'text', text: 'Apa pendapatmu?' }],
}
const answer = { consent: true, answers: ['Tugas dibagi rata'] }
const team = { name: 'Kelompok 4', identifier: 'demo-3' }

async function setup(t) {
  const db = await testStore(t)
  for (const i of [1, 2, 3, 4, 5]) await db.start('u' + i, i)
  const act = (as, action, body) => db.act('u' + as, action, { ...body, as })
  const { id, share_key } = (await act(1, 'create', { ...form, team })).studies[0]
  const manage = (uid, op, args) => act(uid, 'team', { id, op, ...args })
  const get = async uid => (await db.state(uid)).studies.find(s => s.id === id)
  return { db, act, id, key: share_key, manage, get }
}

test('Undangan privat, hak ketua, riwayat edit, alih ketua dan pencabutan akses', async t => {
  const { act, id, manage, get } = await setup(t)
  assert.equal((await get(3)).invited, true)
  assert.equal((await get(3)).results, undefined)
  assert.equal((await get(2)).pendingMembers, undefined)
  await assert.rejects(manage(2, 'join'), Invalid)
  await assert.rejects(act(3, 'edit', { ...form, id, revision: 1 }), Invalid)
  await manage(3, 'decline')
  await assert.rejects(manage(3, 'join'), Invalid)
  await manage(1, 'invite', team)
  await manage(1, 'revoke', { target: 3 })
  await assert.rejects(manage(3, 'join'), Invalid)
  await manage(1, 'invite', team)
  await manage(3, 'join')
  await assert.rejects(manage(3, 'invite', { identifier: '23120002' }), Invalid)
  await assert.rejects(manage(1, 'leave'), Invalid)
  await assert.rejects(act(3, 'pause', { id, paused: true }), Invalid)
  await assert.rejects(act(3, 'delete', { id, confirmed: true, deleteState: (await get(1)).deleteState }), Invalid)
  await act(2, 'volunteer', { id, ...answer })
  assert.deepEqual((await get(3)).results[0].values, answer.answers)
  await act(3, 'edit', { ...form, id, revision: 1, questions: [{ type:'text', text:'Apa saranmu?' }] })
  assert.equal((await get(1)).history[0].actor, 3)
  assert.equal((await get(3)).archive.length, 1)
  await assert.rejects(act(1, 'edit', { ...form, id, revision: 1 }), Invalid)
  await manage(1, 'transfer', { target: 3 })
  assert.equal((await get(1)).owner, 3)
  await manage(3, 'remove', { target: 1 })
  assert.equal((await get(1)).results, undefined)
  await assert.rejects(act(1, 'edit', { ...form, id, revision: 2 }), Invalid)
  await act(3, 'delete', { id, confirmed: true, deleteState: (await get(3)).deleteState })
  assert.equal(await get(3), undefined)
})

test('Tautan dan pertukaran tim tetap personal, hasil terkunci dan kontribusi tidak ganda', async t => {
  const { db, act, id, key, manage, get } = await setup(t)
  await manage(3, 'join')
  assert.match((await db.linkedStudy(key, 'u3', '')).reason, /pemilik/)
  await assert.rejects(act(3, 'volunteer', { id, ...answer }), Invalid)
  const own = (await act(2, 'create', form)).studies[0].id
  const personal = (await act(3, 'create', form)).studies[0].id
  await assert.rejects(act(1, 'offer', { id: personal, own: id }), Invalid)
  await assert.rejects(act(2, 'offer', { id, own, peer: 4 }), Invalid)
  const info = await db.linkedStudy(key, 'u2', '')
  assert.ok(info.offers.some(o => o.id === own && o.peer === 3))
  await db.submitLinked(key, 'u2', '', { account: 2, action: 'offer', own, peer: 3 })
  const swap = (await db.state(3)).exchanges.find(x => x.own === id)
  await assert.rejects(act(1, 'accept', { id: swap.id }), Invalid)
  await act(3, 'accept', { id: swap.id })
  await assert.rejects(manage(3, 'leave'), Invalid)
  await assert.rejects(manage(1, 'remove', { target: 3 }), Invalid)
  await act(2, 'submit', { id: swap.id, ...answer })
  assert.equal((await get(1)).results.length, 0)
  await act(3, 'submit', { id: swap.id, ...answer })
  assert.deepEqual((await get(1)).results[0].values, answer.answers)
  assert.equal((await get(1)).contributions[3], 1)
  await assert.rejects(act(2, 'offer', { id, own }), Invalid)
  await manage(3, 'leave')
  assert.equal((await get(3)).results, undefined)
  assert.equal((await get(1)).contributions[3], 1)
})

test('Riset lama bisa menjadi tim, responden tidak dapat menjadi anggota', async t => {
  const { act } = await setup(t)
  const { id } = (await act(5, 'create', form)).studies[0]
  await act(3, 'volunteer', { id, ...answer })
  await act(5, 'team', { id, op: 'start', ...team })
  await assert.rejects(act(3, 'team', { id, op: 'join' }), Invalid)
})

test('Dua akun terdaftar dapat mengundang lewat NIM atau email tanpa membagikan identitas privat', async t => {
  const { digest } = await import('../server/auth.js')
  let code
  const db = await testStore(t, { send: async (_, value) => { code = value } })
  async function student(name, nim) {
    const body = {
      name, nim, email: name.toLowerCase() + '@mahasiswa.pcr.ac.id',
      department: 'Teknologi Informasi', program: 'Teknik Informatika',
      password: 'password-uji', confirm: 'password-uji',
    }
    await db.auth.authenticate('register', body, '')
    const token = digest((await db.auth.authenticate('register', { ...body, code }, '')).token)
    const as = await db.getUser(token)
    return (action, fields) => db.act(token, action, { ...fields, as })
  }
  const lead = await student('Pemimpin', '2555309001')
  const member = await student('Peneliti', '2555309002')
  const created = await lead('create', { ...form, team: { name: 'Lab', identifier: '2555309002' } })
  const { id, pendingMembers } = created.studies[0]
  assert.equal(pendingMembers.length, 1)
  assert.ok(!JSON.stringify(created).includes('2555309002'))
  const declined = await member('team', { id, op: 'decline' })
  assert.equal(declined.studies[0].invited, false)
  await lead('team', { id, op: 'invite', identifier: 'PENELITI@mahasiswa.pcr.ac.id' })
  const accepted = await member('team', { id, op: 'join' })
  assert.equal(accepted.studies[0].members.length, 2)
  assert.deepEqual(accepted.studies[0].results, [])
  assert.ok(!JSON.stringify(accepted).includes('2555309001'))
  await assert.rejects(lead('team', { id, op: 'invite', identifier: 'demo-3' }), Invalid)
})

test('Anggota mengirim ajakan pribadi dan ketua tidak dapat mengambil alih tugasnya', async t => {
  const { act, manage, id, get } = await setup(t)
  await manage(3, 'join')
  const other = (await act(4, 'create', form)).studies[0]
  const outgoing = await act(3, 'offer', { own: id, id: other.id })
  const x = outgoing.exchanges.find(row => row.own === id)
  assert.equal((await get(1)).workload[3], 1)
  await assert.rejects(act(1, 'cancel', { id: x.id }), Invalid)
  await act(4, 'accept', { id: x.id })
  await assert.rejects(act(1, 'submit', { id: x.id, ...answer }), Invalid)
  await act(3, 'submit', { id: x.id, ...answer })
  await act(4, 'submit', { id: x.id, ...answer })
  assert.equal((await get(1)).contributions[3], 1)
  assert.equal((await get(1)).count, 1)
})
