import { createAuth } from './auth.js'
import { randomUUID } from 'node:crypto'
import { limit, questionSpec, checkAnswer, answered } from '../shared/questions.js'
import { DatabaseSync } from 'node:sqlite'
import { users as demo, campus, programs, seed } from './seed.js'

export class Invalid extends Error {}
function check(ok, message = 'Data tidak valid. Periksa kembali isianmu.') {
  if (!ok) throw new Invalid(message)
}
function line(v, max, min = 1) {
  check(typeof v === 'string' && v.trim().length >= min && v.trim().length <= max)
  return v.trim()
}
function integer(n, max) {
  check(Number.isInteger(n) && n > 0 && n <= max)
  return n
}
function validateStudy(data, users) {
  const { title, desc, minutes, target, type, audience, questions, task, url } = data
  check(['app', 'survey'].includes(type))
  check(!audience || programs.includes(audience))
  check(Array.isArray(questions) && questions.length > 0 && questions.length <= limit)
  const fields = {
    title: line(title, 100, 5),
    desc: line(desc, 800, 10),
    minutes: integer(minutes, 60),
    target: integer(target, users.length - 1),
    type,
    audience: audience || '',
  }
  const possible = users.filter((p) => p.id !== data.as && (!audience || p.program === audience))
  check(possible.length >= target, 'Target melebihi jumlah mahasiswa yang sesuai.')
  if (type === 'app') {
    fields.task = line(task, 600, 5)
    fields.url = line(url, 2048)
    let parsed
    try {
      parsed = new URL(fields.url)
    } catch {
      throw new Invalid('Tautan aplikasi tidak valid.')
    }
    check(
      ['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password,
      'Gunakan tautan http atau https tanpa informasi login.',
    )
  }
  try {
    fields.questions = questions.map(questionSpec)
  } catch (err) {
    throw new Invalid(err.message)
  }
  return fields
}
function validateAnswers(s, body) {
  const { answers } = body
  check(body.consent === true, 'Berikan persetujuan untuk berpartisipasi.')
  if (s.type === 'app')
    check(body.visited === true, 'Buka aplikasi dan coba tugas sebelum mengirim umpan balik.')
  check(Array.isArray(answers) && answers.length === s.questions.length, 'Lengkapi semua jawaban.')
  check(answers.some(answered), 'Isi minimal satu jawaban.')
  return s.questions.map((q, i) => {
    const a = answers[i]
    check(checkAnswer(q, a), 'Periksa jawaban nomor ' + (i + 1) + '.')
    return Array.isArray(a) ? a : a.trim()
  })
}
export function createStore(path) {
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=4000;
    CREATE TABLE IF NOT EXISTS studies(
      id INTEGER PRIMARY KEY, owner INTEGER NOT NULL, spec TEXT NOT NULL,
      paused INTEGER DEFAULT 0, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS swaps(
      id INTEGER PRIMARY KEY, a INTEGER NOT NULL, b INTEGER NOT NULL, sa INTEGER REFERENCES studies,
      sb INTEGER REFERENCES studies, status TEXT, aa TEXT, ab TEXT, updated INTEGER, CHECK(a<>b)
    );
    CREATE TABLE IF NOT EXISTS guests(id INTEGER PRIMARY KEY, token TEXT UNIQUE NOT NULL);
    CREATE TABLE IF NOT EXISTS volunteers(
      sid INTEGER NOT NULL REFERENCES studies, uid INTEGER NOT NULL,
      answers TEXT NOT NULL, submitted INTEGER NOT NULL, PRIMARY KEY(sid,uid)
    );
    CREATE TABLE IF NOT EXISTS saved(uid INTEGER,sid INTEGER REFERENCES studies,PRIMARY KEY(uid,sid));
    CREATE TABLE IF NOT EXISTS notices(id INTEGER PRIMARY KEY, uid INTEGER, body TEXT, seen INTEGER DEFAULT 0, created INTEGER);

  `)
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const out = fn()
      db.exec('COMMIT')
      return out
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  transaction(() => {
    if (
      !db
        .prepare('PRAGMA table_info(notices)')
        .all()
        .some((c) => c.name === 'study_id')
    )
      db.exec('ALTER TABLE notices ADD COLUMN study_id INTEGER REFERENCES studies')
    seed(db)
    if (
      !db
        .prepare('PRAGMA table_info(studies)')
        .all()
        .some((c) => c.name === 'share_key')
    )
      db.exec('ALTER TABLE studies ADD COLUMN share_key TEXT')
    const assign = db.prepare('UPDATE studies SET share_key=? WHERE id=?')
    for (const row of db.prepare('SELECT id FROM studies WHERE share_key IS NULL').all())
      assign.run(randomUUID(), row.id)
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS by_share_key ON studies(share_key)')
  })
  const exec = (sql, ...params) => db.prepare(sql).run(...params)
  const all = (sql, ...params) => db.prepare(sql).all(...params)
  const auth = createAuth(db, Invalid, transaction)
  const roster = () => [...demo, ...auth.profiles()]
  const person = uid => demo.find(p => p.id === uid) ||
    (uid > 0 ? db.prepare('SELECT id,name,program FROM accounts WHERE id=?').get(uid) : undefined)
  const first = (uid) => person(uid).name.split(' ')[0]
  const notify = (uid, body, studyId = null) =>
    exec(
      'INSERT INTO notices (uid,body,created,study_id) VALUES (?,?,?,?)',
      uid,
      body,
      Date.now(),
      studyId,
    )
  const getUser = auth.user
  function read() {
    const swaps = all('SELECT * FROM swaps ORDER BY updated DESC, id DESC')
    const studies = all(
      'SELECT *, (SELECT COUNT(*) FROM volunteers WHERE sid=studies.id) AS voluntary FROM studies ORDER BY created DESC, id DESC',
    ).map(({ spec, ...s }) => {
      const related = swaps.filter((x) => x.sa === s.id || x.sb === s.id)
      const count = s.voluntary + related.filter((x) => x.status === 'done').length
      const held = related.filter((x) => x.status === 'active').length
      const fields = JSON.parse(spec)
      return { ...s, ...fields, count, held, open: !s.paused && count + held < fields.target }
    })
    return { studies, swaps }
  }
  function state(uid) {
    const { studies, swaps } = read()
    const mine = swaps.filter((x) => x.a === uid || x.b === uid)
    // aa is a's response to sb. Only the study owner receives it after both submit.
    const exchanges = mine.map((x) => {
      const incoming = x.b === uid
      return {
        id: x.id,
        status: x.status,
        incoming,
        updated: x.updated,
        peer: incoming ? x.a : x.b,
        theirs: incoming ? x.sa : x.sb,
        own: incoming ? x.sb : x.sa,
        submitted: !!(incoming ? x.ab : x.aa),
        peerSubmitted: !!(incoming ? x.aa : x.ab),
      }
    })
    const volunteered = new Set(
      all('SELECT sid FROM volunteers WHERE uid=?', uid).map((v) => v.sid),
    )
    const received = all(
      'SELECT v.* FROM volunteers v JOIN studies s ON s.id=v.sid WHERE s.owner=?',
      uid,
    )
    for (const s of studies) {
      s.volunteered = volunteered.has(s.id)
      if (s.owner !== uid) continue
      s.results = mine
        .filter((x) => x.status === 'done' && (s.id === x.sa || s.id === x.sb))
        .map((x) => ({
          mode: 'exchange',
          date: x.updated,
          values: JSON.parse(x.sa === s.id ? x.ab : x.aa),
        }))
        .concat(
          received
            .filter((v) => v.sid === s.id)
            .map((v) => ({ mode: 'volunteer', date: v.submitted, values: JSON.parse(v.answers) })),
        )
        .sort((a, b) => b.date - a.date)
    }
    return {
      uid,
      users: roster().map(({ id, name, program, nim, department }) =>
        id === uid ? { id, name, program, nim, department } : { id, name: name + (demo.some(u => u.id === id) && uid >= 1001 ? ' (demo)' : ''), program }),
      programs,
      campus,
      studies,
      exchanges,
      saved: all('SELECT sid FROM saved WHERE uid=?', uid).map((row) => row.sid),
      notices: all('SELECT * FROM notices WHERE uid=? ORDER BY id DESC LIMIT 50', uid),
    }
  }
  // A student may respond to any one study only once, including across reciprocal offers.
  function conflict(x, others) {
    return others.some(
      (y) =>
        x.id !== y.id &&
        ((x.a === y.a && x.sb === y.sb) ||
          (x.b === y.b && x.sa === y.sa) ||
          (x.a === y.b && x.sb === y.sa) ||
          (x.b === y.a && x.sa === y.sb)),
    )
  }
  function discardInvalidOffers() {
    const { studies, swaps } = read()
    const full = new Set(studies.filter((s) => !s.open).map((s) => s.id))
    const confirmed = swaps.filter((y) => ['active', 'done'].includes(y.status))
    for (const x of swaps.filter((y) => y.status === 'pending')) {
      if (!full.has(x.sa) && !full.has(x.sb) && !conflict(x, confirmed)) continue
      exec("UPDATE swaps SET status='cancelled',updated=? WHERE id=?", Date.now(), x.id)
      for (const u of [x.a, x.b])
        notify(
          u,
          'Ajakan dengan ' +
            first(u === x.a ? x.b : x.a) +
            ' ditutup karena riset atau pasangan sudah tidak tersedia.',
        )
    }
  }
  const hasVolunteered = (uid, sid) =>
    db.prepare('SELECT 1 FROM volunteers WHERE uid=? AND sid=?').get(uid, sid)
  function blocked(uid, s, swaps) {
    if (s.owner === uid)
      return 'Kamu adalah pemilik riset ini. Bagikan tautan kepada mahasiswa lain.'
    if (hasVolunteered(uid, s.id)) return 'Kamu sudah mengisi riset ini.'
    if (s.paused) return 'Peneliti sedang menjeda riset ini.'
    if (!s.open) return 'Semua slot responden sudah terisi.'
    if (uid > 0 && s.audience && s.audience !== person(uid).program)
      return 'Riset ini khusus mahasiswa ' + s.audience + '.'
    const pair = swaps.find(
      (x) =>
        ['pending', 'active', 'done'].includes(x.status) &&
        ((x.a === uid && x.sb === s.id) || (x.b === uid && x.sa === s.id)),
    )
    if (pair)
      return pair.status === 'done'
        ? 'Kamu sudah mengisi riset ini.'
        : 'Kamu punya ajakan atau pertukaran untuk riset ini. Cek menu Pertukaran.'
    return ''
  }
  function recordVolunteer(uid, s, swaps, body) {
    const reason = blocked(uid, s, swaps)
    check(!reason, reason)
    const values = validateAnswers(s, body)
    exec(
      'INSERT INTO volunteers (sid,uid,answers,submitted) VALUES (?,?,?,?)',
      s.id,
      uid,
      JSON.stringify(values),
      Date.now(),
    )
    discardInvalidOffers()
    notify(s.owner, 'Ada jawaban sukarela baru untuk “' + s.title + '”.', s.id)
  }
  function linked(key, token, guest, body) {
    const { studies, swaps } = read()
    const s = studies.find((item) => item.share_key === key)
    check(s, 'Tautan riset tidak ditemukan. Periksa tautan dari peneliti.')
    const account = token ? getUser(token) : null
    // Guest IDs are negative to keep them separate from campus account IDs.
    const guestRow = guest && db.prepare('SELECT id FROM guests WHERE token=?').get(guest)
    if (guestRow && hasVolunteered(-guestRow.id, s.id)) {
      if (body === undefined) return { reason: 'Kamu sudah mengisi riset ini.', title: s.title }
      throw new Invalid('Kamu sudah mengisi riset ini.')
    }
    let uid = account || (guestRow ? -guestRow.id : 0)
    if (body === undefined) {
      const reason = blocked(uid, s, swaps)
      if (reason) return { reason, title: s.title }
      const { title, desc, type, minutes, task, url, audience, questions } = s
      return {
        study: { title, desc, type, minutes, task, url, audience, questions },
        campus,
        owner: person(s.owner).name + (demo.some(u => u.id === s.owner) ? ' (demo)' : ''),
        account: account || null,
        name: person(account)?.name,
        offers: account
          ? studies
              .filter((o) => o.owner === account && !blocked(s.owner, o, swaps))
              .map(({ id, title }) => ({ id, title }))
          : [],
        programs,
      }
    }
    check(body && body.account === (account || null), 'Akun berubah. Muat ulang formulir.')
    if (body.action === 'offer') {
      check(account, 'Masuk terlebih dahulu untuk mengajak tukar.')
      change(account, token, 'offer', { id: s.id, own: body.own })
      return { offered: true }
    }
    if (!account) {
      check(guest && body.campusConfirmed === true, 'Konfirmasi keanggotaan kampus.')
      if (s.audience) check(body.program === s.audience, 'Program studi tidak sesuai.')
      if (!uid) uid = -Number(exec('INSERT INTO guests(token) VALUES (?)', guest).lastInsertRowid)
    }
    recordVolunteer(uid, s, swaps, body)
    return { sent: true }
  }
  function change(uid, token, action, body) {
    const { studies, swaps } = read()
    const study = (id) => studies.find((s) => s.id === id)
    const s = study(body.id)
    if (action === 'switch') {
      check(demo.some(u => u.id === uid) && demo.some(u => u.id === body.uid))
      exec('UPDATE logins SET uid=? WHERE token=?', body.uid, token)
    } else if (action === 'read') {
      exec('UPDATE notices SET seen=1 WHERE uid=?', uid)
    } else if (action === 'save') {
      check(s && s.owner !== uid)
      if (body.saved) exec('INSERT OR IGNORE INTO saved VALUES (?,?)', uid, s.id)
      else exec('DELETE FROM saved WHERE uid=? AND sid=?', uid, s.id)
    } else if (action === 'create') {
      const spec = validateStudy(body, roster())
      exec(
        'INSERT INTO studies (owner,spec,share_key,created) VALUES (?,?,?,?)',
        uid,
        JSON.stringify(spec),
        randomUUID(),
        Date.now(),
      )
    } else if (action === 'pause') {
      check(s && s.owner === uid)
      exec('UPDATE studies SET paused=? WHERE id=?', body.paused ? 1 : 0, s.id)
      discardInvalidOffers()
    } else if (action === 'volunteer') {
      check(s, 'Riset tidak ditemukan.')
      recordVolunteer(uid, s, swaps, body)
    } else if (action === 'offer') {
      const o = study(body.own)
      check(o?.owner === uid && s && s.owner !== uid, 'Pilih risetmu dan riset mahasiswa lain.')
      check(o.open && s.open, 'Salah satu riset sudah ditutup atau penuh.')
      check(
        (!s.audience || s.audience === person(uid).program) &&
          (!o.audience || o.audience === person(s.owner).program),
        'Program studi tidak sesuai dengan kriteria responden.',
      )
      check(
        !hasVolunteered(uid, s.id) && !hasVolunteered(s.owner, o.id),
        'Salah satu dari kalian sudah mengisi riset ini secara sukarela. Pilih riset lain.',
      )
      const pair = { a: uid, b: s.owner, sa: o.id, sb: s.id }
      check(
        !conflict(
          pair,
          swaps.filter((x) => ['pending', 'active', 'done'].includes(x.status)),
        ),
        'Salah satu riset sudah pernah diisi atau sedang dipertukarkan oleh pasangan ini.',
      )
      exec(
        "INSERT INTO swaps (a,b,sa,sb,status,updated) VALUES (?,?,?,?,'pending',?)",
        uid,
        s.owner,
        o.id,
        s.id,
        Date.now(),
      )
      notify(s.owner, first(uid) + ' mengajakmu bertukar untuk riset “' + s.title + '”.')
    } else {
      const x = swaps.find((y) => y.id === body.id)
      check(x && (x.a === uid || x.b === uid), 'Pertukaran tidak ditemukan.')
      const isA = x.a === uid,
        other = isA ? x.b : x.a,
        now = Date.now()
      const send = (words) => notify(other, first(uid) + ' ' + words)
      if (action === 'accept' || action === 'reject') {
        check(!isA && x.status === 'pending', 'Ajakan sudah diproses atau bukan untukmu.')
        if (action === 'accept') {
          check(study(x.sa).open && study(x.sb).open, 'Riset sudah penuh atau ditutup.')
          exec("UPDATE swaps SET status='active',updated=? WHERE id=?", now, x.id)
          send('menerima ajakanmu. Yuk, mulai isi risetnya!')
          discardInvalidOffers()
        } else {
          exec("UPDATE swaps SET status='rejected',updated=? WHERE id=?", now, x.id)
          send('menolak ajakan tukarmu.')
        }
      } else if (action === 'cancel') {
        check(
          (isA && x.status === 'pending') || x.status === 'active',
          'Pertukaran ini sudah ditutup.',
        )
        exec("UPDATE swaps SET status='cancelled',aa=NULL,ab=NULL,updated=? WHERE id=?", now, x.id)
        send('membatalkan pertukaran. Jawaban yang masih terkunci dihapus.')
      } else if (action === 'submit') {
        check(
          x.status === 'active' && !(isA ? x.aa : x.ab),
          'Jawaban sudah terkirim atau pertukaran tidak aktif.',
        )
        const values = validateAnswers(study(isA ? x.sb : x.sa), body)
        const done = !!(isA ? x.ab : x.aa)
        exec(
          'UPDATE swaps SET ' + (isA ? 'aa' : 'ab') + '=?,status=?,updated=? WHERE id=?',
          JSON.stringify(values),
          done ? 'done' : 'active',
          now,
          x.id,
        )
        send(
          done
            ? 'sudah mengisi. Hasil pertukaran tersedia di Riset Saya.'
            : 'sudah mengisi risetmu. Sekarang giliranmu!',
        )
      } else throw new Invalid('Tindakan tidak dikenal.')
    }
  }
  return {
    auth,
    getUser,
    state,
    linkedStudy: (key, token, guest) => linked(key, token, guest),
    submitLinked: (key, token, guest, body) => transaction(() => linked(key, token, guest, body)),
    start: (token, uid = 1) => {
      check(demo.some(u => u.id === uid), 'Pilih akun demo yang tersedia.')
      exec('INSERT INTO logins VALUES (?,?,?)', token, uid, Date.now() + 43200000)
    },
    act: (token, action, body) =>
      transaction(() => {
        const uid = getUser(token)
        check(uid && body?.as === uid, 'Akun sudah berubah. Muat ulang halaman.')
        change(uid, token, action, body)
        return state(getUser(token))
      }),
    close: () => db.close(),
  }
}
