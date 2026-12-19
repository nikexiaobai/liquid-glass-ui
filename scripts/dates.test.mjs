import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

let browser
let server

before(async () => {
  server = await preview({
    configFile: false,
    build: { outDir: process.env.LG_DATES_DEMO_DIR || 'demo-dist' },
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

async function example(t, name, mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 320, height: 568 } : { width: 1280, height: 870 },
    timezoneId: mobile ? 'Asia/Shanghai' : 'America/Los_Angeles',
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  await page.addInitScript((zh) => {
    localStorage.setItem('lg-docs-lang', zh ? 'zh' : 'en')
    localStorage.setItem('lg-docs-theme', zh ? 'dark' : 'light')
  }, mobile)
  await page.goto(server.resolvedUrls.local[0] + '#/components/' + name)
  const sample = page.locator('.doc-sample').first()
  await sample.waitFor()
  return {
    page,
    sample,
    trigger: sample.locator('.lg-picker__trigger'),
    dialog: page.getByRole('dialog'),
    day: (date) => page.locator('[data-date="' + date + '"]'),
    focusDate: () => page.evaluate(() => document.activeElement.dataset.date),
    press: (key) => page.keyboard.press(key),
  }
}

test('calendar preserves civil dates and focus across leap days, weeks and years', async (t) => {
  const { page, sample, day, press, focusDate } = await example(t, 'calendar')
  const grid = sample.getByRole('grid')
  assert.equal(await grid.getByRole('columnheader').first().getAttribute('aria-label'), 'Monday')
  assert.equal(await grid.getByRole('img', { name: 'Meeting' }).count(), 3)
  assert.equal(await grid.locator('[aria-selected=true] [data-date]').getAttribute('data-date'), '2028-02-29')
  await day('2028-02-29').focus()
  for (const [key, expected] of [
    ['Shift+PageDown', '2029-02-28'],
    ['Shift+PageUp', '2028-02-28'],
    ['PageUp', '2028-01-28'],
    ['End', '2028-01-30'],
    ['Home', '2028-01-24'],
    ['ArrowDown', '2028-01-31'],
    ['PageDown', '2028-02-29'],
    ['ArrowRight', '2028-03-01'],
  ]) {
    await press(key)
    assert.equal(await focusDate(), expected, key)
  }
  await press('Enter')
  assert.equal(await grid.locator('[aria-selected=true] [data-date]').getAttribute('data-date'), '2028-03-01')
  await sample.getByRole('button', { name: 'Clear' }).click()
  assert.equal(await grid.locator('[aria-selected=true]').count(), 0)
  await sample.getByRole('button', { name: 'Previous month' }).click()
  await sample.getByRole('button', { name: 'next year' }).click()
  assert.equal(await grid.getAttribute('aria-label'), 'February 2029')
  assert.equal(await page.locator('.lg-day[tabindex="0"]').count(), 1)
})

test('controlled date picker handles leap day, skips weekends and enforces bounds', async (t) => {
  const { trigger, dialog, day, sample, press, focusDate } = await example(t, 'date-picker')
  await trigger.press('ArrowDown')
  await dialog.waitFor()
  assert.equal(await focusDate(), '2028-02-28')
  assert.ok(await dialog.getByRole('button', { name: 'last year' }).isDisabled())
  assert.ok(await dialog.getByRole('button', { name: 'next year' }).isDisabled())
  assert.ok(await day('2028-02-27').isDisabled())
  await press('ArrowRight')
  assert.equal(await focusDate(), '2028-02-29')
  await press('Enter')
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await trigger.innerText(), 'Feb 29, 2028')
  assert.ok(await trigger.evaluate((el) => document.activeElement === el))
  await trigger.click()
  await day('2028-03-03').focus()
  await day('2028-03-03').click()
  await trigger.click()
  await press('ArrowRight')
  assert.equal(await focusDate(), '2028-03-06')
  await press('Escape')
  assert.equal(await trigger.innerText(), 'Mar 3, 2028')
  await sample.getByRole('button', { name: 'Clear' }).click()
  assert.equal(await trigger.innerText(), 'Choose a weekday')
  await trigger.click()
  await dialog.getByRole('button', { name: 'Previous month' }).click()
  assert.ok(await dialog.getByRole('button', { name: 'Previous month' }).isDisabled())
  assert.ok(await day('2027-12-31').isDisabled())
})

test('range draft can be cancelled or reset and cannot span a blocked date', async (t) => {
  const { trigger, dialog, day, press, focusDate, sample } = await example(t, 'range-picker')
  const original = await trigger.innerText()
  await trigger.click()
  await press('Enter')
  assert.equal(await focusDate(), '2028-02-28')
  assert.ok(await day('2028-02-28').isDisabled())
  assert.ok(await day('2028-02-22').isDisabled())
  assert.ok(await day('2028-02-24').isEnabled())
  assert.ok(await day('2028-03-08').isEnabled())
  assert.ok(await day('2028-03-09').isDisabled())
  await day('2028-03-02').hover()
  assert.equal(await dialog.locator('[data-band=middle]').count(), 2)
  assert.equal(await trigger.innerText(), original)
  await dialog.getByRole('button', { name: 'Reset' }).click()
  assert.ok(await day('2028-02-22').isEnabled())
  await day('2028-02-27').click()
  await press('Escape')
  assert.equal(await trigger.innerText(), original)
  await trigger.click()
  await day('2028-02-28').click()
  await day('2028-02-25').click()
  assert.equal(await trigger.innerText(), 'Feb 25, 2028 – Feb 28, 2028')
  await trigger.click()
  await day('2028-02-29').click()
  await press('ArrowRight')
  assert.equal(await focusDate(), '2028-03-01')
  await press('Enter')
  assert.equal(await trigger.innerText(), 'Feb 29, 2028 – Mar 1, 2028')
  await sample.getByRole('button', { name: 'Clear' }).click()
  assert.equal(await trigger.innerText(), 'Start date – End date')
})

test('time columns use bounded steps and commit only on confirmation', async (t) => {
  const { trigger, dialog, sample, press } = await example(t, 'time-picker')
  await trigger.click()
  const column = (name) => dialog.getByRole('listbox', { name })
  const values = (name) => column(name).getByRole('option').allTextContents()
  assert.deepEqual(await values('Hour'), ['08', '09', '10', '11', '12', '13', '14', '15', '16', '17'])
  assert.deepEqual(await values('Minute'), ['00', '15', '30', '45'])
  assert.deepEqual(await values('Second'), ['00', '30'])
  for (const key of ['End', 'ArrowRight', 'End', 'ArrowRight', 'End']) await press(key)
  assert.equal(await trigger.innerText(), '09:30:00')
  await press('Enter')
  assert.equal(await trigger.innerText(), '17:45:30')
  await trigger.click()
  await column('Hour').getByRole('option', { name: '08' }).click()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  assert.equal(await trigger.innerText(), '17:45:30')
  await trigger.click()
  await column('Minute').getByRole('option', { name: '00' }).click()
  await dialog.getByRole('button', { name: 'OK' }).click()
  assert.equal(await trigger.innerText(), '17:00:30')
  await sample.getByRole('button', { name: 'Clear' }).click()
  assert.equal(await trigger.innerText(), 'Appointment time')
})

test('date dialog inherits Chinese labels and dark theme on narrow screens', async (t) => {
  const { trigger, dialog, page, day } = await example(t, 'date-picker', true)
  await trigger.click()
  await dialog.getByRole('grid', { name: '2028年2月' }).waitFor()
  assert.ok(await dialog.getByRole('button', { name: '下个月' }).isEnabled())
  assert.equal(await dialog.evaluate((el) => el.closest('[data-lg-theme]').dataset.lgTheme), 'dark')
  const box = await dialog.boundingBox()
  assert.ok(box.x >= 0 && box.x + box.width <= 320 && box.y >= 0 && box.y + box.height <= 568)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  await day('2028-02-29').click()
  assert.equal(await trigger.innerText(), '2028年2月29日')
})
