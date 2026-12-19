import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

// Render from source with live props so option replacement can be tested
// deterministically, independently of the demo and network timing.
const fixture = `<!doctype html>
<html><head><meta charset="utf-8"><link rel="icon" href="data:,"></head>
<body style="margin:0"><button id="before">Before</button>
<div id="root" style="width:400px"></div><button id="after">After</button>
<script type="module">
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { GlassSelect } from '/src/components/form/GlassSelect.tsx'
import '/src/styles/index.css'
const root = createRoot(document.getElementById('root'))
window.changes = []
window.blurs = 0
let props = {
  'aria-label': 'Project',
  options: Array.from({ length: 10000 }, (_, i) => ({ label: 'Project ' + (i+1), value: String(i+1) })),
  onBlur: () => window.blurs++,
  onChange: next => window.changes.push(next),
}
window.update = patch => {
  Object.assign(props, patch)
  flushSync(() => root.render(createElement(GlassSelect, props)))
}
</script></body></html>`

let browser, server, cacheDir
before(async () => {
  cacheDir = await mkdtemp(join(tmpdir(), 'glass-select-'))
  server = await createServer({
    configFile: false,
    cacheDir,
    logLevel: 'error',
    appType: 'custom',
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    optimizeDeps: {
      entries: [],
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
      ],
    },
  })
  server.middlewares.use(async (req, res, next) => {
    if (req.url !== '/') return next()
    res.setHeader('Content-Type', 'text/html')
    res.end(await server.transformIndexHtml('/index.html', fixture))
  })
  await server.listen()
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
})

after(async () => {
  await browser?.close()
  await server?.close()
  if (cacheDir) await rm(cacheDir, { recursive: true, force: true })
})

async function render(t, props = {}) {
  const p = await browser.newPage({ reducedMotion: 'reduce' })
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', (error) => errors.push(error.message))
  t.after(async () => {
    await p.close()
    assert.deepEqual(errors, [])
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForFunction(() => typeof window.update === 'function')
  const update = (next) => p.evaluate((patch) => window.update(patch), next)
  await update(props)
  const trigger = p.getByRole('combobox')
  const list = p.getByRole('listbox')
  const search = p.getByRole('searchbox')
  const active = () =>
    trigger.evaluate((el) => document.getElementById(el.getAttribute('aria-activedescendant'))?.textContent)
  return { p, trigger, list, search, active, update }
}

test('width and margins apply once, and the clear control stays inside a narrow select', async (t) => {
  const { p, trigger } = await render(t, {
    defaultValue: '1',
    clearable: true,
    style: { width: '50%', marginLeft: 12, height: 46 },
  })
  const box = await trigger.boundingBox()
  assert.deepEqual([box.x, box.width, box.height], [12, 200, 46])
  await p.locator('#root').evaluate((el) => {
    el.style.width = '250px'
  })
  const narrow = await trigger.boundingBox()
  assert.equal(narrow.width, 125)
  const clear = p.getByRole('button', { name: 'Clear' })
  const clearBox = await clear.boundingBox()
  assert.ok(clearBox.x + clearBox.width <= narrow.x + narrow.width)
  await clear.click()
  assert.deepEqual(await p.evaluate(() => window.changes), [''])
})

test('remote search follows the highlighted value across replacements and skips disabled results', async (t) => {
  const { p, trigger, search, active, update } = await render(t, {
    options: [],
    searchable: true,
    filterOption: false,
  })
  const unavailable = { label: 'Unavailable', value: 'no', disabled: true }
  const oak = { label: 'Oak', value: 'oak' }
  const fir = { label: 'Fir', value: 'fir' }
  await trigger.click()
  await search.fill('tree')
  await update({ options: [unavailable, oak, fir] })
  assert.equal(await active(), 'Oak')
  await search.press('ArrowDown')
  assert.equal(await active(), 'Fir')
  await update({ options: [oak, fir, unavailable] })
  assert.equal(await active(), 'Fir')
  await update({ options: [unavailable] })
  assert.equal(await active(), undefined)
  await search.press('Enter')
  assert.deepEqual(await p.evaluate(() => window.changes), [])
  await update({ options: [unavailable, oak] })
  await search.press('Enter')
  assert.deepEqual(await p.evaluate(() => window.changes), ['oak'])
  assert.equal(await trigger.evaluate((el) => document.activeElement === el), true)
})

test('a newly opened list resets a stale virtual window and keeps the active option visible', async (t) => {
  const { p, trigger, active, list } = await render(t)
  await trigger.press('ArrowUp')
  await p.getByRole('option', { name: 'Project 10000', exact: true }).waitFor()
  assert.equal(await active(), 'Project 10000')
  assert.ok((await p.getByRole('option').count()) < 25)
  await trigger.press('Escape')
  await list.waitFor({ state: 'detached' })
  await trigger.press('ArrowDown')
  await list.waitFor()
  assert.equal(await active(), 'Project 1')
  await trigger.press('End')
  await trigger.press('Enter')
  assert.deepEqual(await p.evaluate(() => window.changes), ['10000'])
  await trigger.click()
  await list.waitFor()
  assert.equal(await active(), 'Project 10000')
})

test('hovering a partially visible option does not move it under the pointer', async (t) => {
  const { p, trigger, list, active } = await render(t)
  await trigger.click()
  await list.waitFor()
  const { x, y, width, height } = await list.boundingBox()
  const pointer = [x + width / 2, y + height - 4]
  const label = await p.evaluate(
    ([x, y]) => document.elementFromPoint(x, y).closest('[role=option]').textContent,
    pointer,
  )
  await p.mouse.move(...pointer)
  assert.equal(await active(), label)
  assert.equal(await list.evaluate((el) => el.scrollTop), 0)
  await p.keyboard.press('ArrowDown')
  assert.ok((await list.evaluate((el) => el.scrollTop)) > 0)
})

test('disabling an open searchable select clears its transient state and does not reopen it', async (t) => {
  const { trigger, list, search, update } = await render(t, { searchable: true })
  await trigger.click()
  await search.fill('987')
  await update({ disabled: true })
  assert.equal(await list.count(), 0)
  await update({ disabled: false })
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  await trigger.click()
  assert.equal(await search.inputValue(), '')
})

test('searchable tab navigation and outside dismissal each announce exactly one blur', async (t) => {
  const { p, trigger, list, search } = await render(t, { searchable: true })
  await trigger.click()
  await search.press('Tab')
  await list.waitFor({ state: 'detached' })
  assert.equal(await p.evaluate(() => document.activeElement.id), 'after')
  assert.equal(await p.evaluate(() => window.blurs), 1)
  await trigger.click()
  await search.press('Escape')
  assert.equal(await p.evaluate(() => window.blurs), 1)
  await trigger.click()
  await p.locator('#before').click()
  assert.equal(await p.evaluate(() => window.blurs), 2)
})

test('the selected label survives asynchronous remote result changes in a multi-select', async (t) => {
  const { p, trigger, search, update } = await render(t, {
    multiple: true,
    searchable: true,
    clearable: true,
    filterOption: false,
    options: [
      { value: '1', label: 'One', disabled: true },
      { value: '2', label: 'Two' },
    ],
    defaultValue: ['1'],
  })
  await trigger.click()
  await search.press('Enter')
  await search.fill('next')
  await update({ options: [{ value: '3', label: 'Three' }] })
  assert.equal(await trigger.textContent(), 'OneTwo')
  await search.press('Enter')
  await search.press('Backspace')
  await p.getByRole('button', { name: 'Clear' }).click()
  assert.deepEqual(await p.evaluate(() => window.changes), [['1', '2'], ['1', '2', '3'], ['1', '2'], ['1']])
  assert.equal(await trigger.textContent(), 'One')
})

test('the popup keeps one scroll area and supports keyboard paging even on short screens', async (t) => {
  const { p, trigger, search, list, active } = await render(t, { searchable: true })
  await p.setViewportSize({ width: 360, height: 250 })
  await trigger.click()
  await search.press('PageDown')
  const firstPage = Math.floor((await list.boundingBox()).height / 38)
  assert.equal(await active(), 'Project ' + (firstPage + 1))
  await search.press('Control+End')
  assert.equal(await active(), 'Project 10000')
  const last = await p.getByRole('option', { name: 'Project 10000', exact: true }).boundingBox()
  const viewport = await list.boundingBox()
  assert.ok(last.y >= viewport.y && last.y + last.height <= viewport.y + viewport.height + 1)
  assert.ok(await list.evaluate((el) => el.parentElement.scrollHeight <= el.parentElement.clientHeight + 1))
  await search.press('Control+Home')
  assert.equal(await active(), 'Project 1')
})

test('an inside click on the search adornment does not dismiss the popup', async (t) => {
  const { p, trigger, search } = await render(t, { searchable: true })
  await trigger.click()
  await search.fill('42')
  await p.locator('.lg-search svg').click()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  assert.ok(await search.evaluate((el) => document.activeElement === el))
  assert.equal(await p.evaluate(() => window.blurs), 0)
})
