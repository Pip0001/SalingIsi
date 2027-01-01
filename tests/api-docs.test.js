import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { testStore } from './database.js'

test('Contoh JSON dokumentasi API membuat riset dan mengirim jawaban', async t => {
  const guide = readFileSync(new URL('../docs/api.md', import.meta.url), 'utf8')
  const [study, submission] = Array.from(guide.matchAll(/```json\n([\s\S]*?)\n```/g), m => JSON.parse(m[1]))
  const store = await testStore(t)
  await store.start('owner', study.as)
  await store.start('student', submission.as)
  const state = await store.act('owner', 'create', study)
  const { id } = state.studies.find(s => s.title === study.title)
  await store.act('student', 'volunteer', { ...submission, id })
  const updated = (await store.state(study.as)).studies.find(s => s.id === id)
  assert.deepEqual(updated.results[0].values, submission.answers)
})
