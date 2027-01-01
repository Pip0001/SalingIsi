import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import test from 'node:test'

test(
  'Demo statis tanpa API, peran terpisah, reset dan isolasi tab',
  { timeout: 120000 },
  async (t) => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
    t.after(() => browser.close())
    const context = await browser.newContext()
    const live = process.env.TEST_LIVE_DEMO === '1'
    const origin = live ? 'https://salingisi-pcr.david-0294.chatgpt.site' : 'https://demo.invalid'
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
      const path = url.pathname === '/' ? '/index.html' : url.pathname
      // Sites uses a same-origin Cloudflare browser check on public pages.
      if (live && url.origin === origin && path.startsWith('/cdn-cgi/challenge-platform/h/g/jsd/oneshot/') && route.request().method() === 'POST') return route.continue()
      if (url.origin !== origin || path.startsWith('/api/') || route.request().method() !== 'GET') {
        unexpected.push(path)
        return route.abort()
      }
      if (live) return route.continue()
      const body = await readFile('dist-demo' + path)
      return route.fulfill({ body, contentType: mime[path.split('.').at(-1)] })
    })
    const open = async () => {
      const p = await context.newPage()
      p.on('pageerror', (e) => unexpected.push(e.message))
      p.on('console', (m) => {
        if (m.type() === 'error') console.log(m.text().slice(0, 220))
      })
      p.setDefaultTimeout(20000)
      await p.goto(origin)
      await p.locator('.dashboard').waitFor()
      return p
    }
    const page = await open()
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
    await page.locator('nav a[href="#jelajahi"]').click()
    await page.reload()
    await study(page).getByText('Ajak Tukar').waitFor()
    assert.equal(await role.inputValue(), '1')
    assert.deepEqual(unexpected, [])
  },
)
