// Additional engines are opt-in. Install Playwright browsers before running.
import { strict as assert } from 'node:assert'
import { chromium, webkit, firefox } from 'playwright-core'
import { preview } from 'vite'
import { mkdir, writeFile, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Firefox also resolves an application-data directory outside the -profile
// option on macOS. Give this test its own home, even on a machine with no
// Firefox installation. Never use the signed-in user's profile for testing.
const isolatedHome =
  process.platform === 'darwin' ? await mkdtemp(join(await realpath(tmpdir()), 'lg-browser-')) : null
if (isolatedHome) {
  // Creating these up front keeps macOS from adding home-folder deletion
  // protections to the temporary directories when Firefox first uses them.
  for (const subdir of ['Library/Application Support', 'Library/Caches', 'Downloads']) {
    await mkdir(join(isolatedHome, subdir), { recursive: true })
  }
}

const browsers = {
  chrome: () =>
    chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  msedge: () => chromium.launch({ channel: 'msedge' }),
  webkit: () => webkit.launch(),
  firefox: () =>
    firefox.launch(
      isolatedHome
        ? {
            env: { ...process.env, HOME: isolatedHome, CFFIXED_USER_HOME: isolatedHome },
          }
        : {},
    ),
}
const targets = process.env.BROWSERS?.split(',').map((name) => name.trim()) ?? ['chrome', 'webkit', 'firefox']
const summary = []
const service = await preview({
  configFile: false,
  build: { outDir: 'demo-dist' },
  preview: { host: '127.0.0.1', port: 0 },
})
try {
  for (const target of targets) {
    assert(Object.hasOwn(browsers, target), 'Unknown browser ' + target)
    const browser = await browsers[target]()
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.setDefaultTimeout(8000)
      const visit = async (id) => {
        const path = id.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
        await page.goto(service.resolvedUrls.local[0] + '#/components/' + path)
        const sample = page.locator('[data-sample="' + id + '"] .doc-sample')
        await sample.waitFor()
        return sample
      }
      const buttons = await visit('Button')
      const primary = buttons.getByRole('button', { name: '主要按钮' })
      const refraction = ['chrome', 'msedge'].includes(target)
      if (refraction) await primary.locator('feImage').waitFor({ state: 'attached' })
      const filter = await primary.evaluate(
        (el) => getComputedStyle(el).backdropFilter || getComputedStyle(el).webkitBackdropFilter,
      )
      assert.match(filter, /blur\(/)
      assert.equal(filter.includes('url('), refraction)
      await primary.click()
      await page.getByText('操作成功', { exact: true }).waitFor()
      const input = await visit('Input')
      const field = input.getByRole('textbox')
      await field.fill('example')
      await input.getByRole('button', { name: '清除' }).click()
      assert.equal(await field.inputValue(), '')
      assert(await field.evaluate((node) => document.activeElement === node))
      const select = await visit('Select')
      const combo = select.getByRole('combobox')
      await combo.focus()
      await combo.press('ArrowDown')
      await page.getByRole('listbox').waitFor()
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')
      await combo.getByText('深圳', { exact: true }).waitFor()
      const modal = await visit('Modal')
      const launch = modal.getByRole('button')
      await launch.focus()
      await launch.press('Enter')
      await page.getByRole('dialog').waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await page.waitForFunction(() => document.activeElement?.closest('[data-sample=Modal]'))
      const form = await visit('Form')
      await form.getByRole('button', { name: '保存' }).click()
      await form.getByRole('alert').first().waitFor()
      await page.setViewportSize({ width: 390, height: 844 })
      const list = await visit('VirtualList')
      await list.getByRole('button').click()
      await list.getByText('记录 10000', { exact: true }).waitFor()
      assert((await list.getByRole('listitem').count()) < 40)
      await page.locator('.doc-mode').click()
      await page.locator('.doc-lang').click()
      await list.getByRole('button', { name: 'Go to row 10,000' }).waitFor()
      assert.equal(await page.locator('html').getAttribute('data-lg-theme'), 'dark')
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
      assert.deepEqual(errors, [])
      const row = { target, version: browser.version(), refraction, blur: true }
      summary.push(row)
      console.log(row)
    } finally {
      await browser.close()
    }
  }
} finally {
  await service.close()
  if (isolatedHome) await rm(isolatedHome, { recursive: true, force: true })
  await mkdir('output/playwright', { recursive: true })
  await writeFile('output/playwright/browsers.json', JSON.stringify(summary, null, 2) + '\n')
}
