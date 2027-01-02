// Called within the same serialized transaction as study and exchange writes.
export function teamActions({ sql, check, notify, person, demo }) {
  async function log(sid, actor, detail) {
    await sql`INSERT INTO team_events(sid,actor,detail,created)
      VALUES(${sid},${actor},${detail},${Date.now()})`
  }

  async function change(s, uid, body, swaps) {
    check(s, 'Riset tidak ditemukan.')
    const { op, target } = body
    const leader = s.owner === uid
    const members = s.members
    const name = id => person(id).name
    const event = detail => log(s.id, uid, detail)
    const tell = (id, message) => notify(id, message + ' · ' + s.title, s.id)
    const ongoing = swaps.filter(x => ['pending', 'active'].includes(x.status))
    if (op === 'start') {
      check(leader && !s.team_name, 'Hanya pemilik riset individu yang bisa membentuk tim.')
      const label = typeof body.name === 'string' && body.name.trim()
      check(label && label.length <= 60 && !/[\x00-\x1f]/.test(label), 'Isi nama tim, maksimal 60 karakter.')
      await sql`UPDATE studies SET team_name=${label} WHERE id=${s.id}`
      await event('membentuk tim ' + label)
      if (body.identifier == null || body.identifier === '') return
      s.team_name = label
    }
    check(s.team_name, 'Riset ini belum memiliki tim.')
    if (op === 'invite' || op === 'start') {
      check(leader, 'Hanya ketua yang dapat mengundang.')
      check(typeof body.identifier === 'string' && body.identifier.trim().length <= 254, 'Periksa NIM atau email.')
      const key = body.identifier.trim().toLowerCase()
      // Keep demo identities out of real teams and do not expose the directory.
      const invitee = demo.some(u => u.id === uid)
        ? demo.find(u => u.nim === key || 'demo-' + u.id === key)
        : (await sql`SELECT id FROM accounts WHERE nim=${key} OR email=${key}`)[0]
      check(invitee, 'Akun tidak ditemukan. Periksa NIM atau email kampus yang terdaftar.')
      const id = invitee.id
      check(!members.includes(id) && !s.pendingMembers.includes(id), 'Sudah bergabung atau diundang.')
      await sql`INSERT INTO study_members(sid,uid) VALUES (${s.id},${id})`
      await event('mengundang ' + name(id))
      await tell(id, name(uid) + ' mengundangmu ke tim ' + s.team_name + '. Buka Riset Saya → Undangan')
      return
    }
    if (op === 'join' || op === 'decline') {
      check(s.pendingMembers.includes(uid), 'Undangan sudah tidak tersedia.')
      if (op === 'decline') {
        await sql`DELETE FROM study_members WHERE sid=${s.id} AND uid=${uid}`
        await event('menolak undangan')
        await tell(s.owner, name(uid) + ' menolak undangan')
        return
      }
      check(!(await sql`SELECT 1 FROM volunteers WHERE sid=${s.id} AND uid=${uid}`).length &&
        !swaps.some(x => ['pending','active','done'].includes(x.status) &&
          ((x.a === uid && x.sb === s.id) || (x.b === uid && x.sa === s.id))),
        'Kamu sudah menjadi responden atau memiliki ajakan pada riset ini.')
      check(!ongoing.some(x => x.a === uid && members.includes(x.b) || x.b === uid && members.includes(x.a)),
        'Selesaikan pertukaran atau ajakan dengan anggota tim terlebih dahulu.')
      await sql`UPDATE study_members SET accepted=true WHERE sid=${s.id} AND uid=${uid}`
      await sql`DELETE FROM saved WHERE sid=${s.id} AND uid=${uid}`
      await event('bergabung dengan tim')
      await tell(s.owner, name(uid) + ' bergabung dengan tim')
      return
    }
    if (op === 'transfer') {
      check(leader && target !== uid && members.includes(target), 'Pilih anggota aktif sebagai ketua.')
      await sql`DELETE FROM study_members WHERE sid=${s.id} AND uid=${target}`
      await sql`INSERT INTO study_members(sid,uid,accepted) VALUES (${s.id},${uid},true)`
      await sql`UPDATE studies SET owner=${target} WHERE id=${s.id}`
      await event('mengalihkan kepemimpinan kepada ' + name(target))
      await tell(target, 'Kamu menjadi ketua tim ' + s.team_name)
      return
    }
    if (op === 'revoke') {
      check(leader && s.pendingMembers.includes(target), 'Undangan tidak tersedia.')
      await sql`DELETE FROM study_members WHERE sid=${s.id} AND uid=${target}`
      await event('membatalkan undangan ' + name(target))
      await tell(target, 'Undangan tim dibatalkan')
      return
    }
    check(op === 'leave' || (op === 'remove' && leader), 'Hanya ketua yang dapat mengeluarkan anggota.')
    const id = op === 'leave' ? uid : target
    check(id !== s.owner && members.includes(id), 'Alihkan jabatan ketua sebelum keluar.')
    const tasks = ongoing.filter(x => x.sa === s.id && x.a === id || x.sb === s.id && x.b === id)
    check(!tasks.length, 'Selesaikan pertukaran aktif dan tutup ajakan tertunda anggota ini terlebih dahulu.')
    await sql`DELETE FROM study_members WHERE sid=${s.id} AND uid=${id}`
    await event(id === uid ? 'keluar dari tim' : 'mengeluarkan ' + name(id))
    await tell(id === uid ? s.owner : id, name(id) + ' keluar dari tim')
  }
  return { log, change }
}
