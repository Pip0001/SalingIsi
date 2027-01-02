import test from 'node:test'
import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright'
import axe from 'axe-core'
import { isolated } from '../database.js'

async function audit(page, screen) {
  if (!(await page.evaluate(() => Boolean(window.axe)))) await page.evaluate(axe.source)
  await page.evaluate(() => document.fonts.ready)
  const issues = await page.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    })
    return results.violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary])
  })
  assert.deepEqual(issues, [], screen + ' → ' + JSON.stringify(issues))
}

const button = (p, name) => p.getByRole('button', { name, exact: true })

async function demo(page, name) {
  await page.locator('summary').click()
  await page.getByLabel('Akun demo').selectOption({ label: name })
  await button(page, 'Masuk ke demo').click()
  await page.locator('.dashboard').waitFor()
}

async function respond(page, answer) {
  await button(page, 'Mulai Mengisi').click()
  await page.getByRole('textbox').waitFor()
  await audit(page, 'Isi kuesioner')
  await page.getByLabel('Setiap hari', { exact: true }).check()
  await page.locator('input[name=q1]').nth(3).check()
  await page.getByRole('textbox').fill(answer)
  await page.getByRole('checkbox').check()
  await button(page, 'Kirim Jawaban').click()
}

test('Keyboard, aksesibilitas dan pertukaran dua mahasiswa', { timeout: 90000 }, async (t) => {
  const { url, schema } = await isolated(t)
  const server = fork('server/index.js', ['--demo'], {
    env: {
      ...process.env,
      NODE_ENV: 'test',
      DATABASE_URL: url,
      UI_TEST_SCHEMA: schema,
      PORT: '0',
      HOST: '127.0.0.1',
      COOKIE_SECURE: '0',
    },
  })
  let browser
  t.after(async () => {
    await browser?.close()
    server.kill()
  })
  const [baseURL] = await once(server, 'message', { signal: AbortSignal.timeout(15000) })
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const raka = await browser.newPage({ baseURL })
  const nadia = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } })
  for (const page of [raka, nadia]) page.setDefaultTimeout(6000)
  for (const route of ['register', 'forgot-password', 'login']) {
    await raka.goto('/' + route)
    await raka.locator('.auth-campus').waitFor()
    await audit(raka, route)
  }
  await demo(raka, 'Raka Pratama')
  await audit(raka, 'Jelajahi')
  await raka.keyboard.press('Tab')
  assert.equal(await raka.locator(':focus').innerText(), 'Lewati navigasi')
  await raka.keyboard.press('Enter')
  assert.equal(await raka.locator(':focus').getAttribute('id'), 'konten')
  await raka.keyboard.press('Tab')
  assert.equal(await raka.locator(':focus').innerText(), 'Buat Riset')
  await raka.keyboard.press('Enter')
  await raka.getByRole('dialog').waitFor()
  await audit(raka, 'Buat Riset')
  await raka.keyboard.press('Escape')
  await raka.locator('dialog').waitFor({ state: 'detached' })
  assert.equal(await raka.locator(':focus').innerText(), 'Buat Riset')
  const profile = raka.locator('.profile')
  await profile.press('Enter')
  await raka.keyboard.press('Tab')
  await raka.keyboard.press('Escape')
  assert.equal(await profile.getAttribute('aria-expanded'), 'false')
  assert.ok(await profile.evaluate((el) => el === document.activeElement))
  await raka.locator('.card').filter({ hasText: 'Pengaruh AI' }).getByText('Ajak Tukar').click()
  await button(raka, 'Kirim Ajakan').waitFor()
  await audit(raka, 'Detail')
  await button(raka, 'Kirim Ajakan').click()
  await raka.getByText('Ajakan terkirim', { exact: true }).waitFor()

  await nadia.goto('/login')
  await demo(nadia, 'Nadia Putri')
  await nadia.locator('nav a[href="#tukar"]').click()
  await nadia.locator('.swaprow').first().waitFor()
  await audit(nadia, 'Pertukaran')
  await nadia.locator('.swaprow').filter({ hasText: 'Raka' }).click()
  await button(nadia, 'Terima Ajakan').click()
  await respond(nadia, 'Navigasi LMS lebih sederhana.')
  await nadia.getByText('Jawabanmu terkunci').waitFor()

  const locked = await (await raka.request.get('/api/state')).json()
  assert.equal(locked.uid, 1)
  assert.ok(locked.exchanges.some((x) => x.peer === 2 && x.peerSubmitted && !x.submitted))
  assert.equal(JSON.stringify(locked).includes('Navigasi LMS lebih sederhana.'), false)
  await raka.goto('/#tukar')
  await raka.reload()
  await raka.locator('.swaprow').filter({ hasText: 'Nadia' }).click()
  await respond(raka, 'Asisten AI membantu belajar.')
  await raka.getByText('Pertukaran selesai!').waitFor()
  await button(raka, 'Lihat Hasil').click()
  await raka.getByText('Navigasi LMS lebih sederhana.').first().waitFor()
  await audit(raka, 'Hasil')
  const peer = await (await nadia.request.get('/api/state')).json()
  assert.ok(
    peer.studies.some((s) =>
      s.results?.some((r) => r.values.includes('Asisten AI membantu belajar.')),
    ),
  )
})

test('OTP registrasi, reset, pencabutan sesi dan login ulang di ponsel', { timeout: 60000 }, async t => {
  const { url, schema } = await isolated(t)
  const server = fork('server/index.js', ['--local-mail'], {
    silent: true,
    env: { ...process.env, NODE_ENV: 'test', DATABASE_URL: url, UI_TEST_SCHEMA: schema,
      PORT: '0', HOST: '127.0.0.1', COOKIE_SECURE: '0', SMTP_HOST: '',
      GMAIL_CLIENT_ID: '', GMAIL_CLIENT_SECRET: '', GMAIL_FROM: '', GMAIL_REFRESH_TOKEN: '' },
  })
  let output = ''
  server.stdout.on('data', chunk => { output += chunk })
  server.stderr.pipe(process.stderr)
  let browser
  t.after(async () => {
    await browser?.close()
    server.kill()
  })
  const [baseURL] = await once(server, 'message', { signal: AbortSignal.timeout(15000) })
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } })
  await page.goto('/register')
  for (const [name, value] of Object.entries({
    name: 'Uji CI', nim: '2555309003', email: 'test@mahasiswa.pcr.ac.id',
    password: 'test-password', confirm: 'test-password',
  })) await page.locator('input[name=' + name + ']').fill(value)
  await button(page, 'Kirim kode verifikasi').click()
  await page.locator('.auth-verify').waitFor()
  assert.equal((await page.request.get('/api/state')).status(), 401)
  const code = output.match(/SalingIsi lokal\] ([0-9]{6})/)[1]
  await audit(page, 'Verifikasi')
  const otp = page.locator('input[name=code]')
  assert.equal(await otp.getAttribute('inputmode'), 'numeric')
  await otp.evaluate((field, value) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', value.slice(0, 3) + ' ' + value.slice(3))
    field.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
  }, code)
  assert.equal(await otp.inputValue(), code)
  await button(page, 'Verifikasi dan masuk').click()
  await page.locator('.dashboard').waitFor()
  assert.equal((await page.request.get('/api/state')).status(), 200)
  output = ''
  await page.goto('/forgot-password')
  await page.locator('input[name=identifier]').fill('2555309003')
  await button(page, 'Kirim OTP').click()
  await otp.waitFor()
  await audit(page, 'OTP reset')
  const resetCode = output.match(/SalingIsi lokal\] ([0-9]{6})/)[1]
  await otp.fill(resetCode)
  await page.locator('[name=password]').fill('password-baru')
  await page.locator('[name=confirm]').fill('password-baru')
  await button(page, 'Simpan kata sandi baru').click()
  await page.getByText('Kata sandi diperbarui').waitFor()
  assert.equal((await page.request.get('/api/state')).status(), 401)
  await page.getByText('Masuk dengan kata sandi baru').click()
  await page.locator('input[name=identifier]').fill('test@mahasiswa.pcr.ac.id')
  await page.locator('input[name=password]').fill('password-baru')
  await button(page, 'Masuk').click()
  await page.locator('.dashboard').waitFor()
})

test('Impor Google simulasi, pratinjau, gabung dan ganti lewat JSON', { timeout: 60000 }, async t => {
  const { url, schema } = await isolated(t)
  const server = fork('server/index.js', ['--demo'], {
    env: { ...process.env, NODE_ENV: 'test', DATABASE_URL: url, UI_TEST_SCHEMA: schema,
      PORT: '0', HOST: '127.0.0.1', COOKIE_SECURE: '0', GOOGLE_FORMS_CLIENT_ID: 'test.apps.googleusercontent.com' },
  })
  let browser
  t.after(async () => { await browser?.close(); server.kill() })
  const [baseURL] = await once(server, 'message', { signal: AbortSignal.timeout(15000) })
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(6000)
  await page.route('https://accounts.google.com/gsi/client', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.google = {accounts:{oauth2:{initTokenClient(config) {
      return {requestAccessToken() {
        if (config.scope !== 'https://www.googleapis.com/auth/forms.body.readonly' || config.include_granted_scopes !== false)
          throw Error('Unexpected scope')
        config.callback({access_token:'test-only'})
      }}
    }}}}`,
  }))
  let reads = 0
  await page.route('https://forms.googleapis.com/v1/forms/abc', route => {
    assert.equal(route.request().headers().authorization, 'Bearer test-only')
    return route.fulfill({ status: ++reads === 1 ? 403 : 200, json: {
      info: { title: 'Riset baru', description: 'Deskripsi riset' },
      items: [{ title: 'Nama', questionItem: { question: { textQuestion: {} } } }],
    } })
  })
  await page.goto('/login')
  await demo(page, 'Raka Pratama')
  await page.getByRole('button', { name: 'Buat Riset' }).first().click()
  const panel = page.locator('.gimport')
  await panel.locator('summary').first().click()
  await panel.getByLabel('Tautan editor Google Forms').fill('https://docs.google.com/forms/d/abc/edit')
  const connect = button(panel, 'Hubungkan Google dan lihat pratinjau')
  await connect.click()
  await panel.getByText(/Akses ditolak/).waitFor()
  await connect.click()
  await panel.getByText('Nama', { exact: true }).waitFor()
  await audit(page, 'Pratinjau Google Forms')
  assert.equal(await page.getByLabel('Judul riset').inputValue(), '')
  await button(panel, 'Batal').click()
  await connect.click()
  await button(panel, 'Impor 1 pertanyaan').click()
  assert.equal(await page.getByLabel('Judul riset').inputValue(), 'Riset baru')
  await panel.locator('summary').first().click()
  await panel.locator('.backup summary').click()
  await panel.locator('input[type=file]').setInputFiles({
    name: 'form.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
      format: 'SalingIsi-GForms-1', title: 'Draf kedua', desc: 'Deskripsi kedua',
      questions: Array(60).fill({ text: 'Nama', type: 'short' }),
    })),
  })
  await panel.getByText(/Total 61/).waitFor()
  assert.ok(await button(panel, 'Impor 60 pertanyaan').isDisabled())
  await button(panel, 'Ganti semua').click()
  await button(panel, 'Impor 60 pertanyaan').click()
  assert.equal(await page.getByLabel('Judul riset').inputValue(), 'Draf kedua')
})

test('Editor ponsel membuat bagian, kisi, rute dan opsi bebas', { timeout: 60000 }, async t => {
  const { url, schema } = await isolated(t)
  const server = fork('server/index.js', ['--demo'], {
    env: { ...process.env, NODE_ENV:'test', DATABASE_URL:url, UI_TEST_SCHEMA:schema,
      PORT:'0', HOST:'127.0.0.1', COOKIE_SECURE:'0' },
  })
  let browser
  t.after(async () => { await browser?.close(); server.kill() })
  const [baseURL] = await once(server, 'message', {signal:AbortSignal.timeout(15000)})
  browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH })
  const page = await browser.newPage({ baseURL, viewport:{width:390,height:844} })
  page.setDefaultTimeout(6000)
  await page.goto('/login')
  await demo(page, 'Raka Pratama')
  await button(page,'Buat Riset').first().click()
  const dialog = page.locator('dialog')
  await dialog.getByLabel('Judul riset').fill('Uji pengalaman')
  await dialog.locator('.topic-picker input').first().check()
  await dialog.getByLabel('Deskripsi').fill('Evaluasi aplikasi kampus')
  await button(dialog,'Lanjut').click()
  const first = dialog.locator('.editor').first()
  await first.getByPlaceholder('Tulis pertanyaanmu').fill('Jenis perangkat')
  await first.getByLabel('Jenis jawaban 1').selectOption('choice')
  await first.getByPlaceholder('Pilihan 1').fill('Tablet')
  await first.getByPlaceholder('Pilihan 2').fill('Ponsel')
  await first.getByLabel(/Izinkan/).check()
  await button(dialog,'Tambah Pertanyaan').click()
  const last = dialog.locator('.editor').last()
  await last.getByText(/Mulai bagian/).click()
  await last.getByLabel('Judul bagian').fill('Penilaian')
  await last.getByPlaceholder('Tulis pertanyaanmu').fill('Nilai tampilan')
  await last.getByLabel('Jenis jawaban 2').selectOption('grid')
  await last.getByPlaceholder('Baris 1').fill('Teks')
  await last.getByPlaceholder('Baris 2').fill('Menu')
  await last.getByPlaceholder('Pilihan 1').fill('Baik')
  await last.getByPlaceholder('Pilihan 2').fill('Buruk')
  await first.getByText('Atur percabangan').click()
  await first.locator('details select').first().selectOption('end')
  await audit(page,'Editor lanjutan')
  await button(dialog,'Lanjut').click()
  await dialog.getByLabel('Lainnya',{exact:true}).check()
  await dialog.getByLabel('Isi jawaban lainnya').fill('Laptop')
  await dialog.getByLabel('Teks — Baik').check()
  await audit(page,'Kisi')
  await dialog.getByLabel('Tablet').check()
  assert.equal(await dialog.locator('.matrix').count(),0)
  await dialog.getByLabel('Ponsel').check()
  assert.equal(await dialog.getByLabel('Teks — Baik').isChecked(),false)
  await button(dialog,'Terbitkan Riset').click()
  await dialog.waitFor({state:'detached'})
  const peer = await browser.newPage({baseURL})
  peer.setDefaultTimeout(6000)
  await peer.goto('/login')
  await demo(peer,'Nadia Putri')
  await peer.getByPlaceholder('Cari riset atau nama mahasiswa...').fill('Uji pengalaman')
  await peer.locator('.card').filter({hasText:'Uji pengalaman'}).getByText('Isi Sukarela').click()
  await peer.getByLabel('Lainnya',{exact:true}).check()
  await peer.getByLabel('Isi jawaban lainnya').fill('Laptop')
  await peer.getByLabel('Teks — Baik').check()
  await peer.getByLabel('Menu — Buruk').check()
  await peer.locator('.consent input').check()
  await button(peer,'Kirim Jawaban').click()
  await peer.getByText(/Jawaban sukarelamu sudah diterima/).waitFor()
  await page.reload()
  await page.locator('.mine .card').filter({hasText:'Uji pengalaman'}).getByText('Lihat Hasil').click()
  await dialog.getByText(/Nilai tampilan — Teks/).waitFor()
  await button(dialog,'Per respons').click()
  await dialog.getByText(/Lainnya: Laptop/).waitFor()
  const downloading = page.waitForEvent('download')
  await button(dialog,'Unduh CSV').click()
  const file = await downloading
  const csv = await (await import('node:fs/promises')).readFile(await file.path(),'utf8')
  assert.match(csv, /"Nilai tampilan — Teks","Nilai tampilan — Menu"/)
  assert.match(csv, /"Lainnya: Laptop","Baik","Buruk"/)
})
