import React, { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ClipboardCheck, Eye, EyeOff, GraduationCap, Heart, KeyRound, ShieldCheck } from 'lucide-react'
import { Select } from './ui'
import './auth.css'

function Password({ label, name, login, placeholder }) {
  const [visible, show] = useState(false)
  const title = (visible ? 'Sembunyikan ' : 'Tampilkan ') + label.toLowerCase()
  return (
    <div className="auth-password">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={visible ? 'text' : 'password'} required
        aria-describedby={!login && name === 'password' ? 'password-help' : undefined}
        minLength={10} maxLength={128} autoComplete={login ? 'current-password' : 'new-password'}
        placeholder={placeholder || (login ? 'Masukkan kata sandi' : 'Minimal 10 karakter')} />
      <button type="button" aria-label={title} title={title} onClick={() => show(!visible)}>
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}

function AuthScene({ register, reset }) {
  return (
    <div className={reset ? 'auth-scene auth-recovery' : 'auth-scene'}>
      <div className="brand"><img src="/logo.svg" alt="" />Saling<span>Isi</span></div>
      <div className="auth-tagline">
        {reset ? <>Pulihkan<br /><em>akunmu.</em></>
          : register ? <>Satu kampus,<br /><em>saling dukung.</em></> : <>Saling isi,<br /><em>saling bantu.</em></>}
      </div>
      <p>{reset
        ? 'Jaga kerahasiaan kode pemulihanmu. Jangan bagikan kepada siapa pun.'
        : register
        ? 'Bergabung dengan teman kampus untuk saling membantu riset.'
        : 'Temukan responden dan bantu riset temanmu di satu tempat.'}</p>
      <div className="auth-illustration" aria-hidden="true">
        <i>{reset ? <KeyRound /> : <ClipboardCheck />}</i>
        <i>{reset ? <ShieldCheck /> : <Heart fill="currentColor" />}</i>
        <b />
        <img src="/sahabat.webp" alt="" fetchPriority="high" />
      </div>
    </div>
  )
}

export function Auth() {
  const [config, configure] = useState(null)
  const [department, choose] = useState('')
  const [program, selectProgram] = useState('')
  const [nim, setNim] = useState('')
  const matched = nim.length >= 6 && config?.programCodes[nim.slice(2, 6)]
  function updateNim(value) {
    setNim(value)
    const found = value.length >= 6 && config.programCodes[value.slice(2, 6)]
    if (found) {
      choose(Object.keys(config.departments).find(d => config.departments[d].includes(found)))
      selectProgram(found)
    } else if (matched) {
      choose('')
      selectProgram('')
    }
  }
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [verification, verify] = useState(null)
  const [seconds, countdown] = useState(0)
  useEffect(() => {
    if (!seconds) return
    const timer = setTimeout(() => countdown(seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [seconds])
  const [code, setCode] = useState('')
  const register = location.pathname === '/register'
  const reset = location.pathname === '/forgot-password'
  const login = !register && !reset
  const key = new URLSearchParams(location.search).get('isi')
  const query = /^[a-f0-9-]{36}$/.test(key || '') ? '?isi=' + key : ''
  const destination = query ? '/' + query + '#tukar' : '/'
  const title = register ? 'Buat akun SalingIsi' : reset ? 'Atur ulang kata sandi' : 'Masuk ke SalingIsi'
  useEffect(() => {
    document.title = title + ' · SalingIsi'
    fetch('/api/auth/config').then(r => {
      if (!r.ok) throw Error()
      return r.json()
    }).then(configure).catch(() => fail('Gagal terhubung ke server.'))
  }, [title])

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const body = Object.fromEntries(new FormData(event.currentTarget))
    if (event.nativeEvent.submitter?.value === 'resend') {
      delete body.code
      body.resend = true
    }
    const demo = Boolean(body.uid)
    if (register && matched && body.program !== matched)
      return fail('Kode prodi pada NIM sesuai dengan ' + matched + '. Periksa kembali pilihanmu.')
    if (demo) body.uid = Number(body.uid)
    body.remember = body.remember === 'on'
    if (!login && body.password !== body.confirm) return fail('Konfirmasi kata sandi belum sama.')
    const action = demo ? 'demo' : register ? 'register' : reset ? 'reset' : 'login'
    wait(true)
    fail('')
    try {
      const res = await fetch('/api/auth/' + action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      const result = await res.json()
      if (!res.ok || !result.ok) return fail(result.error || 'Silakan coba lagi.')
      if (result.verification) {
        verify({ ...result, sent: Date.now() })
        countdown(60)
        return
      }
      if (result.recovery) setCode(result.recovery)
      else location.replace(destination)
    } catch {
      fail('Koneksi terputus. Periksa jaringan dan coba lagi.')
    } finally {
      wait(false)
    }
  }

  const illustrated = !code
  return (
    <main className={'auth-shell' + (illustrated ? ' auth-split' : '') + (register && !code ? ' auth-wide' : '')}>
      {illustrated ? <AuthScene reset={reset} register={register} /> : (
        <div className="brand"><img src="/logo.svg" alt="" />Saling<span>Isi</span></div>
      )}
      <section className="auth-card">
        {code ? (
          <>
            <KeyRound size={30} color="var(--accent)" />
            <h1>{reset ? 'Kata sandi diperbarui' : 'Akunmu siap'}</h1>
            <p>Simpan kode pemulihan ini di pengelola kata sandi. Kode hanya tampil sekali dan diperlukan jika kamu lupa kata sandi. Jangan bagikan kepada siapa pun.</p>
            <code>{code}</code>
            <a className="primary" href={reset ? '/login' + query : destination}>
              {reset ? 'Masuk dengan kata sandi baru' : 'Sudah saya simpan, lanjutkan'}
            </a>
          </>
        ) : !config ? (
          error ? <button onClick={() => location.reload()}>{error} Coba lagi</button> : <p>Memuat…</p>
        ) : (
          <>
            {illustrated && (
              <div className="auth-campus"><GraduationCap size={18} />{config.campus}</div>
            )}
            <div>
              <h1>{title}</h1>
              <p>{reset ? 'Masukkan kode pemulihan yang kamu simpan saat mendaftar atau terakhir mengatur ulang kata sandi.'
                : query ? 'Setelah masuk, kamu akan kembali ke riset untuk mengajak tukar.'
                : register ? 'Gunakan data mahasiswa dan email kampusmu.'
                : 'Selamat datang kembali! Masuk dengan akun kampusmu.'}</p>
            </div>
            <form onSubmit={submit} onChange={e => {
              if (['email', 'identifier'].includes(e.target.name)) { verify(null); fail('') }
            }}>
              {register ? (
                <>
                  <label>Nama lengkap<input name="name" placeholder="Nama sesuai kartu mahasiswa" required minLength={2} maxLength={80} autoComplete="name" /></label>
                  <div className="auth-pair">
                    <label>NIM
                      <input name="nim" required inputMode="numeric" pattern="[0-9]{10}"
                        maxLength={10} title="Masukkan 10 angka NIM" placeholder="10 angka"
                        value={nim} onChange={e => updateNim(e.target.value)}
                        aria-describedby="nim-help" />
                    </label>
                    <label>Email kampus<input name="email" type="email" required autoComplete="email" placeholder={'nama@' + config.domain} /></label>
                    <small id="nim-help" aria-live="polite">
                      {matched ? 'Kode ' + nim.slice(2, 6) + ' · ' + matched + '. Jurusan dan prodi dipilih otomatis.'
                        : nim.length >= 6 ? 'Kode belum terdaftar. Pilih jurusan dan prodi secara manual.'
                        : 'Urutan NIM terdiri dari 2 angka tahun masuk, 4 angka kode prodi, dan 4 angka nomor urut.'}
                    </small>
                    <label>Jurusan
                      <Select name="department" required value={department} onChange={e => { choose(e.target.value); selectProgram('') }}>
                        <option value="">Pilih jurusan</option>
                        {Object.keys(config.departments).map(d => <option key={d}>{d}</option>)}
                      </Select>
                    </label>
                    <label>Program studi
                      <Select name="program" required disabled={!department} value={program} onChange={e => selectProgram(e.target.value)}>
                        <option value="">Pilih program studi</option>
                        {config.programGroups[department]?.map(({ level, options }) => (
                          <optgroup key={level} label={level}>
                            {options.map(({ value, name }) => (
                              <option key={value} value={value}>{name}</option>
                            ))}
                          </optgroup>
                        ))}
                      </Select>
                    </label>
                    {program && (
                      <small className="chosen-program" aria-live="polite">
                        {config.programGroups[department]?.map(({ level, options }) => {
                          const selected = options.find(o => o.value === program)
                          return selected ? level + ' ' + selected.name : null
                        })}
                      </small>
                    )}
                  </div>
                </>
              ) : (
                <label>Email kampus atau NIM
                  <input name="identifier" required autoComplete="username" placeholder={'nama@' + config.domain} />
                </label>
              )}
              {reset && <label>Kode pemulihan<input placeholder="Masukkan kode pemulihan" name="recovery" required autoComplete="off" /></label>}
              <div className={register ? 'auth-pair' : 'auth-passwords'}>
                <Password label={reset ? 'Kata sandi baru' : 'Kata sandi'} name="password" login={login} />
                {!login && <Password label="Konfirmasi kata sandi" name="confirm" placeholder={reset ? 'Ulangi kata sandi baru' : undefined} />}
              </div>
              {!login && <small id="password-help">Gunakan 10–128 karakter untuk kata sandi.</small>}
              {login && <div className="auth-options">
                <label><input name="remember" type="checkbox" /> Ingat saya</label>
                <a href={'/forgot-password' + query}>Lupa kata sandi?</a>
              </div>}
              {verification && <div className="auth-verify">
                <p id="verify-help" role="status">{verification.local
                  ? 'Simulasi lokal. Lihat kode di terminal server.'
                  : 'Periksa email kampus dan folder spam.'} Kode berlaku 10 menit. Jangan bagikan kepada siapa pun.</p>
                <label>Kode verifikasi
                  <input key={verification.sent} name="code" required autoFocus
                    aria-describedby="verify-help" autoComplete="one-time-code" inputMode="numeric"
                    pattern="[0-9]{6}" maxLength={6} placeholder="6 digit"
                    onPaste={event => {
                      const digits = event.clipboardData.getData('text').replace(/[\s-]/g, '')
                      if (/^[0-9]{6}$/.test(digits)) {
                        event.preventDefault()
                        event.currentTarget.value = digits
                      }
                    }} />
                </label>
              </div>}
              {error && <p role="alert">{error}</p>}
              <button disabled={busy} className="primary">
                {busy ? 'Memproses…' : verification ? 'Verifikasi dan masuk' : register ? 'Kirim kode verifikasi' : reset ? 'Simpan kata sandi baru' : 'Masuk'}
                {illustrated && !busy && <ArrowRight size={18} />}
              </button>
              {verification && <button className="secondary" value="resend" formNoValidate disabled={busy || seconds > 0}>
                {seconds ? 'Kirim ulang dalam ' + seconds + ' detik' : 'Kirim ulang kode'}
              </button>}
            </form>
            {reset ? (
              <a className="auth-back" href={'/login' + query}>
                <ArrowLeft size={16} /> Kembali ke halaman masuk
              </a>
            ) : (
              <p className="auth-foot">
                {login ? 'Belum punya akun? ' : 'Sudah punya akun? '}
                <a href={(login ? '/register' : '/login') + query}>{login ? 'Daftar' : 'Masuk'}</a>
              </p>
            )}
            {login && config.demo.length > 0 && (
              <details>
                <summary>Coba akun demo lokal</summary>
                <form onSubmit={submit}>
                  <Select name="uid" aria-label="Akun demo">
                    {config.demo.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </Select>
                  <button disabled={busy} className="secondary">Masuk ke demo</button>
                </form>
              </details>
            )}
          </>
        )}
      </section>
      {query && <a href={'/' + query}>← Kembali ke riset tanpa masuk</a>}
    </main>
  )
}
