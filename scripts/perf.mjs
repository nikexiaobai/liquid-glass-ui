// Run with "npm run perf". Requires a local Chrome installation.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { cpus } from 'node:os'
import { dirname } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { frameStats } from './frame-stats.mjs'

const rounds = Number(process.env.PERF_ROUNDS || 3)
const duration = Number(process.env.PERF_MS || 6000)
const mobile = process.env.PERF_MOBILE === '1'
const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const deviceScaleFactor = mobile ? 3 : 2
const docs = {
  docs: { page: 'button', selector: '.doc-scene .lg-button' },
  table: { page: 'table', selector: '[data-sample="TableVirtual"] .lg-table__scroll' },
  list: { page: 'virtual-list', selector: '.lg-virtual' },
}
const all = ['scroll', 'lens', 'slider', ...Object.keys(docs)]
const cases = process.env.PERF_CASES?.split(',').map((s) => s.trim()) ?? all
assert(cases.length && cases.every((key) => all.includes(key)), 'PERF_CASES must be a subset of ' + all.join(','))
const inside = (target) => target === 'list' || target === 'table'
const lensTravel = Math.min(viewport.width * 0.16, 270)
const report = process.env.PERF_REPORT || 'output/playwright/perf.json'
function hostTimes() {
  const times = cpus().map((cpu) => cpu.times)
  return {
    idle: times.reduce((sum, row) => sum + row.idle, 0),
    total: times.reduce((sum, row) => sum + Object.values(row).reduce((a, b) => a + b, 0), 0),
  }
}
assert(Number.isInteger(rounds) && rounds > 0 && Number.isFinite(duration) && duration >= 2000)

async function gesture(cdp, target, box, distance) {
  if (target === 'scroll' || docs[target]) {
    // Two full down/up sweeps. A native gesture keeps scrolling on the compositor.
    for (const direction of [-1, 1, -1, 1]) {
      await cdp.send('Input.synthesizeScrollGesture', {
        x: Math.round(inside(target) ? box.x + box.width / 2 : viewport.width / 2),
        y: Math.round(inside(target) ? box.y + box.height * 0.65 : viewport.height * 0.72),
        yDistance: direction * distance,
        speed: Math.ceil((distance * 4000) / duration),
        gestureSourceType: mobile ? 'touch' : 'mouse',
        preventFling: true,
      })
    }
    return null
  }

  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const amplitude = target === 'lens' ? lensTravel : box.width * 0.43
  const pointer = (phase, x, y) =>
    mobile
      ? cdp.send('Input.dispatchTouchEvent', {
          type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[phase],
          touchPoints: phase === 'up' ? [] : [{ id: 1, x, y }],
        })
      : cdp.send('Input.dispatchMouseEvent', {
          type: { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[phase],
          x,
          y,
          button: 'left',
          buttons: phase === 'up' ? 0 : 1,
          clickCount: phase === 'move' ? 0 : 1,
        })
  await pointer('down', x, y)
  const start = performance.now()
  const moves = []
  let dx = 0
  let dy = 0
  let previous = 0
  let maxGap = 0
  while (performance.now() - start < duration) {
    const t = performance.now() - start
    maxGap = Math.max(maxGap, t - previous)
    previous = t
    dx = Math.sin(t / 240) * amplitude
    dy = target === 'lens' ? Math.sin(t / 95) * 20 : 0
    moves.push(pointer('move', x + dx, y + dy))
    await wait(8)
  }
  await Promise.all(moves)
  await pointer('up', x + dx, y + dy)
  return Math.round(maxGap)
}

async function measure(page, target, url, round) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const gallery = new URL(url)
  if (docs[target]) {
    await page.addInitScript(
      ({ en, dark }) => {
        localStorage.setItem('lg-docs-lang', en ? 'en' : 'zh')
        localStorage.setItem('lg-docs-theme', dark ? 'dark' : 'light')
      },
      { en: gallery.hash.includes('en'), dark: gallery.hash.includes('dark') },
    )
    gallery.hash = '#/components/' + docs[target].page
  }
  await page.goto(gallery.href)
  const control = page
    .locator(docs[target]?.selector ?? (target === 'slider' ? '.lg-slider' : '.demo-lens'))
    .first()
  await control.waitFor()
  await page.evaluate(() => document.fonts.ready)
  if (target === 'slider' || inside(target)) await control.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const glassSelectors = docs[target]
    ? [target === 'table' ? '[data-sample="TableVirtual"] .lg-table--virtual' : '.doc-scene .lg-button']
    : ['.demo-lens', '.demo-panel']
  await page.waitForFunction(
    (selectors) =>
      selectors.every((selector) => {
        const el = document.querySelector(selector)
        return el && getComputedStyle(el).backdropFilter.includes('url(')
      }),
    glassSelectors,
  )
  await page.waitForTimeout(600)
  const box = await control.boundingBox()
  // Sweep through real records at 3,600 CSS px/s. A full 10k-row jump is
  // covered separately by the interaction suite and isn't a scroll gesture.
  const distance = inside(target)
    ? Math.min(
        Math.round((3600 * duration) / 4000),
        await control.evaluate((el) => el.scrollHeight - el.clientHeight),
      )
    : await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  const cdp = await page.context().newCDPSession(page)
  const events = []
  cdp.on('Tracing.dataCollected', ({ value }) => {
    for (const event of value) events.push(event)
  })
  await cdp.send('Performance.enable')
  const metrics = async () =>
    Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]))
  await cdp.send('Tracing.start', {
    categories: 'disabled-by-default-devtools.timeline.frame,blink.user_timing',
    transferMode: 'ReportEvents',
  })
  const before = await metrics()
  await control.evaluate((el, target) => {
    // Require progress in the target itself. Background animation alone must not pass.
    const stats = {
      peak: -Infinity,
      low: Infinity,
      travel: 0,
      changes: 0,
      longestTask: 0,
      longFrames: 0,
      longestFrame: 0,
      longestScript: 0,
      longestForcedLayout: 0,
    }
    window.motion = stats
    new PerformanceObserver((list) => {
      for (const task of list.getEntries()) stats.longestTask = Math.max(stats.longestTask, task.duration)
    }).observe({ type: 'longtask' })
    if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
      new PerformanceObserver((list) => {
        for (const frame of list.getEntries()) {
          if (frame.startTime < window.measureFrom) continue
          stats.longFrames++
          stats.longestFrame = Math.max(stats.longestFrame, Math.round(frame.duration))
          for (const script of frame.scripts) {
            stats.longestScript = Math.max(stats.longestScript, Math.round(script.duration))
            stats.longestForcedLayout = Math.max(
              stats.longestForcedLayout,
              Math.round(script.forcedStyleAndLayoutDuration || 0),
            )
          }
        }
      }).observe({ type: 'long-animation-frame' })
    }
    let previous
    const record = (x) => {
      stats.peak = Math.max(stats.peak, x)
      stats.low = Math.min(stats.low, x)
      stats.travel += Math.abs(x - (previous ?? x))
      previous = x
      stats.changes++
    }
    if (target === 'scroll' || target === 'docs') {
      addEventListener('scroll', () => record(scrollY), { passive: true })
    } else if (target === 'list' || target === 'table') {
      const table = target === 'table'
      const rowSelector = table ? 'tr[aria-rowindex]' : '[role="listitem"]'
      const attr = table ? 'aria-rowindex' : 'aria-posinset'
      const rowHeight = el.querySelector(rowSelector).getBoundingClientRect().height
      const height = el.clientHeight - (el.querySelector('thead')?.getBoundingClientRect().height || 0)
      stats.maxRows = 0
      stats.gaps = 0
      stats.rowHeight = rowHeight
      stats.records = table
        ? Number(el.querySelector('table').getAttribute('aria-rowcount')) - 1
        : Number(el.querySelector(rowSelector).getAttribute('aria-setsize'))
      el.addEventListener(
        'scroll',
        () => {
          record(el.scrollTop)
          // Check the visible range before the next paint. Reading ARIA indices
          // avoids forcing synchronous layout in each sample.
          requestAnimationFrame(() => {
            const rows = el.querySelectorAll(rowSelector)
            const start = Number(rows[0]?.getAttribute(attr)) - (table ? 2 : 1)
            const end = start + rows.length
            stats.maxRows = Math.max(stats.maxRows, rows.length)
            if (
              !rows.length ||
              start * rowHeight > el.scrollTop + 1 ||
              end * rowHeight < el.scrollTop + height - 1
            )
              stats.gaps++
          })
        },
        { passive: true },
      )
    } else if (target === 'slider') {
      el.addEventListener('input', () => record(el.valueAsNumber))
    } else {
      new MutationObserver(() => record(new DOMMatrixReadOnly(el.style.transform).m41)).observe(el, {
        attributeFilter: ['style'],
      })
    }
    window.measureFrom = performance.mark('lg-start').startTime
  }, target)
  const maxInputGapMs = await gesture(cdp, target, box, distance)
  const motion = await page.evaluate(() => {
    performance.mark('lg-end')
    return window.motion
  })
  const after = await metrics()
  // Presentation reports arrive after their original frame's start time.
  await wait(250)
  const done = once(cdp, 'Tracing.tracingComplete')
  await cdp.send('Tracing.end')
  await done
  if (process.env.PERF_TRACE_DIR) {
    await mkdir(process.env.PERF_TRACE_DIR, { recursive: true })
    await writeFile(`${process.env.PERF_TRACE_DIR}/${target}-${round}.json`, JSON.stringify(events))
  }
  assert.deepEqual(errors, [])
  assert(motion.changes >= duration * 0.02, `No sustained ${target} movement`)
  if (target === 'scroll' || docs[target]) {
    assert(motion.peak >= distance * 0.98 && motion.travel > 3.6 * distance, 'Incomplete scroll sweeps')
    if (inside(target)) {
      assert.equal(motion.records, 10000)
      assert(motion.maxRows > 0 && motion.maxRows <= 40, 'Virtual window did not bound the DOM')
    }
  } else {
    const span = target === 'lens' ? lensTravel * 1.8 : 70
    assert(motion.peak - motion.low > span, `Unexpected ${target} travel`)
  }
  const timing = frameStats(events)
  return {
    ...timing,
    ...(inside(target)
      ? {
          records: motion.records,
          maxRows: motion.maxRows,
          gaps: motion.gaps,
          rowHeight: motion.rowHeight,
          pass: timing.pass && !motion.gaps,
        }
      : {}),
    mainMs: Math.round((after.TaskDuration - before.TaskDuration) * 1000),
    layouts: after.LayoutCount - before.LayoutCount,
    changes: motion.changes,
    travel: Math.round(motion.travel),
    longestTaskMs: motion.longestTask,
    longFrames: motion.longFrames,
    longestFrameMs: motion.longestFrame,
    longestScriptMs: motion.longestScript,
    longestForcedLayoutMs: motion.longestForcedLayout,
    maxInputGapMs,
  }
}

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
  const url = (process.env.PERF_URL || server.resolvedUrls.local[0]) + (process.env.PERF_HASH || '#zh')
  const config = { chrome: browser.version(), viewport, deviceScaleFactor, mobile, url, rounds, duration, cases }
  console.log(config)
  const results = []
  await mkdir(dirname(report), { recursive: true })
  const checkpoint = report + '.partial'
  for (let round = 1; round <= rounds; round++) {
    for (const target of cases) {
      const page = await browser.newPage({ viewport, deviceScaleFactor, hasTouch: mobile, isMobile: mobile })
      const before = hostTimes()
      const row = await measure(page, target, url, round)
      const after = hostTimes()
      const hostBusy =
        after.total > before.total ? 1 - (after.idle - before.idle) / (after.total - before.total) : null
      results.push({ round, target, ...row, hostBusy })
      // Keep completed measurements after an interruption, but only promote
      // a complete set to the requested report path.
      await writeFile(checkpoint, JSON.stringify({ config, results }, null, 2) + '\n')
      console.log(
        `${round} ${target} ${row.pass ? 'PASS' : 'FAIL'}`,
        `P80 ${row.p80Ms.toFixed(2)} ms (${row.p80Fps.toFixed(1)} fps),`,
        `complete ${row.full}/${row.slots} (${(row.fullRate * 100).toFixed(1)}%),`,
        `1 s FPS P80 ${row.windowFpsP80}, worst ${row.worstSecond}, consecutive misses ${row.longest},`,
        `mean ${row.drawFps.toFixed(1)} fps, raw draw P80 ${row.rawDrawP80Ms.toFixed(2)} ms`,
        inside(target) ? `DOM rows ≤${row.maxRows}, uncovered samples ${row.gaps}` : '',
      )
      await page.close()
    }
  }
  await rename(checkpoint, report)
  console.log('Saved', report)
  if (results.some((r) => !r.pass)) process.exitCode = 1
} finally {
  await browser?.close()
  await server.close()
}
