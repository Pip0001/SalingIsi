import React, { useEffect, useRef, createContext, useContext } from 'react'
import {
  X,
  ClipboardList,
  MonitorSmartphone,
  Clock3,
  ArrowRightLeft,
  Inbox,
  UsersRound,
  ChevronDown,
  CircleHelp,
} from 'lucide-react'

export const Context = createContext(null)
export const useSite = () => useContext(Context)
export const types = { survey: 'Kuesioner', app: 'Uji Aplikasi' }
export const date = (t) =>
  new Date(t).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
export function Avatar({ id, size = 34 }) {
  if (id === 17)
    return (
      <span className="avatar initials" aria-hidden="true" style={{ width: size, height: size }}>
        NW
      </span>
    )
  return (
    <span
      aria-hidden="true"
      className="avatar"
      style={{
        width: size,
        height: size,
        backgroundPosition:
          (((id - 1) % 4) * 100) / 3 + '% ' + (Math.floor((id - 1) / 4) * 100) / 3 + '%',
      }}
    />
  )
}
export function Person({ id, detail = false }) {
  const { user } = useSite(),
    p = user(id)
  return (
    <div className={'person' + (detail ? ' full' : '')}>
      <Avatar id={id} size={detail ? 40 : 27} />
      <div>
        <strong>{p.name}</strong>
        <span>{p.program}</span>
      </div>
    </div>
  )
}
export function Label({ s }) {
  const Icon = s.type === 'survey' ? ClipboardList : MonitorSmartphone
  return (
    <span className={'label ' + s.type}>
      <Icon size={15} />
      {types[s.type]}
    </span>
  )
}
export function Time({ s }) {
  return (
    <span className="time">
      <Clock3 size={15} />
      {s.minutes} menit
    </span>
  )
}
export function Progress({ s }) {
  return (
    <div className="progress" title={s.held + ' slot sedang dipakai untuk pertukaran aktif'}>
      <span>
        <UsersRound size={16} />
        <span>
          <b>{s.count}</b>/{s.target} responden
        </span>
      </span>
      <div>
        <i style={{ width: (100 * s.count) / s.target + '%' }} />
      </div>
    </div>
  )
}
export function Empty({ title, body, children, icon: Icon = Inbox }) {
  return (
    <div className="empty">
      <div className="bigicon">
        <Icon size={28} />
      </div>
      <h3>{title}</h3>
      <p>{body}</p>
      {children}
    </div>
  )
}
export function Modal({ title, children, wide = false, onClose }) {
  const { close } = useSite(),
    ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    document.body.classList.add('modal-open')
    return () => {
      el.close()
      document.body.classList.remove('modal-open')
    }
  }, [])
  const quit = onClose || close
  return (
    <dialog
      className={wide ? 'wide' : ''}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        quit()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) quit()
      }}
      aria-labelledby="modal-title"
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          <h2 id="modal-title">{title}</h2>
          <button aria-label="Tutup" className="iconbtn" onClick={quit}>
            <X size={21} />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
      </div>
    </dialog>
  )
}
export function Select({ children, ...props }) {
  return (
    <span className="selectwrap">
      <select {...props}>{children}</select>
      <ChevronDown size={17} />
    </span>
  )
}
export function Hint({ children }) {
  return (
    <div className="hint">
      <CircleHelp size={18} />
      <div>{children}</div>
    </div>
  )
}
export function SwitchButton({ id, children, primary = false }) {
  const { switchTo } = useSite()
  return (
    <button className={primary ? 'primary' : 'secondary'} onClick={() => switchTo(id, 'tukar')}>
      <ArrowRightLeft size={17} />
      {children}
    </button>
  )
}
export function Confirm({ dialog }) {
  const { close, act, busy } = useSite()
  return (
    <Modal title={dialog.title}>
      <p>{dialog.text}</p>
      <div className="actions">
        <button className="secondary" onClick={close}>
          Kembali
        </button>
        <button
          disabled={busy}
          className={dialog.danger ? 'danger' : 'primary'}
          onClick={() => act(dialog.action, dialog.data, { msg: dialog.msg })}
        >
          {dialog.confirm}
        </button>
      </div>
    </Modal>
  )
}
