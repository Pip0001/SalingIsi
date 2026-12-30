import config from '../config/campus.json' with { type: 'json' }

export const { name: campus, shortName, programCodes } = config
// Keep existing stored program names stable across display changes.
export const programGroups = Object.fromEntries(
  Object.entries(config.departments).map(([department, levels]) => [
    department,
    Object.entries(levels).map(([level, names]) => ({
      level,
      options: names.map(name => ({
        name,
        value: level === 'Sarjana Terapan' ? name : name + ' (' + level + ')',
      })),
    })),
  ]),
)
export const departments = Object.fromEntries(
  Object.entries(programGroups).map(([department, groups]) => [
    department, groups.flatMap(group => group.options.map(option => option.value)),
  ]),
)
export const programs = Object.values(departments).flat()
export const domain = (process.env.CAMPUS_EMAIL_DOMAIN || config.emailDomain).trim().toLowerCase()
if (new Set(programs).size !== programs.length || !programs.length)
  throw Error('Nama program studi harus unik dan daftar tidak boleh kosong.')
for (const [code, program] of Object.entries(programCodes)) {
  if (!/^\d{4}$/.test(code) || !programs.includes(program))
    throw Error('Periksa kode prodi ' + code + ' di config/campus.json.')
}

export function currentProgram(value) {
  return Object.hasOwn(config.aliases ?? {}, value) ? config.aliases[value] : value
}

export function checkStudentNumber(nim, program) {
  if (!/^\d{10}$/.test(nim)) return 'NIM harus terdiri dari 10 angka.'
  const code = nim.slice(2, 6)
  if (programCodes[code] && programCodes[code] !== program)
    return 'Kode ' + code + ' pada NIM adalah kode ' + programCodes[code] + '.'
  const known = Object.keys(programCodes).filter(c => programCodes[c] === program)
  if (known.length && !known.includes(code))
    return 'Periksa NIM. Kode prodi ' + program + ' adalah ' + known.join(' atau ') + '.'
  return ''
}
