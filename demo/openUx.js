import { tasks, statements, sus, median } from '../shared/ux.js'
export { statements, sus, median }
export const groups = ['PCR','Kampus lain','Umum','Tidak menjawab']
export const experiences = ['Pernah','Belum','Tidak menjawab']
export const prompts = tasks.map(([title, prompt],i) => ({
  title, prompt: i===4 ? 'Unduh contoh di bawah, lalu impor pertanyaannya ke draf kuesioner baru. Tidak perlu menerbitkan.' : prompt,
  hint: [
    'Cari “Pengaruh AI” di Jelajahi. Pilih Ajak Tukar dan kirim ajakan.',
    'Cari “E-Wallet”, pilih Isi Sukarela, isi data fiktif lalu kirim jawaban.',
    'Buat Riset → Kuesioner → Pertanyaan → Pilihan tunggal. Tambah Ya, Tidak dan centang Lainnya. Terbitkan.',
    'Di Riset Saya, buka menu ⋯ riset LMS. Bentuk Tim bernama Lab UX dan pilih Nara Wijaya.',
    'Buat Riset → Impor dari Google Forms → Impor file JSON lewat Apps Script. Pilih berkas contoh lalu klik Impor.',
  ][i],
}))
export function matches(i,action,p) {
  switch (i) {
    case 0: return action==='offer' && p.id===2 && p.own===1 && p.peer===2
    case 1: return action==='volunteer' && p.id===4
    case 2: return action==='create' && !p.team && p.type==='survey' &&
      p.questions.some(q=>q.type==='choice' && q.other &&
        ['ya','tidak'].every(o=>q.options.some(v=>v.trim().toLowerCase()===o)))
    case 3: return action==='team' && p.id===1 && ['start','invite'].includes(p.op) &&
      p.identifier==='demo-17' && (p.op==='invite' || p.name?.trim().toLowerCase()==='lab ux')
    case 4: return action==='import' && !p.edit && p.questions.some(q=>q.text==='Di mana kamu belajar?')
    default: return false
  }
}
export const device = () => /iPad|Tablet/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
  ? 'Tablet' : /Mobi/i.test(navigator.userAgent) ? 'Ponsel' : 'Komputer'

export async function config() {
  const response = await fetch(import.meta.env.BASE_URL+'ux-config.json',{cache:'no-store'})
  if (!response.ok) throw Error('Konfigurasi tidak dapat dimuat.')
  const c = await response.json()
  if (!c.url && !c.publishableKey) return null
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url) ||
    !/^sb_publishable_[\w-]+$/.test(c.publishableKey))
    throw Error('Pengaturan pengujian belum lengkap.')
  return c
}
export async function call(c, path, body, token) {
  const response = await fetch(c.url+path,{
    method:'POST', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
    headers:{apikey:c.publishableKey,'Content-Type':'application/json',
      ...(token ? {Authorization:'Bearer '+token} : {})},
    body:JSON.stringify(body),signal:AbortSignal.timeout(20000),
  })
  if (!response.ok) throw Error(response.status===429 ? 'Batas pengiriman tercapai. Coba lagi nanti.' :
    path.includes('submit') ? 'Hasil belum tersimpan. Periksa koneksi dan coba lagi.' : 'Akses ditolak atau sesi kedaluwarsa. Periksa akun pengelola.')
  return response.json()
}
export function summary(data) {
  const average = values => values.length ? (values.reduce((a,b)=>a+b,0)/values.length).toFixed(1) : '—'
  return {
    score:average(data.map(s=>sus(s.ratings))),
    completion:average(data.map(s=>100*s.tasks.filter(t=>t.status==='Berhasil').length/5)),
    rows:prompts.map(({title},i)=>{
      const all=data.map(s=>s.tasks[i])
      const attempted=all.filter(t=>t.status!=='Dilewati')
      const ok=attempted.filter(t=>t.status==='Berhasil')
      const solo=ok.filter(t=>!t.help)
      return { title,n:attempted.length, success:ok.length, solo:solo.length,
        skipped:all.length-attempted.length, hints:all.filter(t=>t.help).length,
        time:median(solo.map(t=>t.seconds))?.toFixed(1) ?? '—', seq:average(attempted.map(t=>t.seq)) }
    }),
  }
}
export function exportCsv(data) {
  const rows=[['ID','Kelompok','Perangkat','Pengalaman',...prompts.flatMap(({title})=>
    [title,title+' bantuan',title+' detik',title+' SEQ']),...statements.map((_,i)=>'SUS'+(i+1)),'SUS','Masukan'],
    ...data.map(s=>[s.id,s.group,s.device,s.experience,...s.tasks.flatMap(t=>[t.status,t.help,t.seconds,t.seq]),...s.ratings,sus(s.ratings),s.feedback])]
  return rows.map(row=>row.map(v=>'"'+(/^\s*[=+@-]/.test(v)?"'":'')+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
}
