import test from 'node:test'
import assert from 'node:assert/strict'
import { sus, tasks, protocol, summarize, csv, median } from '../shared/ux.js'

test('SUS membalik butir genap dan menolak skor tidak lengkap', () => {
  assert.equal(sus([5,1,5,1,5,1,5,1,5,1]),100)
  assert.equal(sus([1,5,1,5,1,5,1,5,1,5]),0)
  assert.equal(sus(Array(10).fill(3)),50)
  for (const v of [[],Array(9).fill(3),Array(10).fill(0),Array(10).fill(1.5)]) assert.throws(()=>sus(v))
})
test('Rekap UX memisahkan tugas dilewati, bantuan dan SUS kosong', () => {
  const record = (id,status,seconds) => ({id,protocol,consent:true,device:'Ponsel',ratings:null,
    results:tasks.map(()=>({status,seconds,note:' =test'}))})
  const a = record('P01','Mandiri',10)
  a.ratings = Array(10).fill(3)
  const skipped = record('P04','Tidak diuji',null)
  assert.throws(()=>summarize([skipped]))
  skipped.results[1] = a.results[1]
  const data = [a,record('P02','Mandiri',20),record('P03','Dibantu',100),skipped]
  const {mean,rows} = summarize(data)
  assert.equal(mean,50)
  assert.equal(rows[0].time,15)
  assert.equal(rows[0].rate,200/3)
  assert.equal(median([]),null)
  assert.throws(()=>summarize([a,a]))
  assert.throws(()=>summarize([{...a,consent:false}]))
  assert.ok(csv(data).includes("' =test"))
})
