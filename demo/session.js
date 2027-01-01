import { createStore, Invalid } from '../server/store.js'

const token = crypto.randomUUID()
let db
async function start() {
  const store = await createStore()
  await store.start(token)
  return store
}

export async function request(action, body) {
  db ??= start().catch((error) => {
    db = undefined
    throw error
  })
  const store = await db
  if (action === 'state') return store.state(await store.getUser(token))
  try {
    return await store.act(token, action, body)
  } catch (error) {
    if (error instanceof Invalid) throw error
    throw Error('Perubahan gagal. Muat ulang untuk memulai demo baru.')
  }
}
