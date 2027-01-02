export const protocol = 'SalingIsi-UX-1.5.0'
export const tasks = [
  ['Cari mitra', 'Sebagai Raka, cari riset Nadia tentang pengaruh AI. Tawarkan riset LMS milikmu agar kalian bisa saling membantu.', 'Ajakan untuk Nadia tercatat sebagai menunggu. Tidak perlu menunggu balasan.'],
  ['Isi sukarela', 'Bantu riset tentang e-wallet tanpa meminta responden balik. Gunakan jawaban rekaan.', 'Konfirmasi jawaban sukarela muncul.'],
  ['Buat riset', 'Terbitkan kuesioner individu tentang kenyamanan belajar. Sediakan pilihan Ya, Tidak, serta ruang untuk jawaban lain pada pertanyaan yang sama.', 'Riset terbit dan menyediakan isian bebas pada opsi Lainnya.'],
  ['Undang anggota', 'Jadikan riset LMS milik Raka sebagai riset kelompok bernama Lab UX dan ajak Nara Wijaya bergabung.', 'Nara tercantum sebagai anggota yang menunggu persetujuan.'],
  ['Impor pertanyaan', 'Buat draf baru memakai berkas contoh dari moderator. Tunjukkan pertanyaan hasil impor tanpa menerbitkan riset.', 'Editor menampilkan pertanyaan “Di mana kamu belajar?” dari JSON.'],
]
export const statements = [
  'Saya ingin sering menggunakan SalingIsi.',
  'Saya merasa SalingIsi lebih rumit daripada yang seharusnya.',
  'Saya merasa SalingIsi mudah digunakan.',
  'Saya membutuhkan bantuan orang yang mengerti teknologi untuk menggunakan SalingIsi.',
  'Saya merasa berbagai fungsi SalingIsi bekerja dengan baik satu sama lain.',
  'Saya merasa banyak hal di SalingIsi tidak konsisten.',
  'Saya membayangkan kebanyakan orang akan cepat belajar menggunakan SalingIsi.',
  'Saya merasa SalingIsi sangat merepotkan untuk digunakan.',
  'Saya merasa percaya diri saat menggunakan SalingIsi.',
  'Saya perlu mempelajari banyak hal sebelum bisa mulai menggunakan SalingIsi.',
]
export const outcomes = ['Mandiri','Dibantu','Gagal','Tidak diuji']
export function sus(values) {
  if (!Array.isArray(values) || values.length !== 10 ||
      !values.every(v => Number.isInteger(v) && v >= 1 && v <= 5)) throw Error('SUS tidak lengkap.')
  return values.reduce((sum,v,i) => sum + (i % 2 ? 5-v : v-1), 0) * 2.5
}
export function median(values) {
  if (!values.length) return null
  const sorted = [...values].sort((a,b) => a-b)
  const k = Math.floor(sorted.length/2)
  return (sorted[k]+sorted[sorted.length-1-k])/2
}
export function validate(data) {
  const bad = () => { throw Error('Berkas sesi tidak valid atau versinya berbeda.') }
  if (data?.protocol !== protocol || data.consent !== true ||
    typeof data.id !== 'string' || !/^P[0-9]{2,4}$/.test(data.id) ||
    !['Ponsel','Laptop','Tablet'].includes(data.device) ||
    !Array.isArray(data.results) || data.results.length !== tasks.length) bad()
  for (const r of data.results) {
    if (!outcomes.includes(r?.status) || typeof r.note !== 'string' || r.note.length > 350 ||
        (r.status === outcomes[3] ? r.seconds !== null :
          !Number.isFinite(r.seconds) || r.seconds < 0 || r.seconds > 86400)) bad()
  }
  if (!data.results.some(r => r.status !== outcomes[3])) bad()
  if (data.ratings !== null) sus(data.ratings)
  return data
}
export function summarize(records) {
  if (new Set(records.map(r => validate(r).id)).size !== records.length)
    throw Error('Kode peserta ganda. Pilih satu file per peserta.')
  const scores = records.filter(r => r.ratings).map(r => sus(r.ratings))
  return {
    scores, mean: scores.length ? scores.reduce((a,b)=>a+b,0)/scores.length : null,
    rows: tasks.map((task,i) => {
      const all = records.map(r => r.results[i])
      const counts = outcomes.map(s => all.filter(r => r.status === s).length)
      const n = all.length - counts[3]
      return { counts, n, rate: n ? counts[0]*100/n : null,
        time: median(all.filter(r => r.status === outcomes[0]).map(r => r.seconds)) }
    }),
  }
}
export function csv(records) {
  const header = ['Kode','Perangkat',...tasks.flatMap(([name])=>[name,name+' (detik)',name+' (catatan)']),
    ...statements.map((_,i)=>'SUS'+(i+1)), 'Skor SUS']
  const rows = records.map(r => [r.id,r.device,...r.results.flatMap(v=>[v.status,v.seconds,v.note]),
    ...(r.ratings || Array(10).fill('')), r.ratings ? sus(r.ratings) : ''])
  return [header,...rows].map(row => row.map(v => {
    const text = String(v ?? '').replaceAll('"','""')
    return '"' + (/^\s*[=+@-]/.test(text) ? "'" : '') + text + '"'
  }).join(',')).join('\r\n')
}
