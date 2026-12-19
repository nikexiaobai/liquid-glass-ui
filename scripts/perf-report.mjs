import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join, basename } from 'node:path'
import assert from 'node:assert/strict'

const paths = process.argv.slice(2)
if (!paths.length) paths.push('output/playwright/perf.json')
const folder = dirname(paths[0])
const names = {
  scroll: '演示场滚动',
  lens: '拖动透镜',
  slider: '拖动滑块',
  docs: '文档滚动',
  table: '万行表格',
  list: '万行列表',
}
const pct = (n) => (100 * n).toFixed(2) + '%'
const sum = (data, key) => data.reduce((count, row) => count + row[key], 0)
const fraction = (data, fn) => data.filter(fn).length + ' / ' + data.length
const overview = (data) => ({
  n: data.length,
  cadence: fraction(data, (r) => r.cadencePass),
  fps: fraction(data, (r) => r.windowFpsP80 === 60),
  pass: fraction(data, (r) => r.pass),
  full: pct(sum(data, 'full') / sum(data, 'slots')),
  longest: Math.max(...data.map((r) => r.longest)),
  min: Math.min(...data.map((r) => r.worstSecond)),
})
const rows = []
const files = []
for (const file of paths) {
  const { config: c, results } = JSON.parse(await readFile(file, 'utf8'))
  assert(
    results.length && (!c.cases || results.length === c.cases.length * c.rounds),
    'Invalid or incomplete run: ' + file,
  )
  if (c.cases) {
    const expected = Array.from({ length: c.rounds }, (_, round) =>
      c.cases.map((target) => round + 1 + '/' + target),
    ).flat()
    assert.deepEqual(
      results.map((row) => row.round + '/' + row.target).sort(),
      expected.sort(),
      'Missing or duplicated measurement: ' + file,
    )
  }
  const mode = c.mobile ? '模拟触控' : '桌面鼠标'
  const hash = new URL(c.url).hash
  const environment =
    mode + ' · ' + (hash.includes('en') ? '英文' : '中文') + (hash.includes('dark') ? '深色' : '浅色')
  const duration = c.duration / 1000
  const dimensions = c.viewport.width + ' × ' + c.viewport.height + ' @' + c.deviceScaleFactor + '×'
  const source = basename(file)
  files.push({ source, environment, duration, dimensions, chrome: c.chrome, rounds: c.rounds })
  for (const row of results) {
    assert(Object.hasOwn(names, row.target) && row.full > 0 && row.full <= row.slots)
    assert(typeof row.pass === 'boolean' && Number.isFinite(row.rawDrawP80Ms))
    rows.push({ ...row, environment, mode, source, duration })
  }
}
const report = overview(rows)
const groups = []
for (const target of Object.keys(names)) {
  for (const mode of ['桌面鼠标', '模拟触控']) {
    const records = rows.filter((r) => r.target === target && r.mode === mode)
    if (records.length)
      groups.push({
        name: names[target],
        mode,
        values: records.map((r) => r.windowFpsP80).join('、'),
        ...overview(records),
      })
  }
}
const notes = [
  '完整帧间隔 P80 取相邻完整刷新之间的时间差，第 80 百分位目标为 16.67 ms。Chrome 必须同时有绘制和完整呈现记录，同一帧有 DroppedFrame 时按未完成计算。',
  '窗口 FPS 取连续 60 次刷新内的完整帧数，每次前移一次刷新，汇报这些计数的第 80 百分位。最低值一栏是整轮最差一秒。P80 达标仍可能有短时掉帧。',
  '严格通过还要求至少 80% 的刷新周期完整、连续未完成少于 6 个周期。虚拟滚动要通过位移和挂载行数检查，采样时可见区不得缺行。',
  '无更新指未绘制且浏览器仅报告未请求更新的周期，常见于两次原生滚动手势之间。这些周期仍计入未完成。绘制间隔按 DrawFrame 的原始时间戳计算，包含调度抖动。',
  '主机忙碌度统计整台设备的 CPU 使用情况，包含其他应用。长动画帧及其中的脚本与强制布局耗时来自浏览器性能观察器。输入间隔只用于手动发送坐标的透镜和滑块。诊断数据不影响通过条件。',
  '使用本机 60 Hz 无头 Chrome 生产构建。手机模式只模拟视口、像素比与触摸输入。结果仅描述本机观测，不能外推到其他设备或真实用户群。',
]
const cols = [
  ['环境', (r) => r.environment],
  ['操作', (r) => names[r.target]],
  ['秒', (r) => r.duration],
  ['轮', (r) => r.round],
  ['窗口 FPS P80', (r) => r.windowFpsP80],
  ['帧间隔 P80 (ms)', (r) => r.p80Ms.toFixed(3)],
  ['完整占比', (r) => pct(r.fullRate)],
  ['最差一秒', (r) => r.worstSecond],
  ['连续未完成', (r) => r.longest],
  ['无更新', (r) => r.noUpdateSlots ?? '—'],
  ['浏览器报丢帧', (r) => r.droppedSlots ?? '—'],
  ['其他未确认', (r) => r.unconfirmedSlots ?? '—'],
  ['绘制均值 FPS', (r) => r.drawFps.toFixed(1)],
  ['绘制间隔 P80 (ms)', (r) => r.rawDrawP80Ms.toFixed(2)],
  ['最长任务 (ms)', (r) => r.longestTaskMs],
  ['最长动画帧 (ms)', (r) => r.longestFrameMs ?? '—'],
  ['帧内最长脚本 (ms)', (r) => r.longestScriptMs ?? '—'],
  ['强制布局 (ms)', (r) => r.longestForcedLayoutMs ?? '—'],
  ['最大输入间隔 (ms)', (r) => r.maxInputGapMs ?? '—'],
  ['主机忙碌度', (r) => (r.hostBusy == null ? '—' : pct(r.hostBusy))],
  ['最多挂载行', (r) => r.maxRows ?? '—'],
  ['缺行采样', (r) => r.gaps ?? '—'],
  ['严格检查', (r) => (r.pass ? '通过' : '需复核')],
]
const groupCols = [
  ['操作', 'name'],
  ['环境', 'mode'],
  ['各轮窗口 FPS P80', 'values'],
  ['帧间隔达标', 'cadence'],
  ['完整占比', 'full'],
  ['最差一秒', 'min'],
  ['最多连续未完成', 'longest'],
  ['严格通过', 'pass'],
].map(([key, prop]) => [key, (r) => r[prop]])
const mdTable = (cols, rows) =>
  [
    '| ' + cols.map(([name]) => name).join(' | ') + ' |',
    '| ' + cols.map(() => '---').join(' | ') + ' |',
    ...rows.map((r) => '| ' + cols.map(([, get]) => get(r)).join(' | ') + ' |'),
  ].join('\n')
const title = 'Liquid Glass UI · 交互帧率'
const stats = [
  ['窗口 FPS P80 达到 60', report.fps],
  ['完整帧间隔达标', report.cadence],
  ['完整刷新占比', report.full],
  ['通过全部检查', report.pass],
]
const text = [
  '# ' + title,
  '',
  ...stats.map(([key, value]) => '- ' + key + '　' + value),
  '',
  '## 场景汇总',
  '',
  mdTable(groupCols, groups),
  '',
  '## 统计口径',
  '',
  ...notes.map((n) => '- ' + n),
  '',
  '## 各轮原始数据',
  '',
  ...files.map(
    (f) =>
      '- ' +
      f.source +
      ' · ' +
      f.environment +
      ' · ' +
      f.dimensions +
      ' · Chrome ' +
      f.chrome +
      ' · ' +
      f.rounds +
      ' 轮 × ' +
      f.duration +
      ' 秒',
  ),
  '',
  mdTable(cols, rows),
  '',
].join('\n')
const escape = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const htmlTable = (columns, rows) =>
  '<div class="scroll" tabindex="0"><table><thead><tr>' +
  columns.map(([label]) => '<th>' + escape(label) + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows
    .map(
      (row) =>
        '<tr data-mode="' +
        escape(row.mode) +
        '" data-pass="' +
        row.pass +
        '">' +
        columns.map(([, get]) => '<td>' + escape(get(row)) + '</td>').join('') +
        '</tr>',
    )
    .join('') +
  '</tbody></table></div>'
const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f8fc;color:#132039;font:15px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1360px;margin:auto;padding:40px 5vw}h1{font-size:clamp(24px,3vw,38px);letter-spacing:-.025em;margin:0 0 24px}h2{font-size:21px;margin:30px 0 12px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(182px,1fr));gap:14px}article,.scroll,details{border:1px solid #dfe6f4;border-radius:16px;background:white}article{padding:16px 22px;color:#465975}b{display:block;color:#0457cb;font-size:30px;font-weight:650;letter-spacing:-1px}.scroll{overflow:auto;max-height:75vh}table{width:100%;border-collapse:separate;border-spacing:0;white-space:nowrap;font-variant-numeric:tabular-nums;font-size:14px}th,td{padding:11px 15px;text-align:right;border-bottom:1px solid #e4eaf5}td:first-child,th:first-child{text-align:left}th{background:#edf4ff;color:#2d4e7d;font-weight:600;position:sticky;top:0}tr:last-child td{border-bottom:none}tr:hover{background:#f6faff}tr[data-pass=false]{background:#fff4e6;color:#843624}details{margin-top:18px;padding:16px 22px}summary{cursor:pointer;font-weight:600}nav{display:flex;align-items:center;gap:14px;margin-bottom:12px;flex-wrap:wrap}select{font:inherit;border:1px solid #bed1ed;background:white;padding:6px 12px;border-radius:9px;color:inherit}label{display:flex;align-items:center;gap:6px}input{accent-color:#065ae0}output{margin-left:auto}small{color:#506786}ul{padding-left:20px}
</style><main><h1>${title}</h1><section>${stats.map(([label, value]) => '<article>' + label + '<b>' + value + '</b></article>').join('')}</section>
<h2>场景汇总</h2>${htmlTable(groupCols, groups)}
<details open><summary>测量环境与统计口径</summary><ul>${notes.map((t) => '<li>' + escape(t) + '</li>').join('')}</ul>
${files.map((f) => '<div><small>' + escape(f.source + ' · ' + f.environment + ' · ' + f.dimensions + ' · Chrome ' + f.chrome + ' · ' + f.rounds + ' 轮 × ' + f.duration + ' 秒') + '</small></div>').join('')}</details>
<h2>逐轮检查</h2><nav><select id="mode" aria-label="选择环境"><option value="">全部环境</option><option>桌面鼠标</option><option>模拟触控</option></select><label><input type="checkbox" id="failed">仅看需复核项</label><output id="count"></output></nav>
<div id="records">${htmlTable(cols, rows)}</div></main><script>
const mode=document.getElementById('mode'),failed=document.getElementById('failed'),count=document.getElementById('count')
function filter(){
 let n=0
 for(const row of document.querySelectorAll('#records tbody tr')){
   row.hidden=!!((mode.value&&row.dataset.mode!==mode.value)||(failed.checked&&row.dataset.pass==='true'))
   if(!row.hidden)n++
 }
 count.textContent=n+' 项'
}
mode.onchange=failed.onchange=filter
filter()
</script></html>`
await writeFile(join(folder, 'performance.html'), html)
await writeFile(join(folder, 'performance.zh-CN.md'), text)
console.log(report)
console.table(groups)
