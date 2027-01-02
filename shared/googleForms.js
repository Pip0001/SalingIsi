import { importForm, questionSpec } from './questions.js'

export function editorId(link) {
  const url = URL.parse(link.trim())
  const match = url?.pathname.match(/^\/forms\/(?:u\/\d+\/)?d\/([\w-]+)\/edit\/?$/)
  if (!match || url.origin !== 'https://docs.google.com' || url.username || url.password)
    throw Error('Salin URL dari bilah alamat saat mengedit Google Forms (…/d/ID/edit), bukan tautan responden.')
  return match[1]
}

export function convertGoogleForm(form) {
  const questions = [], warnings = []
  let section, note = ''
  for (const [index, item] of (form.items || []).entries()) {
    const title = item.title?.trim() || 'Pertanyaan ' + (index + 1)
    const warn = message => warnings.push(title + ' — ' + message)
    if (item.pageBreakItem) {
      if (section) warnings.push(section.title + ' — Bagian kosong dilewati.')
      section = { id: 's' + (item.itemId || index), title: title.slice(0,160), desc: (item.description || '').slice(0,800) }
      note = ''
      continue
    }
    if (item.textItem) {
      note = [item.title, item.description].filter(Boolean).join(' · ')
      warn('Teks menjadi petunjuk.')
      continue
    }
    const group = item.questionGroupItem
    if (item.questionItem?.image || group?.image) warn('Gambar tidak disalin.')
    const grid = group?.grid
    for (const q of grid ? [group.questions[0]] : group?.questions || [item.questionItem?.question]) {
      const field = {
        text: title, section,
        help: [note, item.description].filter(Boolean).join('\n'),
        required: !!q?.required,
      }
      const choice = q?.choiceQuestion || grid?.columns
      if (choice) {
        field.type = { RADIO: 'choice', CHECKBOX: 'multi', DROP_DOWN: 'dropdown' }[choice.type]
        if (grid) {
          field.type = choice.type === 'CHECKBOX' ? 'multiGrid' : 'grid'
          field.rows = group.questions.map(row => row.rowQuestion.title)
          if (group.questions.some(row => !!row.required !== field.required)) {
            field.required = false
            warn('Status wajib berbeda per baris. Periksa kembali kisi opsional ini.')
          }
        }
        field.options = []
        field.routes = []
        let otherRoute = ''
        for (const option of choice.options || []) {
          if (option.image) warn('Gambar pilihan tidak disalin.')
          let route = option.goToSectionId ? 's' + option.goToSectionId : ''
          if (option.goToAction === 'SUBMIT_FORM') route = 'end'
          else if (option.goToAction && option.goToAction !== 'NEXT_SECTION') warn('Rute khusus dilewati.')
          if (option.isOther && ['choice','multi'].includes(field.type)) {
            field.other = true
            otherRoute = route
          } else {
            field.options.push(option.isOther ? 'Lainnya' : option.value)
            field.routes.push(route)
          }
        }
        if (field.other) field.routes.push(otherRoute)
      } else if (q?.textQuestion) field.type = q.textQuestion.paragraph ? 'text' : 'short'
      else if (q?.scaleQuestion) {
        const { low = 0, high, lowLabel = '', highLabel = '' } = q.scaleQuestion
        Object.assign(field, { type: 'scale', low, high, left: lowLabel, right: highLabel })
      } else if (q?.ratingQuestion) {
        Object.assign(field, { type: 'rating', high: q.ratingQuestion.ratingScaleLevel })
        if (q.ratingQuestion.iconType !== 'STAR') warn('Rating ditampilkan sebagai bintang.')
      } else if (q?.dateQuestion && !q.dateQuestion.includeTime) {
        field.type = 'date'
        if (!q.dateQuestion.includeYear) warn('Tanggal akan meminta tahun.')
      } else if (q?.timeQuestion && !q.timeQuestion.duration) field.type = 'time'
      else {
        warn((q?.fileUploadQuestion ? 'Unggahan file' : 'Item') + ' dilewati. Periksa secara manual.')
        continue
      }
      try {
        questions.push(questionSpec(field, questions.length))
        section = undefined
      } catch (err) {
        warn('Dilewati. ' + err.message)
      }
    }
  }
  if (section) warnings.push(section.title + ' — Bagian kosong dilewati.')
  let branched = false
  questions.forEach((q, i) => {
    if (q.section) branched = false
    if (!q.routes) return
    q.routes = q.routes.map(id => {
      if (!id) return ''
      if (!branched && (id === 'end' || questions.some((t,j) => j > i && t.section?.id === id))) return id
      warnings.push(q.text + ' — Rute mundur, ganda atau tanpa tujuan diganti dengan urutan biasa.')
      return ''
    })
    if (q.routes.some(Boolean)) branched = true
  })
  if (!questions.length) throw Error('Tidak ada pertanyaan yang didukung. ' + warnings.slice(0, 3).join(' '))
  return importForm(JSON.stringify({
    format: 'SalingIsi-GForms-1', title: form.info?.title || form.info?.documentTitle || '',
    desc: form.info?.description || '', questions, warnings,
  }))
}
