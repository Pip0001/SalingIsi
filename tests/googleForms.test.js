import test from 'node:test'
import assert from 'node:assert/strict'
import { editorId, convertGoogleForm } from '../shared/googleForms.js'

test('Hanya menerima ID editor Google Forms, tanpa parameter tautan', () => {
  assert.equal(editorId('https://docs.google.com/forms/u/1/d/ABC_2-y/edit?usp=drive#part'), 'ABC_2-y')
  for (const url of ['https://forms.gle/a', 'https://docs.google.com/forms/d/e/a/viewform',
    'https://docs.google.com.fake.test/forms/d/id/edit', 'http://docs.google.com/forms/d/id/edit', ''])
    assert.throws(() => editorId(url), /mode|mengedit/)
})

const item = question => ({ title: 'Pertanyaan', questionItem: { question } })
test('Konversi Forms API menjaga urutan, skala nol, petunjuk bagian, kisi dan peringatan', () => {
  const data = convertGoogleForm({ info: { title: 'Riset', description: 'Deskripsi' }, items: [
    { title: 'Profil', pageBreakItem: {} },
    item({ textQuestion: {}, required: true }), item({ textQuestion: { paragraph: true } }),
    ...['RADIO','CHECKBOX','DROP_DOWN'].map(type => item({
      choiceQuestion: { type, options: [{ value: 'Ya' }, { isOther: true }] },
    })),
    item({ scaleQuestion: { high: 7, lowLabel: 'Buruk' } }),
    item({ ratingQuestion: { ratingScaleLevel: 4, iconType: 'STAR' } }),
    item({ dateQuestion: { includeYear: true } }), item({ timeQuestion: {} }),
    { title: 'Kisi', questionGroupItem: {
      grid: { columns: { type: 'CHECKBOX', options: [{ value: 'A' }] } },
      questions: ['Satu','Dua'].map(title => ({ rowQuestion: { title } })),
    } },
    item({ fileUploadQuestion: {} }), item({ timeQuestion: { duration: true } }),
  ] })
  assert.deepEqual(data.questions.map(q => q.type), ['short','text','choice','multi','dropdown','scale','rating','date','time','multi','multi'])
  assert.equal(data.questions[0].required, true)
  assert.equal(data.questions[1].required, false)
  assert.equal(data.questions[1].help, 'Profil')
  assert.equal(data.questions[5].low, 0)
  assert.equal(data.questions[5].left, 'Buruk')
  assert.equal(data.questions.at(-1).text, 'Kisi — Dua')
  assert.ok(data.warnings.some(w => w.includes('Unggahan')))
})
test('Form kosong dan impor melebihi batas ditolak tanpa pemotongan diam-diam', () => {
  assert.throws(() => convertGoogleForm({}), /Tidak ada/)
  assert.throws(() => convertGoogleForm({ items: Array(61).fill(item({ textQuestion: {} })) }), /60/)
})
