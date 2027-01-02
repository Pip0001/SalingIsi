import { Topic } from './Topic'
import { Answer } from './Questions'
import { answered, checkAnswer, visibleQuestions, emptyAnswer, changeAnswer } from '../shared/questions'
import React, { useState } from 'react'
import {
  ArrowRightLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  LockKeyhole,
  Send,
} from 'lucide-react'
import { useSite, Person, Modal, Label, Time, Hint, Empty, types, date } from './ui'

const statusText = (x) =>
  ({
    pending: x.incoming ? 'Ajakan masuk' : 'Menunggu konfirmasi',
    active: x.cancellation === 'received' ? 'Tanggapi pembatalan'
      : x.cancellation === 'sent' ? 'Pembatalan diajukan'
      : x.submitted ? 'Menunggu pasangan' : 'Giliranmu mengisi',
    rejected: 'Ditolak',
    cancelled: 'Dibatalkan',
    expired: 'Kedaluwarsa',
    done: 'Selesai',
  })[x.status]
const ongoing = (x) => x.status === 'active' || x.status === 'pending'
function Deadline({ x }) {
  const end = Math.min(x.deadline, x.cancelDue ?? Infinity)
  const minutes = Math.ceil((end - Date.now()) / 60000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  const duration = days ? days + ' hari ' + hours + ' jam'
    : hours ? hours + ' jam ' + minutes % 60 + ' menit' : minutes + ' menit'
  return (
    <time className={'deadline' + (minutes <= 360 ? ' urgent' : '')}
      dateTime={new Date(end).toISOString()} title={date(end)}>
      <Clock3 size={14} /> {minutes > 0 ? 'Sisa ' + duration : 'Waktu habis'}
    </time>
  )
}
function Status({ x }) {
  return <span className={'status ' + x.status}>{statusText(x)}</span>
}
export function Exchanges() {
  const { exchanges, study, open, go } = useSite()
  const [tab, select] = useState('ongoing')
  const list = exchanges.filter((x) => (tab === 'ongoing' ? ongoing(x) : !ongoing(x)))
  return (
    <section className="page">
      <div className="sectiontop">
        <h2>Pertukaran</h2>
        <button className="primary" onClick={() => go('jelajahi')}>
          Cari Riset
          <ArrowRight size={17} />
        </button>
      </div>
      <div className="pills subnav">
        {[
          ['ongoing', 'Berlangsung'],
          ['history', 'Riwayat'],
        ].map(([key, title]) => (
          <button key={key} onClick={() => select(key)} aria-pressed={tab === key}>
            {title}
          </button>
        ))}
      </div>
      <div className="swaplist">
        {list.map((x) => (
          <button key={x.id} className="swaprow" onClick={() => open('exchange', { id: x.id })}>
            <Person id={x.peer} detail />
            <div className="pair">
              <b>{study(x.theirs)?.title ?? 'Riset telah dihapus'}</b>
              <span>
                <ArrowRightLeft size={15} />
                {study(x.own).title}
              </span>
            </div>
            <div className="swapstatus">
              <Status x={x} />
               {x.status === 'active' ? <Deadline x={x} /> : <small>{date(x.updated)}</small>}
            </div>
            <ChevronRight size={20} />
          </button>
        ))}
      </div>
      {!list.length && (
        <Empty
          title={tab === 'ongoing' ? 'Belum ada pertukaran aktif' : 'Belum ada riwayat'}
          body={
            tab === 'ongoing'
              ? 'Ajak teman bertukar dari halaman Jelajahi.'
              : 'Pertukaran yang telah berakhir akan muncul di sini.'
          }
        />
      )}
    </section>
  )
}
export function ExchangeInfo({ dialog: { id } }) {
  const { exchange, study, user, act, open, busy, go } = useSite()
  const x = exchange(id),
    p = user(x.peer),
    name = p.name.split(' ')[0],
    theirs = study(x.theirs),
    own = study(x.own)
  const accept = () =>
    act(
      'accept',
      { id },
      { after: () => open('exchange', { id }), msg: 'Ajakan diterima. Pertukaran dimulai.' },
    )
  const stop = (action) => {
    const [title, confirm, text, msg] = {
      reject: ['Tolak ajakan?', 'Ya, tolak', name + ' akan diberi tahu.', 'Ajakan ditolak'],
      cancel: ['Tarik ajakan?', 'Ya, tarik', name + ' akan diberi tahu.', 'Ajakan ditarik'],
      requestCancel: ['Ajukan pembatalan?', 'Ajukan pembatalan',
        name + ' punya maksimal 24 jam untuk merespons. Jika disetujui atau waktu habis, jawaban terkunci dihapus dan kedua slot dilepas. Tenggat awal tetap berlaku.',
        'Permintaan pembatalan dikirim'],
      approveCancel: ['Setujui pembatalan?', 'Ya, batalkan',
        'Jawaban yang terkunci akan dihapus permanen dan kedua slot dilepas.', 'Pertukaran dibatalkan'],
    }[action]
    open('confirm', { action, data: { id }, danger: true, title, confirm, text, msg })
  }
  return (
    <Modal title="Detail pertukaran">
      <div className="between">
        <Person id={x.peer} detail />
        <Status x={x} />
      </div>
      {x.status === 'active' && (
        <div className="deadline-info">
          <Deadline x={x} />
          <span>Tenggat pertukaran · {date(x.deadline)}</span>
          {x.cancelDue && <span>Batas tanggapan pembatalan · {date(Math.min(x.cancelDue, x.deadline))}</span>}
        </div>
      )}
      <div className="swapdetails">
        {[theirs, own].map((s, i) => !s ? (
          <div key="deleted"><b>Riset telah dihapus</b></div>
        ) : (
          <div key={s.id}>
            <small>
              {i ? name + ' mengisi' : 'Kamu mengisi'} · {s.topics.join(' · ')} · {types[s.type]} · {s.minutes} menit
            </small>
            <b>{s.title}</b>
            {!i && (
              <p>
                {s.desc} {s.task}
              </p>
            )}
            {['active', 'done'].includes(x.status) && (
              <span className={(i ? x.peerSubmitted : x.submitted) ? 'ok' : ''}>
                {(i ? x.peerSubmitted : x.submitted) ? (
                  <>
                    <CheckCircle2 size={16} />
                    Sudah diisi
                  </>
                ) : (
                  <>
                    <Clock3 size={16} />
                    Belum diisi
                  </>
                )}
              </span>
            )}
          </div>
        ))}
      </div>
      {ongoing(x) && (
        <Hint>
          Waktu pengisian 72 jam sejak ajakan diterima. Jawaban terkunci sampai kalian berdua selesai.
          Jika waktu habis, jawaban terkunci dihapus dan riset pihak yang sudah mengisi mendapat prioritas 24 jam.
        </Hint>
      )}
      {x.status === 'pending' && x.incoming && (
        <div className="actions">
          <button className="secondary" onClick={() => stop('reject')}>
            Tolak
          </button>
          <button className="primary" disabled={busy} onClick={accept}>
            <Check size={18} />
            Terima Ajakan
          </button>
        </div>
      )}
      {x.status === 'active' && !x.submitted && (
        <button className="primary block space" onClick={() => open('fill', { id })}>
          Mulai Mengisi
          <ArrowRight size={17} />
        </button>
      )}
      {x.cancellation && (
        <p>{x.cancellation === 'received' ? name + ' meminta pembatalan.' : 'Menunggu persetujuan pasangan.'}
          {' '}Tanpa tanggapan, pertukaran otomatis ditutup saat waktu habis. Mengirim jawaban menutup permintaan pembatalan.</p>
      )}
      {x.cancellation === 'received' && (
        <div className="actions">
          <button className="secondary" disabled={busy}
            onClick={() => act('declineCancel', { id }, { msg: 'Pertukaran tetap aktif' })}>Tolak pembatalan</button>
          <button className="danger" disabled={busy} onClick={() => stop('approveCancel')}>Setujui pembatalan</button>
        </div>
      )}
      {x.status === 'pending' && !x.incoming && (
        <button className="link dangerlink" onClick={() => stop('cancel')}>Tarik ajakan</button>
      )}
      {x.status === 'active' && !x.cancellation && (
        <button className="link dangerlink" onClick={() => stop('requestCancel')}>Ajukan pembatalan</button>
      )}
      {x.status === 'done' && (
        <button className="primary block" onClick={() => open('results', { id: own.id })}>
          Lihat Hasil Riset Saya
        </button>
      )}
      {!ongoing(x) && x.status !== 'done' && (
        <button className="secondary block" onClick={() => go('jelajahi')}>
          Jelajahi Riset Lain
        </button>
      )}
    </Modal>
  )
}
export function Fill({ dialog: { id, voluntary = false } }) {
  const { study, exchange, open, busy, act, say, close } = useSite()
  const x = voluntary ? null : exchange(id),
    current = study(voluntary ? id : x?.theirs)
  const [s] = useState(current)
  const [leaving, leave] = useState(false)
  const [dirty, markDirty] = useState(false)
  function send({ answers, visited, consent }) {
    if (voluntary)
      return act(
        'volunteer',
        { id, answers, visited, consent, version: s.version },
        { msg: 'Terima kasih! Jawaban sukarelamu sudah diterima peneliti.' },
      )
    act('submit', { id, answers, visited, consent, version: s.version }, { after: () => open('finished', { id }) })
  }
  const quit = () => {
    if (dirty) leave(true)
    else close()
  }
  if (!current) return <Modal title="Riset tidak tersedia"><p>Formulir sudah dihapus.</p></Modal>
  if (current.version !== s.version)
    return (
      <Modal title="Formulir diperbarui">
        <p>Peneliti telah mengubah pertanyaan atau tugas. Jawaban belum dikirim.</p>
        <button className="primary" onClick={close}>Tutup dan buka ulang riset</button>
      </Modal>
    )
  if (!voluntary && (x.status !== 'active' || x.submitted))
    return (
      <Modal title="Formulir ditutup">
        <p>Pertukaran sudah berakhir atau kamu sudah mengirim jawaban.</p>
      </Modal>
    )
  return (
    <Modal
      title={
        leaving
          ? 'Tinggalkan formulir?'
          : voluntary
            ? 'Isi Sukarela'
            : s.type === 'app'
              ? 'Uji aplikasi'
              : 'Isi kuesioner'
      }
      wide
      onClose={leaving ? () => leave(false) : quit}
    >
      {leaving && (
        <>
          <p>Isian yang belum dikirim akan hilang.</p>
          <div className="actions">
            <button className="secondary" onClick={() => leave(false)}>
              Lanjut mengisi
            </button>
            <button className="danger" onClick={close}>
              Keluar
            </button>
          </div>
        </>
      )}
      <div hidden={leaving}>
        <ResponseForm
          study={s}
          voluntary={voluntary}
          busy={busy}
          say={say}
          onSend={send}
          markDirty={markDirty}
        />
      </div>
    </Modal>
  )
}
export function ResponseForm({
  study: s,
  voluntary,
  busy,
  say,
  onSend,
  markDirty,
  children,
  error,
}) {
  const [answers, set] = useState(s.questions.map(emptyAnswer)),
    [visited, visit] = useState(false),
    [consent, agree] = useState(false)

  const setValue = (i, v) => set(prev => changeAnswer(s.questions, prev, i, v))
  const visible = visibleQuestions(s.questions, answers)
  const filled = answers.filter(answered).length
  function submit(e) {
    e.preventDefault()
    if (s.type === 'app' && !visited) return say('Buka aplikasi terlebih dahulu.', true)
    const invalid = s.questions.findIndex((q, i) => visible.has(i) && !checkAnswer(q, answers[i]))
    if (invalid !== -1) return say('Periksa jawaban nomor ' + (invalid + 1) + '.', true)
    if (!filled) return say('Isi minimal satu jawaban.', true)
    onSend({ answers, visited, consent, version: s.version })
  }
  return (
    <form onSubmit={submit} onChange={() => markDirty?.(true)}>
      <div className="cardtop">
        <Label s={s} />
        <Time s={s} />
      </div>
      <Topic value={s.topics} />
      <h2 className="detailtitle">{s.title}</h2>
      <p className="description">{s.desc}</p>
      {children}
      {voluntary && (
        <p className="vol-info">
          Kamu membantu tanpa meminta isian balik. Peneliti langsung menerima jawaban setelah kamu
          mengirimnya.
        </p>
      )}
      {s.type === 'app' && (
        <div className="taskbox">
          <b>Tugas uji</b>
          <p>{s.task}</p>
          <a
            className="primary"
            href={s.url.startsWith('/uji.html?') ? import.meta.env.BASE_URL + s.url.slice(1) : s.url}
            target="_blank"
            rel="noreferrer noopener"
            onClick={() => {
              visit(true)
              markDirty?.(true)
            }}
          >
            Buka Aplikasi
            <ArrowUpRight size={16} />
          </a>
          <small>
            {s.url.startsWith('/') ? 'Prototipe lokal' : new URL(s.url).hostname} · Kembali ke tab
            ini setelah mencoba. Hindari memasukkan data pribadi.
          </small>
        </div>
      )}
      <div className="between">
        <b>* Wajib diisi</b>
        <span>
          {filled} / {visible.size}
        </span>
      </div>
      {s.questions.map((q, i) => visible.has(i) && (
        <Answer key={i} q={q} i={i} value={answers[i]} onChange={(v) => setValue(i, v)} />
      ))}
      <label className="consent">
        <input
          required
          type="checkbox"
          checked={consent}
          onChange={(e) => agree(e.target.checked)}
        />
        <span>
          Saya bersedia berpartisipasi dan telah menjawab dengan jujur.{' '}
          {voluntary
            ? 'Saya setuju jawaban saya langsung dibagikan kepada peneliti.'
            : 'Peneliti dapat melihat jawaban saya setelah kami berdua selesai.'}
        </span>
      </label>
      {error && (
        <p className="share-error" role="alert">
          {error}
        </p>
      )}
      <button disabled={busy} className="primary block space">
        <Send size={17} />
        Kirim Jawaban
      </button>
    </form>
  )
}
export function Finished({ dialog: { id } }) {
  const { exchange, user, open, go } = useSite(),
    x = exchange(id),
    done = x.status === 'done'
  return (
    <Modal title="Jawaban terkirim">
      <div className="success">
        {done ? <CheckCircle2 size={50} /> : <LockKeyhole size={46} />}
        <h2>{done ? 'Pertukaran selesai!' : 'Jawabanmu terkunci'}</h2>
        <p>
          {done
            ? 'Kalian berdua sudah mengisi. Jawaban baru tersedia di hasil risetmu.'
            : 'Jawaban baru terlihat setelah ' + user(x.peer).name + ' juga selesai mengisi.'}
        </p>
      </div>
      <div className="actions">
        <button className="secondary" onClick={() => go('tukar')}>
          Ke Pertukaran
        </button>
        {done ? (
          <button className="primary" onClick={() => open('results', { id: x.own })}>
            Lihat Hasil
          </button>
        ) : null}
      </div>
    </Modal>
  )
}
