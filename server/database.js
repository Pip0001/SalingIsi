import postgres from 'postgres'
import { existsSync, readFileSync } from 'node:fs'

if (existsSync('.env')) process.loadEnvFile('.env')

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

export function connect(url = process.env.DATABASE_URL, namespace = 'public') {
  if (!url || !/^postgres(ql)?:\/\//.test(url))
    throw Error('Isi DATABASE_URL di .env sesuai README sebelum menjalankan SalingIsi.')
  if (!/^(public|test_[a-f0-9]+)$/.test(namespace)) throw Error('Invalid schema')
  return postgres(url, {
    connection: { search_path: namespace },
    connect_timeout: 10,
    onnotice: () => {},
    types: {
      // Millisecond timestamps and counts must remain numbers in the HTTP API.
      int8: { to: 20, from: [20], serialize: String, parse: Number },
    },
  })
}

// Serialize changes that depend on both studies and their outstanding exchanges.
// A second writer must see the committed slot counts before it checks eligibility.
export function write(sql, fn) {
  return sql.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(732981052)`
    return fn(tx)
  })
}

export async function initialize(tx) {
  await tx.unsafe(schema).simple()
}
