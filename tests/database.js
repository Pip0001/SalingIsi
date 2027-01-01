import { randomBytes } from 'node:crypto'
import { connect } from '../server/database.js'
import { createStore } from '../server/store.js'

export async function isolated(t) {
  const url = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL
  const admin = connect(url)
  const schema = 'test_' + randomBytes(12).toString('hex')
  await admin`CREATE SCHEMA ${admin(schema)}`
  const stores = new Set()
  t.after(async () => {
    try {
      for (const entry of stores) await entry.close()
      await admin`DROP SCHEMA ${admin(schema)} CASCADE`
    } finally {
      await admin.end()
    }
  })
  async function open(mail) {
    const store = await createStore(url, schema, mail)
    const close = store.close
    stores.add(store)
    store.close = async () => {
      if (stores.delete(store)) await close()
    }
    return store
  }
  return { open, url, schema }
}

export async function testStore(t, mail) {
  return (await isolated(t)).open(mail)
}
