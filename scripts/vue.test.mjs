import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

let browser
let server
let origin

before(async () => {
  server = await preview({
    configFile: false,
    build: { outDir: 'demo-dist' },
    preview: { host: '127.0.0.1', port: 0 },
  })
  origin = server.resolvedUrls.local[0]
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
})

after(async () => {
  await browser?.close()
  await server?.close()
})

async function openVue(t, viewport = { width: 1440, height: 1000 }) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text().slice(0, 240))
  })
  page.setDefaultTimeout(8000)
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  await page.goto(origin + '#/vue')
  await page.locator('.vue-demo').waitFor()
  return page
}

const state = (page) => page.locator('.vue-demo__state').innerText()
const waitState = (page, text) =>
  page.waitForFunction((value) => document.querySelector('.vue-demo__state')?.textContent.includes(value), text)

test('the Vue 3 entry drives real glass components with v-model, slots and overlays', async (t) => {
  const page = await openVue(t)
  assert.equal(await page.locator('h1').innerText(), 'Vue 3')
  assert.match(await state(page), /当前状态: 开 · — · sh · 40 · week/)

  const save = page.locator('.vue-demo').getByRole('button', { name: '保存 (0)' })
  await save.click()
  await page.locator('.vue-demo').getByRole('button', { name: '保存 (1)' }).waitFor()
  await page.getByText('已保存', { exact: true }).waitFor()

  await page.locator('.vue-demo').getByRole('switch').click()
  await waitState(page, ': 关')

  await page.locator('.vue-demo').getByPlaceholder('搜索组件…').fill('glass')
  await waitState(page, 'glass')

  await page.locator('.vue-demo').getByRole('combobox').click()
  await page.getByRole('option', { name: '北京' }).click()
  await waitState(page, 'bj')

  await page.locator('.vue-demo').getByRole('radio', { name: '月' }).click()
  await waitState(page, 'month')

  const slider = page.locator('.vue-demo').getByRole('slider')
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await waitState(page, '41')

  await page.locator('.vue-demo').getByRole('button', { name: '打开弹窗' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.waitFor()
  await dialog.getByRole('button', { name: '确认' }).click()
  await dialog.waitFor({ state: 'detached' })

  await page.locator('.doc-mode').click()
  await page.waitForFunction(() => document.documentElement.dataset.lgTheme === 'dark')
  await page.locator('.doc-lang').click()
  await page.locator('.vue-demo').getByRole('button', { name: 'Save (1)' }).waitFor()
  assert.match(await state(page), /State: off · glass · bj · 41 · month/)
})

test('the Vue 3 page fits a phone viewport', async (t) => {
  const page = await openVue(t, { width: 390, height: 844 })
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1)
})
