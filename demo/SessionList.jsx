import React, { useRef, useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import { prompts, statements, sus } from './openUx'

const date = new Intl.DateTimeFormat('id-ID', {
  day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit',
  second:'2-digit', timeZone:'Asia/Jakarta',
})
const stamp = s => s.received ? date.format(new Date(s.received))+' WIB' : 'Waktu tidak tersedia'

export function SessionList({data, busy, remove}) {
  const [query, search] = useState('')
  const [limit, more] = useState(10)
  const [target, select] = useState(null)
  const [error, fail] = useState('')
  const [notice, notify] = useState('')
  const dialog = useRef(null)
  const list = data.filter(s => s.id.includes(query.trim().toLowerCase()))
  async function confirm() {
    fail('')
    try {
      const deleted = await remove(target)
      notify(deleted ? 'Sesi dihapus. Rekap sudah diperbarui.' : 'Sesi sudah tidak tersedia. Perbarui data untuk melihat sesi terbaru.')
      dialog.current.close()
    } catch {
      fail('Penghapusan belum terkonfirmasi. Periksa koneksi atau masuk kembali, lalu perbarui rekap.')
    }
  }
  return <section className="ux-box ux-sessions">
    <h2>Detail per sesi</h2>
    <p>Urutan terbaru. Cocokkan ID dan waktu kirim untuk mengenali sesi uji cobamu.</p>
    <label>Cari ID sesi
      <input type="search" value={query} placeholder="Tempel ID lengkap atau sebagian"
        onChange={e=>{search(e.target.value);more(10)}}/>
    </label>
    <small>{list.length} sesi sesuai pencarian · Pencarian hanya memfilter daftar ini.</small>
    <p role="status">{notice}</p>
    {list.slice(0,limit).map(s=><details key={s.id} className="ux-entry">
      <summary>
        <span><strong>{stamp(s)}</strong><small>{s.group} · {s.device} · {s.id.slice(0,8)}</small></span>
        <b>SUS {sus(s.ratings)}</b><ChevronDown size={18}/>
      </summary>
      <div className="ux-body">
        <p>ID sesi <code>{s.id}</code></p>
        <p>Pengalaman memakai platform serupa · {s.experience}</p>
        <h3>Hasil tugas</h3>
        {s.tasks.map((task,i)=><div className="ux-line" key={i}>
          <span>{prompts[i].title}<small>{task.seconds} detik · {task.help?'Membuka bantuan':'Tanpa bantuan'} · SEQ {task.seq}/7</small></span>
          <strong>{task.status}</strong>
        </div>)}
        <h3>Penilaian SUS · {sus(s.ratings)}/100</h3>
        {s.ratings.map((n,i)=><div className="ux-line" key={i}>
          <span>{i+1}. {statements[i]}</span><strong>{n}/5</strong>
        </div>)}
        <h3>Masukan</h3>
        <p className="ux-comment">{s.feedback || 'Tidak ada masukan.'}</p>
        <button className="danger" disabled={busy || !s.received} onClick={()=>{
          select(s); fail(''); notify(''); dialog.current.showModal()
        }}><Trash2 size={16}/> Hapus sesi</button>
      </div>
    </details>)}
    {list.length>limit && <button className="secondary" onClick={()=>more(limit+10)}>Tampilkan lainnya</button>}
    <dialog ref={dialog} aria-labelledby="ux-remove-title" onCancel={e=>{if(busy)e.preventDefault()}}>
      <div className="ux-body">
        <h2 id="ux-remove-title">Hapus sesi ini?</h2>
        {target && <><p>{stamp(target)} · {target.group} · {target.device}</p><code>{target.id}</code></>}
        <p>Semua hasil tugas, penilaian dan masukan sesi ini akan dihapus permanen dari database. CSV yang sudah diunduh tetap ada.</p>
        {error && <p role="alert">{error}</p>}
        <div className="ux-buttons">
          <button className="secondary" disabled={busy} onClick={()=>dialog.current.close()}>Batal</button>
          <button className="danger" disabled={busy} onClick={confirm}>{busy?'Menghapus…':'Hapus permanen'}</button>
        </div>
      </div>
    </dialog>
  </section>
}
