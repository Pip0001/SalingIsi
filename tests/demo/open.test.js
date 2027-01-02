import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'

const live=process.env.TEST_LIVE_DEMO==='1'
const mobile={width:390,height:844}
const laptop={width:1366,height:768}
for(const viewport of [mobile,laptop]) test('Uji mandiri '+viewport.width+'px'+(live?' · pembuka publik':' · lima tugas dengan RPC simulasi'),{timeout:120000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  t.after(()=>browser.close())
  const p=await browser.newPage({viewport,isMobile:viewport===mobile,hasTouch:viewport===mobile})
  p.setDefaultTimeout(45000)
  const base=live?'https://pip0001.github.io/SalingIsi/':'https://demo.invalid/SalingIsi/'
  const c={url:'https://mock.supabase.co',publishableKey:'sb_publishable_mock',contact:'test'}
  let payload, deleted, multiple=false
  const ids=Array.from({length:12},()=>crypto.randomUUID())
  const received='2027-01-02T05:31:20.234567+00:00'

  p.on('pageerror',e=>console.error(e.message))
  await p.route('**/*',async r=>{
    const u=new URL(r.request().url())
    if(u.origin===c.url){
      if(u.pathname.endsWith('si_ux_submit')){
        payload=r.request().postDataJSON().p
        return r.fulfill({json:crypto.randomUUID()})
      }
      if(u.pathname.endsWith('si_ux_report'))return r.fulfill({json:multiple ? ids.map(id=>({...payload,id,received})) : [{...payload,received}]})
      if(u.pathname.endsWith('si_ux_admin_delete_many')){
        deleted=r.request().postDataJSON()
        return r.fulfill({json:true})
      }
      return r.fulfill({json:{access_token:'mock'}})
    }
    if(!u.href.startsWith(base))return r.abort()
    if(u.pathname.endsWith('ux-config.json')&&!live)return r.fulfill({json:c})
    if(live)return r.continue()
    const path=u.pathname.slice('/SalingIsi/'.length)||'index.html'
    const type={js:'application/javascript',css:'text/css',html:'text/html',wasm:'application/wasm',svg:'image/svg+xml'}[path.split('.').pop()]
    return r.fulfill({body:await readFile('dist-demo/'+path),contentType:type||'application/octet-stream'})
  })
  await p.goto(base+'#pengujian')
  await p.getByText('Bantu kami menguji SalingIsi').waitFor()
  const consent=p.locator('.ux-consent')
  await consent.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  for(const width of (viewport===mobile?[320,390]:[1440,1366])){
    await p.setViewportSize({width,height:viewport.height})
    const label=await consent.boundingBox()
    const box=await consent.locator('input').boundingBox()
    const text=await consent.locator('span').boundingBox()
    assert.ok(box.width<=24 && box.x+box.width<text.x)
    assert.ok(text.width>label.width*0.7 && text.height<80)
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert.ok((await p.locator('select[name=group]').boundingBox()).height>=44)
  }
  if(live)return // Never submit test data to production.
  await p.locator('select[name=group]').selectOption('PCR')
  await p.locator('select[name=experience]').selectOption('Belum')
  await p.getByRole('checkbox').check()
  const hit=name=>p.getByRole('button',{name,exact:true}).first().click()
  await hit('Mulai pengujian')
  await hit('Butuh bantuan?')
  async function checkLayout(){
    const overflow=await p.evaluate(()=>[...document.querySelectorAll(
      'html,dialog[open],.dialog-body,.editor,.ux-page,.ux-guide,.ux-scale'
    )].filter(el=>el.clientWidth && el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName))
    assert.deepEqual(overflow,[])
  }
  async function fold(){
    const heading=p.locator('.ux-heading')
    await heading.click()
    assert.equal(await heading.getAttribute('aria-expanded'),'false')
    const guide=await p.locator('.ux-guide').boundingBox()
    const main=await p.locator('#konten').boundingBox()
    assert.ok(guide.y+guide.height<=main.y+1)
    await checkLayout()
  }
  const rate=async last=>{
    await p.locator('input[name=seq][value="6"]').check()
    await checkLayout()
    await hit(last?'Lanjut ke penilaian':'Tugas berikutnya')
  }
  await fold()
  await p.locator('.card').filter({hasText:'Pengaruh AI'}).getByText('Ajak Tukar').click()
  await hit('Kirim Ajakan')
  await rate()
  await fold()
  await p.getByPlaceholder('Cari riset atau nama mahasiswa...').fill('E-Wallet')
  await hit('Isi Sukarela')
  await p.getByLabel('Keamanan',{exact:true}).check()
  await p.locator('input[name=q1]').first().check()
  await p.locator('dialog textarea').fill('Jawaban simulasi')
  await p.locator('.consent input').check()
  await checkLayout()
  await hit('Kirim Jawaban')
  await rate()
  await fold()
  await hit('Buat Riset')
  const d=p.locator('dialog')
  await d.getByLabel('Judul riset').fill('Nyaman belajar')
  await d.locator('.topic-picker input').first().check()
  await d.getByLabel('Deskripsi').fill('Kenyamanan belajar')
  await hit('Lanjut')
  await d.getByPlaceholder('Tulis pertanyaanmu').fill('Nyaman?')
  await d.getByLabel('Jenis jawaban 1').selectOption('choice')
  await d.getByPlaceholder('Pilihan 1').fill('Ya')
  await d.getByPlaceholder('Pilihan 2').fill('Tidak')
  await d.getByLabel(/Izinkan/).check()
  for(const box of await d.locator('.mandatory input').all()){
    assert.ok((await box.boundingBox()).width<=24)
  }
  await checkLayout()
  await hit('Lanjut')
  await hit('Terbitkan Riset')
  await rate()
  await fold()
  await p.locator('nav a[href="#riset"]').click()
  await p.getByRole('button',{name:/Kelola Pengalaman Mahasiswa/}).click()
  await hit('Bentuk Tim')
  await p.getByLabel('Nama tim').fill('Lab UX')
  await d.locator('select').selectOption({label:'Nara Wijaya'})
  await hit('Bentuk Tim')
  await rate()
  const sample=await p.locator('a[download]').getAttribute('href')
  await fold()
  await hit('Buat Riset')
  await p.locator('.gimport summary').first().click()
  await p.locator('.backup summary').click()
  await p.locator('.gimport input[type=file]').setInputFiles({
    name:'contoh.json',mimeType:'application/json',buffer:Buffer.from(decodeURIComponent(sample.split(',')[1])),
  })
  await checkLayout()
  await hit('Impor 1 pertanyaan')
  await rate(true)
  for(let i=0;i<10;i++)await p.locator('input[name=s'+i+'][value="3"]').check()
  await checkLayout()
  await hit('Kirim penilaian')
  await p.getByText('Terima kasih sudah mencoba!').waitFor()
  assert.deepEqual(payload.tasks.map(t=>t.status),Array(5).fill('Berhasil'))
  assert.equal(payload.tasks[0].help,true)
  assert.equal(JSON.stringify(payload).includes('Raka'),false)
  await checkLayout()
  if(viewport===laptop)return
  await p.goto(base+'#rekap-ux')
  await p.locator('input[name=email]').fill('admin@example.org')
  await p.locator('input[name=password]').fill('local-test')
  await hit('Masuk ke rekap')
  await p.getByText('50.0',{exact:true}).waitFor()
  await p.getByLabel('Cari ID sesi').fill('not-a-match')
  assert.equal(await p.locator('.ux-entry').count(),0)
  await p.getByLabel('Cari ID sesi').fill(payload.id.slice(0,8))
  await p.locator('.ux-entry summary').click()
  await p.getByText(/12.31.20 WIB/).first().waitFor()
  assert.equal(await p.locator('.ux-line').count(),15)
  await hit('Hapus sesi')
  await hit('Batal')
  assert.equal(deleted,undefined)
  await hit('Hapus sesi')
  await hit('Hapus permanen')
  await p.getByText('Sesi dihapus. Rekap sudah diperbarui.').waitFor()
  assert.deepEqual(deleted,{targets:[{session_id:payload.id,sent_at:received}]})
  assert.equal(await p.locator('.ux-entry').count(),0)
  assert.ok(await p.getByRole('button',{name:'Unduh CSV'}).isDisabled())
  multiple=true
  deleted=undefined
  await p.getByLabel('Cari ID sesi').fill('')
  await hit('Perbarui')
  const all=p.getByLabel('Pilih semua yang tampil (10)')
  await all.check()
  await hit('Hapus terpilih (10)')
  assert.equal(await p.locator('dialog li').count(),10)
  await hit('Batal')
  assert.equal(deleted,undefined)
  await hit('Batalkan pilihan')
  const pick=i=>p.getByLabel('Pilih sesi '+ids[i])
  await pick(0).check()
  await p.getByLabel('Cari ID sesi').fill(ids[1])
  await p.getByLabel('Cari ID sesi').fill('')
  assert.equal(await pick(0).isChecked(),false)
  await pick(0).check()
  await pick(2).check()
  await hit('Hapus terpilih (2)')
  await p.getByRole('heading',{name:'Hapus 2 sesi ini?'}).waitFor()
  await hit('Hapus permanen')
  await p.getByText('2 sesi dihapus. Rekap sudah diperbarui.').waitFor()
  assert.deepEqual(deleted.targets,[ids[0],ids[2]].map(session_id=>({session_id,sent_at:received})))
  assert.equal(await pick(1).count(),1)
  assert.equal(await pick(0).count(),0)
  assert.equal(await pick(11).count(),1)
})
