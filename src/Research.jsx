import { TeamFields, TeamBadge, Invitations } from './Teams'
import { Cover, Pager, ShowcaseBar } from './Showcase'
import { parentTopic } from '../shared/topics'
import { Topic, TopicSelect } from './Topic'
import { Poster, PosterPicker, posterUrl } from './Poster'
import { accepts, audienceLabel } from '../shared/audience'
import { ShareLink } from './SharedStudy'
import { Answer, GoogleImport, QuestionEditor, blank } from './Questions'
import { freshSections } from './Advanced'
import { categories, questionSpec, formSpec, visibleQuestions, changeAnswer, resultColumns, isOther } from '../shared/questions'
import React, { useRef, useState } from 'react'
import {
  Search, X, Ellipsis,
  ArrowLeft,
  ArrowRight,
  ChartNoAxesColumn,
  ClipboardList,
  Download,
  MonitorSmartphone,
  Pencil,
  Archive,
  Play,
  Plus,
  Send,
  Trash2,
} from 'lucide-react'
import { useSite, Label, Time, Progress, Modal, Hint, Select, types, date } from './ui'

function studyStatus(s) {
  return s.paused ? 'Arsip' : s.open ? 'Aktif' : s.held ? 'Kuota terisi' : 'Selesai'
}

const defaults = { ownership: 'Semua riset', query: '', status: 'Semua', type: '', sort: 'new' }

export function Mine() {
  const { myStudies, open, studies, me } = useSite()
  const invites = studies.filter(s => s.invited)
  const [filters, setFilters] = useState(defaults)
  const [compact, setCompact] = useState(false)
  const [requested, setPage] = useState(1)
  const heading = useRef(null)
  function patch(values) {
    setFilters(previous => ({ ...previous, ...values }))
    setPage(1)
  }
  function changePage(number) {
    setPage(number)
    heading.current.focus({ preventScroll: true })
    heading.current.scrollIntoView({ block: 'start' })
  }
  const query = filters.query.trim().toLowerCase()
  const matches = myStudies.filter(s =>
    (filters.ownership === 'Semua riset' || (s.team_name ? 'Kelompok' : 'Individu') === filters.ownership) &&
    (!filters.type || filters.type === s.type) &&
    (!query || [s.title, s.team_name, ...s.topics, ...s.topics.map(parentTopic)].join(' ').toLowerCase().includes(query)))
  const counts = { Semua: matches.length, Aktif: 0, 'Kuota terisi': 0, Selesai: 0, Arsip: 0 }
  for (const s of matches) counts[studyStatus(s)]++
  const sorted = matches.filter(s => filters.status === 'Semua' || studyStatus(s) === filters.status)
  sorted.sort((a, b) => {
    if (filters.sort === 'responses') return b.count - a.count
    if (filters.sort === 'progress') return a.count / a.target - b.count / b.target
    if (filters.sort === 'exchanges') return b.held - a.held
    return b.created - a.created
  })
  const pageSize = 9
  const pages = Math.ceil(sorted.length / pageSize)
  const page = Math.min(requested, pages || 1)
  const offset = (page - 1) * pageSize
  const visible = sorted.slice(offset, offset + pageSize)
  function toggle(s) {
    const n = s.pendingCount
    open('confirm', {
      title: s.paused ? 'Aktifkan kembali riset?' : 'Arsipkan riset?',
      danger: !s.paused,
      action: 'pause',
      data: { id: s.id, paused: !s.paused },
      confirm: s.paused ? 'Aktifkan' : 'Arsipkan',
      text: s.paused
        ? 'Riset akan tersedia lagi selama kuota masih ada.'
        : 'Riset pindah ke Arsip. Hasil tetap tersimpan dan tautan berhenti menerima respons baru. ' +
          (n ? n + ' ajakan yang belum diterima akan dibatalkan. ' : '') +
          'Pertukaran yang sudah aktif tetap bisa diselesaikan.',
      msg: s.paused ? 'Riset diaktifkan' : 'Riset dipindahkan ke Arsip',
    })
  }
  return (
    <section className="page mine">
      <div className="sectiontop">
        <h2 ref={heading} tabIndex={-1}>Riset Saya</h2>
        <button className="primary" onClick={() => { patch(defaults); open('create') }}>
          <Plus size={19} /> Buat Riset
        </button>
      </div>
      <div className="pills team-tabs" role="group" aria-label="Kepemilikan riset">
        {['Semua riset','Individu','Kelompok','Undangan'].map(k =>
          <button key={k} aria-pressed={filters.ownership === k} onClick={() => patch({ ...defaults, ownership: k })}>
            {k}{k === 'Undangan' && ' (' + invites.length + ')'}
          </button>)}
      </div>
      {filters.ownership === 'Undangan' ? <Invitations list={invites} onJoin={() => patch({ ...defaults, ownership: 'Kelompok' })} /> : !myStudies.length ? (
        <div className="empty">
          <h3>Belum ada riset</h3>
          <p>Pilih Buat Riset untuk membuat kuesioner atau uji aplikasi pertamamu.</p>
        </div>
      ) : <>
        <div className="mine-tools">
          <div className="search">
            <Search size={19} />
            <input aria-label="Cari riset saya" placeholder="Cari judul atau kategori..."
              value={filters.query} onChange={e => patch({ query: e.target.value })} />
            {filters.query && <button aria-label="Hapus pencarian" onClick={() => patch({ query: '' })}><X size={17} /></button>}
          </div>
          <Select aria-label="Jenis riset" value={filters.type} onChange={e => patch({ type: e.target.value })}>
            <option value="">Semua jenis</option>
            <option value="survey">Kuesioner</option>
            <option value="app">Uji Aplikasi</option>
          </Select>
          <Select aria-label="Urutkan riset" value={filters.sort} onChange={e => patch({ sort: e.target.value })}>
            <option value="new">Terbaru</option>
            <option value="responses">Respons terbanyak</option>
            <option value="progress">Progres terendah</option>
            <option value="exchanges">Pertukaran aktif terbanyak</option>
          </Select>
        </div>
        <div className="pills mine-status" role="group" aria-label="Status riset">
          {Object.entries(counts).map(([status, count]) => (
            <button key={status} aria-pressed={filters.status === status} onClick={() => patch({ status })}>
              {status} <span>{count}</span>
            </button>
          ))}
        </div>
        <ShowcaseBar total={sorted.length} offset={offset} pageSize={pageSize}
          compact={compact} setCompact={setCompact} />
        {!visible.length && <div className="empty">
          <h3>Riset tidak ditemukan</h3>
          <button className="secondary" onClick={() => patch(defaults)}>Atur ulang filter</button>
        </div>}
        <div className={'grid mygrid showcase' + (compact ? ' mine-list' : '')}>
          {visible.map((s, index) => (
            <article key={s.id} className="card">
              {!compact && (s.poster ? <Poster study={s} compact /> :
                <Cover study={s} variant={visible.slice(0, index).filter(item => item.topics[0] === s.topics[0]).length % 3} />)}
              <div className="mine-info">
                <div className="cardtop">
                  <Label s={s} />
                  <Time s={s} />
                  <span className={'status ' + (s.paused ? 'cancelled' : s.open ? 'done' : s.held ? 'pending' : 'active')}>
                    {s.paused ? 'Diarsipkan' : studyStatus(s)}
                  </span>
                </div>
                <div className="study-tags" title={s.topics.join(', ')}>
                  <Topic value={s.topics.slice(0, 2)} />
                  {s.topics.length > 2 && <small>+{s.topics.length - 2}</small>}
                </div>
                <h3>{s.title}</h3>
                {s.team_name && <TeamBadge s={s} />}
                {s.priority && <span className="priority-tag">Prioritas hingga {date(s.priority_until)}</span>}
                {s.priority_left > 0 && <small>Prioritas dilanjutkan saat riset diaktifkan.</small>}
              </div>
              <div className="mine-stats">
                <Progress s={s} />
                <small>{s.held} pertukaran aktif · {s.questions.length} pertanyaan</small>
              </div>
              <div className="mine-actions">
                <button className="soft" onClick={() => open('results', { id: s.id })}>
                  <ChartNoAxesColumn size={17} /> Lihat Hasil
                </button>
                <button className="secondary" title="Edit Riset" aria-label={'Edit Riset ' + s.title}
                  onClick={() => open('create', { id: s.id })}><Pencil size={16} /> Edit</button>
                {import.meta.env.MODE !== 'portfolio' && !s.paused && <ShareLink study={s} />}
                {s.owner === me.id && <StudyMenu s={s} toggle={toggle} />}
              </div>
            </article>
          ))}
        </div>
        <Pager page={page} pages={pages} onPage={changePage} />
      </>}
    </section>
  )
}

function StudyMenu({ s, toggle }) {
  const { open } = useSite()
  const [expanded, setExpanded] = useState(false)
  const trigger = useRef(null)
  return (
    <div className="study-menu" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(false)
    }} onKeyDown={e => {
      if (e.key === 'Escape') {
        setExpanded(false)
        trigger.current.focus()
      }
    }}>
      <button ref={trigger} aria-label={'Kelola ' + s.title} title="Kelola riset" aria-expanded={expanded}
        className="secondary" onClick={e => { e.currentTarget.focus(); setExpanded(!expanded) }}>
        <Ellipsis size={20} />
      </button>
      {expanded && <div onMouseDown={e => e.preventDefault()}>
        <button onClick={() => { setExpanded(false); open('team', { id: s.id }) }}>
          {s.team_name ? 'Kelola Tim' : 'Bentuk Tim'}
        </button>
        <button onClick={() => { setExpanded(false); toggle(s) }}>
          {s.paused ? <Play size={16} /> : <Archive size={16} />}
          {s.paused ? 'Aktifkan' : 'Arsipkan'}
        </button>
        <button className="dangerlink" onClick={() => {
          setExpanded(false)
          open('deleteStudy', { id: s.id, snapshot: s.deleteState })
        }}><Trash2 size={16} /> Hapus riset</button>
      </div>}
    </div>
  )
}

export function DeleteStudy({ dialog: { id, snapshot } }) {
  const { study, close, act, busy, go, open } = useSite()
  const s = study(id)
  const pending = s.pendingCount
  if (s.held) return (
    <Modal title="Riset belum bisa dihapus">
      <p>“{s.title}” masih memiliki {s.held} pertukaran aktif. Selesaikan pertukaran, sepakati pembatalan, atau tunggu sampai tenggat berakhir.</p>
      {!s.paused && <p>Untuk menghentikan respons baru tanpa kehilangan hasil, buka menu ⋯ lalu pilih Arsipkan.</p>}
      <div className="actions">
        <button className="secondary" autoFocus onClick={close}>Kembali</button>
        {s.team_name && <button className="secondary" onClick={() => open('team', { id })}>Kelola Tim</button>}
        <button className="primary" onClick={() => go('tukar')}>Lihat Pertukaran</button>
      </div>
    </Modal>
  )
  const changed = snapshot !== s.deleteState
  return (
    <Modal title="Hapus riset?" onClose={() => { if (!busy) close() }}>
      <div className="delete-study">
        <strong>“{s.title}”</strong>
        <p>Formulir, semua versinya, dan {s.count} respons akan dihapus permanen.
          Tautan yang sudah dibagikan tidak bisa digunakan lagi.</p>
        {pending > 0 && <p>{pending} ajakan tertunda akan dibatalkan. Pasangan akan diberi tahu.</p>}
        {s.count > 0 && <>
          <p>Jawaban tidak bisa dipulihkan. Unduh salinan sebelum menghapus.</p>
          {[s, ...s.archive].map(form => {
            const results = s.results.filter(r => r.version === form.version)
            return results.length > 0 && (
              <button key={form.version} className="secondary"
                onClick={() => downloadCSV({ ...s, ...form, results })}>
                <Download size={16} /> Unduh CSV versi {form.version} ({results.length} respons)
              </button>
            )
          })}
        </>}
        {changed && <p role="alert">Data riset berubah. Tutup dialog dan periksa kembali.</p>}
      </div>
      <div className="actions">
        <button className="secondary" autoFocus disabled={busy} onClick={close}>Batal</button>
        <button className="danger" disabled={busy || changed}
          onClick={() => act('delete', { id, confirmed: true, deleteState: snapshot },
            { msg: 'Riset berhasil dihapus' })}>
          {busy ? 'Menghapus…' : 'Ya, hapus riset'}
        </button>
      </div>
    </Modal>
  )
}

const defaultTest = [
  {
    ...blank,
    type: 'choice',
    text: 'Apakah kamu berhasil menyelesaikan tugas?',
    options: ['Ya', 'Sebagian', 'Belum berhasil'],
  },
  { ...blank, type: 'scale', text: 'Aplikasi ini mudah digunakan.' },
  { ...blank, type: 'text', text: 'Apa yang perlu diperbaiki dari aplikasi ini?' },
]
function ProgramChoices({ options, value, onChange, recipient }) {
  // null is an unfinished choice. Only [] explicitly opens the study to everyone.
  const all = value?.length === 0
  const chosen = value ?? []
  const toggle = program => {
    const selected = chosen.includes(program)
      ? chosen.filter(p => p !== program)
      : [...chosen, program]
    onChange(selected.length ? selected : null)
  }
  return (
    <fieldset className="audience-picker">
      <legend>Program studi responden</legend>
      <div className="audience-top">
        <label>
          <input type="checkbox" checked={all} onChange={() => onChange(all ? null : [])} />
          Semua program studi
        </label>
        <small aria-live="polite">{all ? 'Semua' : chosen.length + ' dipilih'}</small>
      </div>
      <p>Centang satu atau beberapa prodi di bawah untuk membatasi responden.</p>
      <div className="audience-list">
        {options.map(program => (
          <label key={program}>
            <input type="checkbox" checked={chosen.includes(program)} onChange={() => toggle(program)} />
            {program}
          </label>
        ))}
      </div>
      {value === null && <p role="alert">Pilih minimal satu prodi atau centang Semua program studi.</p>}
      {recipient && <p>Untuk bertukar dengan {recipient.name}, sertakan {recipient.program} atau pilih semua prodi.</p>}
    </fieldset>
  )
}

export function Builder({ dialog: { back, id, peerId } }) {
  const { open, close, act, programs, users, me, say, busy, user, study, evaluation } = useSite()
  const [original] = useState(() => id ? study(id) : null)
  const requiredPrograms = original?.requiredPrograms || []
  const recipient = back ? user(peerId || study(back).owner) : null
  const [step, next] = useState(1),
    [confirm, ask] = useState(false)
  const [data, set] = useState(() => original ? {
    topics: original.topics, type: original.type, title: original.title, desc: original.desc,
    url: original.url ?? '', task: original.task ?? '', minutes: original.minutes,
    target: original.target, audience: original.audience,
  } : {
    type: 'survey',
    topics: [],
    title: '',
    desc: '',
    url: '',
    task: '',
    target: 5,
    minutes: 5,
    audience: [],
  })
  const [loadingPoster, setLoadingPoster] = useState(false)
  const poster = data.posterUpload === undefined ? posterUrl(original?.poster) : data.posterUpload
  const [items, edit] = useState(() => ({
    survey: [blank], app: defaultTest,
    ...(original && { [original.type]: original.questions.map(questionSpec) }),
  }))
  const questions = items[data.type]
  const existing = questions.length === 1 && questions[0] === blank ? [] : questions
  const update = (patch) => set((d) => ({ ...d, ...patch }))
  const replace = (qs) => edit({ ...items, [data.type]: qs })
  const [preview, setPreview] = useState([])
  const visible = visibleQuestions(questions, preview)
  const bind = (k) => ({ value: data[k], onChange: (e) => update({ [k]: e.target.value }) })
  const min = original ? Math.max(1, study(id).count + study(id).held) : 1
  const max = Math.max(users.length - 1, original?.target || 0)
  const eligible = users.filter(
    u => data.audience !== null && !(original?.members || [me.id]).includes(u.id) && accepts(data.audience, u.program),
  ).length
  function quit() {
    if (data.team || poster || data.topics.length || data.title || data.desc || data.task || data.url) ask(true)
    else exit()
  }
  function exit() {
    if (back) open('study', { id: back, peerId })
    else close()
  }
  function showStep(n) {
    next(n)
    document.querySelector('.dialog-inner')?.scrollTo(0, 0)
  }
  function submit(e) {
    e.preventDefault()
    if (loadingPoster) return
    if (step === 1) {
      if (data.team && !data.team.name.trim()) return say('Isi nama tim.', true)
      if (!data.topics.length) {
        e.currentTarget.querySelector('.topic-picker input')?.focus()
        return say('Pilih minimal satu kategori riset.', true)
      }
      if (data.audience === null) return say('Pilih program studi responden.', true)
      if (requiredPrograms.some(p => !accepts(data.audience, p)))
        return say('Sertakan semua prodi pasangan aktif sebelum melanjutkan.', true)
      if (recipient && !accepts(data.audience, recipient.program))
        return say('Sertakan ' + recipient.program + ' untuk bertukar dengan ' + recipient.name + '.', true)
      if (data.title.trim().length < 5 || data.desc.trim().length < 10)
        return say('Lengkapi judul dan deskripsi.', true)
      if (data.type === 'app' && data.url !== original?.url && (!/^https?:\/\//i.test(data.url) || data.task.trim().length < 5))
        return say('Cek petunjuk tugas dan tautan http atau https.', true)
      showStep(2)
    } else if (step === 2) {
      try {
        replace(formSpec(questions))
      } catch (err) {
        return say(err.message, true)
      }
      setPreview([])
      showStep(3)
    } else {
      act(
        original ? 'edit' : 'create',
        { ...data, id, revision: original?.revision, minutes: +data.minutes, target: +data.target, questions },
        {
          goto: back ? null : 'riset',
          msg: original ? 'Perubahan riset disimpan' : 'Riset berhasil diterbitkan',
          after: (d) => {
            if (back) open('study', { id: back, peerId, selected: d.studies[0].id })
          },
        },
      )
    }
  }
  if (confirm)
    return (
      <Modal title={original ? 'Buang perubahan?' : 'Batalkan pembuatan riset?'} onClose={() => ask(false)}>
        <p>{original ? 'Riset sebelumnya tetap tersimpan.' : 'Riset yang belum diterbitkan akan hilang.'}</p>
        <div className="actions">
          <button className="secondary" onClick={() => ask(false)}>
            Lanjutkan
          </button>
          <button className="danger" onClick={exit}>
            {original ? 'Buang perubahan' : 'Batalkan Riset'}
          </button>
        </div>
      </Modal>
    )
  return (
    <Modal wide title={original ? 'Edit Riset' : 'Buat Riset'} onClose={quit}>
      <div className="stepbar">
        {['Detail', 'Pertanyaan', 'Tinjau'].map((t, i) => (
          <div key={t} className={step >= i + 1 ? 'current' : ''}>
            {i + 1}. {t}
          </div>
        ))}
      </div>
      <form
        onSubmit={submit}
        key={step}
        noValidate={step === 3}
        onKeyDown={(e) => {
          if (step === 3 && e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault()
        }}
      >
        {step === 1 && (
          <div className="fields">
            {!original && <div className="team-kind">
              <strong>Kepemilikan riset</strong>
              <div className="pills" role="group" aria-label="Kepemilikan riset">
                <button type="button" aria-pressed={!data.team} onClick={() => update({ team: null })}>Individu</button>
                <button type="button" aria-pressed={!!data.team} onClick={() => update({ team: data.team || { name: '', identifier: '' } })}>Kelompok</button>
              </div>
              {data.team && <TeamFields team={data.team} set={team => update({ team })} />}
            </div>}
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
            {data.type === 'survey' && (
              <GoogleImport
                count={existing.length}
                apply={({ title, desc, questions }, merge) => {
                  update({
                    title: merge && data.title.trim() ? data.title : title,
                    desc: merge && data.desc.trim() ? data.desc : desc,
                  })
                  replace(merge ? [...existing, ...freshSections(questions)] : questions)
                  evaluation?.onAction('import', { questions, edit: !!original })
                  say('Formulir diimpor. Periksa detail dan pertanyaan.')
                }}
              />
            )}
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
            <TopicSelect required value={data.topics} onChange={topics => update({ topics })} />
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
            {import.meta.env.MODE === 'portfolio' ? (
              <small>Unggahan poster dan tautan berbagi tersedia di aplikasi lengkap.</small>
            ) : <PosterPicker src={poster} loading={loadingPoster} setLoading={setLoadingPoster}
              onChange={posterUpload => update({ posterUpload })} />}
            {data.type === 'app' && (
              <>
                <label>
                  Tautan aplikasi atau prototipe
                  <input
                    required
                    type={original?.url?.startsWith('/') && data.url === original.url ? 'text' : 'url'}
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
            <ProgramChoices options={programs} value={data.audience}
              onChange={audience => update({ audience })} recipient={recipient} />
            {requiredPrograms.length > 0 && <Hint>
              Pertukaran aktif memerlukan prodi {requiredPrograms.join(', ')}. Tetap sertakan prodi ini.
            </Hint>}
            <div className="columns">
              <label>
                Durasi (menit)
                <input type="number" required min={1} max={60} {...bind('minutes')} />
              </label>
              <label>
                Target responden
                <input type="number" required min={min} max={max} {...bind('target')} />
              </label>
            </div>
            <small>
              {eligible} akun lain sesuai target prodi. Kamu juga bisa membagikan tautan
              kepada responden tanpa akun. Target {min}–{max} responden.
            </small>
          </div>
        )}
        {step === 2 && <QuestionEditor questions={questions} replace={replace} />}
        {step === 3 && (
          <div className="review">
            <div className="cardtop">
              <Label s={data} />
              <Time s={data} />
            </div>
            <Poster study={data} src={poster} />
            <Topic value={data.topics} />
            <h2 className="detailtitle">{data.title}</h2>
            {data.team && <strong className="team-caption">Tim {data.team.name}</strong>}
            <p>{data.desc}</p>
            {data.type === 'app' && (
              <p className="description">
                {data.task}
                <br />
                {data.url}
              </p>
            )}
            <p className="description">
              {data.target} responden · {audienceLabel(data.audience)}
            </p>
            <Hint>
              Pratinjau interaktif. Coba isi formulir ini. Jawaban uji hanya tampil di sini.
            </Hint>
            {questions.map((q, i) => visible.has(i) && (
              <Answer
                key={i}
                q={q}
                i={i}
                preview
                value={preview[i] ?? ''}
                onChange={(v) => setPreview(changeAnswer(questions, preview, i, v))}
              />
            ))}
            <Hint>
              {original
                ? 'Tautan tetap sama. Jika pertanyaan atau tugas berubah, hasil dipisahkan per versi. Ajakan tertunda yang tidak lagi sesuai akan dibatalkan.'
                : 'Setelah terbit, kamu bisa mengedit atau mengarsipkan riset dari Riset Saya.'}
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
          <button className="primary" type="submit" disabled={busy || loadingPoster}>
            {step === 3 ? (
              <>
                <Send size={16} />
                {original ? 'Simpan Perubahan' : 'Terbitkan Riset'}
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

const modeLabel = (r) => (r.mode === 'volunteer' ? 'Sukarela' : 'Tukar')
function flattenResults(s) {
  const columns = resultColumns(s.questions)
  return { ...s, questions: columns, results: s.results.map(r => ({
    ...r, values: columns.map(col => col.read(r.values)),
  })) }
}
export function downloadCSV(study) {
  const s = flattenResults(study)
  const rows = [
    ['Waktu selesai (UTC)', 'Cara pengisian', ...s.questions.map((q) => q.text)],
    ...s.results.map((r) => [
      new Date(r.date).toISOString(),
      modeLabel(r),
      ...r.values.map((v) => (Array.isArray(v) ? JSON.stringify(v) : v)),
    ]),
  ]
  const quote = (v) => '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"'
  const csv = rows.map((r) => r.map(quote).join(',')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  a.download = 'SalingIsi-riset-' + s.id + '-v' + s.version + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
export function Results({ dialog: { id } }) {
  const { study } = useSite()
  const current = study(id)
  const [version, pick] = useState(null)
  const forms = [current, ...current.archive.filter(f => current.results.some(r => r.version === f.version))]
  const form = forms.find(f => f.version === version) || current
  const results = current.results.filter(r => r.version === form.version)
  const raw = { ...current, questions: form.questions, version: form.version, results, count: results.length }
  const s = flattenResults(raw)
  const [mode, select] = useState('summary')
  return (
    <Modal wide title="Hasil riset">
      <h2 className="detailtitle">{s.title}</h2>
      {forms.length > 1 && (
        <div className="fields space">
          <label>Versi formulir
            <Select value={form.version} onChange={e => pick(Number(e.target.value))}>
              {forms.map(f => (
                <option key={f.version} value={f.version}>
                  Versi {f.version}{f === current ? ' (terbaru)' : ''} · {current.results.filter(r => r.version === f.version).length} respons
                </option>
              ))}
            </Select>
          </label>
          <small>Ringkasan dan CSV mengikuti versi pilihan. Progres mencakup semua versi.</small>
        </div>
      )}
      <div className="between">
        <Progress s={current} />
        <button className="primary" disabled={!s.count} onClick={() => downloadCSV(raw)}>
          <Download size={17} />
          Unduh CSV
        </button>
      </div>
      <p className="description">
        {results.filter(r => r.mode === 'volunteer').length} respons sukarela · {results.filter(r => r.mode === 'exchange').length} hasil tukar · {s.held} pertukaran
        aktif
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
            const options = categories(q)
            const other = q.other ? values.flat().filter(isOther) : []
            return (
              <div className="result" key={i}>
                <b>
                  {i + 1}. {q.text}
                </b>
                <small className="response-count">
                  {values.filter((v) => v.length).length} jawaban{' '}
                  {q.type === 'multi' ? '· Bisa pilih lebih dari satu' : ''}
                </small>
                {!options
                  ? values.map((v, j) => <p key={j}>{v || 'Dilewati'}</p>)
                  : options.map((o) => {
                      const count = values.filter((v) =>
                        Array.isArray(v) ? v.includes(o) : v === o,
                      ).length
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
                {!!other.length && <details><summary>Lainnya · {other.length}</summary>
                  {other.map((v, j) => <p key={j}>{v}</p>)}
                </details>}
              </div>
            )
          })
        : s.results.map((r, i) => (
            <div className="result" key={i}>
              <b>
                Respons {i + 1} · {modeLabel(r)} · {date(r.date)}
              </b>
              {r.values.map((v, j) => (
                <p key={j}>
                  <strong>{s.questions[j].text}</strong>
                  <br />
                  {(Array.isArray(v) ? v.join(' • ') : v) || 'Dilewati'}
                </p>
              ))}
            </div>
          ))}
    </Modal>
  )
}
