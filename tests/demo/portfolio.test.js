import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import test from 'node:test'

test(
  'Demo tanpa API, pertukaran, tim riset, reset dan isolasi tab',
  { timeout: 120000 },
  async (t) => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
    t.after(() => browser.close())
    const context = await browser.newContext()
    const live = process.env.TEST_LIVE_DEMO === '1'
    const base = new URL('/SalingIsi/', live ? 'https://pip0001.github.io' : 'https://demo.invalid')
    const unexpected = []
    const mime = {
      js: 'text/javascript',
      css: 'text/css',
      html: 'text/html',
      wasm: 'application/wasm',
      svg: 'image/svg+xml',
      webp: 'image/webp',
      woff2: 'font/woff2',
      data: 'application/octet-stream',
    }
    // Serve only the static build from memory. No server, cookies or network fallback.
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      const path = url.pathname.slice(base.pathname.length) || 'index.html'
      if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname) ||
          path.startsWith('api/') || route.request().method() !== 'GET') {
        unexpected.push(url.pathname)
        return route.abort()
      }
      if (live) return route.continue()
      const body = await readFile('dist-demo/' + path)
      return route.fulfill({ body, contentType: mime[path.split('.').at(-1)] })
    })
    const open = async () => {
      const p = await context.newPage()
      p.on('pageerror', (e) => unexpected.push(e.message))
      p.on('console', (m) => {
        if (m.type() === 'error') console.log(m.text().slice(0, 220))
      })
      p.setDefaultTimeout(20000)
      await p.goto(base.href)
      await p.locator('.dashboard').waitFor()
      return p
    }
    const page = await open()
    await page.locator('img[src$="sahabat.webp"]').evaluate((img) => img.decode())
    const role = page.getByLabel('Ganti peran demo')
    const study = (p) => p.locator('.card').filter({ hasText: 'Pengaruh AI' })
    await study(page).getByText('Ajak Tukar').click()
    await page.getByText('Kirim Ajakan').click()
    await page.getByText('Ajakan terkirim', { exact: true }).waitFor()
    await page.keyboard.press('Escape')
    await role.selectOption({ label: 'Nadia Putri' })
    await page.locator('.profile').getByText('Nadia Putri').waitFor()
    await page.locator('nav a[href="#tukar"]').click()
    await page.locator('.swaprow').filter({ hasText: 'Raka' }).click()
    await page.getByText('Terima Ajakan').click()
    await page.getByText('Mulai Mengisi').waitFor()
    const second = await open()
    await study(second).getByText('Ajak Tukar').waitFor()
    await second.close()
    async function answer(text) {
      await page.getByText('Mulai Mengisi').click()
      await page.getByLabel('Setiap hari', { exact: true }).check()
      await page.locator('input[name=q1]').nth(3).check()
      await page.getByRole('textbox').fill(text)
      await page.getByRole('checkbox').check()
      await page.getByText('Kirim Jawaban').click()
    }
    await answer('Contoh jawaban Nadia')
    await page.getByText('Jawabanmu terkunci').waitFor()
    await page.keyboard.press('Escape')
    await role.selectOption({ label: 'Raka Pratama' })
    await page.locator('.profile').getByText('Raka Pratama').waitFor()
    await page.locator('nav a[href="#tukar"]').click()
    await page.locator('.swaprow').filter({ hasText: 'Nadia' }).click()
    await answer('Contoh jawaban Raka')
    await page.getByText('Pertukaran selesai!').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('nav a[href="#riset"]').click()
    await page.locator('.mine').getByRole('button', { name: 'Buat Riset' }).click()
    const dialog = page.locator('dialog')
    await dialog.getByRole('button', { name: 'Kelompok', exact: true }).click()
    await dialog.getByLabel('Nama tim').fill('Lab Interaksi')
    await dialog.getByLabel('Judul riset').fill('Navigasi perpustakaan kampus')
    await dialog.locator('.topic-picker input').first().check()
    await dialog.getByLabel('Deskripsi').fill('Mengukur kemudahan mencari buku.')
    await dialog.getByText('Lanjut', { exact: true }).click()
    await dialog.getByPlaceholder('Tulis pertanyaanmu').fill('Apa yang perlu diperbaiki?')
    await dialog.getByText('Lanjut', { exact: true }).click()
    await dialog.getByText('Terbitkan Riset').click()
    await page.locator('.team-badge').filter({ hasText: 'Lab Interaksi' }).waitFor()
    await page.getByRole('button', { name: /^Kelola / }).last().click()
    await page.getByRole('button', { name: 'Bentuk Tim', exact: true }).click()
    await page.getByLabel('Nama tim').fill('Tim Aksesibilitas')
    await page.locator('dialog select').selectOption({ label: 'Nara Wijaya' })
    await page.locator('dialog').getByRole('button', { name: 'Bentuk Tim', exact: true }).click()
    await page.locator('dialog').getByText('Menunggu persetujuan').waitFor()
    await page.keyboard.press('Escape')
    await role.selectOption({ label: 'Nara Wijaya' })
    await page.locator('.profile').getByText('Nara Wijaya').waitFor()
    await page.locator('nav a[href="#riset"]').click()
    await page.getByRole('button', { name: 'Undangan (1)' }).click()
    await page.getByRole('button', { name: 'Terima undangan' }).click()
    await page.locator('.team-badge').filter({ hasText: 'Tim Aksesibilitas' }).click()
    await page.locator('dialog').getByText('Anggota (2)').waitFor()
    assert.equal(await page.locator('dialog').getByText('Kirim undangan').count(), 0)
    await page.keyboard.press('Escape')
    await page.locator('nav a[href="#jelajahi"]').click()
    await page.reload()
    await study(page).getByText('Ajak Tukar').waitFor()
    assert.equal(await role.inputValue(), '1')
    assert.deepEqual(unexpected, [])
  },
)
