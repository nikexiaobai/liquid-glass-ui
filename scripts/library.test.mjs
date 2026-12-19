import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { extract } from './docs.mjs'
import * as ui from '../dist/liquid-glass-ui.js'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'

let server
let browser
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
async function open(t, key = '', mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 375, height: 812 } : { width: 1400, height: 960 },
    reducedMotion: 'reduce',
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 200))
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.setDefaultTimeout(7000)
  await page.goto(server.resolvedUrls.local[0] + '#/components/' + (key || 'button'))
  await page.locator('.doc-article h1').waitFor()
  return page
}
const sample = (page, name) => page.locator('[data-sample="' + name + '"] .doc-sample')

test('QR screenshots decode to the original UTF-8 bytes across pixel densities', async () => {
  for (const deviceScaleFactor of [1, 2, 3]) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 920 },
      deviceScaleFactor,
      reducedMotion: 'reduce',
    })
    try {
      await page.goto(server.resolvedUrls.local[0] + '#/components/qrcode')
      const preview = sample(page, 'QRCode')
      const qr = preview.locator('svg.lg-qr')
      for (const text of [
        'Liquid Glass UI',
        '液态玻璃组件库 📦',
        'https://example.com/中文?a=1',
        '零'.repeat(120),
        '零'.repeat(300),
      ]) {
        await preview.getByRole('textbox').fill(text)
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        )
        const { data, width, height } = PNG.sync.read(await qr.screenshot())
        const code = jsQR(new Uint8ClampedArray(data), width, height)
        assert.equal(
          code?.data,
          text,
          'Decoding a ' + text.length + ' character code at ' + deviceScaleFactor + '×',
        )
      }
    } finally {
      await page.close()
    }
  }
})

test('every component has a working navigation route, live example and documented API', async (t) => {
  const p = await open(t)
  const links = await p.locator('.doc-side a:not(.doc-all)').evaluateAll((list) => list.map((el) => el.hash))
  const { props, examples } = extract()
  const names = Object.keys(ui)
    .filter((name) => /^Glass[A-Z]/.test(name) && name !== 'GlassValidationError')
    .map((k) => k.slice(5))
  assert.equal(new Set(links).size, names.length)
  const visited = []
  for (const hash of links) {
    await p.evaluate((hash) => {
      location.hash = hash
    }, hash)
    await p.waitForFunction((url) => document.querySelector('.doc-side [aria-current]')?.hash === url, hash)
    const ids = await p.locator('[data-sample]').evaluateAll((els) => els.map((el) => el.dataset.sample))
    assert(ids.length, hash)
    assert(names.includes(ids[0]), hash)
    visited.push(...ids)
    for (const id of ids) {
      assert.ok(examples[id]?.includes('export default function Example'), id)
      assert.ok(await sample(p, id).locator(':scope > *').count(), id)
    }
    await p.getByRole('button', { name: 'API', exact: true }).click()
    const table = p.locator('.doc-table').first()
    const rows = table.locator('tbody tr')
    assert.equal(await rows.count(), props[ids[0]].length, hash)
    const gaps = await p
      .locator('.doc-table tbody tr')
      .evaluateAll((list) =>
        list
          .filter((row) => !row.cells[1].textContent.trim() || !row.cells[2].textContent.trim())
          .map((row) => row.cells[0].textContent),
      )
    assert.deepEqual(gaps, [], hash)
    await p.locator('.doc-tabs button').first().click()
  }
  assert.deepEqual(visited.sort(), Object.keys(examples).sort())
})

test('documentation switches language, code, backgrounds, search and themes', async (t) => {
  const p = await open(t)
  const button = sample(p, 'Button')
  await button.getByRole('button', { name: '主要按钮' }).click()
  await p.getByText('操作成功', { exact: true }).waitFor()
  await p.locator('.doc-wall').first().click()
  assert.equal(await p.locator('.doc-scene').first().getAttribute('data-wall'), 'bloom')
  await p.locator('.doc-toggle').first().click()
  await p.locator('pre code').waitFor()
  await p.locator('.doc-copy').first().click()
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /GlassButton/)
  await p.locator('.doc-lang').click()
  await p.getByRole('heading', { name: 'Button', exact: true }).waitFor()
  await p.keyboard.press('Control+k')
  await p.locator('dialog input').fill('splitter')
  await p.keyboard.press('Enter')
  const divider = p.getByRole('separator')
  await divider.press('ArrowRight')
  assert.equal(await divider.getAttribute('aria-valuenow'), '38')
  await p.locator('.doc-mode').click()
  await p.locator('.doc-nav a').nth(2).click()
  await p.getByRole('heading', { name: 'Theme editor' }).waitFor()
  await p.locator('.doc-options .lg-slider').first().press('ArrowRight')
  await p.waitForFunction(() => document.querySelector('pre')?.textContent.includes('25'))
  await p.reload()
  await p.locator('html[data-lg-theme=dark][lang=en]').waitFor()
})

test('form validation keeps the next click target still, ignores old results, and resets', async (t) => {
  const p = await open(t, 'form')
  const form = sample(p, 'Form')
  const submit = form.getByRole('button', { name: '保存' })
  const name = form.getByRole('textbox').first()
  const email = form.getByRole('textbox').last()
  await submit.click()
  await form.locator('[role=alert]').first().waitFor()
  assert.equal(await form.locator('[role=alert]').count(), 3)
  assert.ok(await name.evaluate((el) => el === document.activeElement))
  await name.fill('Alex')
  await email.fill('bad')
  await form.locator('.lg-check').click()
  await submit.click()
  await form.getByText('请输入有效邮箱地址').waitFor()
  assert.ok(await form.getByRole('checkbox').isChecked())
  await email.fill('alex@example.com')
  await submit.click()
  await p.getByText('已保存 Alex', { exact: true }).waitFor()
  await form.getByRole('button', { name: '重置' }).click()
  assert.equal(await name.inputValue(), '')
  const asyncForm = sample(p, 'FormAsync')
  await asyncForm.getByRole('textbox').fill('admin')
  await asyncForm.getByRole('textbox').fill('alex')
  await asyncForm.locator('[aria-busy=true]').waitFor({ state: 'detached' })
  assert.equal(await asyncForm.getByRole('alert').count(), 0)
  const dyn = sample(p, 'FormDynamic')
  await dyn.getByText('添加成员').click()
  await dyn.getByRole('textbox').last().fill('Sam')
  await dyn.getByRole('button', { name: '删除' }).first().click()
  assert.equal(await dyn.getByRole('textbox').first().inputValue(), 'Sam')
})

test('multi selection is searchable, clearable and keyboard accessible', async (t) => {
  const p = await open(t, 'select')
  const demo = sample(p, 'SelectMulti')
  await demo.getByRole('combobox').click()
  await p.getByRole('searchbox').fill('vite')
  await p.keyboard.press('Enter')
  await p.keyboard.press('Escape')
  assert.match(await demo.getByRole('combobox').innerText(), /Vite/)
  await demo.getByRole('button', { name: '清除' }).click()
  assert.equal(await demo.locator('.lg-select__chip').count(), 0)
  await sample(p, 'Select').getByRole('combobox').press('ArrowDown')
  await p.keyboard.press('End')
  await p.keyboard.press('Enter')
  await sample(p, 'Select').getByText('深圳').waitFor()
})

test('table sorting, filtering, page selection, expansion and ten thousand virtual rows', async (t) => {
  const p = await open(t, 'table')
  const table = sample(p, 'Table')
  await table.locator('.lg-table__sort').last().click()
  assert.match(await table.locator('tbody tr').first().innerText(), /65/)
  await table.locator('thead .lg-check').click()
  assert.match(await table.locator('caption').innerText(), /4/)
  await table.getByRole('button', { name: '第 2 页' }).click()
  await table.locator('tbody .lg-check').first().click()
  assert.match(await table.locator('caption').innerText(), /5/)
  await table.getByRole('button', { name: '筛选 城市' }).click()
  await p.locator('.lg-popover .lg-check').first().click()
  await p.keyboard.press('Escape')
  assert.ok((await table.locator('tbody tr').allInnerTexts()).every((t) => t.includes('上海')))
  await table.getByRole('button', { name: /展开/ }).first().click()
  assert.match(await table.locator('tbody').innerText(), /@example.com/)
  const virtual = sample(p, 'TableVirtual')
  await virtual.locator('.lg-table__scroll').evaluate((el) => (el.scrollTop = el.scrollHeight))
  await virtual.getByText('Project 10000', { exact: true }).waitFor()
  assert.ok((await virtual.locator('tbody tr').count()) < 22)
  await p.goto(server.resolvedUrls.local[0] + '#/components/virtual-list')
  await p.getByText('跳至第 10,000 行', { exact: true }).click()
  await p.getByText('记录 10000', { exact: true }).waitFor()
  assert.ok((await p.locator('.lg-virtual [role=listitem]').count()) < 16)
})

test('the Pro table supports live querying, column management and reset', async (t) => {
  const p = await open(t, 'pro-table')
  const table = sample(p, 'ProTable')
  await table.getByText('Halo', { exact: true }).waitFor()
  const search = table.getByRole('searchbox')
  await search.fill('Tide')
  await search.press('Enter')
  await table.getByText('Tide', { exact: true }).waitFor()
  assert.equal(await table.locator('tbody tr').count(), 1)
  await table.getByRole('button', { name: '列设置' }).click()
  await p.locator('.lg-table__filters .lg-check').last().click()
  assert.equal(await table.locator('thead th').count(), 3)
  await p.locator('.lg-table__filters').getByText('重置').click()
  assert.equal(await table.locator('thead th').count(), 4)
  await p.keyboard.press('Escape')
  await table.getByRole('button', { name: '清除' }).click()
  await table.getByText('Drift', { exact: true }).waitFor()
})

test('a jump beyond the overscan mounts the destination before the next paint', async (t) => {
  for (const [route, selector, rowSelector, attribute, rowHeight, base] of [
    ['virtual-list', '.lg-virtual', '[role=listitem]', 'aria-posinset', 40, 1],
    ['table', '[data-sample="TableVirtual"] .lg-table__scroll', 'tr[aria-rowindex]', 'aria-rowindex', 44, 2],
  ]) {
    const p = await open(t, route)
    const results = await p.locator(selector).evaluate(
      async (el, { rowSelector, attribute, rowHeight, base }) => {
        const results = []
        for (const index of [200, 5000, 100, 9990, 0]) {
          const next = new Promise((resolve) =>
            el.addEventListener(
              'scroll',
              () => {
                requestAnimationFrame(() => {
                  const rows = el.querySelectorAll(rowSelector)
                  const start = Number(rows[0]?.getAttribute(attribute)) - base
                  resolve({ start, end: start + rows.length, index, count: rows.length })
                })
              },
              { once: true, passive: true },
            ),
          )
          el.scrollTop = rowHeight * index
          results.push(await next)
        }
        return results
      },
      { rowSelector, attribute, rowHeight, base },
    )
    for (const result of results) {
      assert.ok(result.start <= result.index && result.end >= result.index + 6, JSON.stringify(result))
      assert.ok(result.count < 40, JSON.stringify(result))
    }
  }
})

test('editing a row validates before saving and Escape cancels edits', async (t) => {
  const p = await open(t, 'editable-table')
  const table = sample(p, 'EditableTable')
  await table.getByText('编辑', { exact: true }).first().click()
  await table.getByRole('textbox').fill('')
  await table.getByRole('button', { name: '保存' }).click()
  await table.getByRole('alert').waitFor()
  await table.getByRole('textbox').fill('Seabird')
  await table.getByRole('button', { name: '保存' }).click()
  await table.getByText('Seabird', { exact: true }).waitFor()
  await table.getByText('编辑', { exact: true }).first().click()
  await table.getByRole('textbox').fill('Cancelled')
  await p.keyboard.press('Escape')
  await table.getByText('Seabird', { exact: true }).waitFor()
})

test('a mobile preview can switch slides, open an image and restore focus', async (t) => {
  const p = await open(t, 'carousel', true)
  const slider = sample(p, 'Carousel').getByRole('region')
  await slider.press('ArrowRight')
  await slider.getByText('花信', { exact: true }).waitFor()
  await p.goto(server.resolvedUrls.local[0] + '#/components/image')
  const trigger = p.locator('.lg-image-trigger')
  await trigger.click()
  await p.getByRole('button', { name: '放大' }).click()
  assert.match(await p.locator('.lg-lightbox>img').getAttribute('style'), /1.25/)
  await p.keyboard.press('Escape')
  assert.ok(await trigger.evaluate((el) => el === document.activeElement))
})

test('fixed columns abut after horizontal scroll and adapt to a resized CSS viewport', async (t) => {
  const p = await open(t, 'table')
  const scroll = sample(p, 'TableFixed').locator('.lg-table__scroll')
  await scroll.evaluate((el) => {
    el.scrollLeft = 408
    el.scrollTop = 3000
  })
  await p.waitForFunction(
    () => document.querySelector('[data-sample=TableFixed] tr[aria-rowindex]')?.ariaRowIndex > 45,
  )
  for (const [width, height] of [
    [1350, 900],
    [750, 640],
    [375, 780],
  ]) {
    await p.setViewportSize({ width, height })
    await p.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const metrics = await scroll.evaluate((el) => {
      const box = el.getBoundingClientRect()
      const head = Array.from(el.querySelectorAll('thead th'), (cell) => cell.getBoundingClientRect())
      const cells = Array.from(el.querySelector('tbody tr[aria-rowindex]').cells, (cell) =>
        cell.getBoundingClientRect(),
      )
      return {
        positions: [
          head[0].left - box.left,
          head[0].right - head[1].left,
          box.right - head.at(-1).right,
          head[0].left - cells[0].left,
          head[1].left - cells[1].left,
          head.at(-1).right - cells.at(-1).right,
        ],
        size: box.height,
        scrolled: el.scrollLeft,
        rows: el.querySelectorAll('tr[aria-rowindex]').length,
      }
    })
    assert.ok(
      metrics.positions.every((x) => Math.abs(x) < 1.1),
      JSON.stringify(metrics),
    )
    assert.ok(Math.abs(metrics.size - Math.min(height * 0.4, 310)) <= 1, JSON.stringify(metrics))
    assert(metrics.scrolled > 50 && metrics.rows <= 26, JSON.stringify(metrics))
  }
})

test('a project can be validated, created with a local file, edited and deleted in the composed example', async (t) => {
  const p = await open(t, 'pro-table')
  const view = sample(p, 'ProTableCrud')
  const dialog = p.getByRole('dialog')
  const posted = []
  p.on('request', (req) => {
    if (req.method() === 'POST') posted.push(req.url())
  })
  await view.getByRole('button', { name: '新建项目' }).click()
  const name = dialog.getByRole('textbox', { name: /项目名称/ })
  await name.fill('Wave')
  await dialog.getByRole('button', { name: '保存' }).click()
  await dialog.getByText('项目名称已存在').waitFor()
  await name.fill('Lighthouse')
  await dialog.getByRole('combobox').click()
  await p.getByRole('option', { name: 'Lin' }).click()
  await dialog
    .locator('input[type=file]')
    .setInputFiles({ name: 'slides.txt', mimeType: 'text/plain', buffer: Buffer.from('draft') })
  await dialog.getByText('slides.txt').waitFor()
  await dialog.getByRole('button', { name: '保存' }).click()
  const row = view.getByRole('row').filter({ hasText: 'Lighthouse' })
  await row.waitFor()
  assert.match(await row.innerText(), /Lin/)
  assert.equal(await row.getByRole('cell').nth(3).innerText(), '1')
  await row.getByRole('button', { name: '编辑' }).click()
  await dialog.getByText('slides.txt').waitFor()
  await name.fill('Harbour')
  await dialog.getByRole('button', { name: '保存' }).click()
  const updated = view.getByRole('row').filter({ hasText: 'Harbour' })
  await updated.getByRole('button', { name: '删除' }).click()
  await dialog.getByRole('button', { name: '确认' }).click()
  await updated.waitFor({ state: 'detached' })
  assert.equal(await view.locator('tbody tr').count(), 2)
  assert.deepEqual(posted, [])
})

test('the mobile playground fits and returns to documentation with the chosen locale and theme', async (t) => {
  const p = await open(t, 'button', true)
  await p.locator('.docs-menu').click()
  await p.locator('.doc-phone-nav').getByText('演示场').click()
  const lens = p.locator('.demo-lens')
  await lens.press('ArrowRight')
  assert.equal(await lens.evaluate((el) => new DOMMatrix(el.style.transform).m41), 12)
  await lens.press('Home')
  assert.equal(await lens.evaluate((el) => new DOMMatrix(el.style.transform).m41), 0)
  await p.locator('.demo-lang').click()
  await p.getByText('Dark', { exact: true }).click()
  const header = await p.locator('.demo-top a, .demo-top button').evaluateAll((list) =>
    list.every((el) => {
      const rect = el.getBoundingClientRect()
      return rect.left >= 0 && rect.right <= innerWidth
    }),
  )
  assert.ok(header)
  await p.locator('.demo-back').click()
  await p.getByRole('heading', { name: 'Components', exact: true }).waitFor()
  assert.equal(await p.locator('html').getAttribute('data-lg-theme'), 'dark')
})
