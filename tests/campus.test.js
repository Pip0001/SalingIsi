import test from 'node:test'
import assert from 'node:assert/strict'
import { departments, programs, programGroups, currentProgram } from '../server/campus.js'

test('PCR memiliki 14 Sarjana Terapan dan satu Magister Terapan di tiga jurusan', () => {
  assert.equal(programs.length, 15)
  assert.deepEqual(Object.values(departments).map(items => items.length), [5, 3, 7])
  const groups = Object.values(programGroups).flat()
  const count = level => groups.filter(g => g.level === level).flatMap(g => g.options).length
  assert.equal(count('Sarjana Terapan'), 14)
  assert.equal(count('Magister Terapan'), 1)
  assert.ok(departments['Teknologi Informasi'].includes('Teknik Komputer (Magister Terapan)'))
  assert.ok(departments['Teknologi Industri'].includes('Teknik Elektronika'))
  assert.ok(!programs.includes('Teknik Elektronika Telekomunikasi'))
  assert.equal(currentProgram('Teknik Elektronika Telekomunikasi'), 'Teknik Elektronika')
  assert.equal(currentProgram('Teknologi Rekayasa Jaringan Telekomunikasi'), 'Teknologi Rekayasa Jaringan Telekomunikasi')
})
