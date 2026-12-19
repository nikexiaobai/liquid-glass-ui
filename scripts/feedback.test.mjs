import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'

let browser
let server
let dev, cacheDir
before(async () => {
  server = await preview({
    configFile: false,
    build: { outDir: process.env.GLASS_DEMO_DIST ?? 'demo-dist' },
    preview: { host: '127.0.0.1', port: 0 },
  })
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
})

after(async () => {
  await browser?.close()
  await server?.close()
  await dev?.close()
  if (cacheDir) await rm(cacheDir, { recursive: true, force: true })
})

async function docs(t, name, lang = 'en', width = 1180) {
  const page = await browser.newPage({ viewport: { width, height: 810 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  await page.addInitScript((language) => localStorage.setItem('lg-docs-lang', language), lang)
  async function visit(id) {
    const route = id.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
    await page.goto(server.resolvedUrls.local[0] + '#/components/' + route)
    await page.locator('[data-sample="' + id + '"] .doc-sample').waitFor()
  }
  await visit(name)
  return { page, visit, sample: page.locator('.doc-sample') }
}

test('a nested popconfirm traps focus and dismisses before its parent modal', async (t) => {
  const { page, sample } = await docs(t, 'Modal')
  const trigger = sample.getByRole('button')
  await trigger.click()
  const modal = page.getByRole('dialog', { name: 'Rename project' })
  const discard = modal.getByRole('button', { name: 'Discard' })
  await discard.press('Enter')
  const popup = page.getByRole('dialog', { name: 'Discard changes?' })
  await popup.locator('button:focus').waitFor()
  assert.equal(await popup.locator('button:focus').textContent(), 'Cancel')
  await page.keyboard.press('Shift+Tab')
  assert.equal(await popup.locator('button:focus').textContent(), 'Confirm')
  await page.keyboard.press('Escape')
  await popup.waitFor({ state: 'detached' })
  assert.equal(await discard.evaluate((el) => el === document.activeElement), true)
  assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden')
  await page.keyboard.press('Escape')
  await modal.waitFor({ state: 'detached' })
  assert.equal(await trigger.evaluate((el) => el === document.activeElement), true)
  assert.equal(await page.evaluate(() => document.body.style.overflow), '')
})

test('localized async popconfirm blocks a second submission and Escape while pending', async (t) => {
  const { page, sample } = await docs(t, 'Popconfirm', 'zh', 375)
  await sample.getByRole('button', { name: '删除照片' }).click()
  const dialog = page.getByRole('dialog', { name: '删除这张照片？' })
  await dialog.getByRole('button', { name: '确认' }).click()
  await dialog.locator('button[aria-busy=true]').waitFor()
  assert.equal(await dialog.locator('button:disabled').count(), 2)
  await page.keyboard.press('Escape')
  assert.equal(await dialog.isVisible(), true)
  await sample.getByRole('button', { name: '撤销删除' }).click()
  await sample.getByRole('button', { name: '删除照片' }).waitFor()
})

test('scoped messages stack separately from the global toaster and modal.confirm resolves on approval', async (t) => {
  const { page, sample, visit } = await docs(t, 'App')
  for (let i = 0; i < 4; i++) await sample.getByRole('button', { name: 'Message' }).click()
  assert.equal(await page.locator('.lg-toaster--bottom .lg-toast').count(), 3)
  assert.equal(await page.locator('.lg-toaster--top .lg-toast').count(), 0)
  await sample.getByRole('button', { name: 'Notification' }).click()
  const notice = page.locator('.lg-notification')
  assert.equal(
    await notice.evaluate((el) => getComputedStyle(el).getPropertyValue('--lg-accent').trim()),
    '#7354d4',
  )
  await notice.getByRole('button', { name: 'Close' }).click()
  await notice.waitFor({ state: 'detached' })
  const archive = sample.getByRole('button', { name: 'Archive project' })
  await archive.click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  assert.equal(await page.getByText('Project archived').count(), 0)
  await archive.click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await dialog.locator('button[aria-busy=true]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.lg-toast').getByText('Project archived').waitFor()
  await dialog.waitFor({ state: 'detached' })
  await visit('Toaster')
  assert.equal(await page.locator('.lg-toaster--bottom').count(), 0)
  await sample.getByRole('button', { name: 'Success' }).click()
  assert.equal(await page.locator('.lg-toast').count(), 1)
})

test('notification pauses on focus, resumes its remaining timeout and supports an action', async (t) => {
  const { page, sample } = await docs(t, 'Notification')
  await page.clock.install()
  await sample.getByRole('button').click()
  const notice = page.locator('.lg-notification')
  const action = notice.getByRole('button', { name: 'Mark as read' })
  await action.waitFor()
  await page.clock.fastForward(2400)
  await action.focus()
  await page.clock.fastForward(5000)
  assert.equal(await notice.isVisible(), true)
  await sample.getByRole('button').focus()
  await page.clock.fastForward(2400)
  await notice.waitFor({ state: 'detached' })
  await sample.getByRole('button').click()
  await action.click()
  await sample.getByRole('button', { name: 'Read · Reopen' }).waitFor()
  assert.equal(await notice.count(), 0)
})

test('tour follows the target, clamps on narrow screens and restores focus and scroll on completion', async (t) => {
  const { page, sample } = await docs(t, 'Tour', 'zh', 360)
  const trigger = sample.getByRole('button', { name: '开始引导' })
  await trigger.click()
  const spot = page.locator('.lg-tour__spot')
  const panel = page.getByRole('dialog')
  await panel.locator('h2').getByText('保存草稿').waitFor()
  const target = await sample.getByRole('button', { name: '保存草稿' }).boundingBox()
  const ring = await spot.boundingBox()
  assert.ok(Math.abs(target.x - ring.x - 6) < 1 && Math.abs(target.y - ring.y - 6) < 1)
  const bounds = await panel.boundingBox()
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 360)
  assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 810)
  await page.keyboard.press('ArrowRight')
  await panel.getByText('发布项目').waitFor()
  await panel.getByRole('button', { name: '上一步' }).click()
  await panel.getByRole('button', { name: '下一步' }).click()
  await panel.getByRole('button', { name: '下一步' }).click()
  await panel.getByText('准备就绪').waitFor()
  assert.equal(await spot.getAttribute('data-active'), null)
  await panel.getByRole('button', { name: '完成' }).click()
  await panel.waitFor({ state: 'detached' })
  assert.equal(await trigger.evaluate((el) => el === document.activeElement), true)
  assert.equal(await page.evaluate(() => document.body.style.overflow), '')
  await trigger.click()
  await panel.locator('h2').getByText('保存草稿').waitFor()
  await page.keyboard.press('Escape')
  await panel.waitFor({ state: 'detached' })
})

test('affix uses the inner scrollport, watermark stays click-through, beam honors reduced motion', async (t) => {
  const { page, visit, sample } = await docs(t, 'Affix', 'en', 390)
  const view = sample.getByRole('region')
  await view.evaluate((el) => {
    el.scrollTop = 160
  })
  const pinned = sample.getByRole('button', { name: 'Pinned · Back to top' })
  await pinned.waitFor()
  const button = await pinned.boundingBox()
  const port = await view.boundingBox()
  assert.ok(Math.abs(button.y - port.y - 8) < 1)
  await pinned.click()
  assert.equal(await view.evaluate((el) => el.scrollTop), 0)
  await visit('Watermark')
  await sample.getByRole('slider').press('ArrowRight')
  assert.equal(await sample.locator('pattern').getAttribute('patternTransform'), 'rotate(-22)')
  await sample.getByRole('button', { name: 'Reset angle' }).click()
  assert.equal(await sample.locator('pattern').getAttribute('patternTransform'), 'rotate(-23)')
  await visit('BorderBeam')
  const beam = sample.locator('.lg-border-beam')
  assert.equal(await beam.evaluate((el) => getComputedStyle(el).animationName), 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await sample.getByRole('button', { name: 'Pause' }).click()
  assert.equal(await beam.evaluate((el) => getComputedStyle(el).animationPlayState), 'paused')
  await sample.getByRole('button', { name: 'Reverse' }).click()
  assert.equal(await beam.evaluate((el) => getComputedStyle(el).animationDirection), 'reverse')
})

test('inline examples update their status and consume scoped locale and size settings', async (t) => {
  const { visit, sample } = await docs(t, 'Result')
  await sample.getByRole('button', { name: 'Preview 404' }).click()
  await sample.getByRole('alert').getByText('Page not found').waitFor()
  await visit('Alert')
  await sample.getByRole('button', { name: 'Save' }).click()
  await sample.getByRole('status').getByText('Changes saved').waitFor()
  await visit('LocaleProvider')
  await sample.getByText('No data').waitFor()
  await sample.getByRole('radio', { name: '中文' }).click()
  await sample.getByText('暂无数据').waitFor()
  await visit('ConfigProvider')
  await sample.getByRole('button', { name: 'Smaller' }).click()
  assert.equal(await sample.locator('.lg-button--sm').count(), 2)
})

// Production builds do not replay effects. Exercise multiple hosts and
// conditional portal teardown with the development React runtime as well.
const fixture = `
import React, { useState, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  GlassApp, useGlassApp, GlassToaster, toast, GlassModal, GlassPopover, GlassTooltip,
  GlassDrawer, GlassDropdownMenu, zhCN
} from '/src/index.ts'
import '/src/styles/index.css'

const root = createRoot(document.getElementById('app'))
window.toast = toast
window.decisions = []
function Child({ name }) {
  const api = useGlassApp()
  useLayoutEffect(() => {
    window[name] = api
    if (name !== 'A') return
    const id = api.message('Mounted', { duration: 0 })
    api.modal.confirm({ title: 'Ready' }).then(ok => window.decisions.push(ok))
    return () => api.message.dismiss(id)
  }, [name, api])
  return null
}
function Layers({ popup }) {
  const [outer, setOuter] = useState(false)
  const [inner, setInner] = useState(false)
  const close = () => { setOuter(false); setInner(false) }
  return <>
    <button id="trigger" onClick={() => setOuter(true)}>Launch</button>
    {outer && <GlassModal open title="Outer" onClose={close}>
      <button id="drawer" onClick={() => setInner(true)}>Inner</button>
      <GlassDrawer title="Inner drawer" open={inner} onClose={() => setInner(false)}>
        <button id="both" onClick={close}>Close both</button>
      </GlassDrawer>
      <GlassTooltip content="Tip" delay={0}><button id="tip">Tip trigger</button></GlassTooltip>
      <GlassPopover defaultOpen={popup} title="Popup" content={<button id="inside">Inside</button>}>
        <button id="pop">Info</button>
      </GlassPopover>
      <GlassDropdownMenu items={Array.from({length:50}, (_, i) => ({key:String(i),label:'Action '+i}))}>
        <button id="menu">More</button>
      </GlassDropdownMenu>
    </GlassModal>}
  </>
}
window.mount = (mode, a = true, b = true) => root.render(<React.StrictMode>
  {mode === 'layers' || mode === 'popup' ? <Layers popup={mode === 'popup'}/> : mode === 'apps' ? <>
    {a && <GlassApp locale={zhCN} messagePlacement="bottom"><Child name="A"/></GlassApp>}
    {b && <GlassApp notificationPlacement="bottomLeft"><Child name="B"/></GlassApp>}
  </> : <>
    {a && <GlassToaster placement="bottom"/>}
    {b && <GlassToaster/>}
  </>}
</React.StrictMode>)
`

async function strictPage(t, mode) {
  if (!dev) {
    cacheDir = await mkdtemp(join(tmpdir(), 'lg-feedback-'))
    const id = resolve('__feedback-fixture.jsx')
    dev = await createServer({
      configFile: false,
      cacheDir,
      logLevel: 'error',
      server: { host: '127.0.0.1', port: 0, hmr: false },
      optimizeDeps: {
        entries: [],
        include: [
          'react',
          'react-dom',
          'react-dom/client',
          'react/jsx-runtime',
          'lucide-react',
          'qrcode-generator',
        ],
      },
      plugins: [
        {
          name: 'feedback-fixture',
          configureServer(vite) {
            vite.middlewares.use('/feedback.html', (_req, res) => {
              res.setHeader('Content-Type', 'text/html; charset=utf-8')
              res.end(
                '<!doctype html><link rel="icon" href="data:,"><button id="outside">Outside</button><div id="app"></div><script type="module" src="/__feedback-fixture.jsx"></script>',
              )
            })
          },
          resolveId(path) {
            if (path === '/__feedback-fixture.jsx') return id
          },
          load(path) {
            if (path === id) return fixture
          },
        },
      ],
    })
    await dev.listen()
  }
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 180))
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  await page.goto(dev.resolvedUrls.local[0] + 'feedback.html')
  await page.waitForFunction(() => !!window.mount)
  await page.evaluate((mode) => window.mount(mode), mode)
  return page
}

test('Strict Mode replays child effects safely and independent GlassApp queues settle on teardown', async (t) => {
  const p = await strictPage(t, 'apps')
  const dialog = p.getByRole('dialog', { name: 'Ready' })
  await dialog.getByRole('button', { name: '确认' }).click()
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await p.evaluate(() => window.decisions.at(-1)), true)
  assert.equal(await p.locator('.lg-toast').count(), 1)
  await p.evaluate(() => {
    window.A.message.dismiss()
    window.B.message('Other', { duration: 0 })
    window.A.notification({ title: 'Alpha', duration: 0 })
    window.B.notification({ title: 'Beta', duration: 0 })
  })
  await p.locator('.lg-toaster--top').getByText('Other').waitFor()
  await p.locator('.lg-notifications--topRight').getByRole('button', { name: '关闭' }).click()
  await p.locator('.lg-notifications--bottomLeft').getByRole('button', { name: 'Close' }).waitFor()
  assert.equal(await p.locator('.lg-notification').count(), 1)
  assert.equal(await p.locator('.lg-toaster--bottom .lg-toast').count(), 0)
  await p.evaluate(() => {
    window.decisions = []
    for (const title of ['First', 'Second']) {
      window.A.modal.confirm({ title }).then((ok) => window.decisions.push(ok))
    }
  })
  await p.getByRole('dialog', { name: 'First' }).waitFor()
  assert.equal(await p.getByRole('dialog').count(), 1)
  await p.evaluate(() => window.mount('apps', false, true))
  await p.waitForFunction(() => window.decisions.length === 2)
  assert.deepEqual(await p.evaluate(() => window.decisions), [false, false])
  assert.equal(await p.evaluate(() => window.A.message('Stale reference')), -1)
  assert.equal(await p.locator('.lg-toast').textContent(), 'Other')
  assert.equal(await p.evaluate(() => document.body.style.overflow), '')
})

test('one global toast owner, remaining hover/focus time and no replay after the final unmount', async (t) => {
  const p = await strictPage(t, 'toast')
  await p.locator('.lg-toaster--bottom').waitFor({ state: 'attached' })
  await p.clock.install()
  await p.evaluate(() => window.toast('Timed', { duration: 3000 }))
  const item = p.locator('.lg-toast')
  await item.waitFor()
  await p.clock.fastForward(1800)
  await item.hover()
  await p.clock.fastForward(4000)
  await item.getByRole('button').focus()
  await p.mouse.move(5, 350)
  await p.clock.fastForward(4000)
  assert.equal(await item.isVisible(), true)
  await p.locator('#outside').focus()
  await p.clock.fastForward(1400)
  await p.clock.fastForward(250)
  await item.waitFor({ state: 'detached' })
  await p.evaluate(() => window.toast('Persistent', { duration: 0 }))
  await p.locator('.lg-toaster--bottom .lg-toast').waitFor()
  assert.equal(await item.count(), 1)
  await p.evaluate(() => window.mount('toast', false, true))
  await p.locator('.lg-toaster--top .lg-toast').waitFor()
  await p.evaluate(() => window.mount('toast', false, false))
  await p.locator('.lg-toaster').waitFor({ state: 'detached' })
  await p.evaluate(() => window.mount('toast', true, false))
  await p.locator('.lg-toaster').waitFor({ state: 'attached' })
  assert.equal(await item.count(), 0)
})

test('nested portals retain keyboard focus, Escape order and a connected return target', async (t) => {
  const p = await strictPage(t, 'layers')
  await p.locator('#trigger').click()
  await p.locator('#drawer').click()
  await p.locator('#both').click()
  await p.locator('#trigger:focus').waitFor()
  await p.locator('#trigger').press('Enter')
  await p.locator('#tip').focus()
  await p.getByRole('tooltip').waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('tooltip').waitFor({ state: 'detached' })
  assert.equal(await p.getByRole('dialog', { name: 'Outer' }).isVisible(), true)
  await p.locator('#pop').press('Enter')
  await p.locator('.lg-popover:focus').waitFor()
  await p.keyboard.press('Tab')
  await p.locator('#inside:focus').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('#pop:focus').waitFor()
  await p.locator('#menu').press('ArrowDown')
  const menu = p.locator('[role=menu]:focus')
  await menu.waitFor()
  await p.keyboard.press('End')
  await p.locator('.lg-option--active').getByText('Action 49').waitFor()
  const visible = () =>
    menu.evaluate((node) => {
      const target = document.getElementById(node.getAttribute('aria-activedescendant')).getBoundingClientRect()
      const panel = node.getBoundingClientRect()
      return target.top >= panel.top - 1 && target.bottom <= panel.bottom + 1 && window.scrollY === 0
    })
  assert.ok(await visible())
  await p.keyboard.press('Home')
  await p.locator('.lg-option--active').getByText('Action 0').waitFor()
  assert.ok(await visible())
  await p.keyboard.press('Tab')
  await p.locator('#drawer:focus').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('#trigger:focus').waitFor()
  assert.equal(await p.evaluate(() => document.body.style.overflow), '')
})

test('initially open popovers and backdrop pointer events dismiss only the top layer', async (t) => {
  const p = await strictPage(t, 'popup')
  await p.locator('#trigger').click()
  await p.locator('.lg-popover:focus').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('#pop:focus').waitFor()
  await p.keyboard.press('Enter')
  await p.locator('.lg-popover:focus').waitFor()
  await p.mouse.click(8, 8)
  await p.locator('#pop:focus').waitFor()
  assert.equal(await p.getByRole('dialog').count(), 1)
  assert.equal(await p.evaluate(() => document.body.style.overflow), 'hidden')
  await p.mouse.click(8, 8)
  await p.locator('#trigger:focus').waitFor()
  assert.equal(await p.evaluate(() => document.body.style.overflow), '')
})
