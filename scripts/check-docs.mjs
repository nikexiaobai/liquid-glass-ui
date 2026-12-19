// Audit the built bilingual documentation, not just a fixture or one example.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { catalogNames } from './docs.mjs'

const require = createRequire(import.meta.url)
const axe = createRequire(require.resolve('@axe-core/playwright')).resolve('axe-core/axe.min.js')
const output = 'output/playwright'
const report = { pages: [], errors: [] }
const screens = [
  { width: 1440, height: 900, lang: 'zh', theme: 'light' },
  { width: 390, height: 844, lang: 'en', theme: 'dark' },
]
const server = await preview({
  configFile: false,
  build: { outDir: 'demo-dist' },
  preview: { host: '127.0.0.1', port: 0 },
})
let browser
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
  for (const { width, height, lang, theme } of screens) {
    const p = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
    p.setDefaultTimeout(5000)
    await p.addInitScript(
      ({ lang, theme }) => {
        localStorage.setItem('lg-docs-lang', lang)
        localStorage.setItem('lg-docs-theme', theme)
      },
      { lang, theme },
    )
    let hash = ''
    const log = (msg) => report.errors.push({ hash, width, msg })
    p.on('pageerror', (e) => log(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error' || e.type() === 'warning') log(e.text().slice(0, 360))
    })
    await p.goto(server.resolvedUrls.local[0] + '#/components/button')
    await p.locator('.doc-article').waitFor()
    await p.addScriptTag({ path: axe })
    const links = await p.locator('.doc-side a:not(.doc-all)').evaluateAll((els) => els.map((el) => el.hash))
    assert.equal(new Set(links).size, catalogNames().length)
    for (hash of [...links, '#/components', '#/guide', '#/theme']) {
      try {
        await p.evaluate((key) => {
          location.hash = key
        }, hash)
        await p.waitForFunction((key) => {
          const expected = key.split('/').at(-1)
          return key.startsWith('#/components/')
            ? document.querySelector('.doc-section')?.id.toLowerCase() === 'sample-' + expected.replaceAll('-', '')
            : !!document.querySelector(
                { components: '.doc-overview', guide: '.doc-guide', theme: '.doc-theme-grid' }[expected],
              )
        }, hash)
        await p.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        )
        const defects = await p.evaluate(async () => {
          const root = document.querySelector('.doc-article')
          const errors = []
          if (document.documentElement.scrollWidth > innerWidth + 1) errors.push('Document wider than viewport')
          for (const sample of root.querySelectorAll('.doc-sample')) {
            const scene = sample.parentElement.getBoundingClientRect()
            if (!sample.childElementCount || sample.getBoundingClientRect().height < 4)
              errors.push('Empty preview')
            for (const child of sample.children) {
              const r = child.getBoundingClientRect()
              if (r.width > 0 && (r.left < scene.left - 2 || r.right > scene.right + 2))
                errors.push('Preview overflow: ' + child.className)
            }
          }
          // An image can refract beneath a translucent component. Automatic
          // contrast analysis cannot establish the actual rendered colors.
          const { violations } = await window.axe.run(root, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
            rules: { 'color-contrast': { enabled: false } },
          })
          for (const item of violations)
            errors.push(
              item.id +
                ' ' +
                item.nodes
                  .map((n) => n.target.join(' '))
                  .slice(0, 3)
                  .join(', '),
            )
          return errors
        })
        for (const error of defects) log(error)
        const sampleCount = await p.locator('.doc-sample').count()
        let props = 0
        if (hash.startsWith('#/components/')) {
          if (!sampleCount) log('No live example')
          await p.locator('.doc-tabs button').last().click()
          const rows = p.locator('.doc-table tbody tr')
          await rows.first().waitFor()
          props = await rows.count()
          const gaps = await rows.evaluateAll((list) =>
            list
              .filter((row) => !row.cells[1].textContent.trim() || !row.cells[2].textContent.trim())
              .map((row) => row.cells[0].innerText),
          )
          if (gaps.length) log('Missing field text: ' + gaps.join(', '))
          if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
            log('API table wider than viewport')
        }
        report.pages.push({ hash, width, lang, theme, sampleCount, props })
      } catch (error) {
        log(error.message.slice(0, 300))
      }
    }
    console.log(width, lang, theme, report.pages.filter((row) => row.width === width).length, 'pages')
    await p.close()
  }
  assert.deepEqual(report.errors, [])
} finally {
  await browser?.close()
  await server.close()
  await mkdir(output, { recursive: true })
  await writeFile(output + '/docs-audit.json', JSON.stringify(report, null, 2) + '\n')
}
