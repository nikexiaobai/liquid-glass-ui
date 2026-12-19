import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

let browser
let server

before(async () => {
  server = await preview({
    configFile: false,
    build: { outDir: 'demo-dist' },
    preview: { host: '127.0.0.1', port: 0 },
  })
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
})

after(async () => {
  await browser?.close()
  await server?.close()
})

async function gallery(t) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(10000)
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  const cdp = await page.context().newCDPSession(page)
  const transparency = (value) =>
    cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value }],
    })
  await transparency('no-preference')
  await page.goto(server.resolvedUrls.local[0] + '#en')
  await page.locator('.demo-lens feImage[href^="data:image/png"]').waitFor({ state: 'attached' })
  return { page, transparency }
}

test('a shared backdrop skips nested filters but keeps portal refraction', async (t) => {
  const { page } = await gallery(t)
  const card = page.locator('.demo-panel').first()
  await card.locator(':scope > .lg-filter').waitFor({ state: 'attached' })
  assert.equal(await page.locator('.demo-panel .lg-glass .lg-filter').count(), 0)
  assert.equal(
    await card
      .locator('.lg-button')
      .first()
      .evaluate((el) => getComputedStyle(el).backdropFilter),
    'none',
  )
  await page.getByRole('combobox', { name: 'City' }).click()
  const listbox = page.getByRole('listbox')
  await listbox.waitFor()
  // The listbox scrolls inside the floating glass layer, next to the search input.
  const popup = page.locator('.lg-popup').filter({ has: listbox })
  await popup.locator('feImage').waitFor({ state: 'attached' })
  assert.match(await popup.evaluate((el) => getComputedStyle(el).backdropFilter), /url\(/)
  await page.keyboard.press('Escape')
  await listbox.waitFor({ state: 'detached' })
  assert.equal(await page.locator('.lg-popup').count(), 0)
})

test('continuous resizing keeps the current map and returning to the old size reuses it', async (t) => {
  const { page } = await gallery(t)
  await page.evaluate(async () => {
    const lens = document.querySelector('.demo-lens')
    const image = lens.querySelector('feImage')
    const initial = image.getAttribute('href')
    const encode = HTMLCanvasElement.prototype.toDataURL
    window.maps = { initial, encodes: 0, intermediates: 0 }
    HTMLCanvasElement.prototype.toDataURL = function (...args) {
      if (this.height === lens.offsetHeight) window.maps.encodes++
      return encode.apply(this, args)
    }
    for (let i = 1; i <= 20; i++) {
      lens.style.width = lens.offsetWidth + 1 + 'px'
      await new Promise(requestAnimationFrame)
      if (image.getAttribute('href') !== initial) window.maps.intermediates++
    }
  })
  await page.waitForFunction(() => {
    const src = document.querySelector('.demo-lens feImage').getAttribute('href')
    return src !== window.maps.initial && src.startsWith('data:image/png')
  })
  await page.locator('.demo-lens').evaluate((el) => {
    el.style.width = ''
  })
  await page.waitForFunction(
    () => document.querySelector('.demo-lens feImage').getAttribute('href') === window.maps.initial,
  )
  assert.deepEqual(await page.evaluate(() => [window.maps.encodes, window.maps.intermediates]), [1, 0])
})

test('toggling reduced transparency removes filters and restores them on demand', async (t) => {
  const { page, transparency } = await gallery(t)
  await transparency('reduce')
  await page.waitForFunction(() => !document.querySelector('.lg-filter'))
  assert.equal(await page.locator('.demo-lens').evaluate((el) => getComputedStyle(el).backdropFilter), 'none')
  await transparency('no-preference')
  await page.locator('.demo-lens feImage').waitFor({ state: 'attached' })
  assert.match(await page.locator('.demo-lens').evaluate((el) => getComputedStyle(el).backdropFilter), /url\(/)
})

test('progress runs after settling in view and freezes offscreen', async (t) => {
  const { page } = await gallery(t)
  const bar = page.getByRole('progressbar', { name: 'Uploading' })
  const initial = await bar.getAttribute('aria-valuenow')
  await bar.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForFunction(
    (value) => document.querySelector('.lg-progress__track').getAttribute('aria-valuenow') !== value,
    initial,
  )
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForFunction(() =>
    document.querySelector('.demo-skeleton').closest('.demo-stack').hasAttribute('data-paused'),
  )
  const paused = await bar.getAttribute('aria-valuenow')
  // Wait past the 600 ms interval to catch a timer that survived leaving the viewport.
  await page.waitForTimeout(750)
  assert.equal(await bar.getAttribute('aria-valuenow'), paused)
  assert.equal(
    await bar.evaluate((el) =>
      el
        .closest('.demo-stack')
        .getAnimations({ subtree: true })
        .some((a) => a.playState === 'running'),
    ),
    false,
  )
})

test('reduced transparency honors the explicit theme and preserves the checked and tinted states', async (t) => {
  const { page, transparency } = await gallery(t)
  await transparency('reduce')
  await page.waitForFunction(() => !document.querySelector('.lg-filter'))
  const card = page.locator('.demo-panel').first()
  const fill = (el) => el.evaluate((node) => getComputedStyle(node).backgroundColor)
  assert.equal(await fill(card), 'rgb(255, 255, 255)')
  const primary = card.locator('.lg-button--tinted').first()
  assert.notEqual(await fill(primary), await fill(card))
  await page.getByText('Dark', { exact: true }).click()
  await page.waitForFunction(() => document.documentElement.dataset.lgTheme === 'dark')
  assert.equal(await fill(card), 'rgb(24, 30, 47)')
  assert.notEqual(await fill(primary), await fill(card))
  const on = page.locator('.lg-check--on .lg-check__box').first()
  const off = page.locator('.lg-check:not(.lg-check--on) .lg-check__box').first()
  assert.notEqual(await fill(on), await fill(off))
})
