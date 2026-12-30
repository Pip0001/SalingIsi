import React, { useState, useEffect } from 'react'
import { CheckCircle2, Link2, CircleAlert } from 'lucide-react'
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
      say(
        local
          ? 'Tautan lokal disalin. Hanya berlaku di perangkat ini.'
          : 'Tautan pengisian sukarela disalin.',
      )
    } catch {
      say('Pilih dan salin tautan di bawah tombol.')
    }
  }
  return (
    <div className="share-link">
      <button className="secondary block" onClick={copy}>
        <Link2 size={17} />
        Salin tautan
      </button>
      {show && (
        <>
          <input
            aria-label="Tautan pengisian sukarela"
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
  const endpoint = '/api/isi/' + encodeURIComponent(shareKey)
  useEffect(() => {
    if (!/^[a-f0-9-]{36}$/.test(shareKey)) {
      setData({ reason: 'Tautan tidak valid. Minta tautan baru dari peneliti.' })
      return
    }
    fetch(endpoint)
      .then((r) => r.json())
      .then((result) => setData(result.error ? { reason: result.error } : result))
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
      if (!res.ok || !result.sent) return setError(result.error || 'Periksa jawabanmu.')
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
                  {data.study.audience && (
                    <div className="fields space">
                      <label>
                        Program studi kamu
                        <Select
                          required
                          value={program}
                          onChange={(e) => setProgram(e.target.value)}
                        >
                          <option value="">Pilih program studi</option>
                          {data.programs.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </Select>
                      </label>
                      <small>Riset ini khusus mahasiswa {data.study.audience}.</small>
                    </div>
                  )}
                </>
              )}
            </ResponseForm>
          </>
        )}
      </section>
    </main>
  )
}
