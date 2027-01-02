import { TeamPanel } from './Teams'
import { Auth } from './Auth'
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
  CircleCheck,
  X,
  AlertCircle,
  LogOut,
  ClipboardList,
  LockKeyhole,
  Search,
  Plus,
} from 'lucide-react'
import './style.css'
import { Context, useSite, Avatar, Modal, Empty, Confirm, date } from './ui'
import { initial as initialFilters, Discover, StudyDetail, Filter, OfferSent } from './Discover'
import { Exchanges, Fill, ExchangeInfo, Finished } from './Exchanges'
import { Mine, Builder, Results, DeleteStudy } from './Research'

const tabs = [
  ['jelajahi', 'Jelajahi', Compass],
  ['tukar', 'Pertukaran', ArrowRightLeft],
  ['riset', 'Riset Saya', Files],
  ['simpan', 'Tersimpan', Bookmark],
]
const portfolio = import.meta.env.MODE === 'portfolio'
const current = () => tabs.find(([key]) => location.hash === '#' + key)?.[0] || 'jelajahi'
async function api(action, body) {
  if (import.meta.env.MODE === 'portfolio') return (await import('../demo/session')).request(action, body)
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
  if (res.status === 401) location.replace('/login')
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Gagal memuat data.')
  return data
}
function App({ evaluation }) {
  const [data, setData] = useState(null),
    [failed, fail] = useState(false)
  const [tab, setTab] = useState(current),
    [dialog, setDialog] = useState(null)
  const [toast, setToast] = useState(null),
    [busy, setBusy] = useState(false)
  const [filters, setFilters] = useState(initialFilters)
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
    if (!evaluation) location.hash = key
    window.scrollTo(0, 0)
  }
  function receive(d) {
    if (uid.current && d.uid !== uid.current) {
      close()
      setMenu(false)
      setFilters(initialFilters)
    }
    uid.current = d.uid
    setData(d)
    evaluation?.onReady()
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
    const id = portfolio ? null : setInterval(refresh, 12000)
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
      if (evaluation && !evaluation.allowed(action, params)) {
        say('Tindakan ini di luar tugas aktif. Buka panduan untuk melihat tujuan tugas.', true)
        return
      }
      const d = await api(action, { ...params, as: data.uid })
      receive(d)
      fail(false)
      if (opts.goto) go(opts.goto)
      else if (!opts.keep) close()
      if (opts.msg) say(opts.msg)
      opts.after?.(d)
      evaluation?.onAction(action,params,d)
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
            <p>{portfolio ? 'Demo gagal dimuat. Coba muat ulang di browser terbaru.' : 'Server belum terhubung.'}</p>
            <button className="secondary" onClick={refresh}>
              Coba lagi
            </button>
          </>
        ) : (
          <p>{portfolio ? 'Menyiapkan demo di tab ini…' : 'Memuat riset…'}</p>
        )}
      </div>
    )
  const user = (id) => data.users.find((u) => u.id === id)
  const study = (id) => data.studies.find((s) => s.id === id)
  const me = user(data.uid)
  const myStudies = data.studies.filter((s) => s.members.includes(me.id))
  const exchange = (id) => data.exchanges.find((x) => x.id === id)
  const dialogs = {
    team: TeamPanel,
    info: Help,
    notices: Notices,
    study: StudyDetail,
    filter: Filter,
    offerSent: OfferSent,
    create: Builder,
    deleteStudy: DeleteStudy,
    confirm: Confirm,
    results: Results,
    fill: Fill,
    exchange: ExchangeInfo,
    finished: Finished,
  }
  // Another tab may delete a study while a dialog is open here.
  const outdated = dialog && (
    (['study', 'results', 'deleteStudy', 'create'].includes(dialog.kind) && dialog.id && !study(dialog.id)) ||
    (dialog.id && ['results','create','deleteStudy','team'].includes(dialog.kind) && !myStudies.some(s => s.id === dialog.id)) ||
    (dialog.kind === 'deleteStudy' && study(dialog.id)?.owner !== me.id) ||
    (dialog.back && !study(dialog.back)) ||
    (['exchange', 'finished'].includes(dialog.kind) && !exchange(dialog.id))
  )
  const Panel = !outdated && dialogs[dialog?.kind]
  return (
    <Context.Provider
      value={{
        ...data,
        evaluation,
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
        menu,
        setMenu,
        busy,
        filters,
        setFilters,
        say,
      }}
    >
      <a className="skip-link" href="#konten" onClick={event => {
        event.preventDefault()
        document.getElementById('konten').focus()
      }}>Lewati navigasi</a>
      {evaluation && !Panel && evaluation.panel}
      {portfolio && !evaluation && (
        <div className="demo-strip">
          <strong>Demo</strong>
          <span>Data fiktif · Reset saat dimuat ulang</span>
          <label htmlFor="demo-role">Ganti peran</label>
          <select id="demo-role" aria-label="Ganti peran demo" disabled={busy} value={me.id}
            onChange={event => act('switch', { uid: Number(event.target.value) }, { goto: 'jelajahi' })}>
            {data.users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
          </select>
          <button onClick={() => {
            if (window.confirm('Hapus perubahan di tab ini dan mulai lagi?')) location.reload()
          }}>Ulangi demo</button>
        </div>
      )}
      <Header />
      {failed && (
        <div className="offline">
          Koneksi ke server terputus. <button onClick={refresh}>Hubungkan lagi</button>
        </div>
      )}
      <main id="konten" tabIndex={-1} className="wrap" key={me.id}>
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
  const site = useSite()
  return (
    <a href="#jelajahi" onClick={e => {
      if (site?.evaluation) { e.preventDefault(); site.go('jelajahi') }
    }} className="brand" aria-label="Beranda SalingIsi">
      <img src={import.meta.env.BASE_URL + "logo.svg"} alt="" />
      Saling<span>Isi</span>
    </a>
  )
}
function Header() {
  const { campus, me, notices, exchanges, tab, open, go, menu, setMenu, act } = useSite()
  const unread = notices.some((n) => !n.seen)
  const todo = exchanges.filter(
    (x) => (x.status === 'pending' && x.incoming) || (x.status === 'active' && (!x.submitted || x.cancellation === 'received')),
  ).length
  const ref = useRef(null)
  useEffect(() => {
    const outside = (e) => {
      if (!ref.current?.contains(e.target)) setMenu(false)
    }
    const key = (e) => {
      if (e.key === 'Escape' && ref.current?.contains(document.activeElement)) {
        setMenu(false)
        ref.current.querySelector('.profile')?.focus()
      }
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
        <nav aria-label="Navigasi utama">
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
          <div className="profilearea" ref={ref} onBlur={event => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false)
          }}>
            <button className="profile" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <span className="sr-only">Menu profil dan akun</span>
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
                <small>{campus}</small>
                <hr />
                {!portfolio && <button onClick={async () => {
                  try {
                    await api('auth/logout', {})
                    location.replace('/login')
                  } catch {
                    window.alert('Gagal keluar. Periksa koneksi lalu coba lagi.')
                  }
                }}>
                  <LogOut size={17} />
                  Keluar
                </button>}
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
            'Pilih Individu atau Kelompok. Untuk bergabung dengan tim, buka Riset Saya → Undangan. Anggota berbagi hasil dan bertukar atas nama sendiri.',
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
          <b>Bagikan riset</b>
          <br />
          Salin tautan dari Riset Saya. Temanmu bisa mengisi sukarela tanpa akun atau masuk untuk bertukar.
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
const root = createRoot(document.getElementById('root'))
const testingHash = () => ['#pengujian','#rekap-ux'].includes(location.hash)
const testing = portfolio && testingHash()
if (portfolio) window.addEventListener('hashchange', () => {
  if (testing || testingHash()) location.reload()
})
if (testing) {
  import('../demo/OpenTesting').then(({default: OpenTesting}) =>
    root.render(<OpenTesting App={App} admin={location.hash === '#rekap-ux'}/>))
} else root.render(
  portfolio ? <App /> : ['/login', '/register', '/forgot-password'].includes(location.pathname) ? <Auth /> :
  shareKey === null ? <App /> : <SharedStudy shareKey={shareKey} />,
)
