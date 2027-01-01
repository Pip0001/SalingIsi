import React, { useId, useState } from 'react'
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
import script from './GoogleForms.gs?raw'

export const blank = { type: 'short', text: '', required: true }
export function GoogleImport({ apply }) {
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState(false)
  async function read(e) {
    const file = e.target.files[0]
    if (!file) return
    setError('')
    setDraft(null)
    try {
      if (file.size > 2000000) throw Error('Ukuran JSON maksimal 2 MB.')
      setDraft(importForm(await file.text()))
    } catch (err) {
      setError(err instanceof SyntaxError ? 'File JSON tidak valid.' : err.message)
    }
    e.target.value = ''
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(script)
      setCopied(true)
    } catch {
      setManual(true)
    }
  }
  return (
    <details className="gimport">
      <summary>
        <FileInput size={18} />
        Impor dari Google Forms
      </summary>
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
      {error && <p role="alert">{error}</p>}
      {draft && (
        <div className="import-preview">
          <b>
            {draft.title} · {draft.questions.length} pertanyaan
          </b>
          {draft.warnings.map((w, i) => (
            <p key={i}>{w}</p>
          ))}
          <p>
            Judul, deskripsi, dan pertanyaan draf kuesioner ini akan diganti. Periksa kembali
            sebelum terbit.
          </p>
          <button
            type="button"
            className="primary"
            onClick={(e) => {
              apply(draft)
              setDraft(null)
              e.currentTarget.closest('details').open = false
            }}
          >
            Gunakan formulir
          </button>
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
                      replace([...questions.slice(0, i + 1), { ...q }, ...questions.slice(i + 1)]),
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
                  type,
                  options,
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
                        onClick={() => change({ options: options.filter((_, k) => j !== k) })}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
                {options.length < maxChoices && (
                  <button
                    type="button"
                    className="link"
                    onClick={() => change({ options: [...options, ''] })}
                  >
                    <Plus size={16} />
                    Tambah pilihan
                  </button>
                )}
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
    <fieldset className="question" aria-describedby={q.help ? helpId : undefined}>
      <legend>
        {i + 1}. {q.text}{' '}
        {q.required === false ? <small>(opsional)</small> : <span className="required">*</span>}
      </legend>
      {q.help && <p className="qhelp" id={helpId}>{q.help}</p>}
      {q.type === 'dropdown' ? (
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
      {options && !many && value && (
        <button type="button" className="link clear-answer" onClick={() => onChange('')}>
          Hapus pilihan
        </button>
      )}
    </fieldset>
  )
}
