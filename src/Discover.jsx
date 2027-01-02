import { Cover, Pager, ShowcaseBar } from './Showcase'
import { matchesTopics, parentTopic } from '../shared/topics'
import { Topic, TopicSelect } from './Topic'
import { Poster } from './Poster'
import { accepts, audienceLabel } from '../shared/audience'
import React, { useState, useRef } from 'react'
import {
  ArrowRightLeft,
  Heart,
  Bookmark,
  ChevronDown,
  CircleHelp,
  GraduationCap,
  ArrowUpRight,
  ClipboardList,
  MonitorSmartphone,
  Plus,
  Search,
  SlidersHorizontal,
  ArrowDownWideNarrow,
  LayoutGrid,
  Send,
  UsersRound,
  X,
  CircleCheck,
} from 'lucide-react'
import {
  useSite,
  Person,
  Modal,
  Label,
  Time,
  Progress,
  Hint,
  Empty,
  Select,
  types,
} from './ui'

function Hero() {
  const { open, go, me, campus, myStudies, exchanges } = useSite()
  const active = exchanges.filter(x => x.status === 'active')
  const waiting = active.filter(x => !x.submitted).length
  const studies = myStudies.filter(s => !s.paused)
  const total = key => studies.reduce((sum, s) => sum + Number(s[key]), 0)
  const target = total('target')
  const responses = total('count')
  const percent = target ? Math.round(100 * responses / target) : 0

  return (
    <section className="dashboard" aria-label="Ringkasan akun">
      <div className="welcome">
        <div><GraduationCap size={17} />{campus}</div>
        <h1>Hai, {me.name.split(' ')[0]}!<br />Yuk, saling bantu!</h1>
        <button className="primary" onClick={() => open('create')}><Plus size={18} />Buat Riset</button>
        <img src={import.meta.env.BASE_URL + "sahabat.webp"} alt="" fetchPriority="high" />
        <button className="guide" title="Cara Kerja" aria-label="Cara Kerja" onClick={() => open('info')}>
          <CircleHelp size={19} />
        </button>
      </div>
      <button className="summary" onClick={() => go('tukar')}>
        <span>Pertukaran aktif <ArrowUpRight size={19} /></span>
        <b>{String(active.length).padStart(2, '0')}</b>
        <span className="columns" aria-hidden="true">
          {[24,42,32,58,39,66,48,78,65,95].map(h => <i key={h} style={{ height: h + '%' }} />)}
        </span>
        <small>{waiting ? waiting + ' menunggu isianmu' : 'Tidak ada isian tertunda'}</small>
      </button>
      <button className="summary lavender" onClick={() => go('riset')} title="Total respons seluruh riset di luar arsip">
        <span>Progres riset <ArrowUpRight size={19} /></span>
        <b className="gauge" style={{ '--value': percent + '%' }}>{target ? percent + '%' : '—'}</b>
        {target ? (
          <>
            <b className="gauge-total">{responses}/{target}</b>
            <small><span>{responses} dari {target} </span>respons terkumpul</small>
          </>
        ) : <small>Belum ada riset aktif</small>}
      </button>
    </section>
  )
}
function Save({ s }) {
  const { saved, act } = useSite()
  const marked = saved.includes(s.id)
  const label = marked ? 'Hapus dari tersimpan' : 'Simpan riset'
  return (
    <button
      aria-label={label}
      aria-pressed={marked}
      className={'save iconbtn' + (marked ? ' marked' : '')}
      data-tip={label}
      onClick={() =>
        act(
          'save',
          { id: s.id, saved: !marked },
          { msg: marked ? 'Riset dihapus dari tersimpan' : 'Riset disimpan', keep: true },
        )
      }
    >
      <Bookmark size={20} fill={marked ? 'currentColor' : 'none'} />
    </button>
  )
}
function ResearchCard({ s, compact, variant }) {
  const { open, me, exchanges } = useSite()
  const swap = exchanges.find(
    (x) => x.theirs === s.id && ['active', 'pending', 'done'].includes(x.status),
  )
  const available = s.open && accepts(s.audience, me.program)
  function view() {
    open('study', { id: s.id })
  }
  return (
    <article className="card">
      {!compact && s.poster && <Poster study={s} compact onView={view} />}
      <div className="cardtop">
        {!compact && !s.poster && <Cover study={s} variant={variant} mini />}
        <Label s={s} />
        <Time s={s} />
        <Save s={s} />
      </div>
      <div className="study-tags">
        <Topic value={s.topics.slice(0, 2)} />
        {s.topics.length > 2 && <small title={s.topics.slice(2).join(', ')}>+{s.topics.length - 2}</small>}
        {s.priority && <span className="priority-tag">Prioritas</span>}
      </div>
      <h3>
        <button className="cardtitle" title={s.title} onClick={view}>
          {s.title}
        </button>
      </h3>
      {s.team_name && <small className="team-caption">{s.team_name} · {s.members.length} anggota</small>}
      <Person id={s.owner} />
      <div className="cardfoot participation">
        <Progress s={s} />
        <div className="participation-actions">
          {s.volunteered ? (
            <span className="status done">
              <CircleCheck size={15} />
              Sudah diisi sukarela
            </span>
          ) : swap ? (
            <button className="soft" onClick={() => open('exchange', { id: swap.id })}>
              {swap.status === 'done'
                ? 'Selesai'
                : swap.status === 'active'
                  ? 'Sedang aktif'
                  : swap.incoming
                    ? 'Lihat Ajakan'
                    : 'Menunggu'}
            </button>
          ) : available ? (
            <>
              <button
                className="secondary"
                onClick={() => open('fill', { id: s.id, voluntary: true })}
              >
                <Heart size={16} />
                Isi Sukarela
              </button>
              <button className="soft" onClick={view}>
                <ArrowRightLeft size={17} />
                Ajak Tukar
              </button>
            </>
          ) : (
            <button className="secondary" onClick={view}>
              Lihat Detail
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
export const initial = { topics: [], query: '', type: '', max: '', program: '', sort: 'new' }
export function Discover({ savedOnly }) {
  const { open, go, studies, saved, me, user, filters, setFilters, exchanges } = useSite()
  const [local, setLocal] = useState(initial)
  const f = savedOnly ? local : filters,
    update = savedOnly ? setLocal : setFilters
  const [requested, setPage] = useState(1)
  const [compact, setCompact] = useState(false)
  const heading = useRef(null)
  const patch = v => {
    setPage(1)
    update(p => ({ ...p, ...v }))
  }
  function changePage(number) {
    setPage(number)
    heading.current.focus({ preventScroll: true })
    heading.current.scrollIntoView({ block: 'start' })
  }
  const pageSize = 9
  const savedIds = new Set(saved)
  const occupied = new Set(exchanges.filter(x => ['active', 'done'].includes(x.status)).map(x => x.theirs))
  const filtered = studies.filter((s) => {
    if (s.members.includes(me.id)) return false
    if (savedOnly) return savedIds.has(s.id)
    return (
      !s.volunteered &&
      s.open &&
      accepts(s.audience, me.program) &&
      !occupied.has(s.id)
    )
  })
  const list = filtered
    .filter((s) => {
      const owner = user(s.owner)
      return (
        matchesTopics(s.topics, f.topics) &&
        (!f.type || s.type === f.type) &&
        (!f.program || s.members.some(id => user(id).program === f.program)) &&
        (!f.max || s.minutes <= Number(f.max)) &&
        [s.title, s.team_name, ...s.members.map(id => user(id).name), ...s.topics, ...s.topics.map(parentTopic), owner.name, owner.program]
          .join(' ')
          .toLowerCase()
          .includes(f.query.trim().toLowerCase())
      )
    })
    .sort((a, b) => {
      if (!savedOnly && a.priority !== b.priority) return a.priority ? -1 : 1
      return f.sort === 'new'
        ? b.created - a.created
        : f.sort === 'short'
          ? a.minutes - b.minutes
          : a.count / a.target - b.count / b.target
    })
  const pages = Math.ceil(list.length / pageSize)
  const page = Math.min(requested, pages || 1)
  const offset = (page - 1) * pageSize
  const visible = list.slice(offset, offset + pageSize)
  const n = f.topics.length + Number(!!f.max) + Number(!!f.program)
  return (
    <>
      {!savedOnly && <Hero />}
      <section className={'explore' + (savedOnly ? ' page' : '')}>
        <div className="sectiontop">
          <h2 ref={heading} tabIndex={-1}>{savedOnly ? 'Tersimpan' : 'Jelajahi Riset'}</h2>
          <div className="tools">
            <div className="search">
              <Search size={19} />
              <input
                aria-label="Cari riset"
                placeholder="Cari riset atau nama mahasiswa..."
                value={f.query}
                onChange={(e) => patch({ query: e.target.value })}
              />
              {f.query && (
                <button aria-label="Hapus pencarian" onClick={() => patch({ query: '' })}>
                  <X size={17} />
                </button>
              )}
            </div>
            <button
              className={'secondary filterbtn' + (n ? ' active' : '')}
              onClick={() => open('filter', { f, patch })}
            >
              <SlidersHorizontal size={17} />
              Filter{n > 0 ? ' (' + n + ')' : ''}
            </button>
          </div>
        </div>
        <div className="filterline">
          <div className="pills">
            {[
              ['', LayoutGrid, 'Semua'],
              ['survey', ClipboardList, 'Kuesioner'],
              ['app', MonitorSmartphone, 'Uji Aplikasi'],
            ].map(([key, Icon, text]) => (
              <button key={key} aria-pressed={key === f.type} onClick={() => patch({ type: key })}>
                <Icon size={16} />
                {text}
              </button>
            ))}
          </div>
          <div className="sort">
            <ArrowDownWideNarrow size={17} />
            <span>
              {{ new: 'Terbaru', short: 'Durasi tersingkat', few: 'Progres terendah' }[f.sort]}
            </span>
            <ChevronDown size={16} />
            <select
              value={f.sort}
              aria-label="Urutkan riset"
              onChange={(e) => patch({ sort: e.target.value })}
            >
              <option value="new">Terbaru</option>
              <option value="short">Durasi tersingkat</option>
              <option value="few">Progres terendah</option>
            </select>
          </div>
        </div>
        {n > 0 && (
          <div className="applied">
            {f.topics.map(topic => (
              <button key={topic} aria-label={'Hapus filter ' + topic}
                onClick={() => patch({ topics: f.topics.filter(item => item !== topic) })}>
                {topic} <X size={15} />
              </button>
            ))}
            {f.program && (
              <button onClick={() => patch({ program: '' })}>
                {f.program}
                <X size={15} />
              </button>
            )}
            {f.max && (
              <button onClick={() => patch({ max: '' })}>
                ≤ {f.max} menit
                <X size={15} />
              </button>
            )}
          </div>
        )}
        <ShowcaseBar total={list.length} offset={offset} pageSize={pageSize}
          compact={compact} setCompact={setCompact} />
        <div className={'grid showcase' + (compact ? ' compact' : '')}>
          {visible.map((s, index) => (
            <ResearchCard s={s} compact={compact} key={s.id}
              variant={visible.slice(0, index).filter(item => item.topics[0] === s.topics[0]).length % 3} />
          ))}
        </div>
        <Pager page={page} pages={pages} onPage={changePage} />
        {!list.length &&
          (savedOnly && !filtered.length ? (
            <Empty
              icon={Bookmark}
              title="Belum ada riset tersimpan"
              body="Tekan ikon penanda di kartu riset untuk menyimpannya di sini."
            >
              <button className="primary" onClick={() => go('jelajahi')}>
                Jelajahi Riset
              </button>
            </Empty>
          ) : (
            <Empty
              icon={Search}
              title="Riset tidak ditemukan"
              body="Coba kata kunci lain atau ubah filter riset."
            >
              <button className="secondary" onClick={() => patch(initial)}>
                Atur ulang pencarian
              </button>
            </Empty>
          ))}
      </section>
    </>
  )
}
export function Filter({ dialog: { f, patch } }) {
  const { programs, close } = useSite()
  const [topics, setTopics] = useState(f.topics)
  const [program, p] = useState(f.program),
    [max, m] = useState(f.max)
  return (
    <Modal title="Filter riset">
      <div className="fields">
        <TopicSelect value={topics} onChange={setTopics} />
        <label>
          Program studi peneliti
          <Select value={program} onChange={(e) => p(e.target.value)}>
            <option value="">Semua program studi</option>
            {programs.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </Select>
        </label>
        <label>
          Durasi maksimal
          <Select value={max} onChange={(e) => m(e.target.value)}>
            <option value="">Semua durasi</option>
            {[3, 5, 10, 15, 30].map((n) => (
              <option key={n} value={n}>
                {n} menit
              </option>
            ))}
          </Select>
        </label>
      </div>
      <div className="actions">
        <button
          className="secondary"
          onClick={() => {
            patch({ topics: [], program: '', max: '' })
            close()
          }}
        >
          Atur ulang
        </button>
        <button
          className="primary"
          onClick={() => {
            patch({ topics, program, max })
            close()
          }}
        >
          Terapkan Filter
        </button>
      </div>
    </Modal>
  )
}
function offerIssue(own, peer, exchanges) {
  if (own.paused) return 'Riset ini diarsipkan. Aktifkan kembali di Riset Saya.'
  if (own.count >= own.target) return 'Target responden riset ini sudah tercapai.'
  if (!own.open) return 'Semua slot tersisa sedang dipakai untuk pertukaran aktif.'
  if (!accepts(own.audience, peer.program)) {
    return `Risetmu memerlukan responden dari ${audienceLabel(own.audience)}. ${peer.name} berasal dari ${peer.program}.`
  }
  const previous = exchanges.find(
    (x) =>
      x.peer === peer.id && x.own === own.id && ['pending', 'active', 'done'].includes(x.status),
  )
  if (previous?.status === 'done') return `${peer.name} sudah mengisi riset ini.`
  if (previous)
    return 'Ada ajakan atau pertukaran aktif untuk riset ini dengan mahasiswa yang sama.'
  return ''
}

export function StudyDetail({ dialog: { id, selected, peerId } }) {
  const { study, user, me, exchanges, myStudies, open, act, busy, setFilters, go, teammates } = useSite()
  const s = study(id)
  const [selectedPeer, choose] = useState(peerId || s.owner)
  const peer = user(s.members.includes(selectedPeer) ? selectedPeer : s.owner)
  const x = exchanges.find(
    (x) => x.theirs === id && ['pending', 'active', 'done'].includes(x.status),
  )
  const [own, setOwn] = useState(selected ?? myStudies.find(s => s.open)?.id ?? myStudies[0]?.id)
  const o = myStudies.find((c) => c.id === own)
  const issue = teammates.includes(peer.id) ? 'Pilih mahasiswa di luar timmu untuk bertukar.' : o && offerIssue(o, peer, exchanges)
  const start = () =>
    act('offer', { id, own: o.id, peer: peer.id }, { after: () => open('offerSent', { peer: peer.id }) })
  return (
    <Modal title="Detail riset">
      <Poster study={s} />
      <div className="cardtop">
        <Label s={s} />
        <Time s={s} />
        <Save s={s} />
      </div>
      <Topic value={s.topics} />
      <h2 className="detailtitle">{s.title}</h2>
      {s.team_name && <strong className="team-caption">{s.team_name} · {s.members.length} anggota</strong>}
      <Person id={s.owner} detail />
      <p className="description">{s.desc}</p>
      {s.task && (
        <p className="description">
          <b>Tugas uji</b>
          <br />
          {s.task}
        </p>
      )}
      <div className="metadata">
        <span>
          <UsersRound size={16} />
          {audienceLabel(s.audience)}
        </span>
        <span>
          <ClipboardList size={16} />
          {s.questions.length} pertanyaan
        </span>
      </div>
      <hr />
      {s.volunteered ? (
        <Hint>Kamu sudah mengisi riset ini secara sukarela.</Hint>
      ) : x ? (
        <button className="primary block" onClick={() => open('exchange', { id: x.id })}>
          Lihat Pertukaran
        </button>
      ) : !s.open || !accepts(s.audience, me.program) ? (
        <Hint>
          {!s.open
            ? 'Riset ini ditutup atau kuotanya penuh.'
            : 'Program studimu belum sesuai dengan syarat responden.'}
        </Hint>
      ) : (
        <>
          <button className="secondary block" onClick={() => open('fill', { id, voluntary: true })}>
            <Heart size={17} />
            Isi Sukarela
          </button>
          <p className="vol-note">
            Jawaban langsung diterima peneliti. Kamu tidak perlu punya riset.
          </p>
          <hr />
          <h3 className="exchange-heading">Ajak Tukar</h3>
          {s.team_name && <div className="fields"><label>Penerima ajakan
            <Select value={peer.id} onChange={e => choose(Number(e.target.value))}>
              {s.members.map(id => <option key={id} value={id}>{user(id).name} · {user(id).program}</option>)}
            </Select>
          </label></div>}
          {o ? (
            <>
              <div className="fields">
                <label>
                  Pilih risetmu untuk ditukar
                  <Select value={o.id} onChange={(e) => setOwn(+e.target.value)}>
                    {myStudies.map((c) => (
                      <option value={c.id} key={c.id}>
                        {c.title}
                        {offerIssue(c, peer, exchanges) ? ' (terkendala)' : ''}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>
              <small className="subtle">
                {types[o.type]} · {o.minutes} menit · {o.questions.length} pertanyaan
              </small>
            </>
          ) : (
            <Hint>
              Tidak ada risetmu yang tersedia untuk pasangan ini. Buat riset baru yang bisa diisi
              oleh {peer.name}.
            </Hint>
          )}
          <button className="link newlink" onClick={() => open('create', { back: id, peerId: peer.id })}>
            <Plus size={16} />
            Buat riset baru
          </button>
          {issue && o && (
            <div role="status">
              <Hint>{issue}</Hint>
              {o.open && !accepts(o.audience, peer.program) && o.audience.map(program => (
                <button key={program}
                  className="secondary block space"
                  onClick={() => {
                    setFilters({ ...initial, program })
                    go('jelajahi')
                  }}
                >
                  Cari mahasiswa {program}
                </button>
              ))}
              {o.paused && (
                <button className="secondary block space" onClick={() => go('riset')}>
                  Buka Riset Saya
                </button>
              )}
            </div>
          )}
          {o && !issue && (
            <>
              <Hint>
                Kamu mengisi riset {peer.name.split(' ')[0]} dan ia mengisi risetmu. Hasil
                baru terbuka setelah kalian berdua selesai.
              </Hint>
              <button className="primary block space" disabled={busy} onClick={start}>
                <Send size={17} />
                Kirim Ajakan
              </button>
            </>
          )}
        </>
      )}
    </Modal>
  )
}
export function OfferSent({ dialog: { peer } }) {
  const { user, go } = useSite()
  return (
    <Modal title="Ajakan terkirim">
      <div className="success">
        <CircleCheck size={50} />
        <h2>Menunggu {user(peer).name}</h2>
        <p>
          Kamu bisa mulai mengisi setelah ajakan diterima.
        </p>
      </div>
      <div className="actions">
        <button className="secondary" onClick={() => go('tukar')}>
          Lihat Pertukaran
        </button>
      </div>
    </Modal>
  )
}
