import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { scryptSync, randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { importSQLite } from '../server/import-sqlite.js'
import { isolated } from './database.js'

test('Impor SQLite sehat sekali saja, ID dan kata sandi tetap berlaku', async t => {
  const { open, url, schema } = await isolated(t)
  const dir = mkdtempSync(join(tmpdir(), 'salingisi-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'copy.sqlite')
  writeFileSync(file, 'invalid sqlite'.repeat(100))
  await assert.rejects(importSQLite(file, url, schema), /database|rusak/i)
  const valid = join(dir, 'valid.sqlite')
  const db = new DatabaseSync(valid)
  db.exec(`
    CREATE TABLE studies(id,owner,spec,paused,created,share_key);
    CREATE TABLE swaps(id,a,b,sa,sb,status,aa,ab,updated);
    CREATE TABLE notices(id,uid,body,seen,created,study_id);
    CREATE TABLE saved(uid,sid);
    CREATE TABLE volunteers(sid,uid,answers,submitted);
    CREATE TABLE accounts(id,name,nim,email,department,program,salt,hash,recovery);
    INSERT INTO saved VALUES (17,91);
    INSERT INTO volunteers VALUES (91,2,'["Ya"]',1000000000000);
    INSERT INTO notices VALUES (11,1005,'Selesai',0,1000000000000,91);
  `)
  const password = 'kata-sandi-tes'
  const hash = scryptSync(password, 'salt', 64, { N:32768, r:8, p:3, maxmem:67108864 })
  db.prepare('INSERT INTO accounts VALUES (?,?,?,?,?,?,?,?,?)')
    .run(1005,'Ayu','12345','ayu@mahasiswa.pcr.ac.id','TI','Teknik Informatika','salt',hash,'old')
  const key = randomUUID()
  db.prepare('INSERT INTO studies VALUES (?,?,?,?,?,?)').run(91,1005,'{"target":4,"title":"Tes"}',0,1,key)
  db.close()
  const before = readFileSync(valid)
  await importSQLite(valid, url, schema)
  assert.deepEqual(readFileSync(valid), before)
  await assert.rejects(importSQLite(valid, url, schema), /kosong/)
  let code
  const store = await open({ send: async (_, value) => { code = value } })
  const login = { identifier:'12345', password }
  assert.equal((await store.auth.authenticate('login', login, '')).verification, true)
  assert.ok((await store.auth.authenticate('login', { ...login, code }, '')).token)
  assert.ok((await store.auth.authenticate('login', login, '')).token)
  const state = await store.state(1005)
  assert.equal(state.studies.length, 1)
  assert.equal(state.studies[0].share_key, key)
  assert.equal(state.studies[0].results[0].values[0], 'Ya')
  assert.equal(state.notices[0].study_id, 91)
  assert.equal((await store.state(17)).saved[0], 91)
  await store.start('demo')
  const next = await store.act('demo', 'create', {
    as: 1, title: 'Riset baru', type: 'survey', target: 1, minutes: 1,
    desc: 'Menguji ID hasil impor', questions: [{type:'choice', text:'Pilih satu',options:['Ya','Tidak']}],
  })
  assert.equal(next.studies[0].id, 92)
})
