import { DatabaseSync } from 'node:sqlite'
import { users, campus, programs, seed } from './seed.js'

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
function validateStudy(data) {
  const { title, desc, minutes, target, type, audience, questions, task, url } = data
  check(['app', 'survey'].includes(type))
  check(!audience || programs.includes(audience))
  check(Array.isArray(questions) && questions.length > 0 && questions.length <= 20)
  const fields = {
    title: line(title, 100, 5),
    desc: line(desc, 800, 10),
    minutes: integer(minutes, 60),
    target: integer(target, users.length - 1),
    type,
    audience: audience || '',
  }
  const possible = users.filter((p) => p.id !== data.as && (!audience || p.program === audience))
  check(possible.length >= target, 'Target melebihi jumlah mahasiswa demo yang sesuai.')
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
  fields.questions = questions.map((q) => {
    check(q && ['choice', 'text', 'scale'].includes(q.type))
    const out = { text: line(q.text, 250, 3), type: q.type }
    if (q.type === 'choice') {
      check(Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 8)
      out.options = q.options.map((o) => line(o, 100))
      check(
        new Set(out.options.map((o) => o.toLowerCase())).size === out.options.length,
        'Pilihan jawaban harus berbeda.',
      )
    }
    return out
  })
  return fields
}
function validateAnswers(s, body) {
  const { answers } = body
  check(body.consent === true, 'Berikan persetujuan untuk berpartisipasi.')
  if (s.type === 'app')
    check(body.visited === true, 'Buka aplikasi dan coba tugas sebelum mengirim umpan balik.')
  check(Array.isArray(answers) && answers.length === s.questions.length, 'Lengkapi semua jawaban.')
  return s.questions.map((q, i) => {
    const a = line(answers[i], 1500, q.type === 'text' ? 5 : 1)
    if (q.type === 'choice') check(q.options.includes(a))
    if (q.type === 'scale') check(/^[1-5]$/.test(a))
    return a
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
    CREATE TABLE IF NOT EXISTS saved(uid INTEGER,sid INTEGER REFERENCES studies,PRIMARY KEY(uid,sid));
    CREATE TABLE IF NOT EXISTS notices(id INTEGER PRIMARY KEY, uid INTEGER, body TEXT, seen INTEGER DEFAULT 0, created INTEGER);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER);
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
  transaction(() => seed(db))
  const exec = (sql, ...params) => db.prepare(sql).run(...params)
  const all = (sql, ...params) => db.prepare(sql).all(...params)
  const person = (uid) => users.find((p) => p.id === uid)
  const first = (uid) => person(uid).name.split(' ')[0]
  const notify = (uid, body) =>
    exec('INSERT INTO notices (uid,body,created) VALUES (?,?,?)', uid, body, Date.now())
  const getUser = (token) => db.prepare('SELECT uid FROM sessions WHERE token=?').get(token)?.uid
  function read() {
    const swaps = all('SELECT * FROM swaps ORDER BY updated DESC, id DESC')
    const studies = all('SELECT * FROM studies ORDER BY created DESC, id DESC').map(
      ({ spec, ...s }) => {
        const related = swaps.filter((x) => x.sa === s.id || x.sb === s.id)
        const count = related.filter((x) => x.status === 'done').length
        const held = related.filter((x) => x.status === 'active').length
        const fields = JSON.parse(spec)
        return { ...s, ...fields, count, held, open: !s.paused && count + held < fields.target }
      },
    )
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
    for (const s of studies) {
      if (s.owner !== uid) continue
      s.results = mine
        .filter((x) => x.status === 'done' && (s.id === x.sa || s.id === x.sb))
        .map((x) => ({ date: x.updated, values: JSON.parse(x.sa === s.id ? x.ab : x.aa) }))
    }
    return {
      uid,
      users,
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
  function change(uid, token, action, body) {
    const { studies, swaps } = read()
    const study = (id) => studies.find((s) => s.id === id)
    const s = study(body.id)
    if (action === 'switch') {
      check(person(body.uid))
      exec('UPDATE sessions SET uid=? WHERE token=?', body.uid, token)
    } else if (action === 'read') {
      exec('UPDATE notices SET seen=1 WHERE uid=?', uid)
    } else if (action === 'save') {
      check(s && s.owner !== uid)
      if (body.saved) exec('INSERT OR IGNORE INTO saved VALUES (?,?)', uid, s.id)
      else exec('DELETE FROM saved WHERE uid=? AND sid=?', uid, s.id)
    } else if (action === 'create') {
      const spec = validateStudy(body)
      exec(
        'INSERT INTO studies (owner,spec,created) VALUES (?,?,?)',
        uid,
        JSON.stringify(spec),
        Date.now(),
      )
    } else if (action === 'pause') {
      check(s && s.owner === uid)
      exec('UPDATE studies SET paused=? WHERE id=?', body.paused ? 1 : 0, s.id)
      discardInvalidOffers()
    } else if (action === 'offer') {
      const o = study(body.own)
      check(o?.owner === uid && s && s.owner !== uid, 'Pilih risetmu dan riset mahasiswa lain.')
      check(o.open && s.open, 'Salah satu riset sudah ditutup atau penuh.')
      check(
        (!s.audience || s.audience === person(uid).program) &&
          (!o.audience || o.audience === person(s.owner).program),
        'Program studi tidak sesuai dengan kriteria responden.',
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
    getUser,
    state,
    start: (token) => exec('INSERT INTO sessions VALUES (?,1)', token),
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
