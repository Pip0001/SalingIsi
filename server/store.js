import { teamActions } from './teams.js'
import { otherTopic, normalizeTopics } from '../shared/topics.js'
import { encodePoster } from './posters.js'
import { day, settleDeadlines } from './deadlines.js'
import { selection, accepts, audienceLabel } from '../shared/audience.js'
import { isDeepStrictEqual } from 'node:util'
import { currentProgram } from './campus.js'
import { createAuth } from './auth.js'
import { randomUUID } from 'node:crypto'
import { limit, questionSpec, checkAnswer, answered, formSpec, visibleQuestions, emptyAnswer } from '../shared/questions.js'
import { connect, initialize, write } from './database.js'
import { users as demo, campus, programs, seed, demoTopic } from './seed.js'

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
function validateStudy(data, users, previous) {
  const { title, desc, minutes, target, type, audience, questions, task, url } = data
  check(['app', 'survey'].includes(type))
  const selected = selection(audience)
  check((audience === undefined || typeof audience === 'string' || Array.isArray(audience)) &&
    selected.length <= programs.length && selected.every(p => programs.includes(p)),
    'Pilih program studi yang tersedia.')
  const targets = programs.filter(p => selected.includes(p))
  check(Array.isArray(questions) && questions.length > 0 && questions.length <= limit)
  const selectedTopics = normalizeTopics(data.topics !== undefined ? data.topics :
    data.topic !== undefined ? [data.topic] : previous?.topics ?? [otherTopic])
  check(selectedTopics, 'Pilih minimal satu kategori riset yang tersedia.')
  const fields = {
    topics: selectedTopics,
    title: line(title, 100, 5),
    desc: line(desc, 800, 10),
    minutes: integer(minutes, 60),
    target: integer(target, Math.max(users.length - 1, previous?.target ?? 0)),
    type,
    audience: targets.length === programs.length ? [] : targets,
  }
  // Guests from a new program can still respond through a shared link.
  if (type === 'app') {
    fields.task = line(task, 600, 5)
    fields.url = line(url, 2048)
    let parsed
    try {
      parsed = fields.url === previous?.url && fields.url.startsWith('/uji.html?')
        ? new URL(fields.url, 'http://localhost') : new URL(fields.url)
    } catch {
      throw new Invalid('Tautan aplikasi tidak valid.')
    }
    check(
      ['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password,
      'Gunakan tautan http atau https tanpa informasi login.',
    )
  }
  try {
    fields.questions = formSpec(questions)
  } catch (err) {
    throw new Invalid(err.message)
  }
  return fields
}
function response(raw) {
  const parsed = JSON.parse(raw)
  return Array.isArray(parsed) ? { version: 1, values: parsed } : parsed
}

function validateAnswers(s, body) {
  check((body.version ?? 1) === s.version,
    'Formulir telah berubah. Buka ulang riset sebelum mengirim jawaban.')
  const { answers } = body
  check(body.consent === true, 'Berikan persetujuan untuk berpartisipasi.')
  if (s.type === 'app')
    check(body.visited === true, 'Buka aplikasi dan coba tugas sebelum mengirim umpan balik.')
  check(Array.isArray(answers) && answers.length === s.questions.length, 'Lengkapi semua jawaban.')
  const visible = visibleQuestions(s.questions, answers)
  const values = s.questions.map((q, i) => {
    if (!visible.has(i)) return emptyAnswer(q)
    const a = answers[i]
    check(checkAnswer(q, a), 'Periksa jawaban nomor ' + (i + 1) + '.')
    return Array.isArray(a) ? a : a.trim()
  })
  check(values.some(answered), "Isi minimal satu jawaban.")
  return { version: s.version, values }
}
export async function createStore(url, namespace, mail) {
  const sql = connect(url, namespace)
  try {
    await write(sql, async tx => {
      await initialize(tx)
      await seed(tx)
      const now = Date.now()
      // Legacy exchanges get a full window once, even after a long migration.
      await tx`UPDATE swaps SET deadline=${now + 3 * day},
        cancel_due=CASE WHEN cancel_by IS NOT NULL THEN ${now + day}::bigint END
        WHERE status='active' AND deadline IS NULL`
      await settleDeadlines(tx, now)
    })
  } catch (error) {
    await sql.end()
    throw error
  }
  const auth = createAuth(sql, Invalid, mail)
  const tick = () => write(sql, tx => settleDeadlines(tx, Date.now()))
  const snapshot = async fn => {
    const now = Date.now()
    const [due] = await sql`SELECT 1 FROM swaps WHERE status='active'
      AND (deadline <= ${now} OR cancel_due <= ${now}) LIMIT 1`
    if (due) await tick()
    return sql.begin('isolation level repeatable read read only', fn)
  }
  const mutate = fn => write(sql, async tx => {
    const now = Date.now()
    await settleDeadlines(tx, now)
    return fn(tx, now)
  })
  return {
    auth,
    tick,
    getUser: auth.user,
    poster: async (key, small) => {
      const [row] = await sql`SELECT ${sql(small ? 'thumbnail' : 'image')} AS bytes
        FROM study_posters WHERE key=${key}`
      return row?.bytes
    },
    state: uid => snapshot(async tx => (await operations(tx)).state(uid)),
    linkedStudy: (key, token, guest) =>
      snapshot(async tx => (await operations(tx)).linked(key, token, guest)),
    submitLinked: (key, token, guest, body) =>
      mutate(async tx => (await operations(tx)).linked(key, token, guest, body)),
    start: async (token, uid = 1) => {
      check(demo.some(u => u.id === uid), 'Pilih akun demo yang tersedia.')
      await sql`INSERT INTO logins VALUES (${token}, ${uid}, ${Date.now() + 43200000})`
    },
    act: (token, action, body) =>
      mutate(async (tx, now) => {
        const uid = await auth.user(token, tx)
        check(uid && body?.as === uid, 'Akun sudah berubah. Muat ulang halaman.')
        const ops = await operations(tx)
        await ops.change(uid, token, action, body, now)
        return ops.state(await auth.user(token, tx))
      }),
    close: () => sql.end(),
  }
}

async function operations(sql) {
  const users = [...demo, ...await sql`SELECT id,name,nim,program,department FROM accounts ORDER BY id`]
  for (const user of users) {
    if (user.id >= 1001) user.program = currentProgram(user.program)
  }
  const people = new Map(users.map(u => [u.id, u]))
  const person = uid => people.get(uid)
  const first = uid => person(uid).name.split(' ')[0]
  const notify = (uid, body, studyId = null) =>
    sql`INSERT INTO notices (uid,body,created,study_id) VALUES (${uid},${body},${Date.now()},${studyId})`

  const teams = teamActions({ sql, check, notify, person, demo })
  const together = (studies, a, b) => studies.some(s => s.members.includes(a) && s.members.includes(b))

  // The owner must reconfirm if responses or unfinished exchanges changed.
  function deletionState(s, swaps) {
    const open = swaps.filter(x => (x.sa === s.id || x.sb === s.id) &&
      ['pending', 'active'].includes(x.status))
    return JSON.stringify([s.revision, s.paused, s.count,
      open.map(x => [x.id, x.status, !!x.aa, !!x.ab])])
  }

  async function read() {
    const membership = await sql`SELECT * FROM study_members ORDER BY uid`
    const swaps = await sql`SELECT * FROM swaps ORDER BY updated DESC, id DESC`
    const studies = (await sql`SELECT *, (SELECT COUNT(*) FROM volunteers WHERE sid=studies.id)
      AS voluntary FROM studies ORDER BY created DESC, id DESC`).map(({ spec, ...s }) => {
      const related = swaps.filter((x) => x.sa === s.id || x.sb === s.id)
      const count = s.voluntary + related.filter((x) => x.status === 'done').length
      const held = related.filter((x) => x.status === 'active').length
      const fields = JSON.parse(spec)
      fields.topics ??= [fields.topic ?? demoTopic(s.owner, fields.title) ?? otherTopic]
      fields.topic = fields.topics[0] // Compatibility with single-topic clients.
      fields.audience = selection(fields.audience).map(currentProgram)
      fields.version ??= 1
      fields.revision ??= 1
      const team = membership.filter(m => m.sid === s.id)
      const members = [s.owner, ...team.filter(m => m.accepted).map(m => m.uid)]
      const pendingMembers = team.filter(m => !m.accepted).map(m => m.uid)
      return { ...s, ...fields, members, pendingMembers, count, held, open: !s.paused && count + held < fields.target }
    })
    return { studies: studies.filter(s => !s.deleted), swaps }
  }
  async function state(uid) {
    const { studies, swaps } = await read()
    const mine = swaps.filter((x) => x.a === uid || x.b === uid)
    // Exchange duties stay personal even when the results belong to the whole team.
    const available = new Set(studies.map(s => s.id))
    const exchanges = mine.filter(x => available.has(x.a === uid ? x.sa : x.sb)).map((x) => {
      const incoming = x.b === uid
      return {
        id: x.id,
        status: x.status,
        deadline: x.deadline,
        cancelDue: x.cancel_due,
        cancellation: x.cancel_by == null ? null : x.cancel_by === uid ? 'sent' : 'received',
        incoming,
        updated: x.updated,
        peer: incoming ? x.a : x.b,
        theirs: incoming ? x.sa : x.sb,
        own: incoming ? x.sb : x.sa,
        submitted: x.status === 'done' || !!(incoming ? x.ab : x.aa),
        peerSubmitted: x.status === 'done' || !!(incoming ? x.aa : x.ab),
      }
    })
    const volunteered = new Set(
      (await sql`SELECT sid FROM volunteers WHERE uid=${uid}`).map(v => v.sid),
    )
    const received = await sql`SELECT v.* FROM volunteers v JOIN studies s ON s.id=v.sid
      WHERE s.owner=${uid} OR EXISTS (SELECT 1 FROM study_members m WHERE m.sid=s.id AND m.uid=${uid} AND m.accepted)`
    const archive = await sql`SELECT f.* FROM study_forms f JOIN studies s ON f.sid=s.id
      WHERE s.owner=${uid} OR EXISTS (SELECT 1 FROM study_members m WHERE m.sid=s.id AND m.uid=${uid} AND m.accepted) ORDER BY f.version DESC`
    const history = await sql`SELECT e.* FROM team_events e JOIN studies s ON s.id=e.sid
      WHERE s.owner=${uid} OR EXISTS (SELECT 1 FROM study_members m WHERE m.sid=s.id AND m.uid=${uid} AND m.accepted)
      ORDER BY e.id DESC`
    const teammates = new Set(studies.filter(s => s.members.includes(uid)).flatMap(s => s.members))
    teammates.delete(uid)
    for (const s of studies) {
      s.invited = s.pendingMembers.includes(uid)
      if (s.owner !== uid) delete s.pendingMembers
      s.priority = s.priority_until > Date.now() && !s.paused
      s.volunteered = volunteered.has(s.id)
      if (!s.members.includes(uid)) continue
      if (s.owner === uid) s.deleteState = deletionState(s, swaps)
      const related = swaps.filter(x => x.sa === s.id || x.sb === s.id)
      s.pendingCount = related.filter(x => x.status === 'pending').length
      s.requiredPrograms = [...new Set(related.filter(x => x.status === 'active')
        .map(x => person(x.sa === s.id ? x.b : x.a).program))]
      if (s.team_name) {
        s.history = history.filter(e => e.sid === s.id).slice(0, 30)
        s.workload = {}
        for (const x of related.filter(x => ['pending', 'active'].includes(x.status))) {
          const who = x.sa === s.id ? x.a : x.b
          s.workload[who] = (s.workload[who] || 0) + 1
        }
        s.contributions = {}
        for (const x of related.filter(x => x.status === 'done')) {
          const who = x.sa === s.id ? x.a : x.b
          s.contributions[who] = (s.contributions[who] || 0) + 1
        }
      }
      s.archive = archive.filter(f => f.sid === s.id)
        .map(f => ({ version: f.version, questions: JSON.parse(f.questions) }))
      s.results = swaps
        .filter((x) => x.status === 'done' && (s.id === x.sa || s.id === x.sb))
        .map((x) => ({
          mode: 'exchange',
          date: x.updated,
          ...response(x.sa === s.id ? x.ab : x.aa),
        }))
        .concat(
          received
            .filter((v) => v.sid === s.id)
            .map((v) => ({ mode: 'volunteer', date: v.submitted, ...response(v.answers) })),
        )
        .sort((a, b) => b.date - a.date)
    }
    return {
      uid,
      teammates: [...teammates],
      users: users.map(({ id, name, program, nim, department }) =>
        id === uid ? { id, name, program, nim, department } : { id, name: name + (demo.some(u => u.id === id) && uid >= 1001 ? ' (demo)' : ''), program }),
      programs,
      campus,
      studies,
      exchanges,
      saved: (await sql`SELECT sid FROM saved WHERE uid=${uid}`).map(row => row.sid),
      notices: await sql`SELECT * FROM notices WHERE uid=${uid} ORDER BY id DESC LIMIT 50`,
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
  async function discardInvalidOffers() {
    const { studies, swaps } = await read()
    const byId = new Map(studies.map(s => [s.id, s]))
    const full = new Set(studies.filter((s) => !s.open).map((s) => s.id))
    const confirmed = swaps.filter((y) => ['active', 'done'].includes(y.status))
    for (const x of swaps.filter((y) => y.status === 'pending')) {
      if (!full.has(x.sa) && !full.has(x.sb) && !conflict(x, confirmed)
          && accepts(byId.get(x.sa).audience, person(x.b).program)
          && accepts(byId.get(x.sb).audience, person(x.a).program)) continue
      await sql`UPDATE swaps SET status='cancelled',updated=${Date.now()} WHERE id=${x.id}`
      for (const u of [x.a, x.b])
        await notify(
          u,
          'Ajakan dengan ' +
            first(u === x.a ? x.b : x.a) +
            ' ditutup karena riset atau pasangan sudah tidak tersedia.',
        )
    }
  }
  const volunteers = new Set((await sql`SELECT uid,sid FROM volunteers`).map(v => v.uid + ':' + v.sid))
  const hasVolunteered = (uid, sid) => volunteers.has(uid + ':' + sid)
  function blocked(uid, s, swaps) {
    if (s.members.includes(uid))
      return 'Kamu adalah pemilik riset ini. Bagikan tautan kepada mahasiswa lain.'
    if (hasVolunteered(uid, s.id)) return 'Kamu sudah mengisi riset ini.'
    if (s.paused) return 'Riset ini sedang diarsipkan.'
    if (!s.open) return 'Semua slot responden sudah terisi.'
    if (uid > 0 && !accepts(s.audience, person(uid).program))
      return 'Riset ini khusus mahasiswa ' + audienceLabel(s.audience) + '.'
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
  async function recordVolunteer(uid, s, swaps, body) {
    const reason = blocked(uid, s, swaps)
    check(!reason, reason)
    const values = validateAnswers(s, body)
    await sql`INSERT INTO volunteers (sid,uid,answers,submitted)
      VALUES (${s.id},${uid},${JSON.stringify(values)},${Date.now()})`
    await discardInvalidOffers()
    for (const member of s.members) await notify(member, 'Ada jawaban sukarela baru untuk “' + s.title + '”.', s.id)
  }
  async function linked(key, token, guest, body) {
    const { studies, swaps } = await read()
    const s = studies.find((item) => item.share_key === key)
    check(s, 'Tautan riset tidak ditemukan. Periksa tautan dari peneliti.')
    const account = token ? (await sql`SELECT uid FROM logins WHERE token=${token} AND expires>${Date.now()}`)[0]?.uid : null
    // Guest IDs are negative to keep them separate from campus account IDs.
    const guestRow = guest && (await sql`SELECT id FROM guests WHERE token=${guest}`)[0]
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
        study: { title, desc, topic: s.topic, topics: s.topics, poster: s.poster, type, minutes, task, url, audience, questions, version: s.version },
        campus,
        owner: s.team_name || person(s.owner).name + (demo.some(u => u.id === s.owner) ? ' (demo)' : ''),
        account: account || null,
        name: person(account)?.name,
        offers: account
          ? studies
              .filter(o => o.members.includes(account))
              .flatMap(o => s.members.filter(peer => !together(studies, account, peer) && !blocked(peer, o, swaps))
                .map(peer => s.team_name ? { id: o.id, title: o.title, peer, name: person(peer).name }
                  : { id: o.id, title: o.title }))
          : [],
        programs,
      }
    }
    check(body && body.account === (account || null), 'Akun berubah. Muat ulang formulir.')
    if (body.action === 'offer') {
      check(account, 'Masuk terlebih dahulu untuk mengajak tukar.')
      await change(account, token, 'offer', { id: s.id, own: body.own, peer: body.peer })
      return { offered: true }
    }
    if (!account) {
      check(guest && body.campusConfirmed === true, 'Konfirmasi keanggotaan kampus.')
      check(accepts(s.audience, body.program), 'Program studi tidak sesuai.')
      if (!uid) uid = -(await sql`INSERT INTO guests(token) VALUES (${guest}) RETURNING id`)[0].id
    }
    await recordVolunteer(uid, s, swaps, body)
    return { sent: true }
  }
  async function updatePoster(spec, upload, previous) {
    if (upload === undefined) {
      if (previous) spec.poster = previous
      return
    }
    if (upload !== null) {
      const poster = await encodePoster(upload)
      check(poster, 'Poster tidak valid. Gunakan JPG, PNG atau WebP maksimal 5 MB dan 25 megapiksel.')
      await sql`INSERT INTO study_posters ${sql(poster)}`
      spec.poster = poster.key
    }
    if (previous) await sql`DELETE FROM study_posters WHERE key=${previous}`
  }
  async function change(uid, token, action, body, now = Date.now()) {
    const { studies, swaps } = await read()
    const study = (id) => studies.find((s) => s.id === id)
    const s = study(body.id)
    if (action === 'team') {
      await teams.change(s, uid, body, swaps)
    } else if (action === 'switch') {
      check(demo.some(u => u.id === uid) && demo.some(u => u.id === body.uid))
      await sql`UPDATE logins SET uid=${body.uid} WHERE token=${token}`
    } else if (action === 'read') {
      await sql`UPDATE notices SET seen=1 WHERE uid=${uid}`
    } else if (action === 'save') {
      check(s && !s.members.includes(uid))
      if (body.saved) await sql`INSERT INTO saved VALUES (${uid},${s.id}) ON CONFLICT DO NOTHING`
      else await sql`DELETE FROM saved WHERE uid=${uid} AND sid=${s.id}`
    } else if (action === 'create') {
      const spec = validateStudy(body, users)
      await updatePoster(spec, body.posterUpload)
      const [created] = await sql`INSERT INTO studies (owner,spec,share_key,created)
        VALUES (${uid},${JSON.stringify(spec)},${randomUUID()},${Date.now()}) RETURNING id`
      if (body.team) await teams.change({ ...created, owner: uid, title: spec.title, members: [uid], pendingMembers: [] },
        uid, { op: 'start', name: body.team.name, identifier: body.team.identifier }, swaps)
    } else if (action === 'delete') {
      check(s && s.owner === uid, 'Hanya pemilik yang bisa menghapus riset ini.')
      check(!s.held, 'Masih ada pertukaran aktif. Selesaikan atau sepakati pembatalan bersama pasangan.')
      check(body.confirmed === true && body.deleteState === deletionState(s, swaps),
        'Data riset berubah. Tutup dialog dan periksa kembali sebelum menghapus.')
      for (const member of [...s.members, ...s.pendingMembers]) {
        if (member !== uid) await notify(member, 'Ketua menghapus riset “' + s.title + '”.')
      }
      await sql`DELETE FROM team_events WHERE sid=${s.id}`
      await sql`DELETE FROM study_members WHERE sid=${s.id}`
      for (const x of swaps.filter(x => x.sa === s.id || x.sb === s.id)) {
        if (x.status === 'pending') {
          await sql`UPDATE swaps SET status='cancelled', aa=NULL, ab=NULL, updated=${Date.now()}
            WHERE id=${x.id}`
          await notify(x.sa === s.id ? x.b : x.a,
            'Ajakan untuk “' + s.title + '” dibatalkan karena riset telah dihapus.')
        } else if (x.status === 'done') {
          // aa answers sb, ab answers sa. Keep the other researcher's result.
          await sql`UPDATE swaps SET ${sql(x.sa === s.id ? 'ab' : 'aa')}=NULL WHERE id=${x.id}`
        }
      }
      if (s.poster) await sql`DELETE FROM study_posters WHERE key=${s.poster}`
      await sql`DELETE FROM saved WHERE sid=${s.id}`
      await sql`DELETE FROM volunteers WHERE sid=${s.id}`
      await sql`DELETE FROM study_forms WHERE sid=${s.id}`
      await sql`DELETE FROM notices WHERE study_id=${s.id}`
      // Preserve the foreign key used by the peer's exchange history, without the form.
      await sql`UPDATE studies SET spec='{"deleted":true}', paused=1, share_key=${randomUUID()}
        WHERE id=${s.id}`
    } else if (action === 'edit') {
      check(s && s.members.includes(uid), 'Hanya pemilik atau anggota aktif yang dapat mengedit riset.')
      check(body.revision === s.revision, 'Riset sudah diubah. Tutup editor dan buka kembali.')
      const spec = validateStudy(body, users, s)
      check(spec.target >= s.count + s.held,
        'Target minimal ' + (s.count + s.held) + ' termasuk pertukaran aktif.')
      const active = swaps.filter(x => x.status === 'active' && (x.sa === s.id || x.sb === s.id))
      for (const x of active) {
        const peer = person(x.sa === s.id ? x.b : x.a)
        check(accepts(spec.audience, peer.program),
          'Sertakan ' + peer.program + ' karena masih ada pertukaran aktif.')
      }
      const changed = spec.type !== s.type || spec.task !== s.task || spec.url !== s.url ||
        !isDeepStrictEqual(spec.questions, s.questions.map(questionSpec))
      spec.revision = s.revision + 1
      spec.version = changed ? s.version + 1 : s.version
      if (changed) {
        await sql`INSERT INTO study_forms (sid,version,questions)
          VALUES (${s.id},${s.version},${JSON.stringify(s.questions)})`
        for (const x of active) {
          const isA = x.sa === s.id
          if (!(isA ? x.ab : x.aa))
            await notify(isA ? x.b : x.a, 'Formulir “' + spec.title + '” diperbarui. Buka ulang sebelum mengisi.')
        }
      }
      if (s.team_name) await teams.log(s.id, uid, 'menyimpan revisi ' + spec.revision + ' · formulir v' + spec.version)
      await updatePoster(spec, body.posterUpload, s.poster)
      await sql`UPDATE studies SET spec=${JSON.stringify(spec)} WHERE id=${s.id}`
      await discardInvalidOffers()
    } else if (action === 'pause') {
      check(s && s.owner === uid && typeof body.paused === 'boolean')
      if (body.paused && !s.paused) {
        await sql`UPDATE studies SET paused=1,priority_until=0,
          priority_left=${Math.max(0, s.priority_until - now)} WHERE id=${s.id}`
      } else if (!body.paused && s.paused) {
        await sql`UPDATE studies SET paused=0,priority_left=0,
          priority_until=${s.priority_left ? now + s.priority_left : 0} WHERE id=${s.id}`
      }
      await discardInvalidOffers()
    } else if (action === 'volunteer') {
      check(s, 'Riset tidak ditemukan.')
      await recordVolunteer(uid, s, swaps, body)
    } else if (action === 'offer') {
      const o = study(body.own)
      const peer = body.peer ?? s?.owner
      check(o?.members.includes(uid) && s?.members.includes(peer) && !s.members.includes(uid),
        'Pilih risetmu dan penerima ajakan yang aktif.')
      check(!together(studies, uid, peer), 'Tidak bisa bertukar dengan rekan satu tim.')
      check(o.open && s.open, 'Salah satu riset sudah ditutup atau penuh.')
      check(
        accepts(s.audience, person(uid).program) &&
          accepts(o.audience, person(peer).program),
        'Program studi tidak sesuai dengan kriteria responden.',
      )
      check(
        !hasVolunteered(uid, s.id) && !hasVolunteered(peer, o.id),
        'Salah satu dari kalian sudah mengisi riset ini secara sukarela. Pilih riset lain.',
      )
      const pair = { a: uid, b: peer, sa: o.id, sb: s.id }
      check(
        !conflict(
          pair,
          swaps.filter((x) => ['pending', 'active', 'done'].includes(x.status)),
        ),
        'Salah satu riset sudah pernah diisi atau sedang dipertukarkan oleh pasangan ini.',
      )
      await sql`INSERT INTO swaps (a,b,sa,sb,status,updated)
        VALUES (${uid},${peer},${o.id},${s.id},'pending',${Date.now()})`
      await notify(peer, first(uid) + ' mengajakmu bertukar untuk riset “' + s.title + '”.')
    } else {
      const x = swaps.find((y) => y.id === body.id)
      check(x && (x.a === uid || x.b === uid), 'Pertukaran tidak ditemukan.')
      const isA = x.a === uid,
        other = isA ? x.b : x.a
      const send = (words) => notify(other, first(uid) + ' ' + words)
      if (action === 'accept' || action === 'reject') {
        check(!isA && x.status === 'pending', 'Ajakan sudah diproses atau bukan untukmu.')
        if (action === 'accept') {
          check(study(x.sa).open && study(x.sb).open, 'Riset sudah penuh atau ditutup.')
          await sql`UPDATE swaps SET status='active',deadline=${now + 3 * day},updated=${now} WHERE id=${x.id}`
          await send('menerima ajakanmu. Yuk, mulai isi risetnya!')
          await discardInvalidOffers()
        } else {
          await sql`UPDATE swaps SET status='rejected',updated=${now} WHERE id=${x.id}`
          await send('menolak ajakan tukarmu.')
        }
      } else if (action === 'cancel') {
        check(isA && x.status === 'pending', 'Hanya ajakan tertunda yang bisa ditarik.')
        await sql`UPDATE swaps SET status='cancelled',updated=${now} WHERE id=${x.id}`
        await send('menarik ajakan tukar.')
      } else if (action === 'requestCancel') {
        check(x.status === 'active' && !x.cancel_by, 'Permintaan tidak tersedia.')
        await sql`UPDATE swaps SET cancel_by=${uid},cancel_due=${now + day},cancel_reminded=false,updated=${now} WHERE id=${x.id}`
        await send('meminta pembatalan pertukaran. Buka Pertukaran untuk menanggapi.')
      } else if (action === 'approveCancel' || action === 'declineCancel') {
        check(x.status === 'active' && x.cancel_by === other, 'Permintaan pembatalan tidak tersedia.')
        if (action === 'approveCancel') {
          await sql`UPDATE swaps SET status='cancelled',cancel_by=NULL,cancel_due=NULL,aa=NULL,ab=NULL,
            updated=${now} WHERE id=${x.id}`
          await send('menyetujui pembatalan. Jawaban yang masih terkunci dihapus.')
        } else {
          await sql`UPDATE swaps SET cancel_by=NULL,cancel_due=NULL,updated=${now} WHERE id=${x.id}`
          await send('menolak pembatalan. Pertukaran tetap aktif.')
        }
      } else if (action === 'submit') {
        check(
          x.status === 'active' && !(isA ? x.aa : x.ab),
          'Jawaban sudah terkirim atau pertukaran tidak aktif.',
        )
        const values = validateAnswers(study(isA ? x.sb : x.sa), body)
        const done = !!(isA ? x.ab : x.aa)
        await sql`UPDATE swaps SET ${sql(isA ? 'aa' : 'ab')}=${JSON.stringify(values)},
          cancel_by=NULL,cancel_due=NULL,status=${done ? 'done' : 'active'},updated=${now} WHERE id=${x.id}`
        await send(
          done
            ? 'sudah mengisi. Hasil pertukaran tersedia di Riset Saya.'
            : 'sudah mengisi risetmu. Sekarang giliranmu!',
        )
      } else throw new Invalid('Tindakan tidak dikenal.')
    }
  }
  return { state, linked, change }
}
