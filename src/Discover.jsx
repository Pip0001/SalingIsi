import { Cover, Pager } from './Showcase'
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
  CirclePlay,
  ClipboardList,
  MonitorSmartphone,
  Plus,
  Search,
  SlidersHorizontal,
  ArrowDownWideNarrow,
  LayoutGrid,
  List,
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
  const { open } = useSite()
  return (
    <section className="hero">
      <div className="hero-content">
        <h1>
          Saling isi, saling{' '}
          <span>
            bantu.
            <svg viewBox="0 0 150 14" aria-hidden="true">
              <path d="M3 11Q64 -2 147 7Q151 10 145 10Q72 6 5 14Q0 14 3 11" fill="#ffd653" />
            </svg>
          </span>
        </h1>
        <p>Isi riset secara sukarela atau ajak teman kampus bertukar.</p>
        <div className="hero-actions">
          <button className="white" onClick={() => open('create')}>
            <Plus size={20} strokeWidth={2.4} />
            Buat Riset
          </button>
          <button className="how" onClick={() => open('info')}>
            <CirclePlay size={19} />
            Cara Kerja
          </button>
        </div>
      </div>
      <div className="art">
        <svg className="decor" viewBox="0 0 640 248" fill="none" aria-hidden="true">
          <defs>
            <path id="spark" d="M0-14Q2-2 12 0Q2 2 0 14Q-2 2-12 0Q-2-2 0-14" />
          </defs>
          <path
            d="M-44 262Q52 241 59 192C64 157 30 153 28 176C26 208 104 183 130 122M510 221Q631 200 604 140Q589 112 577 139Q570 167 627 141L669 106"
            stroke="white"
            strokeWidth="2"
            opacity=".52"
            strokeDasharray="5 7"
            strokeLinecap="round"
          />
          <use href="#spark" transform="translate(88 76) scale(1.2)" fill="#ffdb54" />
          <use href="#spark" transform="translate(286 41) scale(.54)" fill="white" />
          <use href="#spark" transform="translate(565 74)" fill="#ffdf59" />
          <use href="#spark" transform="translate(585 55) scale(.5)" fill="#fff" />
          <use href="#spark" transform="translate(36 115) scale(.58)" fill="#fff" />
          <circle cx="354" cy="32" r="3" fill="#fff" opacity=".7" />
          <circle cx="596" cy="198" r="4" fill="#fff" opacity=".75" />
          <circle cx="139" cy="28" r="3" fill="#fff" opacity=".55" />
        </svg>
        <img src="/sahabat.webp" alt="" fetchPriority="high" />
      </div>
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
      {!compact && (s.poster ? <Poster study={s} compact onView={view} /> : <Cover study={s} variant={variant} />)}
      <div className="cardtop">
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
    if (savedOnly) return savedIds.has(s.id)
    return (
      s.owner !== me.id &&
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
        (!f.program || owner.program === f.program) &&
        (!f.max || s.minutes <= Number(f.max)) &&
        [s.title, ...s.topics, ...s.topics.map(parentTopic), owner.name, owner.program]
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
        <div className="showcase-bar">
          <span role="status">{list.length ? (offset + 1) + '–' + Math.min(offset + pageSize, list.length) + ' dari ' + list.length + ' riset' : '0 riset'}</span>
          <div role="group" aria-label="Tampilan riset">
            <button aria-pressed={!compact} onClick={() => setCompact(false)}><LayoutGrid size={15}/>Kartu</button>
            <button aria-pressed={compact} onClick={() => setCompact(true)}><List size={17}/>Daftar</button>
          </div>
        </div>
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

export function StudyDetail({ dialog: { id, selected } }) {
  const { study, user, me, exchanges, myStudies, open, act, busy, setFilters, go } = useSite()
  const s = study(id)
  const peer = user(s.owner)
  const x = exchanges.find(
    (x) => x.theirs === id && ['pending', 'active', 'done'].includes(x.status),
  )
  const [own, setOwn] = useState(selected ?? myStudies.find(s => s.open)?.id ?? myStudies[0]?.id)
  const o = myStudies.find((c) => c.id === own)
  const issue = o && offerIssue(o, peer, exchanges)
  const start = () =>
    act('offer', { id, own: o.id }, { after: () => open('offerSent', { peer: s.owner }) })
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
              oleh {user(s.owner).name}.
            </Hint>
          )}
          <button className="link newlink" onClick={() => open('create', { back: id })}>
            <Plus size={16} />
            Buat riset baru
          </button>
          {issue && (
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
                Kamu mengisi riset {user(s.owner).name.split(' ')[0]} dan ia mengisi risetmu. Hasil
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
