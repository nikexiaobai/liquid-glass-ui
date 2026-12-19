import assert from 'node:assert/strict'

const targetUs = 1e6 / 60

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.ceil(p * sorted.length) - 1]
}

// Only count a refresh if Chrome drew the page and confirmed the full update.
// Raw draw start times have scheduling jitter, so report them separately.
export function frameStats(events) {
  const start = events.find((e) => e.name === 'lg-start')
  const end = events.find((e) => e.name === 'lg-end')
  assert(start && end && end.ts > start.ts, 'Missing measurement marks')
  const page = events.filter((e) => e.pid === start.pid)
  const begins = page.filter((e) => e.name === 'BeginFrame' && e.ts >= start.ts && e.ts < end.ts)
  const layer = begins[0]?.args.layerTreeId
  const ticks = begins.filter((e) => e.args.layerTreeId === layer).sort((a, b) => a.ts - b.ts)
  assert(ticks.length > 60, 'Not enough BeginFrame events to measure a gesture')

  // Chrome can backfill missed frames and emit duplicate timestamps with
  // different sequence IDs. Measure the clock independently of those IDs.
  const deltas = ticks.slice(1).map((e, i) => e.ts - ticks[i].ts)
  const step = percentile(deltas, 0.5)
  assert(Math.abs(step - targetUs) < 100, 'Run in a Chrome session with a 60 Hz refresh clock')
  const first = ticks[0]
  const origin = first.ts - Math.floor((first.ts - start.ts) / step) * step
  const slots = Math.ceil((end.ts - origin) / step)
  const drawn = new Map()
  const presented = new Set()
  const missed = new Set()
  const notRequested = new Set()
  const incomplete = new Set()
  for (const { name, args, ts } of page) {
    const reporter = args.frame_reporter
    if (name === 'PipelineReporter' && reporter?.layer_tree_host_id === layer) {
      if (reporter.state === 'STATE_PRESENTED_ALL') presented.add(reporter.frame_sequence)
      else if (reporter.state === 'STATE_NO_UPDATE_DESIRED') notRequested.add(reporter.frame_sequence)
      else incomplete.add(reporter.frame_sequence)
    }
    if (args.layerTreeId !== layer) continue
    if (name === 'DrawFrame') drawn.set(args.frameSeqId, ts)
    // Includes partial updates, even if another reporter for this ID succeeded.
    if (name === 'DroppedFrame') missed.add(args.frameSeqId)
  }
  assert(drawn.size && presented.size, 'Chrome did not report draws and complete presentations')

  const complete = new Array(slots).fill(null)
  const idle = new Set()
  const drops = new Set()
  const drawTimes = new Set()
  for (const { ts, args } of ticks) {
    const id = args.frameSeqId
    const draw = drawn.get(id)
    const slot = Math.round((ts - origin) / step)
    if (missed.has(id)) drops.add(slot)
    if (draw === undefined && notRequested.has(id) && !incomplete.has(id) && !presented.has(id)) idle.add(slot)
    if (draw === undefined) continue
    drawTimes.add(draw)
    if (slot < slots && presented.has(id) && !missed.has(id)) complete[slot] = ts
  }
  assert(drawTimes.size > 1, 'No usable draw sequence')
  const draws = [...drawTimes].sort((a, b) => a - b)
  const raw = draws.slice(1).map((t, i) => (t - draws[i]) / 1000)
  const gaps = []
  let previous = origin - step
  let streak = 0
  let longest = 0
  let noUpdateSlots = 0
  let droppedSlots = 0
  let longestNoUpdate = 0
  let idleStreak = 0
  let inWindow = 0
  const windows = []
  for (const [i, ts] of complete.entries()) {
    // Record idle ticks at gesture reversals separately for diagnosis. They
    // remain in the denominator, the sliding windows and the strict stall gate.
    if (ts === null && idle.has(i) && !drops.has(i)) {
      noUpdateSlots++
      longestNoUpdate = Math.max(longestNoUpdate, ++idleStreak)
    } else idleStreak = 0
    if (ts === null && drops.has(i)) droppedSlots++
    if (ts === null) {
      longest = Math.max(longest, ++streak)
    } else {
      gaps.push((ts - previous) / 1000)
      previous = ts
      streak = 0
      inWindow++
    }
    if (i >= 60 && complete[i - 60] !== null) inWindow--
    if (i >= 59) windows.push(inWindow)
  }
  assert(gaps.length > 1, 'No usable full presentations')
  const p80Ms = percentile(gaps, 0.8)
  const windowFpsP80 = percentile(windows, 0.8)
  const fullRate = gaps.length / slots
  // Allow one microsecond for the integer trace timestamps. A run of six
  // missed refreshes is a separate failure even if the percentile passes.
  const cadencePass = p80Ms <= (targetUs + 1) / 1000 && fullRate >= 0.8
  return {
    slots,
    full: gaps.length,
    fullRate,
    longest,
    noUpdateSlots,
    longestNoUpdate,
    droppedSlots,
    unconfirmedSlots: slots - gaps.length - noUpdateSlots - droppedSlots,
    worstSecond: windows.reduce((min, n) => Math.min(min, n), 60),
    windowFpsP80,
    p80Ms,
    p80Fps: 1000 / p80Ms,
    p95Ms: percentile(gaps, 0.95),
    rawDrawP80Ms: percentile(raw, 0.8),
    drawFps: (draws.length * 1e6) / (end.ts - start.ts),
    cadencePass,
    pass: cadencePass && windowFpsP80 === 60 && longest < 6,
  }
}
