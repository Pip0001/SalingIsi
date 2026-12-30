import React, { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChartNoAxesColumn,
  ClipboardList,
  Download,
  MonitorSmartphone,
  Pause,
  Play,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import { useSite, Label, Time, Progress, Modal, Hint, Select, types, date } from './ui'

export function Mine() {
  const { myStudies, open, exchanges } = useSite()
  function toggle(s) {
    const n = exchanges.filter((x) => x.own === s.id && x.status === 'pending').length
    open('confirm', {
      title: s.paused ? 'Aktifkan kembali riset?' : 'Jeda riset?',
      danger: !s.paused,
      action: 'pause',
      data: { id: s.id, paused: !s.paused },
      confirm: s.paused ? 'Aktifkan' : 'Jeda Riset',
      text: s.paused
        ? 'Riset akan tersedia lagi selama kuota masih ada.'
        : 'Riset akan disembunyikan dari Jelajahi. ' +
          (n ? n + ' ajakan yang belum diterima akan dibatalkan. ' : '') +
          'Pertukaran yang sudah aktif tetap bisa diselesaikan.',
      msg: s.paused ? 'Riset diaktifkan' : 'Riset dijeda',
    })
  }
  return (
    <section className="page">
      <div className="sectiontop">
        <h2>Riset Saya</h2>
        <button className="primary" onClick={() => open('create')}>
          <Plus size={19} />
          Buat Riset
        </button>
      </div>
      <div className="grid mygrid">
        {myStudies.map((s) => (
          <article key={s.id} className="card">
            <div className="cardtop">
              <Label s={s} />
              <Time s={s} />
            </div>
            <h3>{s.title}</h3>
            <div className="between">
              <Progress s={s} />
              <span className={'status ' + (s.paused ? 'cancelled' : 'done')}>
                {s.paused ? 'Dijeda' : s.open ? 'Aktif' : s.held ? 'Kuota terisi' : 'Selesai'}
              </span>
            </div>
            <small>
              {s.held} pertukaran aktif · {s.questions.length} pertanyaan
            </small>
            <div className="cardfoot">
              <button className="secondary" onClick={() => toggle(s)}>
                {s.paused ? <Play size={16} /> : <Pause size={16} />}
                {s.paused ? 'Aktifkan' : 'Jeda'}
              </button>
              <button className="soft" onClick={() => open('results', { id: s.id })}>
                <ChartNoAxesColumn size={17} />
                Lihat Hasil
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
const blank = { type: 'text', text: '', options: ['', ''] }
const defaultTest = [
  {
    ...blank,
    type: 'choice',
    text: 'Apakah kamu berhasil menyelesaikan tugas?',
    options: ['Ya', 'Sebagian', 'Belum berhasil'],
  },
  { ...blank, type: 'scale', text: 'Aplikasi ini mudah digunakan.' },
  { ...blank, text: 'Apa yang perlu diperbaiki dari aplikasi ini?' },
]
export function Builder({ dialog: { back } }) {
  const { open, close, act, programs, users, me, say, busy, user, study } = useSite()
  const recipient = back ? user(study(back).owner) : null
  const [step, next] = useState(1),
    [confirm, ask] = useState(false)
  const [data, set] = useState({
    type: 'survey',
    title: '',
    desc: '',
    url: '',
    task: '',
    target: 5,
    minutes: 5,
    audience: '',
  })
  const [items, edit] = useState({ survey: [blank], app: defaultTest })
  const questions = items[data.type]
  const update = (patch) => set((d) => ({ ...d, ...patch }))
  const replace = (qs) => edit({ ...items, [data.type]: qs })
  const change = (i, patch) => replace(questions.map((q, j) => (i === j ? { ...q, ...patch } : q)))
  const bind = (k) => ({ value: data[k], onChange: (e) => update({ [k]: e.target.value }) })
  const max = users.filter(
    (u) => u.id !== me.id && (!data.audience || u.program === data.audience),
  ).length
  function quit() {
    if (data.title || data.desc || data.task || data.url) ask(true)
    else exit()
  }
  function exit() {
    if (back) open('study', { id: back })
    else close()
  }
  function showStep(n) {
    next(n)
    document.querySelector('.dialog-inner')?.scrollTo(0, 0)
  }
  function submit(e) {
    e.preventDefault()
    if (step === 1) {
      if (data.title.trim().length < 5 || data.desc.trim().length < 10)
        return say('Lengkapi judul dan deskripsi.', true)
      if (data.type === 'app' && (!/^https?:\/\//i.test(data.url) || data.task.trim().length < 5))
        return say('Cek petunjuk tugas dan tautan http atau https.', true)
      showStep(2)
    } else if (step === 2) {
      if (
        questions.some(
          (q) =>
            q.text.trim().length < 3 || (q.type === 'choice' && q.options.some((o) => !o.trim())),
        )
      )
        return say('Lengkapi pertanyaan dan pilihan jawabannya.', true)
      if (
        questions.some(
          (q) =>
            q.type === 'choice' &&
            new Set(q.options.map((o) => o.trim().toLowerCase())).size !== q.options.length,
        )
      )
        return say('Pilihan jawaban tidak boleh sama.', true)
      showStep(3)
    } else {
      act(
        'create',
        { ...data, minutes: +data.minutes, target: +data.target, questions },
        {
          goto: back ? null : 'riset',
          msg: 'Riset berhasil diterbitkan',
          after: (d) => {
            if (back) open('study', { id: back, selected: d.studies[0].id })
          },
        },
      )
    }
  }
  if (confirm)
    return (
      <Modal title="Batalkan pembuatan riset?" onClose={() => ask(false)}>
        <p>Riset yang belum diterbitkan akan hilang.</p>
        <div className="actions">
          <button className="secondary" onClick={() => ask(false)}>
            Lanjutkan
          </button>
          <button className="danger" onClick={exit}>
            Batalkan Riset
          </button>
        </div>
      </Modal>
    )
  return (
    <Modal wide title="Buat Riset" onClose={quit}>
      <div className="stepbar">
        {['Detail', 'Pertanyaan', 'Tinjau'].map((t, i) => (
          <div key={t} className={step >= i + 1 ? 'current' : ''}>
            {i + 1}. {t}
          </div>
        ))}
      </div>
      <form onSubmit={submit} key={step}>
        {step === 1 && (
          <div className="fields">
            <div className="pills">
              {[
                ['survey', ClipboardList],
                ['app', MonitorSmartphone],
              ].map(([type, Icon]) => (
                <button
                  type="button"
                  key={type}
                  onClick={() => update({ type })}
                  aria-pressed={data.type === type}
                >
                  <Icon size={17} />
                  {types[type]}
                </button>
              ))}
            </div>
            <label>
              Judul riset
              <input
                autoFocus
                required
                maxLength={100}
                minLength={5}
                placeholder="Contoh: Kebiasaan Belajar Mahasiswa"
                {...bind('title')}
              />
            </label>
            <label>
              Deskripsi
              <textarea
                required
                minLength={10}
                maxLength={800}
                placeholder="Jelaskan tujuan dan kriteria responden"
                rows={3}
                {...bind('desc')}
              />
            </label>
            {data.type === 'app' && (
              <>
                <label>
                  Tautan aplikasi atau prototipe
                  <input
                    required
                    type="url"
                    maxLength={2048}
                    placeholder="https://..."
                    {...bind('url')}
                  />
                </label>
                <label>
                  Tugas untuk penguji
                  <textarea
                    required
                    minLength={5}
                    maxLength={600}
                    rows={3}
                    placeholder="Jelaskan langkah yang harus dicoba"
                    {...bind('task')}
                  />
                </label>
              </>
            )}
            <label>
              Program studi responden
              <Select
                value={data.audience}
                onChange={(e) => {
                  const audience = e.target.value
                  const count = users.filter(
                    (u) => u.id !== me.id && (!audience || u.program === audience),
                  ).length
                  update({ audience, target: Math.min(count, data.target) })
                }}
              >
                <option value="">Semua program studi</option>
                {programs
                  .filter((p) => !recipient || recipient.program === p)
                  .map((p) => (
                    <option key={p}>{p}</option>
                  ))}
              </Select>
            </label>
            {recipient && (
              <small>Prodi disesuaikan agar {recipient.name} bisa mengisi riset ini.</small>
            )}
            <div className="columns">
              <label>
                Durasi (menit)
                <input type="number" required min={1} max={60} {...bind('minutes')} />
              </label>
              <label>
                Target responden
                <input type="number" required min="1" max={max} {...bind('target')} />
              </label>
            </div>
            <small>
              Maksimal {max} mahasiswa demo sesuai program studi pilihanmu. Setiap responden perlu
              ditukar dengan satu jawabanmu.
            </small>
          </div>
        )}
        {step === 2 && (
          <>
            {questions.map((q, i) => (
              <div className="editor fields" key={i}>
                <div className="between">
                  <b>Pertanyaan {i + 1}</b>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      aria-label={'Hapus pertanyaan ' + (i + 1)}
                      className="iconbtn"
                      onClick={() => replace(questions.filter((_, j) => j !== i))}
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
                <input
                  required
                  aria-label={'Pertanyaan ' + (i + 1)}
                  placeholder="Tulis pertanyaanmu"
                  minLength={3}
                  maxLength={250}
                  value={q.text}
                  onChange={(e) => change(i, { text: e.target.value })}
                />
                <Select
                  aria-label={'Jenis jawaban ' + (i + 1)}
                  value={q.type}
                  onChange={(e) => change(i, { type: e.target.value })}
                >
                  <option value="text">Jawaban teks</option>
                  <option value="choice">Pilihan tunggal</option>
                  <option value="scale">Skala persetujuan 1–5</option>
                </Select>
                {q.type === 'choice' && (
                  <>
                    {q.options.map((o, j) => (
                      <div className="between" key={j}>
                        <input
                          placeholder={'Pilihan ' + (j + 1)}
                          aria-label={'Pilihan ' + (j + 1)}
                          required
                          maxLength={100}
                          value={o}
                          onChange={(e) =>
                            change(i, {
                              options: q.options.map((item, k) =>
                                k === j ? e.target.value : item,
                              ),
                            })
                          }
                        />
                        {q.options.length > 2 && (
                          <button
                            type="button"
                            className="iconbtn"
                            aria-label="Hapus pilihan"
                            onClick={() =>
                              change(i, { options: q.options.filter((_, k) => k !== j) })
                            }
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                    {q.options.length < 8 && (
                      <button
                        type="button"
                        className="link"
                        onClick={() => change(i, { options: [...q.options, ''] })}
                      >
                        <Plus size={15} />
                        Tambah pilihan
                      </button>
                    )}
                  </>
                )}
                {q.type === 'scale' && <small>1 sangat tidak setuju · 5 sangat setuju</small>}
              </div>
            ))}
            {questions.length < 20 && (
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
        )}
        {step === 3 && (
          <div className="review">
            <div className="cardtop">
              <Label s={data} />
              <Time s={data} />
            </div>
            <h2 className="detailtitle">{data.title}</h2>
            <p>{data.desc}</p>
            {data.type === 'app' && (
              <p className="description">
                {data.task}
                <br />
                {data.url}
              </p>
            )}
            <p className="description">
              {data.target} responden · {data.audience || 'Semua program studi'}
            </p>
            {questions.map((q, i) => (
              <div key={i}>
                <b>
                  {i + 1}. {q.text}
                </b>
                <p>
                  {q.type === 'text'
                    ? 'Jawaban teks'
                    : q.type === 'scale'
                      ? 'Skala persetujuan 1–5'
                      : q.options.join(' · ')}
                </p>
              </div>
            ))}
            <Hint>
              Setelah terbit, pertanyaan tetap sama untuk semua responden. Kamu dapat menjeda riset
              dari Riset Saya.
            </Hint>
          </div>
        )}
        <div className="actions">
          {step > 1 && (
            <button className="secondary" type="button" onClick={() => showStep(step - 1)}>
              <ArrowLeft size={17} />
              Kembali
            </button>
          )}
          <button className="primary" type="submit" disabled={busy}>
            {step === 3 ? (
              <>
                <Send size={16} />
                Terbitkan Riset
              </>
            ) : (
              <>
                Lanjut
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function downloadCSV(s) {
  const rows = [
    ['Waktu selesai (UTC)', ...s.questions.map((q) => q.text)],
    ...s.results.map((r) => [new Date(r.date).toISOString(), ...r.values]),
  ]
  const quote = (v) => '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"'
  const csv = rows.map((r) => r.map(quote).join(',')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  a.download = 'SalingIsi-riset-' + s.id + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
export function Results({ dialog: { id } }) {
  const { study } = useSite(),
    s = study(id)
  const [mode, select] = useState('summary')
  return (
    <Modal wide title="Hasil riset">
      <h2 className="detailtitle">{s.title}</h2>
      <div className="between">
        <Progress s={s} />
        <button className="primary" disabled={!s.count} onClick={() => downloadCSV(s)}>
          <Download size={17} />
          Unduh CSV
        </button>
      </div>
      <p className="description">
        {s.held} pertukaran aktif. Hanya jawaban dari pertukaran yang selesai yang ditampilkan.
      </p>
      <div className="pills">
        <button onClick={() => select('summary')} aria-pressed={mode === 'summary'}>
          Ringkasan
        </button>
        <button onClick={() => select('rows')} aria-pressed={mode === 'rows'}>
          Per respons
        </button>
      </div>
      {!s.count && (
        <Hint>
          Belum ada jawaban terbuka. Ajak mahasiswa lain bertukar untuk mengumpulkan data.
        </Hint>
      )}
      {mode === 'summary'
        ? s.questions.map((q, i) => {
            const values = s.results.map((r) => r.values[i])
            const options = q.type === 'choice' ? q.options : ['1', '2', '3', '4', '5']
            return (
              <div className="result" key={i}>
                <b>
                  {i + 1}. {q.text}
                </b>
                {q.type === 'text'
                  ? values.map((v, j) => <p key={j}>{v}</p>)
                  : options.map((o) => {
                      const count = values.filter((v) => v === o).length
                      return (
                        <div className="bar" key={o}>
                          <span>{o}</span>
                          <div>
                            <i style={{ width: (100 * count) / (s.count || 1) + '%' }} />
                          </div>
                          <b>{count}</b>
                        </div>
                      )
                    })}
              </div>
            )
          })
        : s.results.map((r, i) => (
            <div className="result" key={i}>
              <b>
                Respons {i + 1} · {date(r.date)}
              </b>
              {r.values.map((v, j) => (
                <p key={j}>
                  <strong>{s.questions[j].text}</strong>
                  <br />
                  {v}
                </p>
              ))}
            </div>
          ))}
    </Modal>
  )
}
