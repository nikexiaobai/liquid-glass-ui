// Check the archive a consumer receives, not the source worktree.
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { extract, catalogNames } from './docs.mjs'
import { hydrateExamples } from './hydrate-examples.mjs'

// Use a single React runtime across the initial ESM import and the later
// Vite SSR build. Vite otherwise switches NODE_ENV after JSX is cached.
process.env.NODE_ENV = 'production'
const temp = mkdtempSync(join(tmpdir(), 'lg-package-'))
const put = (file, text) => writeFileSync(join(temp, file), text)
const run = (bin, args, cwd = temp) => execFileSync(bin, args, { cwd, stdio: 'inherit' })
try {
  const [bundle] = JSON.parse(
    execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', temp], { encoding: 'utf8' }),
  )
  const filePaths = bundle.files.map((f) => f.path)
  for (const asset of [
    'LICENSE',
    'README.md',
    'README.zh-CN.md',
    'COMPATIBILITY.md',
    'THIRD_PARTY_LICENSES.md',
    'dist/index.d.ts',
    'dist/liquid-glass-ui.js',
    'dist/liquid-glass-ui.css',
    'dist/style.d.ts',
  ]) {
    assert(filePaths.includes(asset), 'Missing ' + asset)
  }
  assert(!filePaths.some((f) => /^(demo|output|scripts|src)\//.test(f)))
  put('package.json', JSON.stringify({ private: true, type: 'module' }))
  const modules = join(temp, 'node_modules')
  const installed = join(modules, bundle.name)
  mkdirSync(join(modules, '@types'), { recursive: true })
  mkdirSync(installed)
  run('tar', ['-xzf', bundle.filename, '--strip-components=1', '-C', installed])
  for (const mod of ['react', 'react-dom', '@types/react', '@types/react-dom', 'csstype']) {
    symlinkSync(resolve('node_modules', mod), join(modules, mod), 'junction')
  }
  const lib = await import(pathToFileURL(join(installed, 'dist/liquid-glass-ui.js')).href)
  const names = Object.keys(lib)
    .filter((k) => /^Glass[A-Z]/.test(k) && k !== 'GlassValidationError')
    .map((k) => k.slice(5))
  const { examples, props } = extract()
  assert.equal(new Set(names).size, names.length)
  const documented = catalogNames()
  assert.deepEqual([...names].sort(), documented.sort(), 'The component index and the package must agree')
  for (const file of ['README.md', 'README.zh-CN.md']) {
    const readme = readFileSync(join(installed, file), 'utf8')
    const namesInTable = readme
      .split('\n')
      .filter((line) => line.startsWith('| '))
      .flatMap((line) => [...line.matchAll(/`(\w+)`/g)].map((match) => match[1]))
    assert.deepEqual(namesInTable.sort(), documented, 'Update the component list in ' + file)
    assert(
      readme.includes('**' + names.length + ' ') && readme.includes(' ' + Object.keys(examples).length + ' '),
      'Update counts in ' + file,
    )
    for (const [index, match] of [...readme.matchAll(/```tsx\n([\s\S]+?)```/g)].entries()) {
      put('readme-' + file + '-' + index + '.tsx', match[1])
    }
  }
  for (const name of names) {
    assert(examples[name], 'Missing runnable example for ' + name)
    assert(props[name]?.length, 'Missing props for ' + name)
  }
  for (const [id, code] of Object.entries(examples)) {
    assert.match(code, /export default function Example\(/, id)
    if (/\btoast\b/.test(code)) assert.match(code, /^\s*<GlassToaster\s*\/>/m, id)
    assert(!code.includes('../../../src'), id)
    put(id + '.tsx', code)
  }
  put('types.ts', `import type { ${names.map((n) => 'Glass' + n + 'Props').join(', ')} } from 'liquid-glass-ui'\n`)
  put(
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        strict: true,
        target: 'ES2022',
        jsx: 'react-jsx',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        noUncheckedSideEffectImports: true,
        noEmit: true,
        skipLibCheck: false,
        verbatimModuleSyntax: true,
      },
      include: ['*.tsx', '*.ts'],
    }),
  )
  run(process.execPath, [
    resolve('node_modules/typescript-api/bin/tsc'),
    '-p',
    'tsconfig.json',
    '--pretty',
    'false',
  ])
  put(
    'render.mjs',
    `import {createElement as h} from 'react'
import {renderToString} from 'react-dom/server'
import {GlassCard, GlassButton, GlassConfigProvider, zhCN} from 'liquid-glass-ui'
import assert from 'node:assert/strict'
const tree=h(GlassConfigProvider,{locale:zhCN},h(GlassCard,{flatChildren:true},h(GlassButton,{variant:'tinted'},'保存')))
assert.match(renderToString(tree),/保存/)
`,
  )
  run(process.execPath, ['render.mjs'])
  // Use a second, independent production build against the packed entry.
  // Exclude the peer dependencies and the separately imported stylesheet.
  put('single.js', "import { GlassButton } from 'liquid-glass-ui'\nglobalThis.widget = GlassButton\n")
  const result = await build({
    configFile: false,
    root: temp,
    logLevel: 'error',
    build: {
      target: 'es2020',
      write: false,
      rollupOptions: {
        input: join(temp, 'single.js'),
        external: ['react', 'react-dom', 'react/jsx-runtime'],
      },
    },
  })
  const js = result.output
    .filter((x) => x.type === 'chunk')
    .map((x) => x.code)
    .join('\n')
  assert.match(js, /lg-button/)
  assert.doesNotMatch(js, /code length overflow|lg-table__footer|lg-listbox/)
  const size = gzipSync(js).length
  if (process.argv.includes('--hydrate')) await hydrateExamples(temp, examples)
  assert(size < 8192, 'Check tree shaking of the button-only build: ' + size + ' bytes compressed')
  console.log(
    'Button-only consumer JS:',
    Buffer.byteLength(js),
    'bytes,',
    size,
    'bytes gzipped (excludes React and CSS).',
  )
  console.log(
    'Verified',
    names.length,
    'components and',
    Object.keys(examples).length,
    'standalone TSX examples with the packed package.',
  )
} finally {
  rmSync(temp, { recursive: true, force: true })
}
