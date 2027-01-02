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
  let section = ''
  for (const [index, item] of (form.items || []).entries()) {
    const title = item.title?.trim() || 'Pertanyaan ' + (index + 1)
    const warn = message => warnings.push(title + ' — ' + message)
    if (item.pageBreakItem || item.textItem) {
      section = [item.title, item.description].filter(Boolean).join(' · ')
      warn('Bagian menjadi petunjuk, tanpa pemisah halaman.')
      continue
    }
    const group = item.questionGroupItem
    if (group?.grid) warn('Kisi dipecah per baris.')
    if (item.questionItem?.image || group?.image) warn('Gambar tidak disalin.')
    for (const q of group?.questions || [item.questionItem?.question]) {
      const field = {
        text: q?.rowQuestion ? title + ' — ' + q.rowQuestion.title : title,
        help: [section, item.description].filter(Boolean).join('\n'),
        required: !!q?.required,
      }
      const choice = q?.choiceQuestion || group?.grid?.columns
      if (choice) {
        field.type = { RADIO: 'choice', CHECKBOX: 'multi', DROP_DOWN: 'dropdown' }[choice.type]
        field.options = (choice.options || []).map(option => {
          if (option.isOther) warn('Lainnya menjadi pilihan tetap.')
          if (option.image) warn('Gambar pilihan tidak disalin.')
          if (option.goToAction || option.goToSectionId) warn('Percabangan tidak disalin.')
          return option.isOther ? 'Lainnya' : option.value
        })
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
      } catch (err) {
        warn('Dilewati. ' + err.message)
      }
    }
  }
  if (!questions.length) throw Error('Tidak ada pertanyaan yang didukung. ' + warnings.slice(0, 3).join(' '))
  return importForm(JSON.stringify({
    format: 'SalingIsi-GForms-1', title: form.info?.title || form.info?.documentTitle || '',
    desc: form.info?.description || '', questions, warnings,
  }))
}
