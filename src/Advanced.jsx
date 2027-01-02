import React from 'react'
import { Select } from './ui'
import { isGrid, otherPrefix, isOther } from '../shared/questions'

export function SectionEditor({ q, change }) {
  const section = q.section
  return section ? <div className="section-panel fields">
    <label>Judul bagian
      <input required maxLength={160} value={section.title}
        onChange={e => change({ section: { ...section, title: e.target.value } })} />
    </label>
    <label>Deskripsi bagian
      <textarea maxLength={800} value={section.desc}
        onChange={e => change({ section: { ...section, desc: e.target.value } })} />
    </label>
    <button className="link" type="button" onClick={() => change({ section: undefined })}>Hapus pemisah bagian</button>
  </div> : <button className="link" type="button" onClick={() => change({
    section: { id: newId(), title: '', desc: '' },
  })}>+ Mulai bagian di sini</button>
}

// IDs are local to the draft. Remap imports to allow repeated merges of the same form.
export function newId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
}
export function freshSections(questions) {
  const ids = new Map(questions.filter(q => q.section).map(q => [q.section.id, newId()]))
  return questions.map(q => ({
    ...q,
    section: q.section && { ...q.section, id: ids.get(q.section.id) },
    routes: q.routes?.map(id => ids.get(id) || id),
  }))
}

export function GridRows({ rows, change }) {
  return <>
    <strong>Baris kisi</strong>
    {rows.map((row, i) => <div className="between" key={i}>
      <input required maxLength={200} value={row} aria-label={'Baris ' + (i + 1)}
        placeholder={'Baris ' + (i + 1)}
        onChange={e => change({ rows: rows.map((r, j) => j === i ? e.target.value : r) })}/>
      {rows.length > 1 && <button type="button" className="iconbtn" aria-label={'Hapus baris ' + (i + 1)}
        onClick={() => change({ rows: rows.filter((_, j) => i !== j) })}>×</button>}
    </div>)}
    {rows.length < 20 && <button className="link" type="button"
      onClick={() => change({ rows: [...rows, ''] })}>+ Tambah baris</button>}
    <strong>Kolom jawaban</strong>
    <small>Jika wajib, responden harus mengisi setiap baris.</small>
  </>
}

export function Rules({ q, options, change, later }) {
  if (isGrid(q.type)) return null
  const labels = q.other ? [...options, 'Lainnya'] : options
  const targets = later.filter(item => item.section).map(item => item.section)
  return <>
    {q.type !== 'dropdown' && <label className="mandatory">
      <input type="checkbox" checked={!!q.other} onChange={e => change({
        other: e.target.checked, routes: q.routes?.slice(0, options.length),
      })}/> Izinkan “Lainnya” dengan isian bebas
    </label>}
    {q.type !== 'multi' && <details className="section-panel" open={q.routes?.some(Boolean) || undefined}>
      <summary>Atur percabangan</summary>
      <small>Satu pertanyaan bercabang per bagian. Tambahkan bagian di bawah untuk membuat tujuan baru. Rute berlaku setelah bagian ini.</small>
      {labels.map((label, i) => {
        const target = q.routes?.[i] || ''
        return <label key={i}>{label || 'Pilihan ' + (i + 1)}
          <Select value={target} onChange={e => change({
            routes: labels.map((_, j) => j === i ? e.target.value : q.routes?.[j] || ''),
          })}>
            <option value="">Lanjut berurutan</option>
            {target && target !== 'end' && !targets.some(t => t.id === target) &&
              <option disabled value={target}>Pilih ulang tujuan</option>}
            {targets.map((t, j) => <option key={t.id} value={t.id}>{j+1}. {t.title || 'Tanpa judul'}</option>)}
            <option value="end">Akhiri formulir</option>
          </Select>
        </label>
      })}
    </details>}
  </>
}

export function Grid({ q, i, value, onChange }) {
  const many = q.type === 'multiGrid'
  return <div className="matrix" tabIndex={0} role="region" aria-label={q.text}>
    <table>
      <thead><tr><th scope="col">Aspek</th>{q.options.map(o => <th key={o} scope="col">{o}</th>)}</tr></thead>
      <tbody>{q.rows.map((row, j) => {
        const selected = value[j] || (many ? [] : '')
        function set(next) {
          onChange(q.rows.map((_, k) => k === j ? next : value[k] || (many ? [] : '')))
        }
        return <tr key={row}>
          <th scope="row">{row}
            {!many && selected && <button type="button" className="link" onClick={() => set('')}>Kosongkan</button>}
          </th>
          {q.options.map(o => <td key={o}><label>
            <input type={many ? 'checkbox' : 'radio'} name={'q' + i + '-' + j}
              aria-label={row + ' — ' + o} checked={many ? selected.includes(o) : selected === o}
              onChange={e => set(many ? e.target.checked ? [...selected, o] : selected.filter(v => v !== o) : o)}/>
          </label></td>)}
        </tr>
      })}</tbody>
    </table>
  </div>
}

export function Other({ value, onChange, many, i, required }) {
  const selected = many ? value.find(isOther) : value
  const active = isOther(selected)
  const update = text => onChange(many
    ? [...value.filter(v => !isOther(v)), ...(text ? [text] : [])] : text)
  return <>
    <label><input type={many ? 'checkbox' : 'radio'} name={'q' + i} checked={active}
      onChange={e => update(e.target.checked ? otherPrefix : '')}/>Lainnya</label>
    {active && <input className="answer-input" aria-label="Isi jawaban lainnya" placeholder="Tulis jawaban lain"
      required={required} maxLength={200} value={selected.slice(otherPrefix.length)}
      onChange={e => update(otherPrefix + e.target.value)}/>}
  </>
}
