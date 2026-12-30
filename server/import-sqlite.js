// Optional offline import. The HTTP server never opens SQLite.
import { DatabaseSync } from 'node:sqlite'
import { pathToFileURL } from 'node:url'
import { connect, initialize, write } from './database.js'

const fields = {
  accounts: 'id name nim email department program salt hash recovery',
  studies: 'id owner spec paused created share_key',
  guests: 'id token',
  swaps: 'id a b sa sb status aa ab updated',
  volunteers: 'sid uid answers submitted',
  saved: 'uid sid',
  notices: 'id uid body seen created study_id',
}

export async function importSQLite(file, url, namespace) {
  if (!file) throw Error('Gunakan npm run import:sqlite -- <salinan.sqlite>')
  const source = new DatabaseSync(file, { readOnly: true })
  let sql
  try {
    source.exec('PRAGMA trusted_schema=OFF; BEGIN')
    const checks = source.prepare('PRAGMA integrity_check').all()
    if (checks.length !== 1 || checks[0].integrity_check !== 'ok' ||
        source.prepare('PRAGMA foreign_key_check').get())
      throw Error('SQLite rusak. Gunakan salinan cadangan yang sehat.')
    const tables = new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name))
    for (const name of ['studies','swaps','notices','saved']) {
      if (!tables.has(name)) throw Error('Tabel SalingIsi tidak lengkap: ' + name)
    }
    if (!source.prepare('SELECT id FROM studies LIMIT 1').get()) throw Error('Tidak ada riset untuk diimpor.')
    sql = connect(url, namespace)
    return await write(sql, async tx => {
      await initialize(tx)
      const counts = {}
      for (const name of [...Object.keys(fields), 'logins']) {
        await tx`LOCK TABLE ${tx(name)} IN ACCESS EXCLUSIVE MODE`
        if ((await tx`SELECT 1 FROM ${tx(name)} LIMIT 1`).length)
          throw Error('Tujuan harus kosong. Gunakan database PostgreSQL baru sebelum menjalankan server.')
      }
      for (const [name, columns] of Object.entries(fields)) {
        if (!tables.has(name)) continue
        let max = name === 'accounts' ? 1000 : 0
        counts[name] = 0
        for (const record of source.prepare('SELECT * FROM ' + name).iterate()) {
          const row = {}
          for (const field of columns.split(' ')) {
            if (field === 'share_key' && !record[field]) continue
            if (field === 'study_id' && record[field] === undefined) continue
            row[field] = field === 'hash' ? Buffer.from(record.hash) : record[field]
          }
          if (name === 'studies') JSON.parse(row.spec)
          if (name === 'volunteers') JSON.parse(row.answers)
          if (name === 'swaps') {
            if (row.aa) JSON.parse(row.aa)
            if (row.ab) JSON.parse(row.ab)
          }
          await tx`INSERT INTO ${tx(name)} ${tx(row)}`
          counts[name]++
          if (row.id) max = Math.max(max, row.id)
        }
        if (columns.startsWith('id ')) {
          // Both table name and positive integer are controlled here, never taken as SQL from the file.
          if (!Number.isSafeInteger(max)) throw Error('ID di luar batas.')
          await tx.unsafe('ALTER TABLE ' + name + ' ALTER COLUMN id RESTART WITH ' + (max + 1))
        }
      }
      return counts
    })
  } finally {
    source.close()
    if (sql) await sql.end()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.table(await importSQLite(process.argv[2]))
    console.log('Impor selesai. Masuk kembali untuk membuat sesi baru.')
  } catch (err) {
    console.error('Impor dibatalkan:', err.message)
    process.exitCode = 1
  }
}
