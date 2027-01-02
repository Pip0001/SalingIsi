import test from 'node:test'
import assert from 'node:assert/strict'
import { testStore } from './database.js'
import { changeAnswer, checkAnswer, emptyAnswer, formSpec, visibleQuestions, resultColumns } from '../shared/questions.js'

const questions = formSpec([
  { text:'Pakai aplikasi?', type:'choice', options:['Ya','Tidak'], other:true, routes:['','s2','end'] },
  { text:'Versi?', type:'short', required:false },
  { text:'Nilai layanan', section:{ id:'s1', title:'Pengguna' }, type:'grid', rows:['UI','UX'], options:['A','B'] },
  { text:'Pilih', section:{ id:'s2', title:'Umum' }, type:'multiGrid', rows:['A','B'], options:['X','Y'] },
])
test('Cabang berjalan di akhir bagian dan mengosongkan respons lama', () => {
  const values = changeAnswer(questions, ['Ya','1',['A','B'],[['X'],['Y']]], 0, 'Tidak')
  assert.deepEqual(values, ['Tidak','1',['',''],[['X'],['Y']]])
  assert.deepEqual([...visibleQuestions(questions,values)], [0,1,3])
  assert.deepEqual([...visibleQuestions(questions,['Lainnya: Android'])], [0,1])
  assert.deepEqual(resultColumns(questions).map(c => c.read(values)),['Tidak','1','','',['X'],['Y']])
  assert.throws(() => formSpec([...questions.slice(1), questions[0]]), /tujuan/)
  assert.throws(() => formSpec([questions[0],...questions]), /bercabang/)
})
test('Kisi wajib per baris dan hanya satu opsi bebas per jawaban', () => {
  assert.equal(checkAnswer(questions[2],['A','']),false)
  assert.equal(checkAnswer(questions[3],[['X','Y'],['Y']]),true)
  assert.equal(checkAnswer(questions[3],[['X','X'],['Y']]),false)
  assert.equal(checkAnswer(questions[3],emptyAnswer(questions[3])),false)
  const multi = {type:'multi',options:['A'],other:true}
  assert.ok(checkAnswer(multi,['A','Lainnya: B']))
  assert.ok(!checkAnswer(multi,['Lainnya: B','Lainnya: C']))
  assert.ok(!checkAnswer(multi,['Lainnya:  ']))
})
test('Server hanya menyimpan jawaban di jalur aktif, termasuk saat klien mengirim nilai tersembunyi', async t => {
  const db = await testStore(t)
  await db.start('a',1)
  await db.start('b',2)
  const data = { as:1, type:'survey',title:'Uji fitur',desc:'Pengalaman pengguna',target:4,minutes:5,questions }
  const {id} = (await db.act('a','create',data)).studies[0]
  const send = answers => db.act('b','volunteer',{as:2,id,consent:true,answers})
  await assert.rejects(send(['Ya','',['','B'],[['X'],['Y']]]),/nomor 3/)
  await send(['Tidak','',['A','B'],[['X'],['Y']]])
  const study = (await db.state(1)).studies.find(s => s.id===id)
  assert.deepEqual(study.results[0].values,['Tidak','',['',''],[['X'],['Y']]])
})
