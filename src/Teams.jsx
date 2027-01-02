import React, { useState } from 'react'
import { UsersRound, UserPlus, Crown, Mail } from 'lucide-react'
import { useSite, Modal, Hint, Select, date } from './ui'
import './teams.css'

function InviteField({ value, set, optional = false }) {
  const { me, users } = useSite()
  const props = { value, onChange: e => set(e.target.value), required: !optional }
  return <label>Undang anggota{optional && ' (opsional)'}
    {me.id < 1001 ? <Select {...props}>
      <option value="">Pilih akun demo</option>
      {users.filter(u => u.id !== me.id && u.id < 1001).map(u =>
        <option key={u.id} value={'demo-' + u.id}>{u.name}</option>)}
    </Select> : <input {...props} maxLength={254} placeholder="NIM atau email kampus terdaftar" />}
  </label>
}

export function TeamFields({ team, set }) {
  return <div className="team-box fields">
    <label>Nama tim<input required maxLength={60} placeholder="Contoh: Kelompok 4 • Proyek Akhir"
      value={team.name} onChange={e => set({ ...team, name: e.target.value })} /></label>
    <InviteField optional value={team.identifier} set={identifier => set({ ...team, identifier })} />
    <small>Anggota bisa mengedit formulir dan mengunduh semua hasil setelah menerima undangan. Tambahkan anggota lainnya di Kelola Tim.</small>
  </div>
}

export function TeamBadge({ s }) {
  const { me, open } = useSite()
  const lead = s.owner === me.id
  return <button className="team-badge" onClick={() => open('team', { id: s.id })}>
    <UsersRound size={18} />
    <span><strong>{s.team_name}</strong>
      <small>{lead ? 'Ketua' : 'Anggota'} · {s.members.length} orang · {s.contributions[me.id] || 0} tukar selesai olehmu</small>
    </span>
    <b>{lead ? 'Kelola Tim' : 'Lihat Tim'}</b>
  </button>
}

export function Invitations({ list, onJoin }) {
  const { user, act, busy } = useSite()
  return <div className="team-invites">
    {!list.length && <p className="empty">Tidak ada undangan tim yang menunggu.</p>}
    {list.map(s => <article className="team-box" key={s.id}>
      <strong><Mail size={16} /> {user(s.owner).name} mengundangmu ke {s.team_name}</strong>
      <h3>{s.title}</h3>
      <p>Anggota dapat mengedit dan melihat hasil. Kamu tidak bisa mengisi riset ini setelah bergabung.</p>
      <div className="team-buttons">
        <button className="primary" disabled={busy} onClick={() => act('team', { id: s.id, op: 'join' },
          { msg: 'Kamu bergabung dengan tim', after: onJoin })}>Terima undangan</button>
        <button className="secondary" disabled={busy} onClick={() => act('team', { id: s.id, op: 'decline' },
          { msg: 'Undangan ditolak' })}>Tolak</button>
      </div>
    </article>)}
  </div>
}

export function TeamPanel({ dialog: { id } }) {
  const { me, user, study, busy, act, open } = useSite()
  const s = study(id)
  const lead = me.id === s.owner
  const [form, set] = useState({ name: '', identifier: '' })
  const confirm = (op, target, title, text, label) => open('confirm', {
    title, text, confirm: label, action: 'team', danger: true, data: { id, op, target }, msg: 'Tim diperbarui',
  })
  function submit(e) {
    e.preventDefault()
    const creating = !s.team_name
    act('team', { ...form, id, op: creating ? 'start' : 'invite' },
      { keep: true, msg: creating ? 'Tim dibuat' : 'Undangan terkirim', after: () => set({ name: '', identifier: '' }) })
  }
  if (!s.team_name) return <Modal title="Bentuk Tim Riset">
    <p>“{s.title}” akan menjadi riset kelompok. Kamu tetap menjadi ketua.</p>
    <form className="fields" onSubmit={submit}>
      <TeamFields team={form} set={set} />
      <button className="primary" disabled={busy}>Bentuk Tim</button>
    </form>
  </Modal>
  const past = Object.keys(s.contributions).filter(k => !s.members.includes(+k))
  return <Modal title={s.team_name}>
    <div className="team-panel">
      <strong>{s.title}</strong>
      <Hint>Setiap pertukaran selesai menyumbang satu respons untuk tim. Ajakan dan tenggat menjadi tanggung jawab pribadi. Respons sukarela dihitung terpisah.</Hint>
      {lead && <form className="fields team-box" onSubmit={submit}>
        <InviteField value={form.identifier} set={identifier => set({ ...form, identifier })} />
        <small>Anggota aktif dapat mengedit formulir dan mengunduh seluruh hasil, termasuk respons lama.</small>
        <button disabled={busy} className="primary"><UserPlus size={16} /> Kirim undangan</button>
      </form>}
      <h3>Anggota ({s.members.length})</h3>
      {s.members.map(target => <div className="team-row" key={target}>
        <span><strong>{user(target).name}{target === me.id && ' (kamu)'}</strong>
          <small>{s.contributions[target] || 0} pertukaran selesai · {s.workload[target] || 0} ajakan atau tugas terbuka</small></span>
        {target === s.owner ? <b><Crown size={15} /> Ketua</b> : lead &&
          <div className="team-buttons">
            <button className="secondary" onClick={() => confirm('transfer', target, 'Alihkan kepemimpinan?',
              user(target).name + ' akan menjadi ketua dan kamu menjadi anggota.', 'Alihkan')}>Jadikan ketua</button>
            <button className="secondary" onClick={() => confirm('remove', target, 'Keluarkan anggota?',
              user(target).name + ' akan kehilangan akses ke formulir dan hasil.', 'Keluarkan')}>Keluarkan</button>
          </div>}
      </div>)}
      {past.length > 0 && <small>Kontribusi mantan anggota · {past.reduce((total, k) => total + s.contributions[k], 0)} pertukaran</small>}
      {lead && s.pendingMembers.map(target => <div className="team-row" key={target}>
        <span>{user(target).name}<small>Menunggu persetujuan</small></span>
        <button className="secondary" disabled={busy} onClick={() => act('team', { id, op: 'revoke', target },
          { keep: true, msg: 'Undangan dibatalkan' })}>Batalkan undangan</button>
      </div>)}
      <details><summary>Riwayat aktivitas</summary>
        {s.history.map(e => <p key={e.id}>{user(e.actor).name} {e.detail}<small>{date(e.created)}</small></p>)}
      </details>
      {!lead && <button className="secondary" onClick={() => confirm('leave', me.id, 'Keluar dari tim?',
        'Kamu akan kehilangan akses ke formulir dan hasil. Kontribusimu tetap tercatat.', 'Keluar dari tim')}>Keluar dari tim</button>}
    </div>
  </Modal>
}
