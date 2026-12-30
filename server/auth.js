import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { users as demo, programs, campus } from './seed.js'

const derive = promisify(scrypt)
const secret = () => randomBytes(32).toString('hex')
export const digest = value => createHash('sha256').update(value).digest('hex')
const domain = (process.env.CAMPUS_EMAIL_DOMAIN || 'pdn.ac.id').trim().toLowerCase()
const departments = {
  'Teknologi Informasi': programs.filter((_, i) => i !== 3),
  'Multimedia': [programs[3]],
}
const clean = text => typeof text === 'string' ? text.trim() : ''
const passwordHash = (password, salt) =>
  derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })

export function createAuth(db, Invalid, transaction) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, nim TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL, department TEXT NOT NULL, program TEXT NOT NULL,
      salt TEXT NOT NULL, hash BLOB NOT NULL, recovery TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS logins (
      token TEXT PRIMARY KEY, uid INTEGER NOT NULL, expires INTEGER NOT NULL
    );
  `)
  const ensure = (ok, msg) => { if (!ok) throw new Invalid(msg) }
  const find = key => db.prepare('SELECT * FROM accounts WHERE nim=? OR email=?')
    .get(clean(key).toUpperCase(), clean(key).toLowerCase())
  const logout = token => db.prepare('DELETE FROM logins WHERE token=?').run(token)
  function session(uid, old, remember = false) {
    const token = secret()
    const seconds = remember ? 30 * 86400 : 12 * 3600
    logout(old)
    db.prepare('DELETE FROM logins WHERE expires <= ?').run(Date.now())
    db.prepare('INSERT INTO logins VALUES (?,?,?)').run(digest(token), uid, Date.now() + seconds * 1000)
    return { token, seconds: remember ? seconds : null }
  }
  async function authenticate(action, body, old, demoEnabled = false) {
    if (action === 'logout') {
      logout(old)
      return {}
    }
    if (action === 'demo' && demoEnabled && demo.some(u => u.id === body.uid))
      return session(body.uid, old)
    ensure(['register', 'login', 'reset'].includes(action), 'Permintaan tidak valid.')
    const { password, department, program } = body
    ensure(typeof password === 'string' && password.length <= 128, 'Periksa kata sandi.')
    if (action === 'login') {
      const user = find(body.identifier)
      const hash = await passwordHash(password, user?.salt || secret())
      ensure(user && timingSafeEqual(user.hash, hash) && find(body.identifier)?.salt === user.salt,
        'Email, NIM, atau kata sandi salah.')
      return session(user.id, old, body.remember === true)
    }
    ensure(password.trim().length >= 10, 'Gunakan minimal 10 karakter untuk kata sandi.')
    ensure(password === body.confirm, 'Konfirmasi kata sandi belum sama.')
    const salt = secret()
    const recovery = randomBytes(16).toString('hex')
    if (action === 'reset') {
      const user = find(body.identifier)
      const previous = digest(clean(body.recovery).toLowerCase())
      const invalid = 'Identitas atau kode pemulihan salah.'
      ensure(user && timingSafeEqual(Buffer.from(previous), Buffer.from(user.recovery)), invalid)
      const hash = await passwordHash(password, salt)
      return transaction(() => {
        const result = db.prepare('UPDATE accounts SET salt=?, hash=?, recovery=? WHERE id=? AND recovery=?')
          .run(salt, hash, digest(recovery), user.id, previous)
        ensure(result.changes === 1, invalid)
        db.prepare('DELETE FROM logins WHERE uid=?').run(user.id)
        return { recovery }
      })
    }
    const name = clean(body.name)
    const nim = clean(body.nim).toUpperCase()
    const email = clean(body.email).toLowerCase()
    ensure(name.length >= 2 && name.length <= 80 && !/[\x00-\x1f]/.test(name), 'Periksa nama lengkap.')
    ensure(/^[A-Z0-9][A-Z0-9.-]{3,29}$/.test(nim), 'NIM harus 4–30 karakter.')
    ensure(/^[a-z0-9][a-z0-9._+-]{0,63}@[^@\s]+$/.test(email) && email.split('@')[1] === domain,
      'Gunakan email kampus @' + domain + '.')
    ensure(typeof department === 'string' && Object.hasOwn(departments, department) &&
      departments[department].includes(program), 'Periksa jurusan dan program studi.')
    const hash = await passwordHash(password, salt)
    return transaction(() => {
      ensure(!demo.some(u => u.nim === nim) && !find(nim) && !find(email), 'NIM atau email sudah terdaftar.')
      const id = db.prepare('SELECT coalesce(max(id), 1000) + 1 AS id FROM accounts').get().id
      db.prepare('INSERT INTO accounts (id,name,nim,email,department,program,salt,hash,recovery) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(id, name, nim, email, department, program, salt, hash, digest(recovery))
      return { ...session(id, old), recovery }
    })
  }
  return {
    authenticate,
    config: { campus, departments, domain },
    profiles: () => db.prepare('SELECT id,name,nim,program,department FROM accounts').all(),
    user: token => db.prepare('SELECT uid FROM logins WHERE token=? AND expires>?').get(token, Date.now())?.uid,
  }
}
