import { Topic } from './Topic'
import { Poster } from './Poster'
import { audienceLabel } from '../shared/audience'
import React, { useState, useEffect } from 'react'
import { CheckCircle2, Link2, CircleAlert, Heart, ArrowLeftRight } from 'lucide-react'
import { useSite, Select } from './ui'
import { ResponseForm } from './Exchanges'

export function ShareLink({ study }) {
  const { shareOrigin, say } = useSite()
  const [show, setShow] = useState(false)
  const url = new URL('/', shareOrigin || location.origin)
  url.searchParams.set('isi', study.share_key)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  async function copy() {
    setShow(true)
    try {
      await navigator.clipboard.writeText(url.href)
      say(local ? 'Tautan lokal disalin. Hanya berlaku di perangkat ini.' : 'Tautan riset disalin.')
    } catch {
      say('Pilih dan salin tautan di bawah tombol.')
    }
  }
  return (
    <div className="share-link">
      <button className="secondary block" title="Salin tautan" aria-label="Salin tautan" onClick={copy}>
        <Link2 size={17} />
        <span className="sr-only">Salin tautan</span>
      </button>
      {show && (
        <>
          <input
            aria-label="Tautan riset"
            readOnly
            value={url.href}
            onFocus={(e) => e.target.select()}
            onClick={(e) => e.currentTarget.select()}
          />
          <small>
            {local
              ? 'Untuk perangkat lain di Wi-Fi yang sama, mulai ulang server dengan npm start -- --share-lan lalu salin lagi.'
              : shareOrigin
                ? 'Bagikan ke perangkat di jaringan yang sama.'
                : 'Penerima perlu akses ke alamat server ini.'}
          </small>
        </>
      )}
    </div>
  )
}

export function SharedStudy({ shareKey }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [program, setProgram] = useState('')
  const [confirmed, confirm] = useState(false)
  const [mode, setMode] = useState('choose')
  const [own, setOwn] = useState('')
  function back() {
    setError('')
    setMode('choose')
  }
  const endpoint = '/api/isi/' + encodeURIComponent(shareKey)
  useEffect(() => {
    if (!/^[a-f0-9-]{36}$/.test(shareKey)) {
      setData({ reason: 'Tautan tidak valid. Minta tautan baru dari peneliti.' })
      return
    }
    fetch(endpoint)
      .then((r) => r.json())
      .then((result) => {
        setData(result.error ? { reason: result.error } : result)
        if (result.account && location.hash === '#tukar') {
          setMode('offer')
          history.replaceState(null, '', location.pathname + location.search)
        }
      })
      .catch(() =>
        setData({ reason: 'Server tidak terhubung. Muat ulang halaman untuk mencoba lagi.' }),
      )
  }, [endpoint, shareKey])
  async function send(response) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...response,
          account: data.account,
          campusConfirmed: confirmed,
          program,
        }),
      })
      const result = await res.json()
      if (!res.ok) return setError(result.error || 'Coba lagi.')
      if (result.offered) return setData({ offered: true, title: data.study.title })
      if (!result.sent) return setError(result.error || 'Periksa jawabanmu.')
      setData({ sent: true, title: data.study.title })
      window.scrollTo(0, 0)
    } catch {
      setError('Koneksi terputus. Periksa jaringan dan coba kirim lagi.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="shared-page">
      <div className="brand">
        <img src="/logo.svg" alt="" />
        Saling<span>Isi</span>
      </div>
      <section className="shared-sheet">
        {!data ? (
          <p>Memuat riset…</p>
        ) : data.offered ? (
          <div className="success" role="status">
            <CheckCircle2 size={46} />
            <h1>Ajakan terkirim</h1>
            <p>
              Tunggu peneliti “{data.title}” menerima ajakanmu. Setelah diterima, kalian bisa saling
              mengisi lewat menu Pertukaran di akun masing-masing.
            </p>
            <a className="primary" href="/#tukar">Lihat Pertukaran</a>
          </div>
        ) : data.reason || data.sent ? (
          <div className="success">
            {data.sent ? <CheckCircle2 size={46} /> : <CircleAlert size={42} />}
            <h1>{data.sent ? 'Terima kasih!' : data.title || 'Formulir tidak tersedia'}</h1>
            <p>
              {data.sent
                ? 'Jawaban sukarelamu untuk “' +
                  data.title +
                  '” sudah diterima peneliti. Kamu bisa menutup halaman ini.'
                : data.reason}
            </p>
          </div>
        ) : (
          <>
            <div className="share-meta">
              Riset oleh <b>{data.owner}</b> · {data.campus}
            </div>
            {mode !== 'choose' && (
              <button className="soft" disabled={busy} onClick={back}>
                ← Kembali ke pilihan
              </button>
            )}
            {mode !== 'volunteer' ? (
              <div className="share-choice">
                <Poster study={data.study} />
                <Topic value={data.study.topics} />
                <h1>{data.study.title}</h1>
                <p className="description">{data.study.desc}</p>
                <small>
                  {data.study.type === 'app' ? 'Uji aplikasi' : 'Kuesioner'} · {data.study.minutes}{' '}
                  menit · {audienceLabel(data.study.audience)}
                </small>
                {data.account && (
                  <p>
                    Masuk sebagai <b>{data.name}</b>
                  </p>
                )}
                {mode === 'choose' ? (
                  <>
                    <h3>Pilih cara berpartisipasi</h3>
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={() => setMode('volunteer')}
                    >
                      <Heart size={18} /> Isi Sukarela
                    </button>
                    <small>Langsung isi tanpa perlu punya riset atau meminta balasan.</small>
                    <button
                      disabled={busy}
                      className="secondary"
                      onClick={() =>
                        data.account ? setMode('offer') : location.assign('/login?isi=' + encodeURIComponent(shareKey))
                      }
                    >
                      <ArrowLeftRight size={18} /> Ajak Tukar
                    </button>
                    <small>
                      {!data.account && 'Masuk untuk melanjutkan. '}Tawarkan riset aktifmu agar
                      kalian bisa saling mengisi.
                    </small>
                  </>
                ) : data.offers.length ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const offer = data.offers[Number(own)]
                      send({ action: 'offer', own: offer.id, peer: offer.peer })
                    }}
                  >
                    <label>
                      Riset yang kamu tawarkan
                      <Select required value={own} onChange={(e) => setOwn(e.target.value)}>
                        <option value="">Pilih riset aktif</option>
                        {data.offers.map((o, i) => (
                          <option key={i} value={i}>
                            {o.title}{o.name && ' → ' + o.name}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <small>
                      Setelah {data.offers[own]?.name || data.owner} menerima ajakan, kalian saling mengisi. Hasil terbuka
                      saat keduanya selesai.
                    </small>
                    <button disabled={busy} className="primary">
                      Kirim Ajakan
                    </button>
                  </form>
                ) : (
                  <>
                    <h3>Belum ada riset yang cocok</h3>
                    <p>
                      Pastikan risetmu aktif, kuotanya tersedia, dan prodi peneliti sesuai target.
                      Riset yang sudah diisi atau sedang dipertukarkan dengan peneliti ini tidak
                      bisa dipilih.
                    </p>
                    <a className="secondary" href="/#riset">Buka Riset Saya</a>
                    <button className="primary" onClick={() => setMode('volunteer')}>
                      Isi Sukarela
                    </button>
                  </>
                )}
                {error && <p role="alert">{error}</p>}
              </div>
            ) : (
              <ResponseForm
                study={data.study}
                voluntary
                busy={busy}
                say={setError}
                error={error}
                onSend={send}
              >
                {data.account ? (
                  <p>
                    Mengisi sebagai <b>{data.name}</b>
                  </p>
                ) : (
                  <>
                    <label className="consent">
                      <input
                        type="checkbox"
                        required
                        checked={confirmed}
                        onChange={(e) => confirm(e.target.checked)}
                      />
                      Saya mahasiswa {data.campus}.
                    </label>
                    {data.study.audience.length > 0 && (
                      <div className="fields space">
                        <label>
                          Program studi kamu
                          <Select
                            required
                            value={program}
                            onChange={(e) => setProgram(e.target.value)}
                          >
                            <option value="">Pilih program studi</option>
                            {data.study.audience.map((p) => (
                              <option key={p}>{p}</option>
                            ))}
                          </Select>
                        </label>
                        <small>Riset ini khusus mahasiswa {audienceLabel(data.study.audience)}.</small>
                      </div>
                    )}
                  </>
                )}
              </ResponseForm>
            )}
          </>
        )}
      </section>
    </main>
  )
}
