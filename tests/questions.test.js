import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { importForm, checkAnswer, questionSpec } from '../shared/questions.js'

test('Ekspor Apps Script dan impor lokal mempertahankan opsi serta status wajib', () => {
  let html
  const checkbox = {
    getTitle: () => 'Pilih mata kuliah',
    getType: () => 'CHECKBOX',
    asCheckboxItem() {
      return this
    },
    getHelpText: () => 'Pilih semua yang sesuai',
    isRequired: () => false,
    getChoices: () => ['Analisis', 'Basis data'].map((value) => ({ getValue: () => value })),
  }
  const form = {
    getTitle: () => 'Kuesioner kampus',
    getDescription: () => 'Sampel uji',
    getItems: () => [checkbox, { getTitle: () => 'Lampiran', getType: () => 'FILE_UPLOAD' }],
  }
  const api = {
    FormApp: {
      getActiveForm: () => form,
      getUi: () => ({
        showModalDialog: (output) => {
          html = output.html
        },
      }),
    },
    HtmlService: {
      createHtmlOutput: (html) => ({
        html,
        setWidth() {
          return this
        },
        setHeight() {
          return this
        },
      }),
    },
    Utilities: {
      Charset: { UTF_8: 'utf8' },
      base64Encode: (s) => Buffer.from(s).toString('base64'),
    },
  }
  const code = readFileSync(new URL('../src/GoogleForms.gs', import.meta.url), 'utf8')
  runInNewContext(code + '\neksporSalingIsi()', api)
  const { questions, warnings } = importForm(
    Buffer.from(html.match(/base64,([^"]+)/)[1], 'base64').toString(),
  )
  assert.equal(warnings.length, 1)
  assert.deepEqual(questions[0].options, ['Analisis', 'Basis data'])
  assert.equal(questions[0].required, false)
  assert.equal(questions[0].type, 'multi')
  assert.equal(checkAnswer(questions[0], []), true)
  assert.equal(checkAnswer(questions[0], ['Analisis', 'Analisis']), false)
  assert.equal(checkAnswer(questions[0], ['Salah']), false)
})

test('Jenis baru memvalidasi format, kewajiban dan batas skala', () => {
  for (const [type, ok, bad] of [
    ['short', 'A', ' '],
    ['text', 'B', ' '],
    ['multi', ['A', 'B'], []],
    ['choice', 'A', 'C'],
    ['dropdown', 'B', 'X'],
    ['scale', '0', '11'],
    ['rating', '5', '0'],
    ['number', '-2.5', 'Inf'],
    ['time', '23:59', '24:00'],
    ['date', '2024-02-29', '2025-02-29'],
    ['email', 'a@kampus.id', 'a@'],
  ]) {
    const q = questionSpec({ type, text: 'Pertanyaan', options: ['A', 'B'], low: 0, high: 10 }, 0)
    assert.equal(checkAnswer(q, ok), true, type)
    assert.equal(checkAnswer(q, bad), false, type)
  }
  assert.throws(() => importForm('{}'))
  assert.throws(() => questionSpec({ type: 'scale', text: 'Skala', high: 35 }, 0))
  assert.equal(checkAnswer({ type: 'scale' }, '6'), false)
})
