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
import { useSite, Person, Modal, Label, Time, Hint, Empty, SwitchButton, types, date } from './ui'

const statusText = (x) =>
  ({
    pending: x.incoming ? 'Ajakan masuk' : 'Menunggu konfirmasi',
    active: x.submitted ? 'Menunggu pasangan' : 'Giliranmu mengisi',
    rejected: 'Ditolak',
    cancelled: 'Dibatalkan',
    done: 'Selesai',
  })[x.status]
const ongoing = (x) => x.status === 'active' || x.status === 'pending'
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
              <b>{study(x.theirs).title}</b>
              <span>
                <ArrowRightLeft size={15} />
                {study(x.own).title}
              </span>
            </div>
            <div className="swapstatus">
              <Status x={x} />
              <small>{date(x.updated)}</small>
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
  const stop = (action) =>
    open('confirm', {
      action,
      data: { id },
      danger: true,
      title: action === 'reject' ? 'Tolak ajakan?' : 'Batalkan pertukaran?',
      confirm: action === 'reject' ? 'Ya, tolak' : 'Ya, batalkan',
      text:
        x.status === 'active'
          ? 'Semua jawaban yang masih terkunci pada pertukaran ini akan dihapus. Kedua slot kembali tersedia.'
          : name + ' akan menerima pemberitahuan dan ajakan ini akan ditutup.',
      msg: action === 'reject' ? 'Ajakan ditolak' : 'Pertukaran dibatalkan',
    })
  return (
    <Modal title="Detail pertukaran">
      <div className="between">
        <Person id={x.peer} detail />
        <Status x={x} />
      </div>
      <div className="swapdetails">
        {[theirs, own].map((s, i) => (
          <div key={s.id}>
            <small>
              {i ? name + ' mengisi' : 'Kamu mengisi'} · {types[s.type]} · {s.minutes} menit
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
          Jawaban terkunci sampai kalian berdua selesai. Jika pertukaran dibatalkan, jawaban yang
          terkunci akan dihapus.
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
      {ongoing(x) && !(x.incoming && x.status === 'pending') && (
        <>
          <div className="demo-switch">
            <small>Simulasi dua peran</small>
            <SwitchButton id={x.peer}>Coba sebagai {name}</SwitchButton>
          </div>
          <button className="link dangerlink" onClick={() => stop('cancel')}>
            {x.status === 'pending' ? 'Tarik ajakan' : 'Batalkan pertukaran'}
          </button>
        </>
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
export function Fill({ dialog: { id } }) {
  const { study, exchange, open, busy, act, say, close } = useSite()
  const x = exchange(id),
    s = study(x.theirs)
  const [answers, set] = useState(s.questions.map(() => '')),
    [visited, visit] = useState(false),
    [consent, agree] = useState(false)
  const [leaving, leave] = useState(false)
  const setValue = (i, v) => set((prev) => prev.map((a, j) => (i === j ? v : a)))
  const filled = answers.filter((a) => a.trim()).length
  function submit(e) {
    e.preventDefault()
    if (s.type === 'app' && !visited) return say('Buka aplikasi terlebih dahulu.', true)
    if (s.questions.some((q, i) => q.type === 'text' && answers[i].trim().length < 5))
      return say('Jawaban teks minimal 5 karakter.', true)
    act('submit', { id, answers, visited, consent }, { after: () => open('finished', { id }) })
  }
  const quit = () => {
    if (filled || visited || consent) leave(true)
    else close()
  }
  if (x.status !== 'active' || x.submitted)
    return (
      <Modal title="Formulir ditutup">
        <p>Pertukaran sudah berakhir atau kamu sudah mengirim jawaban.</p>
      </Modal>
    )
  if (leaving)
    return (
      <Modal title="Tinggalkan formulir?" onClose={() => leave(false)}>
        <p>Isian yang belum dikirim akan hilang.</p>
        <div className="actions">
          <button className="secondary" onClick={() => leave(false)}>
            Lanjut mengisi
          </button>
          <button className="danger" onClick={close}>
            Keluar
          </button>
        </div>
      </Modal>
    )
  return (
    <Modal title={s.type === 'app' ? 'Uji aplikasi' : 'Isi kuesioner'} wide onClose={quit}>
      <form onSubmit={submit}>
        <div className="cardtop">
          <Label s={s} />
          <Time s={s} />
        </div>
        <h2 className="detailtitle">{s.title}</h2>
        <p className="description">{s.desc}</p>
        {s.type === 'app' && (
          <div className="taskbox">
            <b>Tugas uji</b>
            <p>{s.task}</p>
            <a
              className="primary"
              href={s.url}
              target="_blank"
              rel="noreferrer noopener"
              onClick={() => visit(true)}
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
          <b>Semua pertanyaan wajib diisi</b>
          <span>
            {filled} / {answers.length}
          </span>
        </div>
        {s.questions.map((q, i) => (
          <fieldset className="question" key={i}>
            <legend>
              {i + 1}. {q.text}
            </legend>
            {q.type === 'text' ? (
              <textarea
                aria-label={q.text}
                required
                minLength={5}
                maxLength={1500}
                rows="3"
                placeholder="Jawabanmu (minimal 5 karakter)"
                value={answers[i]}
                onChange={(e) => setValue(i, e.target.value)}
              />
            ) : (
              <div className={'radios ' + q.type}>
                {(q.type === 'scale' ? ['1', '2', '3', '4', '5'] : q.options).map((o) => (
                  <label key={o}>
                    <input
                      type="radio"
                      required
                      name={'q' + i}
                      checked={answers[i] === o}
                      onChange={() => setValue(i, o)}
                    />
                    {o}
                  </label>
                ))}
                {q.type === 'scale' && (
                  <div className="between">
                    <small>Sangat tidak setuju</small>
                    <small>Sangat setuju</small>
                  </div>
                )}
              </div>
            )}
          </fieldset>
        ))}
        <label className="consent">
          <input
            required
            type="checkbox"
            checked={consent}
            onChange={(e) => agree(e.target.checked)}
          />
          <span>
            Saya bersedia berpartisipasi dan telah menjawab dengan jujur. Peneliti dapat melihat
            jawaban saya setelah kami berdua selesai.
          </span>
        </label>
        <button disabled={busy} className="primary block space">
          <Send size={17} />
          Kirim Jawaban
        </button>
      </form>
    </Modal>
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
        ) : (
          <SwitchButton id={x.peer} primary>
            Coba sebagai {user(x.peer).name.split(' ')[0]}
          </SwitchButton>
        )}
      </div>
    </Modal>
  )
}
