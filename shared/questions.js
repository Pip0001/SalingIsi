export const kinds = {
  grid: 'Kisi pilihan tunggal',
  multiGrid: 'Kisi kotak centang',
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
export const isGrid = type => type === 'grid' || type === 'multiGrid'
export const otherPrefix = 'Lainnya: '
export const isOther = v => typeof v === 'string' && v.startsWith(otherPrefix)
export const hasOptions = (type) => isGrid(type) || ['choice', 'multi', 'dropdown'].includes(type)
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
  Array.isArray(a) ? a.some(answered) : typeof a === 'string' && !!a.trim()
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
  if (q.section) {
    const { id, title, desc = '' } = q.section
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) || id === 'end')
      fail('ID bagian tidak valid.')
    spec.section = { id, title: clean(title, 160, 1), desc: clean(desc, 800) }
  }
  if (hasOptions(q.type)) {
    if (!Array.isArray(q.options) || q.options.length < 1 || q.options.length > maxChoices)
      fail('Gunakan 1–50 pilihan.')
    spec.options = q.options.map((v) => clean(v, 200, 1))
    if (new Set(spec.options.map((v) => v.toLowerCase())).size !== spec.options.length)
      fail('Pilihan jawaban harus berbeda.')
    if (isGrid(q.type)) {
      if (!Array.isArray(q.rows) || !q.rows.length || q.rows.length > 20 || spec.options.length > 12)
        fail('Kisi memerlukan 1–20 baris dan 1–12 kolom.')
      spec.rows = q.rows.map(row => clean(row, 200, 1))
      if (new Set(spec.rows).size !== spec.rows.length) fail('Nama baris harus berbeda.')
    }
    if (q.other === true && ['multi','choice'].includes(q.type)) {
      if (spec.options.some(o => /^lainnya(:|$)/i.test(o))) fail('Hapus pilihan tetap Lainnya terlebih dahulu.')
      spec.other = true
    }
    if (q.routes && ['choice','dropdown'].includes(q.type)) {
      if (!Array.isArray(q.routes) || q.routes.length > spec.options.length + Number(!!spec.other))
        fail('Periksa tujuan pilihan.')
      if (q.routes.some(Boolean)) spec.routes = q.routes.map(v => clean(v, 80))
    }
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
  if (isGrid(q.type)) {
    const row = { type: q.type === 'grid' ? 'choice' : 'multi', options: q.options, required: q.required }
    return Array.isArray(value) && value.length === q.rows.length &&
      value.every(v => checkAnswer(row, v))
  }
  const validOther = v => q.other && isOther(v) && v.length <= otherPrefix.length + 200 &&
    !!v.slice(otherPrefix.length).trim()
  if (q.type === 'multi') {
    if (
      !Array.isArray(value) ||
      value.length > q.options.length + Number(!!q.other) ||
      (q.other && value.filter(isOther).length > 1) ||
      new Set(value).size !== value.length ||
      value.some((v) => !q.options.includes(v) && !validOther(v))
    )
      return false
    return q.required === false || value.length > 0
  }
  if (typeof value !== 'string') return false
  const a = value.trim()
  if (!a) return q.required === false
  const options = categories(q)
  if (options) return options.includes(value) || !!validOther(value)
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
    questions: formSpec(form.questions),
    warnings,
  }
}

// A section starts on its first question. Stable IDs keep targets intact when questions move.
export function formSpec(questions) {
  const form = questions.map(questionSpec)
  const ids = new Map()
  form.forEach(({ section }, i) => {
    if (!section) return
    if (ids.has(section.id)) throw Error('ID bagian ganda.')
    ids.set(section.id, i)
  })
  let branching = false
  form.forEach(({ section, routes }, i) => {
    if (section) branching = false
    if (!routes) return
    if (branching) throw Error('Gunakan satu pertanyaan bercabang per bagian.')
    branching = true
    for (const target of routes)
      if (target && target !== 'end' && !(ids.get(target) > i))
        throw Error('Periksa tujuan pertanyaan ' + (i + 1) + '. Pilih bagian setelahnya.')
  })
  return form
}

export function visibleQuestions(questions, answers) {
  const visible = new Set()
  let target = ''
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i]
    if (!q.section && i && !visible.has(i - 1)) continue
    if (q.section && target && target !== q.section.id) continue
    if (q.section) target = ''
    visible.add(i)
    if (q.routes) {
      const v = answers[i]
      const index = q.other && isOther(v) ? q.options.length : q.options.indexOf(v)
      target = q.routes[index] || ''
    }
  }
  return visible
}

export function emptyAnswer(q) {
  if (isGrid(q.type)) return q.rows.map(() => q.type === 'multiGrid' ? [] : '')
  return q.type === 'multi' ? [] : ''
}

export function changeAnswer(questions, answers, index, value) {
  const next = questions.map((q, i) => i === index ? value : answers[i] ?? emptyAnswer(q))
  const visible = visibleQuestions(questions, next)
  return next.map((v, i) => visible.has(i) ? v : emptyAnswer(questions[i]))
}

export function resultColumns(questions) {
  return questions.flatMap((q, index) => isGrid(q.type)
    ? q.rows.map((row, j) => ({
        ...q, text: q.text + ' — ' + row, type: q.type === 'grid' ? 'choice' : 'multi',
        read: values => values[index][j],
      }))
    : [{ ...q, read: values => values[index] }])
}
