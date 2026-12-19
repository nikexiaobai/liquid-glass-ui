// Run the same production site in two viewports and both locales/themes.
// Keep the individual runs even if the stricter stall check fails.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, readFile, rm, rename } from 'node:fs/promises'
import { join } from 'node:path'
const output = process.env.PERF_DIR || 'output/playwright/matrix'
await mkdir(output, { recursive: true })
const cases = ['scroll', 'lens', 'slider', 'docs', 'table', 'list']
const runs = [
  ['desktop', 3, 6000, false, '#zh'],
  ['mobile', 3, 6000, true, '#en-dark'],
  ['sustained-desktop', 1, 20000, false, '#en-dark'],
  ['sustained-mobile', 1, 20000, true, '#zh'],
]
const files = []
let failed = false
for (const [name, rounds, duration, mobile, hash] of runs) {
  const report = join(output, name + '.json')
  const env = {
    ...process.env,
    PERF_REPORT: report,
    PERF_CASES: cases.join(','),
    PERF_HASH: hash,
    PERF_MOBILE: mobile ? '1' : '0',
    PERF_MS: String(duration),
    PERF_ROUNDS: String(rounds),
  }
  if (process.env.PERF_TRACE_DIR) env.PERF_TRACE_DIR = join(process.env.PERF_TRACE_DIR, name)
  const fresh = report + '.new'
  await rm(fresh, { force: true })
  console.log('===', name, '===')
  const result = spawnSync(process.execPath, ['scripts/perf.mjs'], {
    env: { ...env, PERF_REPORT: fresh },
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.signal) throw new Error(name + ' interrupted by ' + result.signal)
  const data = JSON.parse(await readFile(fresh, 'utf8'))
  assert.equal(data.results.length, cases.length * rounds)
  const misses = data.results.filter((row) => !row.pass)
  assert.equal(result.status, misses.length ? 1 : 0, 'Unexpected measurement failure')
  if (misses.length) failed = true
  await rename(fresh, report)
  files.push(report)
}
const final = spawnSync(process.execPath, ['scripts/perf-report.mjs', ...files], { stdio: 'inherit' })
if (final.error) throw final.error
assert.equal(final.status, 0, 'Report generation failed')
if (failed) process.exitCode = 1
