import { isGrid } from '../shared/questions'
import { SectionEditor, GridRows, Rules, Grid, Other } from './Advanced'
import React, { useId, useState, useEffect, useRef } from 'react'
import { ArrowDown, ArrowUp, Copy, Trash2, Plus, X, FileInput, Star } from 'lucide-react'
import { Select } from './ui'
import {
  kinds,
  hasOptions,
  categories,
  legacyScale,
  limit,
  maxChoices,
  importForm,
} from '../shared/questions'
import { editorId } from '../shared/googleForms'
import { prepareForms, previewForm } from './formsOAuth'
import script from './GoogleForms.gs?raw'

export const blank = { type: 'short', text: '', required: true }
export function GoogleImport({ apply, count }) {
  const [draft, setDraft] = useState(null)
  const [merge, setMerge] = useState(true)
  const [link, setLink] = useState('')
  const [client, setClient] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState(false)
  const pending = useRef()
  useEffect(() => () => pending.current?.abort(), [])
  function cancel() {
    pending.current?.abort()
    setBusy(false)
    setDraft(null)
    setMerge(true)
    setError('')
  }
  async function preview(load) {
    cancel()
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    try {
      const result = await load(controller.signal)
      if (!controller.signal.aborted) setDraft(result)
    } catch (err) {
      if (!controller.signal.aborted)
        setError(err instanceof SyntaxError ? 'File JSON tidak valid.' : err.message)
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  function read(e) {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    preview(async () => {
      if (file.size > 2000000) throw Error('Ukuran JSON maksimal 2 MB.')
      return importForm(await file.text())
    })
  }
  function connect() {
    preview(signal => previewForm(client, editorId(link), signal))
  }
  const total = (merge ? count : 0) + (draft?.questions.length || 0)
  async function copy() {
    try {
      await navigator.clipboard.writeText(script)
      setCopied(true)
    } catch {
      setManual(true)
    }
  }
  return (
    <details className="gimport" onToggle={e => {
      if (!e.currentTarget.open) return cancel()
      if (!client) prepareForms().then(setClient).catch(err => { setClient(''); setError(err.message) })
    }}>
      <summary>
        <FileInput size={18} />
        Impor dari Google Forms
      </summary>
      {client === null ? <p role="status">Menyiapkan impor…</p> : client ? <>
        <label>Tautan editor Google Forms
          <input placeholder="https://docs.google.com/forms/d/…/edit" value={link}
            onChange={e => { cancel(); setLink(e.target.value) }}
            onKeyDown={e => {
              if (e.key === 'Enter') { e.preventDefault(); if (link.trim() && !busy) connect() }
            }} />
        </label>
        <small>Salin alamat dari mode edit. Pilih akun editor dan izinkan akses baca struktur formulir. Respons tidak diambil.</small>
        <button className="secondary" type="button" disabled={busy || !link.trim()} onClick={connect}>
          Hubungkan Google dan lihat pratinjau
        </button>
      </> : <p>{import.meta.env.MODE === 'portfolio'
        ? 'Demo mendukung impor JSON. Koneksi Google tersedia di aplikasi lengkap.'
        : 'Koneksi Google belum tersedia. Gunakan JSON atau minta pengelola mengaktifkan Google Forms API.'}</p>}
      <details className="backup">
        <summary>Impor file JSON lewat Apps Script</summary>
      <ol>
        <li>Buka Google Form milikmu dalam mode edit. Pilih ⋮ → Editor skrip (Apps Script).</li>
        <li>
          Tempel skrip ini di file skrip baru. Simpan dan jalankan <b>eksporSalingIsi</b>. Izinkan
          akses ke formulir saat diminta.
        </li>
        <li>
          Kembali ke tab Google Forms, klik <b>Unduh JSON</b>, lalu pilih file di bawah.
        </li>
      </ol>
      <button type="button" className="secondary" onClick={copy}>
        <Copy size={16} />
        {copied ? 'Skrip tersalin' : 'Salin skrip'}
      </button>
      <button type="button" className="link" onClick={() => setManual(!manual)}>
        {manual ? 'Tutup skrip' : 'Lihat skrip'}
      </button>
      {manual && (
        <textarea
          aria-label="Skrip ekspor"
          rows="6"
          readOnly
          onFocus={(e) => e.target.select()}
          value={script}
        />
      )}
      <label>
        File JSON dari Google Forms
        <input type="file" accept=".json,application/json" onChange={read} />
      </label>
      <small>
        Impor satu arah untuk struktur pertanyaan. Respons, nilai kuis, validasi khusus, media dan
        logika percabangan tetap di Google Forms.
      </small>
      </details>
      {busy && <div role="status">Menunggu formulir… <button type="button" className="link" onClick={cancel}>Batalkan</button></div>}
      {error && <p role="alert">{error}</p>}
      {draft && (
        <div className="import-preview">
          <b role="status">{draft.title} · {draft.questions.length} pertanyaan</b>
          <p>{draft.desc}</p>
          <small>Periksa pertanyaan wajib. Nilai kuis, media, validasi khusus dan percabangan yang tidak didukung perlu diperiksa.</small>
          {draft.warnings.length > 0 && <details open>
            <summary>{draft.warnings.length} catatan konversi</summary>
            <ul>{draft.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </details>}
          <ol tabIndex={0} aria-label="Pratinjau pertanyaan">
            {draft.questions.map((q, i) => <li key={i}>
              {q.section && <h4>{q.section.title}</h4>}
              {q.rows && <small>Baris · {q.rows.join(' · ')}</small>}
              {q.routes && <small>Percabangan aktif · Periksa tujuan di editor</small>}
              {q.other && <small>Lainnya dengan isian bebas</small>}
              <strong>{q.text}</strong>
              <small>{kinds[q.type]} · {q.required ? 'Wajib' : 'Opsional'}</small>
              {q.help && <p>{q.help}</p>}
              {q.options && <p>{q.options.join(' · ')}</p>}
              {q.high && <p>{q.low} {q.left} — {q.high} {q.right}</p>}
            </li>)}
          </ol>
          <div className="pills" role="group" aria-label="Metode impor">
            <button type="button" aria-pressed={merge} onClick={() => setMerge(true)}>Gabungkan</button>
            <button type="button" aria-pressed={!merge} onClick={() => setMerge(false)}>Ganti semua</button>
          </div>
          <p>{merge ? 'Pertanyaan ditambahkan di akhir. Judul dan deskripsi hanya diisi jika kosong.'
            : 'Judul, deskripsi, dan seluruh pertanyaan draf akan diganti.'}</p>
          {total > limit && <p role="alert">Total {total} melebihi batas {limit} pertanyaan. Kurangi isi draf atau pilih Ganti semua.</p>}
          <button type="button" className="primary" disabled={total > limit} onClick={e => {
            apply(draft, merge)
            cancel()
            setLink('')
            e.currentTarget.closest('.gimport').open = false
          }}>Impor {draft.questions.length} pertanyaan</button>
          <button type="button" className="link" onClick={cancel}>Batal</button>
        </div>
      )}
    </details>
  )
}
export function QuestionEditor({ questions, replace }) {
  function move(i, direction) {
    const next = [...questions]
    next.splice(i + direction, 0, ...next.splice(i, 1))
    replace(next)
  }
  return (
    <>
      {questions.map((q, i) => {
        const change = (patch) =>
          replace(questions.map((item, j) => (i === j ? { ...item, ...patch } : item)))
        const field = (k) => ({
          value: q[k] ?? '',
          onChange: (e) => change({ [k]: e.target.value }),
        })
        const options = q.options ?? ['', '']
        return (
          <section className="editor fields" key={i}>
            <div className="between">
              <b>Pertanyaan {i + 1}</b>
              <div className="qtools">
                {[
                  [ArrowUp, 'Naikkan', () => move(i, -1), !i],
                  [ArrowDown, 'Turunkan', () => move(i, 1), i === questions.length - 1],
                  [
                    Copy,
                    'Duplikat',
                    () =>
                      replace([...questions.slice(0, i + 1), { ...q, section: undefined, routes: undefined }, ...questions.slice(i + 1)]),
                    questions.length >= limit,
                  ],
                  [
                    Trash2,
                    'Hapus',
                    () => replace(questions.filter((_, j) => i !== j)),
                    questions.length === 1,
                  ],
                ].map(([Icon, title, fn, disabled]) => (
                  <button
                    key={title}
                    title={title}
                    aria-label={title + ' pertanyaan ' + (i + 1)}
                    type="button"
                    className="iconbtn"
                    disabled={disabled}
                    onClick={fn}
                  >
                    <Icon size={16} />
                  </button>
                ))}
              </div>
            </div>
            <SectionEditor q={q} change={change} />
            <input
              required
              aria-label={'Pertanyaan ' + (i + 1)}
              placeholder="Tulis pertanyaanmu"
              maxLength={500}
              {...field('text')}
            />
            <Select
              aria-label={'Jenis jawaban ' + (i + 1)}
              value={q.type}
              onChange={(e) => {
                const type = e.target.value
                change({
                  type, options, other: false, routes: undefined, rows: q.rows || ['', ''],
                  ...(type === 'scale'
                    ? legacyScale
                    : type === 'rating'
                      ? { low: 1, high: 5 }
                      : {}),
                })
              }}
            >
              {Object.entries(kinds).map(([key, title]) => (
                <option key={key} value={key}>
                  {title}
                </option>
              ))}
            </Select>
            {hasOptions(q.type) && (
              <>
                {isGrid(q.type) && <GridRows rows={q.rows} change={change} />}
                {options.map((option, j) => (
                  <div className="between" key={j}>
                    <input
                      required
                      placeholder={'Pilihan ' + (j + 1)}
                      aria-label={'Pilihan ' + (j + 1)}
                      maxLength={200}
                      value={option}
                      onChange={(e) =>
                        change({ options: options.map((o, k) => (k === j ? e.target.value : o)) })
                      }
                    />
                    {options.length > 1 && (
                      <button
                        type="button"
                        className="iconbtn"
                        aria-label="Hapus pilihan"
                        onClick={() => change({ options: options.filter((_, k) => j !== k), routes: q.routes?.filter((_, k) => j !== k) })}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
                {options.length < (isGrid(q.type) ? 12 : maxChoices) && (
                  <button
                    type="button"
                    className="link"
                    onClick={() => change({ options: [...options, ''], routes: q.routes && [...options.map((_, k) => q.routes[k] || ''), '', ...(q.other ? [q.routes[options.length] || ''] : [])] })}
                  >
                    <Plus size={16} />
                    {isGrid(q.type) ? 'Tambah kolom' : 'Tambah pilihan'}
                  </button>
                )}
                <Rules q={q} options={options} change={change} later={questions.slice(i+1)} />
              </>
            )}
            {['scale', 'rating'].includes(q.type) && (
              <div className="columns">
                {q.type === 'scale' && (
                  <label>
                    Dari
                    <Select value={q.low ?? 1} onChange={(e) => change({ low: +e.target.value })}>
                      <option>0</option>
                      <option>1</option>
                    </Select>
                  </label>
                )}
                <label>
                  {q.type === 'rating' ? 'Jumlah bintang' : 'Sampai'}
                  <Select value={q.high ?? 5} onChange={(e) => change({ high: +e.target.value })}>
                    {Array.from({ length: 9 }, (_, i) => (
                      <option key={i}>{i + 2}</option>
                    ))}
                  </Select>
                </label>
                {q.type === 'scale' &&
                  ['left', 'right'].map((k, n) => (
                    <label key={k}>
                      {n ? 'Label akhir' : 'Label awal'}
                      <input maxLength={100} {...field(k)} value={q[k] ?? legacyScale[k]} />
                    </label>
                  ))}
              </div>
            )}
            <div className="between">
              <button
                type="button"
                className="link"
                onClick={() => change({ help: q.help == null ? '' : null })}
              >
                {q.help == null ? '+ Petunjuk' : 'Hapus petunjuk'}
              </button>
              <label className="mandatory">
                <input
                  type="checkbox"
                  checked={q.required !== false}
                  onChange={(e) => change({ required: e.target.checked })}
                />
                Wajib diisi
              </label>
            </div>
            {q.help != null && (
              <textarea
                aria-label="Petunjuk"
                maxLength={800}
                placeholder="Petunjuk untuk responden"
                {...field('help')}
              />
            )}
          </section>
        )
      })}
      {questions.length < limit && (
        <button
          type="button"
          className="secondary block"
          onClick={() => replace([...questions, blank])}
        >
          <Plus size={16} />
          Tambah Pertanyaan
        </button>
      )}
    </>
  )
}

export function Answer({ q, i, value, onChange, preview = false }) {
  const helpId = useId()
  const required = !preview && q.required !== false
  const props = { required, value, 'aria-label': q.text, onChange: (e) => onChange(e.target.value) }
  const options = categories(q)
  const many = q.type === 'multi'
  const scale = ['scale', 'rating'].includes(q.type)
  const previous = Array.isArray(value) ? value : []
  return (
    <>
    {q.section && <div className="section-panel"><h3>{q.section.title}</h3>{q.section.desc && <p>{q.section.desc}</p>}</div>}
    <fieldset className="question"  aria-describedby={q.help ? helpId : undefined}>
      <legend>
        {i + 1}. {q.text}{' '}
        {q.required === false ? <small>(opsional)</small> : <span className="required">*</span>}
      </legend>
      {q.help && <p className="qhelp" id={helpId}>{q.help}</p>}
      {isGrid(q.type) ? <Grid q={q} i={i} value={value} onChange={onChange}/> : q.type === 'dropdown' ? (
        <Select {...props}>
          <option value="">Pilih jawaban</option>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </Select>
      ) : options ? (
        <div
          className={'radios ' + (scale ? 'scale' : 'choice')}
          style={
            scale
              ? { gridTemplateColumns: 'repeat(' + Math.min(6, options.length) + ', 1fr)' }
              : undefined
          }
        >
          {options.map((o) => (
            <label key={o}>
              <input
                type={many ? 'checkbox' : 'radio'}
                name={'q' + i}
                required={many ? required && !previous.length : required}
                checked={many ? previous.includes(o) : value === o}
                onChange={(e) =>
                  onChange(
                    many
                      ? e.target.checked
                        ? [...previous, o]
                        : previous.filter((v) => v !== o)
                      : o,
                  )
                }
              />
              {q.type === 'rating' && (
                <Star size={17} color="#d48709" fill={+value >= +o ? '#ffcd47' : 'none'} />
              )}
              {o}
            </label>
          ))}
          {q.other && <Other value={many ? previous : value} many={many} i={i} required={!preview} onChange={onChange} />}
          {q.type === 'scale' && (
            <div className="between">
              <small>{q.left ?? legacyScale.left}</small>
              <small>{q.right ?? legacyScale.right}</small>
            </div>
          )}
        </div>
      ) : q.type === 'text' ? (
        <textarea
          {...props}
          rows={3}
          maxLength={1500}
          minLength={q.required === undefined ? 5 : 1}
          placeholder={q.required === undefined ? 'Jawabanmu (minimal 5 karakter)' : 'Jawabanmu'}
        />
      ) : (
        <input
          className="answer-input"
          {...props}
          type={q.type === 'short' ? 'text' : q.type}
          maxLength={q.type === 'email' ? 254 : 300}
          step={q.type === 'number' ? 'any' : undefined}
          placeholder={kinds[q.type]}
        />
      )}
      {options && !isGrid(q.type) && !many && value && (
        <button type="button" className="link clear-answer" onClick={() => onChange('')}>
          Hapus pilihan
        </button>
      )}
    </fieldset>
    </>
  )
}
