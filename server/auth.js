import { randomInt, createHmac, randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { users as demo } from './seed.js'
import { campus, shortName, domain, departments, programGroups, programCodes, checkStudentNumber } from './campus.js'

// Keep the short OTP protected even if the database alone is exposed.
const otpKey = process.env.OTP_SECRET || randomBytes(32)
if (Buffer.byteLength(otpKey) < 32) throw Error('OTP_SECRET harus minimal 32 byte.')
const derive = promisify(scrypt)
const secret = () => randomBytes(32).toString('hex')
export const digest = value => createHash('sha256').update(value).digest('hex')
const clean = text => typeof text === 'string' ? text.trim() : ''
const passwordHash = (password, salt) =>
  derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })

export function createAuth(sql, Invalid, mail) {
  const ensure = (ok, msg) => { if (!ok) throw new Invalid(msg) }
  const find = async key => (await sql`SELECT * FROM accounts
    WHERE nim=${clean(key).toUpperCase()} OR email=${clean(key).toLowerCase()}`)[0]
  const campusEmail = email => /^[a-z0-9][a-z0-9._+-]{0,63}@[^@\s]+$/.test(email) &&
    email.split('@')[1] === domain
  const verified = () => mail?.local ? 0 : Date.now()
  const expired = 'Kode salah, kedaluwarsa, atau sudah terpakai. Minta kode baru jika perlu.'

  async function challenge(email, purpose, input, resend, account = null) {
    ensure(campusEmail(email), 'Gunakan email kampus @' + domain + '.')
    ensure(mail, 'Pengiriman email belum dikonfigurasi. Hubungi pengelola SalingIsi.')
    // Separate reset attempts from verification, and bind them to this credential version.
    const key = account ? 'reset:' + email : email
    const now = Date.now()
    const proof = code => {
      const parts = [email, purpose, !!mail.local, code]
      if (account) parts.push(account.id, account.salt)
      return createHmac('sha256', otpKey).update(JSON.stringify(parts)).digest('hex')
    }
    if (input === undefined) {
      const code = String(randomInt(1_000_000)).padStart(6, '0')
      const hash = proof(code)
      await sql`DELETE FROM email_codes WHERE sent <= ${now - 600000}`
      const issued = await sql`INSERT INTO email_codes (email, proof, sent)
        VALUES (${key}, ${hash}, ${now})
        ON CONFLICT (email) DO UPDATE SET proof=excluded.proof, sent=excluded.sent, attempts=0
        WHERE email_codes.sent <= ${now - 60000}`
      if (!issued.count && !resend) return null
      ensure(issued.count, 'Tunggu 60 detik sejak pengiriman terakhir atau gunakan kode yang sudah diterima.')
      try {
        await mail.send(email, code, purpose)
      } catch {
        await sql`DELETE FROM email_codes WHERE email=${key} AND proof=${hash}`
        throw new Invalid('Kode gagal dikirim. Coba lagi atau hubungi pengelola.')
      }
      return null
    }
    const code = clean(input)
    ensure(/^[0-9]{6}$/.test(code), 'Masukkan 6 digit kode verifikasi.')
    const hash = proof(code)
    // Count failed guesses outside the account transaction so rollback cannot undo them.
    const [row] = await sql`UPDATE email_codes SET attempts=attempts+1
      WHERE email=${key} AND attempts < 5 AND sent > ${now - 600000} RETURNING proof`
    ensure(row && timingSafeEqual(Buffer.from(row.proof), Buffer.from(hash)), expired)
    return async tx => {
      const used = await tx`DELETE FROM email_codes WHERE email=${key}
        AND proof=${hash} AND sent > ${Date.now() - 600000}`
      ensure(used.count, expired)
    }
  }

  async function session(tx, uid, old, remember = false) {
    const token = secret()
    const seconds = remember ? 30 * 86400 : 12 * 3600
    await tx`DELETE FROM logins WHERE token=${old} OR expires <= ${Date.now()}`
    await tx`INSERT INTO logins VALUES (${digest(token)}, ${uid}, ${Date.now() + seconds * 1000})`
    return { token, seconds: remember ? seconds : null }
  }
  // Terminal codes may only recover accounts created in the simulation.
  const canReset = user => user && campusEmail(user.email) &&
    (!mail?.local || user.email_verified_at === 0)

  async function authenticate(action, body, old, demoEnabled = false) {
    if (action === 'logout') {
      await sql`DELETE FROM logins WHERE token=${old}`
      return {}
    }
    if (action === 'demo' && demoEnabled && demo.some(u => u.id === body.uid))
      return sql.begin(tx => session(tx, body.uid, old))
    if (action === 'request-reset') {
      const user = await find(body.identifier)
      if (canReset(user)) await challenge(user.email, 'reset', undefined, false, user)
      return {}
    }
    ensure(['register', 'login', 'reset'].includes(action), 'Permintaan tidak valid.')
    const { password, department, program } = body
    ensure(typeof password === 'string' && password.length <= 128, 'Periksa kata sandi.')
    if (action === 'login') {
      const user = await find(body.identifier)
      const hash = await passwordHash(password, user?.salt || secret())
      const invalid = 'Email, NIM, atau kata sandi salah.'
      ensure(user && timingSafeEqual(user.hash, hash), invalid)
      const legacy = user.email_verified_at === null || (!mail?.local && user.email_verified_at === 0)
      const consume = legacy && await challenge(user.email, 'login', body.code, body.resend)
      if (legacy && !consume) return { verification: true, local: !!mail.local }
      return sql.begin(async tx => {
        const [current] = await tx`SELECT salt FROM accounts WHERE id=${user.id} FOR UPDATE`
        ensure(current?.salt === user.salt, invalid)
        if (legacy) {
          await consume(tx)
          await tx`UPDATE accounts SET email_verified_at=${verified()} WHERE id=${user.id}`
          await tx`DELETE FROM logins WHERE uid=${user.id}`
        }
        return session(tx, user.id, old, body.remember === true)
      })
    }
    ensure(password.trim().length >= 10, 'Gunakan minimal 10 karakter untuk kata sandi.')
    ensure(password === body.confirm, 'Konfirmasi kata sandi belum sama.')
    const salt = secret()
    if (action === 'reset') {
      const user = await find(body.identifier)
      ensure(canReset(user) && body.code !== undefined, expired)
      const consume = await challenge(user.email, 'reset', body.code, false, user)
      const hash = await passwordHash(password, salt)
      return sql.begin(async tx => {
        const result = await tx`UPDATE accounts SET salt=${salt}, hash=${hash}, recovery='',
          email_verified_at=${verified()} WHERE id=${user.id} AND salt=${user.salt}
          AND email=${user.email}`
        ensure(result.count === 1, expired)
        await consume(tx)
        await tx`DELETE FROM logins WHERE uid=${user.id}`
        await tx`DELETE FROM email_codes WHERE email=${user.email}`
        return {}
      })
    }
    const name = clean(body.name)
    const nim = clean(body.nim).toUpperCase()
    const email = clean(body.email).toLowerCase()
    ensure(name.length >= 2 && name.length <= 80 && !/[\x00-\x1f]/.test(name), 'Periksa nama lengkap.')
    const nimError = checkStudentNumber(nim, program)
    ensure(!nimError, nimError)
    ensure(campusEmail(email),
      'Gunakan email kampus @' + domain + '.')
    ensure(typeof department === 'string' && Object.hasOwn(departments, department) &&
      departments[department].includes(program), 'Periksa jurusan dan program studi.')
    const duplicate = 'NIM atau email sudah terdaftar.'
    ensure(!demo.some(u => u.nim === nim) && !await find(email) && !await find(nim), duplicate)
    const consume = await challenge(email, 'register', body.code, body.resend)
    if (!consume) return { verification: true, local: !!mail.local }
    const hash = await passwordHash(password, salt)
    return sql.begin(async tx => {
      await consume(tx)
      const [created] = await tx`INSERT INTO accounts
        (name,nim,email,department,program,salt,hash,recovery,email_verified_at)
        VALUES (${name},${nim},${email},${department},${program},${salt},${hash},'',${verified()})
        ON CONFLICT DO NOTHING RETURNING id`
      ensure(created, duplicate)
      return session(tx, created.id, old)
    })
  }
  return {
    authenticate,
    config: { campus, shortName, departments, programGroups, domain, programCodes },
    user: async (token, db = sql) =>
      (await db`SELECT uid FROM logins WHERE token=${token} AND expires>${Date.now()}
        AND (uid IN ${db(demo.map(u => u.id))} OR EXISTS
          (SELECT 1 FROM accounts WHERE id=uid AND email_verified_at >= ${mail?.local ? 0 : 1}))`)[0]?.uid,
  }
}
