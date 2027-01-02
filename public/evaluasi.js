import {protocol, tasks, statements, outcomes, sus, validate, summarize, csv, median} from './ux.js'

const $ = id => document.getElementById(id)
const screen = $('screen')
const demo = location.protocol === 'file:' || !location.pathname.startsWith('/SalingIsi/')
  ? 'https://pip0001.github.io/SalingIsi/' : './'
const format = n => n === null ? '—' : n.toLocaleString('id-ID',{maximumFractionDigits:2})
const example = {format:'SalingIsi-GForms-1',title:'Ruang belajar',desc:'Contoh uji impor mahasiswa',
  questions:[{type:'choice',text:'Di mana kamu belajar?',options:['Rumah','Kampus'],other:true}]}
let data, timer, dirty = false
function show(html) {
  clearInterval(timer)
  screen.innerHTML = html
  screen.focus({preventScroll:true})
  window.scrollTo(0,0)
}
function download(name, body, type='application/json') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body],{type}))
  a.download = name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function mode(name) {
  if (dirty && !confirm('Hapus sesi di tab ini? Hasil yang belum diunduh akan hilang.')) return
  dirty = false
  data = null
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed',b.id===name)
  ;({session:start, report, field})[name]()
}
for (const b of document.querySelectorAll('nav button')) b.onclick = () => mode(b.id)
window.addEventListener('beforeunload',e => {
  if (dirty) { e.preventDefault(); e.returnValue = true }
})
function start() {
  show(`<div class="hero"><b class="eyebrow">Panduan moderator · 15–20 menit</b>
    <h1>Seberapa mudah memakai SalingIsi?</h1>
    <p>Amati lima tugas di demo, lalu minta mahasiswa menilai pengalamannya lewat 10 pernyataan System Usability Scale (SUS).</p>
    <div class="actions"><a href="${demo}" target="_blank" rel="noopener">Buka demo ↗</a>
    <button id="sample">Unduh contoh impor</button></div></div>
    <form class="card"><h2>Sebelum memulai</h2>
    <p>Buka demo baru sebagai Raka di perangkat peserta. Simpan contoh impor di perangkat itu. Moderator memegang pengatur waktu ini di perangkat terpisah.</p>
    <div class="row"><label>Kode unik<input id="code" placeholder="P01" required pattern="P[0-9]{2,4}" maxlength="5" title="Huruf P dan 2–4 angka"></label>
    <label>Perangkat peserta<select id="device"><option>Ponsel</option><option>Laptop</option><option>Tablet</option></select></label></div>
    <h2>Bacakan kepada peserta</h2>
    <p>“Kami menguji kemudahan SalingIsi. Partisipasimu sukarela dan kamu boleh berhenti kapan saja tanpa konsekuensi. Pakai data fiktif. Kami mencatat perangkat, durasi, bantuan, kendala dan penilaian untuk memperbaiki aplikasi. Tim evaluasi menyimpan data berkode maksimal 30 hari dan hanya membagikan ringkasan kelompok. Kamu boleh meminta penghapusan lewat moderator dengan kode sesi.”</p>
    <label><input type="checkbox" required> Peserta memahami dan menyetujui sesi ini.</label>
    <div class="actions"><button class="primary">Siapkan tugas pertama</button></div></form>`)
  $('sample').onclick = () => download('contoh-impor.json', JSON.stringify(example))
  screen.querySelector('form').onsubmit = e => {
    e.preventDefault()
    data = {protocol, consent:true, id:$('code').value, device:$('device').value, results:[], ratings:null}
    dirty = true
    task()
  }
}
const stop = '<button type="button" class="danger" id="stop">Berhenti dan hapus sesi</button>'
function task() {
  const i = data.results.length
  if (i === tasks.length) return questionnaire()
  const [title,prompt,success] = tasks[i]
  show(`<div class="hero"><b class="eyebrow">${data.id} · Tugas ${i+1} dari ${tasks.length}</b>
    <progress aria-label="Tugas selesai" value="${i}" max="${tasks.length}"></progress>
    <h1>${title}</h1><p>“${prompt}”</p></div>
    <div class="card"><h2>Khusus moderator</h2><p>${success}</p>
    <p class="muted">Mulai setelah instruksi dibacakan. Hentikan saat tujuan tercapai, peserta menyerah atau batas tiga menit tercapai. Catat bila kamu memberi petunjuk.</p>
    <div class="metric" id="seconds">0,0 dtk</div>
    <div class="actions"><button class="primary" id="clock">Mulai waktu</button>
    <button id="skip">Tidak diuji</button></div>
    <form hidden><label>Hasil tugas<select id="outcome" required><option value="">Pilih hasil</option>
    ${outcomes.slice(0,3).map(s=>'<option>'+s+'</option>').join('')}</select></label>
    <label>Catatan opsional<textarea id="note" maxlength="350" placeholder="Apa yang membuat peserta ragu? Hindari informasi pribadi."></textarea></label>
    <button class="primary">Simpan dan lanjut</button></form></div>${stop}`)
  $('stop').onclick = () => mode('session')
  const form = screen.querySelector('form')
  let began, seconds = null
  function finish(skipped) {
    clearInterval(timer)
    $('clock').parentElement.hidden = true
    $('clock').parentElement.style.display = 'none'
    form.hidden = false
    if (skipped) {
      $('outcome').replaceChildren(new Option(outcomes[3],outcomes[3]))
      $('seconds').textContent = 'Tidak diuji'
    } else {
      seconds = Math.round((performance.now()-began)/100)/10
      $('seconds').textContent = format(seconds)+' dtk'
    }
    $('outcome').focus()
  }
  $('skip').onclick = () => finish(true)
  $('clock').onclick = () => {
    if (began !== undefined) return finish(false)
    began = performance.now()
    $('skip').disabled = true
    $('clock').textContent = 'Hentikan waktu'
    timer = setInterval(()=>{
      const elapsed = (performance.now()-began)/1000
      $('seconds').textContent = format(Math.floor(elapsed*10)/10)+' dtk'
      if (elapsed >= 180) {
        finish(false)
        $('outcome').value = 'Gagal'
      }
    },100)
  }
  form.onsubmit = e => {
    e.preventDefault()
    if (i === tasks.length-1 && seconds === null && !data.results.some(r=>r.seconds!==null)) {
      alert('Belum ada tugas yang diuji. Mulai ulang untuk menjalankan sesi.')
      return mode('session')
    }
    data.results.push({status:$('outcome').value,seconds,note:$('note').value.trim()})
    task()
  }
}
function questionnaire() {
  show(`<div class="hero"><b class="eyebrow">Diisi mahasiswa · ${data.id}</b><h1>Bagaimana pengalamanmu?</h1>
  <p>Nilai setiap pernyataan berdasarkan pengalaman tadi. Pilih 1 jika sangat tidak setuju, 3 jika netral, atau 5 jika sangat setuju.</p></div>
  <form>${statements.map((s,i)=>`<fieldset><legend>${i+1}. ${s}</legend>
    <div class="scale">${[1,2,3,4,5].map(n=>`<label><input required type="radio" name="s${i}" value="${n}">${n}</label>`).join('')}</div>
    <div class="ends"><span>Sangat tidak setuju</span><span>Sangat setuju</span></div></fieldset>`).join('')}
    <div class="actions"><button class="primary">Selesaikan penilaian</button><button type="button" id="omit">Lewati SUS</button>${stop}</div></form>`)
  $('stop').onclick = () => mode('session')
  $('omit').onclick = () => {
    if (confirm('Simpan hanya hasil tugas tanpa skor SUS?')) complete()
  }
  screen.querySelector('form').onsubmit = e => {
    e.preventDefault()
    data.ratings = [...new FormData(e.target).values()].map(Number)
    complete()
  }
}
function complete() {
  validate(data)
  show(`<div class="hero"><b class="eyebrow">Sesi ${data.id} selesai</b><h1>Terima kasih sudah mencoba!</h1>
    <p>Kembalikan perangkat kepada moderator. Data belum disimpan ke file.</p></div>
    <div class="card"><h2>Untuk moderator</h2><p>${data.ratings ? 'SUS '+format(sus(data.ratings))+' dari 100' : 'SUS dilewati'} · ${data.results.filter(r=>r.status==='Mandiri').length} tugas mandiri</p>
    <p>Simpan satu file untuk sesi ini. Gunakan menu Rekap sesi untuk mengolah beberapa file sekaligus.</p>
    <div class="actions"><button class="primary" id="save">Unduh sesi JSON</button><button id="again">Sesi baru</button></div></div>`)
  $('save').onclick = () => {
    download('SalingIsi-UX-'+data.id+'.json', JSON.stringify(data))
    dirty = false
    $('save').textContent = 'Unduh ulang JSON'
  }
  $('again').onclick = () => mode('session')
}
function report() {
  show(`<div class="hero"><b class="eyebrow">Analisis kelompok</b><h1>Rekap sesi mahasiswa</h1>
    <p>Pilih semua file JSON dari putaran uji yang sama. Kode harus unik. File dibaca di perangkat ini.</p>
    <label>File sesi<input type="file" multiple accept=".json" id="files"></label></div>
    <p role="alert" id="error"></p><div id="results" aria-live="polite"></div>`)
  const input = $('files')
  input.onchange = async () => {
    $('results').replaceChildren()
    $('error').textContent = ''
    const files = [...input.files]
    if (!files.length) return
    input.disabled = true
    try {
      const records = []
      for (const f of files) {
        if (f.size > 30000) throw Error('Berkas terlalu besar.')
        records.push(validate(JSON.parse(await f.text())))
      }
      const {scores,mean,rows} = summarize(records)
      if (!input.isConnected) return
      $('results').innerHTML = `<div class="card"><div class="row">
        <div>Sesi<div class="metric">${records.length}</div></div>
        <div>SUS lengkap<div class="metric">${scores.length}</div></div>
        <div>Rerata SUS / 100<div class="metric">${format(mean)}</div></div></div>
        <p>Skor SUS bukan persentase. Sesi tanpa kuesioner lengkap dikeluarkan dari rerata.</p>
        <div class="scroll" tabindex="0" role="region" aria-label="Tabel hasil per tugas"><table><caption>Hasil per tugas</caption><thead><tr><th>Tugas</th><th>Mandiri</th><th>Dibantu</th><th>Gagal</th><th>Tidak diuji</th><th>Mandiri (%)</th><th>Median (dtk)</th></tr></thead>
        <tbody>${rows.map((row,i)=>`<tr><th scope="row">${tasks[i][0]}</th>${row.counts.map(n=>'<td>'+n+'</td>').join('')}<td>${format(row.rate)}</td><td>${format(row.time)}</td></tr>`).join('')}</tbody></table></div>
        <p class="muted">Persentase dihitung dari percobaan. Median waktu hanya untuk keberhasilan mandiri. Tanda — berarti belum ada data yang sesuai.</p>
        <button class="primary" id="export">Unduh data CSV</button></div>`
      $('export').onclick = () => download('SalingIsi-UX.csv','\uFEFF'+csv(records),'text/csv;charset=utf-8')
    } catch(err) {
      if (input.isConnected) $('error').textContent = err instanceof SyntaxError ? 'Gunakan JSON sesi yang valid.' : err.message
    } finally { input.disabled = false; input.value = '' }
  }
}
function field() {
  show(`<div class="hero"><b class="eyebrow">Uji lapangan · jendela 24 jam</b><h1>Kapan respons pertama masuk?</h1>
    <p>Bandingkan riset nyata yang setara. Catat menit dari penyebaran pertama sampai respons valid pertama bisa dilihat peneliti. Gunakan satu kanal per riset dan kuota serta sasaran yang sebanding.</p></div>
    <form class="card"><h2>Masukkan durasi setiap riset</h2>
    <p>Gunakan bilangan bulat menit, pisahkan dengan spasi. Ketik X untuk setiap riset tanpa respons dalam 24 jam. Tunggu hingga masa observasi selesai. Jangan masukkan identitas.</p>
    <label>SalingIsi<textarea id="app" required placeholder="Menit atau X" maxlength="3000"></textarea></label>
    <label>Tautan grup<textarea id="group" required placeholder="Menit atau X" maxlength="3000"></textarea></label>
    <button class="primary">Bandingkan waktu</button><p role="alert" id="error"></p>
    <div id="comparison" aria-live="polite"></div></form>`)
  screen.querySelector('form').oninput = () => { dirty = true; $('comparison').replaceChildren() }
  screen.querySelector('form').onsubmit = e => {
    e.preventDefault()
    $('error').textContent = ''
    try {
      const stats = ['app','group'].map(id=>{
        const all = $(id).value.trim().toUpperCase().split(/\s+/)
        if (!all.every(v=>v==='X'||(/^\d{1,4}$/.test(v)&& Number(v)<=1440)))
          throw Error('Gunakan 0–1440 atau X, dipisahkan spasi.')
        const found = all.filter(v=>v!=='X').map(Number)
        return {all:all.length,found:found.length,time:median(found)}
      })
      $('comparison').innerHTML = stats.map((s,i)=>`<h2>${i?'Tautan grup':'SalingIsi'}</h2>
        <p>${s.found} dari ${s.all} riset menerima respons. Median di antara yang menerima respons dalam 24 jam
        <strong>${s.time===null?'belum tersedia':format(s.time)+' menit'}</strong>.</p>`).join('')+
        '<small>Hasil deskriptif. Bandingkan juga jumlah riset tanpa respons. Salin ringkasan sebelum meninggalkan tab ini.</small>'
    } catch(err) { $('error').textContent = err.message }
  }
}
start()
