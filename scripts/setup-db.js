import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'

const password = randomBytes(24).toString('hex')
try {
  writeFileSync('.env', [
    'POSTGRES_PASSWORD=' + password,
    'DATABASE_URL=postgresql://salingisi:' + password + '@127.0.0.1:5433/salingisi',
    '',
  ].join('\n'), { flag: 'wx', mode: 0o600 })
  console.log('Konfigurasi PostgreSQL lokal dibuat di .env. Simpan file ini secara pribadi.')
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log('.env sudah ada dan tidak diubah. Periksa DATABASE_URL dan POSTGRES_PASSWORD.')
}
