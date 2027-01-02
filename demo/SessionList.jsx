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
  const [targets, select] = useState([])
  const [checked, setChecked] = useState(new Set())
  const [error, fail] = useState('')
  const [notice, notify] = useState('')
  const dialog = useRef(null)
  const list = data.filter(s => s.id.includes(query.trim().toLowerCase()))
  const visible = list.slice(0,limit)
  const eligible = visible.filter(s=>s.received)
  const selected = eligible.filter(s=>checked.has(s.id + s.received))
  const all = eligible.length>0 && selected.length===eligible.length
  function ask(sessions) {
    select(sessions)
    fail('')
    notify('')
    dialog.current.showModal()
  }
  function toggle(s) {
    const key=s.id+s.received
    const next=new Set(checked)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setChecked(next)
  }
  async function confirm() {
    fail('')
    try {
      const deleted = await remove(targets)
      if(!deleted) {
        fail('Daftar sesi berubah. Tidak ada sesi yang dihapus. Tutup dialog lalu pilih Perbarui.')
        return
      }
      setChecked(new Set())
      notify(targets.length===1 ? 'Sesi dihapus. Rekap sudah diperbarui.' :
        targets.length+' sesi dihapus. Rekap sudah diperbarui.')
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
        onChange={e=>{search(e.target.value);more(10);setChecked(new Set())}}/>
    </label>
    <small>{list.length} sesi sesuai pencarian · Pencarian hanya memfilter daftar ini.</small>
    {eligible.length>0 && <div className="ux-batch">
      {eligible.length<=100 && <label><input type="checkbox" checked={all}
        ref={el=>{if(el) el.indeterminate=selected.length>0 && !all}}
        disabled={busy} onChange={()=>setChecked(new Set(all ? [] : eligible.map(s=>s.id+s.received)))}/>
        Pilih semua yang tampil ({eligible.length})</label>}
      <span aria-live="polite">{selected.length} dipilih</span>
      {selected.length>0 && <>
        <button className="link" disabled={busy} onClick={()=>setChecked(new Set())}>Batalkan pilihan</button>
        <button className="danger" disabled={busy} onClick={()=>ask(selected)}>
          <Trash2 size={16}/> Hapus terpilih ({selected.length})
        </button>
      </>}
      {eligible.length>100 && <small>Maksimal 100 sesi per penghapusan.</small>}
    </div>}
    <p role="status">{notice}</p>
    {visible.map(s=><div className="ux-pick" key={s.id}>
    <label className="ux-check">
      <input type="checkbox" aria-label={'Pilih sesi '+s.id}
        disabled={busy || !s.received || (selected.length>=100 && !selected.includes(s))}
        checked={selected.includes(s)} onChange={()=>toggle(s)}/>
    </label>
    <details className="ux-entry">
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
        <button className="danger" disabled={busy || !s.received} onClick={()=>ask([s])}><Trash2 size={16}/> Hapus sesi</button>
      </div>
    </details></div>)}
    {list.length>limit && <button className="secondary" onClick={()=>more(limit+10)}>Tampilkan lainnya</button>}
    <dialog ref={dialog} aria-labelledby="ux-remove-title" onCancel={e=>{if(busy)e.preventDefault()}}>
      <div className="ux-body">
        <h2 id="ux-remove-title">Hapus {targets.length} sesi ini?</h2>
        <ul className="ux-delete-list" tabIndex={0} aria-label="Sesi yang akan dihapus">
          {targets.map(s=><li key={s.id}>
            <strong>{stamp(s)}</strong> · {s.group} · {s.device}<br/><code>{s.id}</code>
          </li>)}
        </ul>
        <p>Semua hasil tugas, penilaian dan masukan sesi terpilih akan dihapus permanen dari database. CSV yang sudah diunduh tetap ada.</p>
        {error && <p role="alert">{error}</p>}
        <div className="ux-buttons">
          <button className="secondary" disabled={busy} onClick={()=>dialog.current.close()}>Batal</button>
          <button className="danger" disabled={busy} onClick={confirm}>{busy?'Menghapus…':'Hapus permanen'}</button>
        </div>
      </div>
    </dialog>
  </section>
}
