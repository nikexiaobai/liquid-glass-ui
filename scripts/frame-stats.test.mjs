import assert from 'node:assert/strict'
import test from 'node:test'
import { frameStats } from './frame-stats.mjs'

function trace({ skip = [], partial = [], missing = [] } = {}) {
  const events = []
  const push = (name, i, args = {}) => events.push({ name, ts: i * 16666, args, pid: 2 })
  push('lg-start', 0)
  for (let i = 0; i < 100; i++) {
    const args = { frameSeqId: 301 + i, layerTreeId: 5 }
    if (skip.includes(i)) continue
    push('BeginFrame', i, args)
    push('DrawFrame', i + (i % 2 ? 0.15 : 0.25), args)
    if (partial.includes(i)) push('DroppedFrame', i, { ...args, hasPartialUpdate: true })
    if (!missing.includes(i)) {
      const frame_reporter = { frame_sequence: 301 + i, layer_tree_host_id: 5, state: 'STATE_PRESENTED_ALL' }
      push('PipelineReporter', i, { frame_reporter })
    }
  }
  push('lg-end', 100)
  return events
}

test('uses the refresh clock and separately reports draw jitter', () => {
  const result = frameStats(trace())
  assert.equal(result.p80Ms, 16.666)
  assert.equal(Math.round(result.p80Fps), 60)
  assert.equal(result.fullRate, 1)
  assert.equal(result.windowFpsP80, 60)
  assert.ok(result.rawDrawP80Ms > 17)
  assert.ok(result.pass)
})

test('includes missing ticks, partial frames, and unconfirmed draws', () => {
  const result = frameStats(trace({ skip: [0, 1, 99], partial: [7, 8, 9], missing: [30, 90] }))
  assert.equal(result.full, 92)
  assert.equal(result.longest, 3)
  assert.equal(result.slots, 100)
})

test('fails both regular missed frames and a long stall hidden by a percentile', () => {
  const alternating = frameStats(trace({ missing: Array.from({ length: 50 }, (_, i) => 2 * i) }))
  assert.equal(Math.round(alternating.p80Fps), 30)
  assert.equal(alternating.windowFpsP80, 30)
  assert.equal(alternating.pass, false)
  const stall = frameStats(trace({ partial: Array.from({ length: 6 }, (_, i) => i + 10) }))
  assert.equal(stall.cadencePass, true)
  assert.equal(stall.longest, 6)
  assert.equal(stall.worstSecond, 54)
  assert.equal(stall.pass, false)
})

test('never passes without trace data', () => {
  assert.throws(() => frameStats([]))
  assert.throws(() => frameStats(trace().filter((e) => e.name !== 'PipelineReporter')))
})

test('idle ticks and reported drops are separated without changing the acceptance criteria', () => {
  const events = trace({ skip: [1], partial: [14] })
  const values = events.filter((e) => {
    const id = e.args.frameSeqId ?? e.args.frame_reporter?.frame_sequence
    if (id < 305 || id >= 311 || id === undefined) return true
    if (e.name === 'PipelineReporter') e.args.frame_reporter.state = 'STATE_NO_UPDATE_DESIRED'
    return e.name !== 'DrawFrame'
  })
  const result = frameStats(values)
  assert.equal(result.noUpdateSlots, 6)
  assert.equal(result.longestNoUpdate, 6)
  assert.equal(result.droppedSlots, 1)
  assert.equal(result.unconfirmedSlots, 1)
  assert.equal(result.full, 92)
  assert.equal(result.pass, false)
})

test('deduplicates refresh timestamps and uses measured time, not a fixed FPS', () => {
  const events = trace()
  const first = events.find((e) => e.name === 'BeginFrame')
  events.push({ ...first, args: { ...first.args, frameSeqId: 300 } })
  for (const event of events) event.ts = Math.round((event.ts * 16667) / 16666)
  const result = frameStats(events)
  assert.equal(result.slots, 100)
  assert.equal(result.full, 100)
  assert.equal(result.p80Ms, 16.667)
  assert.ok(result.pass)
})

test('rejects an incompatible refresh clock', () => {
  const events = trace()
  events.forEach((e) => {
    e.ts /= 2
  })
  assert.throws(() => frameStats(events), /60 Hz/)
})

test('reports actual full-frame counts in overlapping one-second windows', () => {
  const result = frameStats(trace({ partial: [0, 1, 2, 3, 4, 70] }))
  assert.equal(result.worstSecond, 55)
  assert.equal(result.windowFpsP80, 59)
  assert.equal(result.longest, 5)
  assert.ok(result.cadencePass)
  assert.equal(result.pass, false)
})
