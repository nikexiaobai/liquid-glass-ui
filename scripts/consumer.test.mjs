import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import { build } from 'vite'

let temp, server, browser, root
const uploads = []

before(async () => {
  temp = await mkdtemp(resolve('node_modules/.glass-consumer-'))
  const base = {
    configFile: false,
    root: resolve('scripts/fixtures'),
    logLevel: 'error',
    resolve: {
      alias: [
        { find: 'liquid-glass-ui/style.css', replacement: resolve('dist/liquid-glass-ui.css') },
        { find: 'liquid-glass-ui', replacement: resolve('dist/liquid-glass-ui.js') },
      ],
    },
  }
  await build({ ...base, build: { outDir: join(temp, 'client') } })
  await build({
    ...base,
    build: {
      ssr: 'ssr.jsx',
      outDir: join(temp, 'server'),
      rollupOptions: { output: { entryFileNames: 'ssr.mjs' } },
    },
  })
  const { html } = await import(pathToFileURL(join(temp, 'server/ssr.mjs')).href)
  assert.match(html, /Lily/)
  assert.doesNotMatch(html, /role="dialog"/)
  const shell = (await readFile(join(temp, 'client/index.html'), 'utf8')).replace('<!--ssr-->', () => html)
  server = createServer(async (req, res) => {
    if (req.url === '/upload' && req.method === 'POST') {
      const parts = []
      for await (const chunk of req) parts.push(chunk)
      uploads.push({ body: Buffer.concat(parts).toString('utf8'), headers: req.headers })
      res.writeHead(uploads.length === 1 ? 503 : 200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ id: uploads.length }))
    } else if (req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(shell)
    } else if (/^\/assets\/[\w-]+\.(css|js)$/.test(req.url)) {
      res.writeHead(200, { 'content-type': req.url.endsWith('css') ? 'text/css' : 'application/javascript' })
      res.end(await readFile(join(temp, 'client', req.url)))
    } else {
      res.writeHead(404)
      res.end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  root = 'http://127.0.0.1:' + server.address().port
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
})

after(async () => {
  await browser?.close()
  server?.close()
  if (temp) await rm(temp, { recursive: true, force: true })
})

async function ready(t, modal = false) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() !== 'error') return
    // The multipart test deliberately returns one 503 before retry.
    if (e.location().url === root + '/upload' && e.text().includes('status of 503')) return
    errors.push(e.text().slice(0, 180))
  })
  t.after(async () => {
    await p.close()
    assert.deepEqual(errors, [])
  })
  p.setDefaultTimeout(7000)
  await p.goto(root)
  await p.getByRole('dialog', { name: 'Hydrated' }).waitFor()
  await p.waitForFunction(() => document.activeElement?.getAttribute('role') === 'dialog')
  assert.equal(await p.evaluate(() => window.hydrationError), undefined)
  if (!modal) await p.keyboard.press('Escape')
  return p
}

test('hydration, nested escape, portal inheritance, scoped disable and breakpoints', async (t) => {
  const p = await ready(t, true)
  const popup = p.getByRole('dialog', { name: 'Hydrated' })
  const trigger = popup.getByRole('combobox')
  await trigger.click()
  await p.getByRole('listbox').waitFor()
  assert.equal(
    await p.getByRole('listbox').evaluate((el) => getComputedStyle(el).getPropertyValue('--lg-accent').trim()),
    '#d52b6c',
  )
  await p.keyboard.press('Escape')
  assert.equal(await p.getByRole('listbox').count(), 0)
  assert.ok(await popup.isVisible())
  await p.keyboard.press('Escape')
  await popup.waitFor({ state: 'detached' })
  await p.getByText('Toggle disabled').click()
  assert.ok(await p.getByText('Local action').locator('..').isDisabled())
  assert.ok(await p.getByRole('radio').first().isDisabled())
  await p.getByText('Toggle disabled').click()
  assert.ok(await p.getByRole('radio').first().isEnabled())
  await p.getByText('wide', { exact: true }).waitFor()
  await p.setViewportSize({ width: 375, height: 750 })
  await p.getByText('narrow', { exact: true }).waitFor()
})

test('virtual ranges are emitted once per change even when the callback updates its own parent', async (t) => {
  const p = await ready(t)
  const region = p.getByTestId('observed')
  await region.getByText('0–11', { exact: true }).waitFor()
  await region.getByRole('list').evaluate((node) => (node.scrollTop = node.scrollHeight))
  await region.getByText('9–20', { exact: true }).waitFor()
  assert.deepEqual(await p.evaluate(() => window.ranges), [
    [0, 11],
    [9, 20],
  ])
})

test('field dependencies, nested values and form watchers survive a submission', async (t) => {
  const page = await ready(t)
  const form = page.locator('form:not([role=search])')
  await form.getByRole('textbox').nth(1).fill('Lily')
  await form.getByRole('textbox').first().fill('Kai')
  await page.getByText('Mismatch', { exact: true }).waitFor()
  assert.equal(await page.getByTestId('name').textContent(), 'Kai')
  await form.getByRole('textbox').nth(1).fill('Kai')
  await form.getByRole('button', { name: 'Submit' }).click()
  await page.waitForFunction(() => !!window.submitResult)
  assert.deepEqual(await page.evaluate(() => window.submitResult), { user: { name: 'Kai' }, check: 'Kai' })
})

test('slider sends continuous input but commits expensive work once per drag and for keyboard updates', async (t) => {
  const page = await ready(t)
  const slider = page.getByRole('slider', { name: 'Range commit' })
  await slider.scrollIntoViewIfNeeded()
  const rect = await slider.boundingBox()
  const y = rect.y + rect.height / 2
  await page.mouse.move(rect.x + rect.width * 0.25, y)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * 0.83, y, { steps: 18 })
  assert.equal(await page.evaluate(() => window.sliderCommits?.length ?? 0), 0)
  await page.mouse.up()
  const { values, commits } = await page.evaluate(() => ({
    values: window.sliderValues,
    commits: window.sliderCommits,
  }))
  assert(values.length >= 5)
  assert.deepEqual(commits, [values.at(-1)])
  await slider.press('Home')
  await slider.press('ArrowRight')
  assert.deepEqual(await page.evaluate(() => window.sliderCommits), [values.at(-1), 0, 1])
})

test('server-side pagination recovers when the last page disappears or the page size changes', async (t) => {
  const p = await ready(t)
  const view = p.getByTestId('server-pages')
  await view.getByRole('button', { name: '第 3 页' }).click()
  await view.getByText('Project 11', { exact: true }).waitFor()
  await view.getByText('Shrink').click()
  await view.getByText('Project 5', { exact: true }).waitFor()
  assert.equal(await view.locator('tbody tr').count(), 1)
  await view.getByText('Resize page').click()
  await view.getByText('Project 0', { exact: true }).waitFor()
  assert.equal(await view.locator('tbody tr').count(), 3)
  assert.equal(await view.getByRole('combobox').inputValue(), '3')
})

test('server rejects a file once, retry sends a multipart upload, removing a pending upload aborts it', async (t) => {
  const p = await ready(t)
  const choose = p.locator('.lg-upload input[type=file]').first()
  const file = { name: 'one.txt', mimeType: 'text/plain', buffer: Buffer.from('test fixture data') }
  await choose.setInputFiles({ ...file, name: 'rejected.csv' })
  await p.getByRole('alert').filter({ hasText: '不支持此文件类型' }).waitFor()
  await choose.setInputFiles({ ...file, buffer: Buffer.alloc(1120) })
  await p.getByRole('alert').filter({ hasText: '文件大小超出限制' }).waitFor()
  assert.equal(uploads.length, 0)
  const first = p.waitForResponse(root + '/upload')
  await choose.setInputFiles(file)
  assert.equal((await first).status(), 503)
  const second = p.waitForResponse(root + '/upload')
  await p.getByRole('button', { name: '重试 one.txt' }).click()
  assert.equal((await second).status(), 200)
  await p.getByText('已上传', { exact: true }).waitFor()
  assert.equal(uploads.length, 2)
  for (const upload of uploads) {
    assert.equal(upload.headers['x-test'], 'fixture')
    assert.match(upload.body, /name="attachment"; filename="one.txt"/)
    assert.match(upload.body, /test fixture data/)
    assert.match(upload.body, /reports/)
  }
  await p.getByRole('button', { name: '移除 one.txt' }).click()
  const custom = p.locator('.lg-upload input[type=file]').last()
  await custom.setInputFiles(file)
  assert.equal(await p.locator('progress').getAttribute('value'), '35')
  await p.getByRole('button', { name: '移除 one.txt' }).click()
  await p.waitForFunction(() => window.uploadCancelled)
  assert.equal(await p.locator('.lg-upload__list li').count(), 0)
})

test('10k options stay windowed and stale ProTable requests cannot replace newer results', async (t) => {
  const p = await ready(t)
  const select = p.getByRole('combobox', { name: 'Long list' })
  await select.click()
  await p.keyboard.press('End')
  await p.getByRole('option', { name: 'Item 10000' }).waitFor()
  assert.ok((await p.getByRole('option').count()) < 20)
  await p.keyboard.press('Enter')
  await select.getByText('Item 10000', { exact: true }).waitFor()
  await p.getByText('Next query').click()
  await p.getByText('Next query').click()
  await p.getByText('Query 2', { exact: true }).waitFor()
  await p.waitForTimeout(550)
  assert.ok(await p.evaluate(() => window.cancelled))
  assert.equal(await p.getByText('Query 1', { exact: true }).count(), 0)
})
