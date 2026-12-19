// Run the snippets as an independent app, with no access to demo components,
// the source aliases, or styles beyond the packed CSS and the documented image.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { build } from 'vite'

export async function hydrateExamples(root, examples) {
  const write = (file, body) => writeFileSync(join(root, file), body)
  mkdirSync(join(root, 'samples'))
  for (const [id, code] of Object.entries(examples)) write('samples/' + id + '.tsx', code)

  write(
    'index.html',
    `<!doctype html>
<html><head><meta charset="utf-8"><link rel="icon" href="data:,">
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><div id="root"><!--ssr--></div><script type="module" src="/client.jsx"></script></body></html>`,
  )
  write(
    'sample.jsx',
    `import {useEffect} from 'react'
const modules=import.meta.glob('./samples/*.tsx',{eager:true})
export function Sample({name,zh}) {
  const Widget=modules['./samples/'+name+'.tsx'].default
  useEffect(()=>{window.sampleReady=true},[])
  return <main style={{minHeight:500,width:'100%',maxWidth:880}}><Widget zh={zh}/></main>
}`,
  )
  write(
    'server.jsx',
    `import {renderToString} from 'react-dom/server'
import {Sample} from './sample'
export {version} from 'react'
export const render=(name,zh)=>renderToString(<Sample name={name} zh={zh}/>)`,
  )
  write(
    'client.jsx',
    `import {hydrateRoot} from 'react-dom/client'
import {Sample} from './sample'
const query=new URLSearchParams(location.search)
window.issues=[]
hydrateRoot(document.querySelector('#root'),<Sample name={query.get('name')} zh={query.get('lang')==='zh'}/>,
{onRecoverableError:e=>window.issues.push(e.message)})`,
  )

  const conf = {
    configFile: false,
    root,
    logLevel: 'error',
    oxc: { jsx: { runtime: 'automatic' } },
    publicDir: false,
  }
  await build({ ...conf, build: { outDir: join(root, 'client') } })
  await build({
    ...conf,
    build: {
      outDir: join(root, 'server'),
      ssr: 'server.jsx',
      rollupOptions: { output: { entryFileNames: 'ssr.mjs' } },
    },
  })
  const { render, version } = await import(pathToFileURL(join(root, 'server/ssr.mjs')).href)
  const shell = readFileSync(join(root, 'client/index.html'), 'utf8')
  const assets = new Map(
    readdirSync(join(root, 'client/assets')).map((f) => [
      '/assets/' + f,
      readFileSync(join(root, 'client/assets', f)),
    ]),
  )
  assets.set('/art/bloom.webp', readFileSync('demo/public/art/bloom.webp'))
  const errors = []
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const id = url.searchParams.get('name')
    try {
      if (url.pathname === '/' && Object.hasOwn(examples, id)) {
        const html = render(id, url.searchParams.get('lang') === 'zh')
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        res.end(shell.replace('<!--ssr-->', () => html))
      } else if (assets.has(url.pathname)) {
        const type = { '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' }[extname(url.pathname)]
        res.writeHead(200, { 'content-type': type, 'cache-control': 'max-age=3600' })
        res.end(assets.get(url.pathname))
      } else {
        res.writeHead(404)
        res.end()
      }
    } catch (e) {
      console.error('Server rendering failed for', id, e)
      errors.push([id, e.message])
      res.writeHead(500)
      res.end('Server render failed')
    }
  })
  await once(server.listen(0, '127.0.0.1'), 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  let browser
  try {
    browser = await chromium.launch(
      process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
    )
    for (const lang of ['zh', 'en']) {
      const zh = lang === 'zh'
      const page = await browser.newPage({
        viewport: zh ? { width: 1280, height: 860 } : { width: 390, height: 844 },
        reducedMotion: 'reduce',
      })
      let current = ''
      page.on('pageerror', (e) => errors.push([current, lang, e.message]))
      page.on('console', (e) => {
        if (['warning', 'error'].includes(e.type())) errors.push([current, lang, e.text().slice(0, 300)])
      })
      page.setDefaultTimeout(5000)
      for (const id of Object.keys(examples)) {
        current = id
        const response = await page.goto(origin + '/?name=' + id + '&lang=' + lang)
        assert(response.ok(), id + ' server render failed')
        await page.waitForFunction(() => window.sampleReady)
        assert.deepEqual(await page.evaluate(() => window.issues), [], id + ' hydration errors')
        assert(await page.locator('main > *').count(), id + ' missing DOM')
        if (id === 'Button') {
          await page.getByRole('button', { name: zh ? '主要按钮' : 'Primary' }).click()
          await page.getByText(zh ? '操作成功' : 'Done', { exact: true }).waitFor()
        } else if (id === 'VirtualList') {
          await page.getByRole('button').first().click()
          await page.getByText(zh ? '记录 10000' : 'Record 10000', { exact: true }).waitFor()
        }
        assert.deepEqual(errors, [])
      }
      await page.close()
      console.log('Hydrated', Object.keys(examples).length, 'examples in React', version, lang)
    }
  } finally {
    await browser?.close()
    server.closeAllConnections()
    server.close()
  }
}
