import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'

test('Uji mandiri di ponsel, kirim minimal ke RPC simulasi dan baca dashboard',{timeout:120000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  t.after(()=>browser.close())
  const p=await browser.newPage({viewport:{width:390,height:844}})
  p.setDefaultTimeout(45000)
  const live=process.env.TEST_LIVE_DEMO==='1'
  const base=live?'https://pip0001.github.io/SalingIsi/':'https://demo.invalid/SalingIsi/'
  const c={url:'https://mock.supabase.co',publishableKey:'sb_publishable_mock',contact:'test'}
  let payload, deleted
  const received='2027-01-02T05:31:20.234567+00:00'

  p.on('pageerror',e=>console.error(e.message))
  await p.route('**/*',async r=>{
    const u=new URL(r.request().url())
    if(u.origin===c.url){
      if(u.pathname.endsWith('si_ux_submit')){
        payload=r.request().postDataJSON().p
        return r.fulfill({json:crypto.randomUUID()})
      }
      if(u.pathname.endsWith('si_ux_report'))return r.fulfill({json:[{...payload,received}]})
      if(u.pathname.endsWith('si_ux_admin_delete')){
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
  if(live)return // Never submit test data to production.
  await p.locator('select[name=group]').selectOption('PCR')
  await p.locator('select[name=experience]').selectOption('Belum')
  await p.getByRole('checkbox').check()
  const hit=name=>p.getByRole('button',{name,exact:true}).first().click()
  await hit('Mulai pengujian')
  await hit('Butuh bantuan?')
  const fold=()=>p.locator('.ux-heading').click()
  const rate=async last=>{
    await p.locator('input[name=seq][value="6"]').check()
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
  await hit('Impor 1 pertanyaan')
  await rate(true)
  for(let i=0;i<10;i++)await p.locator('input[name=s'+i+'][value="3"]').check()
  await hit('Kirim penilaian')
  await p.getByText('Terima kasih sudah mencoba!').waitFor()
  assert.deepEqual(payload.tasks.map(t=>t.status),Array(5).fill('Berhasil'))
  assert.equal(payload.tasks[0].help,true)
  assert.equal(JSON.stringify(payload).includes('Raka'),false)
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
  assert.deepEqual(deleted,{session_id:payload.id,sent_at:received})
  assert.equal(await p.locator('.ux-entry').count(),0)
  assert.ok(await p.getByRole('button',{name:'Unduh CSV'}).isDisabled())
})
