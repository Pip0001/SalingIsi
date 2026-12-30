import React, { useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'

export function posterUrl(key) {
  return key ? '/api/poster/' + key : null
}

export function Poster({ study, src = posterUrl(study.poster), compact = false, onView }) {
  if (!src) return null
  const url = compact ? src + '/small' : src
  const label = 'Poster ' + study.title
  if (compact) {
    const content = <>
      <img className="poster-blur" src={url} loading="lazy" alt="" />
      <img src={url} loading="lazy" alt={label} />
    </>
    return onView
      ? <button className="poster-card" onClick={onView} aria-label={'Lihat detail ' + study.title}>{content}</button>
      : <a className="poster-card" href={src} target="_blank" rel="noreferrer">{content}</a>
  }
  const image = <img className="poster-full" src={url} alt={label} />
  return src.startsWith('data:') ? image : (
    <a href={src} target="_blank" rel="noreferrer" title="Buka poster ukuran penuh">{image}</a>
  )
}

export function PosterPicker({ src, onChange, loading, setLoading }) {
  const input = useRef(null)
  const [error, setError] = useState('')
  async function choose(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 ** 2)
      return setError('Pilih JPG, PNG atau WebP berukuran maksimal 5 MB.')
    setLoading(true)
    try {
      const value = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const image = new Image()
      image.src = value
      await image.decode()
      if (image.naturalWidth * image.naturalHeight > 25000000)
        return setError('Resolusi terlalu besar. Maksimal 25 megapiksel.')
      onChange(value)
    } catch {
      setError('Gambar tidak dapat dibuka. Coba file lain.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="poster-picker">
      <strong>Poster riset <small>(opsional)</small></strong>
      <small>JPG, PNG atau WebP hingga 5 MB. Rasio 16:9 paling pas untuk kartu.</small>
      <input hidden ref={input} type="file" aria-label="Poster riset" onChange={choose}
        accept="image/jpeg,image/png,image/webp" />
      {src && <img className="poster-full" src={src} alt="Pratinjau poster" />}
      <div>
        <button type="button" className="secondary" disabled={loading} onClick={() => input.current.click()}>
          <ImagePlus size={17} /> {loading ? 'Memuat…' : src ? 'Ganti poster' : 'Pilih poster'}
        </button>
        {src && <button type="button" className="link dangerlink" disabled={loading}
          onClick={() => { onChange(null); setError('') }}><Trash2 size={16} /> Hapus poster</button>}
      </div>
      {error && <small role="alert">{error}</small>}
    </div>
  )
}
