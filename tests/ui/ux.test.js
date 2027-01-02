import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import axe from 'axe-core'

test('Evaluasi offline tanpa koneksi, persetujuan, unduh, rekap dan uji lapangan',async t=>{
  const dir = await mkdtemp(tmpdir()+'/salingisi-ux-')
  const file = dir+'/ux.html'
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  t.after(async()=>{await browser.close(); await rm(dir,{recursive:true,force:true})})
  execFileSync(process.execPath,['scripts/ux-offline.js',file])
  const p = await browser.newPage({viewport:{width:390,height:844},offline:true})
  p.setDefaultTimeout(5000)
  await p.route("https://offline.invalid/",r=>r.fulfill({path:file,contentType:"text/html"}))
  await p.goto("https://offline.invalid/")
  const click = id=>p.locator('#'+id).click()
  const submit = ()=>p.locator('form button.primary').click()
  await p.evaluate(axe.source)
  const audit = async()=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert.deepEqual(await p.evaluate(async()=> (await window.axe.run(document,{
      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}
    })).violations.map(v=>[v.id,v.nodes[0].target])),[])
  }
  await audit()
  await p.locator('#code').fill('P01')
  await submit()
  assert.equal(await p.locator('#clock').count(),0)
  await p.getByRole('checkbox').check()
  await submit()
  await audit()
  for(let i=0;i<5;i++){
    if(i===2) await click('skip')
    else {
      await click('clock')
      await click('clock')
      await p.locator('#outcome').selectOption(i===1?'Dibantu':'Mandiri')
    }
    await submit()
  }
  await audit()
  for(const f of await p.locator('fieldset').all()) await f.getByRole('radio').nth(2).check()
  await submit()
  const download = async id=>{
    const waiting = p.waitForEvent('download')
    await click(id)
    return (await waiting).path()
  }
  const json = await download('save')
  await click('report')
  await p.locator('#files').setInputFiles(json)
  await p.getByText('50',{exact:true}).waitFor()
  await audit()
  assert.match(await readFile(await download('export'),'utf8'),/Mandiri/)
  await click('field')
  await p.locator('#app').fill('3 5 X')
  await p.locator('#group').fill('X X')
  await submit()
  await p.getByText('4 menit',{exact:true}).waitFor()
  await p.getByText('belum tersedia',{exact:true}).waitFor()
})
