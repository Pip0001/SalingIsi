export const kinds = {
  short: 'Jawaban singkat',
  text: 'Paragraf',
  choice: 'Pilihan tunggal',
  multi: 'Kotak centang',
  dropdown: 'Dropdown',
  scale: 'Skala linear',
  rating: 'Rating bintang',
  number: 'Angka',
  email: 'Email',
  date: 'Tanggal',
  time: 'Waktu',
}
export const hasOptions = (type) => ['choice', 'multi', 'dropdown'].includes(type)
export const limit = 60
export const maxChoices = 50
export const legacyScale = { low: 1, high: 5, left: 'Sangat tidak setuju', right: 'Sangat setuju' }
export function categories(q) {
  if (hasOptions(q.type)) return q.options
  if (q.type === 'scale' || q.type === 'rating') {
    const low = q.low ?? 1
    return Array.from({ length: (q.high ?? 5) - low + 1 }, (_, i) => String(low + i))
  }
  return null
}
export const answered = (a) =>
  Array.isArray(a) ? a.length > 0 : typeof a === 'string' && !!a.trim()
export function questionSpec(q, index) {
  const fail = (msg) => {
    throw new Error('Pertanyaan ' + (index + 1) + ' — ' + msg)
  }
  if (!q || typeof q.type !== 'string' || !Object.hasOwn(kinds, q.type))
    fail('Jenis pertanyaan belum didukung.')
  const clean = (v, n, min = 0) => {
    if (typeof v !== 'string' || v.trim().length < min || v.trim().length > n)
      fail('Isi teks sepanjang ' + min + '–' + n + ' karakter.')
    return v.trim()
  }
  const spec = { type: q.type, text: clean(q.text, 500, 1), required: q.required !== false }
  if (q.help) spec.help = clean(q.help, 800)
  if (hasOptions(q.type)) {
    if (!Array.isArray(q.options) || q.options.length < 1 || q.options.length > maxChoices)
      fail('Gunakan 1–50 pilihan.')
    spec.options = q.options.map((v) => clean(v, 200, 1))
    if (new Set(spec.options.map((v) => v.toLowerCase())).size !== spec.options.length)
      fail('Pilihan jawaban harus berbeda.')
  }
  if (q.type === 'scale' || q.type === 'rating') {
    spec.low = q.type === 'rating' ? 1 : (q.low ?? 1)
    spec.high = q.high ?? 5
    if (
      ![0, 1].includes(spec.low) ||
      !Number.isInteger(spec.high) ||
      spec.high < 2 ||
      spec.high > 10
    )
      fail('Rentang skala tidak valid.')
    if (q.type === 'scale') {
      spec.left = clean(q.left ?? legacyScale.left, 100)
      spec.right = clean(q.right ?? legacyScale.right, 100)
    }
  }
  return spec
}
export function checkAnswer(q, value) {
  if (q.type === 'multi') {
    if (
      !Array.isArray(value) ||
      value.length > q.options.length ||
      new Set(value).size !== value.length ||
      value.some((v) => !q.options.includes(v))
    )
      return false
    return q.required === false || value.length > 0
  }
  if (typeof value !== 'string') return false
  const a = value.trim()
  if (!a) return q.required === false
  const options = categories(q)
  if (options) return options.includes(a)
  switch (q.type) {
    case 'short':
      return a.length <= 300
    case 'text':
      return a.length <= 1500 && (q.required !== undefined || a.length >= 5)
    case 'email':
      return a.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a)
    case 'number':
      return (
        a.length <= 100 && /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(a) && Number.isFinite(+a)
      )
    case 'date':
      return (
        /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(a) &&
        Number.isFinite(Date.parse(a)) &&
        new Date(a).toISOString().slice(0, 10) === a
      )
    case 'time':
      return /^([01]\d|2[0-3]):[0-5]\d$/.test(a)
    default:
      return false
  }
}
export function importForm(raw) {
  const form = JSON.parse(raw)
  if (
    form?.format !== 'SalingIsi-GForms-1' ||
    typeof form.title !== 'string' ||
    typeof form.desc !== 'string' ||
    !Array.isArray(form.questions)
  )
    throw new Error('Gunakan JSON dari skrip ekspor SalingIsi.')
  if (!form.questions.length || form.questions.length > limit)
    throw new Error('Impor membutuhkan 1–60 pertanyaan yang didukung.')
  const warnings = Array.isArray(form.warnings)
    ? form.warnings.filter((v) => typeof v === 'string')
    : []
  if (form.title.length > 100 || form.desc.length > 800)
    warnings.push('Judul atau deskripsi dipersingkat. Periksa teks sebelum terbit.')
  return {
    title: form.title.slice(0, 100),
    desc: form.desc.slice(0, 800),
    questions: form.questions.map(questionSpec),
    warnings,
  }
}
