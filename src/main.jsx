import { SharedStudy } from './SharedStudy'
import React, { useState, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Compass,
  ArrowRightLeft,
  Files,
  Bookmark,
  Bell,
  ChevronDown,
  GraduationCap,
  CircleHelp,
  Check,
  CircleCheck,
  X,
  AlertCircle,
  UsersRound,
  ClipboardList,
  LockKeyhole,
  Search,
  Plus,
} from 'lucide-react'
import './style.css'
import { Context, useSite, Avatar, Modal, Empty, Confirm, date } from './ui'
import { Discover, StudyDetail, Filter, OfferSent } from './Discover'
import { Exchanges, Fill, ExchangeInfo, Finished } from './Exchanges'
import { Mine, Builder, Results } from './Research'

const tabs = [
  ['jelajahi', 'Jelajahi', Compass],
  ['tukar', 'Pertukaran', ArrowRightLeft],
  ['riset', 'Riset Saya', Files],
  ['simpan', 'Tersimpan', Bookmark],
]
const current = () => tabs.find(([key]) => location.hash === '#' + key)?.[0] || 'jelajahi'
async function api(action, body) {
  const res = await fetch(
    '/api/' + action,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  )
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Gagal memuat data.')
  return data
}
function App() {
  const [data, setData] = useState(null),
    [failed, fail] = useState(false)
  const [tab, setTab] = useState(current),
    [dialog, setDialog] = useState(null)
  const [toast, setToast] = useState(null),
    [busy, setBusy] = useState(false)
  const [filters, setFilters] = useState({ query: '', type: '', program: '', max: '', sort: 'new' })
  const [menu, setMenu] = useState(false)
  const working = useRef(false),
    version = useRef(0),
    timer = useRef(null),
    uid = useRef(null)
  function say(msg, error = false) {
    clearTimeout(timer.current)
    setToast({ msg, error })
    timer.current = setTimeout(() => setToast(null), error ? 5200 : 3000)
  }
  function open(kind, props = {}) {
    setMenu(false)
    setDialog({ kind, ...props })
  }
  function close() {
    setDialog(null)
  }
  function go(key) {
    close()
    setMenu(false)
    setTab(key)
    location.hash = key
    window.scrollTo(0, 0)
  }
  function receive(d) {
    if (uid.current && d.uid !== uid.current) {
      close()
      setMenu(false)
      setFilters({ query: '', type: '', program: '', max: '', sort: 'new' })
    }
    uid.current = d.uid
    setData(d)
  }
  async function refresh() {
    if (working.current || document.hidden) return
    const own = ++version.current
    try {
      const d = await api('state')
      if (own === version.current) {
        receive(d)
        fail(false)
      }
    } catch {
      if (own === version.current) fail(true)
    }
  }
  useEffect(() => {
    const onHash = () => {
      setTab(current())
      close()
      setMenu(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    document.addEventListener('visibilitychange', refresh)
    refresh()
    const id = setInterval(refresh, 12000)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])
  async function act(action, params = {}, opts = {}) {
    if (working.current) return
    working.current = true
    setBusy(true)
    ++version.current
    let reload = false
    try {
      const d = await api(action, { ...params, as: data.uid })
      receive(d)
      fail(false)
      if (opts.goto) go(opts.goto)
      else if (!opts.keep) close()
      if (opts.msg) say(opts.msg)
      opts.after?.(d)
      return d
    } catch (e) {
      say(e.message, true)
      reload = true
    } finally {
      working.current = false
      setBusy(false)
      if (reload) refresh()
    }
  }
  if (!data)
    return (
      <div className="loading">
        <Brand />
        {failed ? (
          <>
            <p>Server belum terhubung.</p>
            <button className="secondary" onClick={refresh}>
              Coba lagi
            </button>
          </>
        ) : (
          <p>Memuat riset…</p>
        )}
      </div>
    )
  const user = (id) => data.users.find((u) => u.id === id)
  const study = (id) => data.studies.find((s) => s.id === id)
  const me = user(data.uid)
  const switchTo = (id, goto) =>
    act('switch', { uid: id }, { goto, msg: 'Masuk sebagai ' + user(id).name })
  const myStudies = data.studies.filter((s) => s.owner === me.id)
  const exchange = (id) => data.exchanges.find((x) => x.id === id)
  const dialogs = {
    info: Help,
    accounts: Accounts,
    notices: Notices,
    study: StudyDetail,
    filter: Filter,
    offerSent: OfferSent,
    create: Builder,
    confirm: Confirm,
    results: Results,
    fill: Fill,
    exchange: ExchangeInfo,
    finished: Finished,
  }
  const Panel = dialogs[dialog?.kind]
  return (
    <Context.Provider
      value={{
        ...data,
        me,
        user,
        study,
        myStudies,
        exchange,
        act,
        open,
        go,
        close,
        tab,
        switchTo,
        menu,
        setMenu,
        busy,
        filters,
        setFilters,
        say,
      }}
    >
      <Header />
      {failed && (
        <div className="offline">
          Koneksi ke server terputus. <button onClick={refresh}>Hubungkan lagi</button>
        </div>
      )}
      <main className="wrap" key={me.id}>
        {tab === 'jelajahi' || tab === 'simpan' ? (
          <Discover key={tab} savedOnly={tab === 'simpan'} />
        ) : tab === 'riset' ? (
          <Mine />
        ) : (
          <Exchanges />
        )}
      </main>
      <footer className="wrap">
        <span>
          <GraduationCap size={18} />
          {data.campus}
        </span>
        <button onClick={() => open('accounts')}>Ganti akun demo</button>
        <button onClick={() => open('info')}>Panduan</button>
      </footer>
      {Panel && <Panel key={dialog.kind + dialog.id} dialog={dialog} />}
      {toast && (
        <div
          className={'toast' + (toast.error ? ' error' : '')}
          role="status"
          ref={(node) => {
            if (node && node.showPopover && !node.matches(':popover-open')) node.showPopover()
          }}
          popover="manual"
        >
          {toast.error ? <AlertCircle size={19} /> : <CircleCheck size={19} />} {toast.msg}
          <button aria-label="Tutup pesan" onClick={() => setToast(null)}>
            <X size={16} />
          </button>
        </div>
      )}
    </Context.Provider>
  )
}
function Brand() {
  return (
    <a href="#jelajahi" className="brand" aria-label="Beranda SalingIsi">
      <img src="/logo.svg" alt="" />
      Saling<span>Isi</span>
    </a>
  )
}
function Header() {
  const { me, notices, exchanges, tab, open, go, menu, setMenu, act } = useSite()
  const unread = notices.some((n) => !n.seen)
  const todo = exchanges.filter(
    (x) => (x.status === 'pending' && x.incoming) || (x.status === 'active' && !x.submitted),
  ).length
  const ref = useRef(null)
  useEffect(() => {
    const outside = (e) => {
      if (!ref.current?.contains(e.target)) setMenu(false)
    }
    const key = (e) => {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('keydown', key)
    }
  }, [])
  return (
    <header>
      <div className="wrap header-inner">
        <Brand />
        <nav>
          {tabs.map(([key, title, Icon]) => (
            <a
              key={key}
              aria-current={key === tab ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault()
                go(key)
              }}
              href={'#' + key}
            >
              <Icon size={19} />
              {title}
              {key === 'tukar' && todo > 0 && <span className="count">{todo}</span>}
            </a>
          ))}
        </nav>
        <div className="head-right">
          <button
            className="iconbtn bell"
            data-tip="Notifikasi"
            aria-label="Notifikasi"
            onClick={() => {
              open('notices')
              if (unread) act('read', {}, { keep: true })
            }}
          >
            <Bell size={21} />
            {unread && <i />}
          </button>
          <div className="profilearea" ref={ref}>
            <button className="profile" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <span className="sr-only">Menu profil dan akun demo</span>
              <Avatar id={me.id} size={38} />
              <span>
                <b>{me.name}</b>
                <small>{me.program}</small>
              </span>
              <ChevronDown size={16} />
            </button>
            {menu && (
              <div className="popmenu">
                <b>{me.name}</b>
                <small>
                  NIM {me.nim} · {me.program}
                </small>
                <small>Politeknik Digital Nusantara</small>
                <hr />
                <button onClick={() => open('accounts')}>
                  <UsersRound size={17} />
                  Ganti akun demo
                </button>
                <button onClick={() => open('info')}>
                  <CircleHelp size={17} />
                  Cara kerja
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
function Help() {
  const { go, open } = useSite()
  return (
    <Modal title="Cara kerja SalingIsi">
      <div className="steps">
        {[
          [
            ClipboardList,
            'Isi Sukarela',
            'Temukan riset di Jelajahi dan pilih Isi Sukarela. Jawaban langsung masuk ke hasil tanpa perlu punya riset.',
          ],
          [
            ClipboardList,
            'Buat riset untuk bertukar',
            'Siapkan kuesioner atau tautan uji aplikasi beserta pertanyaan umpan balik.',
          ],
          [
            Search,
            'Temukan teman satu kampus',
            'Cek syarat dan durasi riset, pilih risetmu sebagai balasan, lalu kirim ajakan.',
          ],
          [
            ArrowRightLeft,
            'Saling mengisi',
            'Setelah ajakan diterima, masing-masing mengisi riset pasangannya di menu Pertukaran.',
          ],
          [
            LockKeyhole,
            'Buka hasil bersama',
            'Kedua jawaban terkunci sampai kalian selesai. Lihat hasil dan unduh CSV di Riset Saya.',
          ],
        ].map(([Icon, title, text], i) => (
          <div key={title}>
            <div className="bigicon">
              <Icon size={23} />
            </div>
            <div>
              <h3>
                {i + 1}. {title}
              </h3>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="hint">
        <div>
          <b>Coba dua peran</b>
          <br />
          Demo dimulai sebagai Raka. Coba isi riset Bagas di Pertukaran, atau ganti akun lewat foto
          profil untuk menerima ajakanmu sendiri.
        </div>
      </div>
      <div className="actions">
        <button className="secondary" onClick={() => go('tukar')}>
          Lihat Pertukaran
        </button>
        <button className="primary" onClick={() => open('create')}>
          <Plus size={18} />
          Buat Riset
        </button>
      </div>
    </Modal>
  )
}
function Accounts() {
  const { users, me, switchTo, campus } = useSite()
  const [q, setQ] = useState('')
  const list = users.filter((u) =>
    [u.name, u.nim, u.program].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  )
  return (
    <Modal title="Ganti akun demo">
      <p>Identitas fiktif di {campus}. Setiap akun punya riset dan kotak masuk sendiri.</p>
      <input
        placeholder="Cari nama, NIM, atau program studi"
        aria-label="Cari akun"
        className="account-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="accounts">
        {list.map((u) => (
          <button disabled={u.id === me.id} onClick={() => switchTo(u.id, 'jelajahi')} key={u.id}>
            <Avatar id={u.id} size={40} />
            <span>
              <b>{u.name}</b>
              <small>
                {u.nim} · {u.program}
              </small>
            </span>
            {me.id === u.id && <Check size={20} />}
          </button>
        ))}
      </div>
      {!list.length && <p>Akun tidak ditemukan.</p>}
    </Modal>
  )
}
function Notices() {
  const { notices, go } = useSite()
  return (
    <Modal title="Notifikasi">
      {notices.length ? (
        <div className="notices">
          {notices.map((n) => (
            <button key={n.id} onClick={() => go(n.study_id ? 'riset' : 'tukar')}>
              <div className="bigicon">
                {n.study_id ? <ClipboardList size={18} /> : <ArrowRightLeft size={18} />}
              </div>
              <span>
                {n.body}
                <small>{date(n.created)}</small>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <Empty
          icon={Bell}
          title="Belum ada notifikasi"
          body="Kabar pertukaranmu akan muncul di sini."
        />
      )}
    </Modal>
  )
}
const shareKey = new URLSearchParams(location.search).get('isi')
createRoot(document.getElementById('root')).render(
  shareKey === null ? <App /> : <SharedStudy shareKey={shareKey} />,
)
