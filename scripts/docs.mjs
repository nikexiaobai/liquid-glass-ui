// The same exported functions run in the gallery and supply the copyable examples.
import ts from 'typescript-api'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const project = fileURLToPath(new URL('..', import.meta.url))
const source = (path) => ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true)
const files = (dir) =>
  readdirSync(resolve(project, dir), { recursive: true })
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => resolve(project, dir, name))

// Read the same typed manifest the sidebar uses. Avoid depending on line
// breaks, quote style, comments or the formatting of the item arrays.
export function catalogNames() {
  const ast = source(resolve(project, 'demo/docs/catalog.ts'))
  const groups = ast.statements
    .filter(ts.isVariableStatement)
    .flatMap((s) => [...s.declarationList.declarations])
    .find((d) => d.name.getText() === 'groups')?.initializer
  if (!groups || !ts.isArrayLiteralExpression(groups)) throw new Error('Missing component catalog')
  return groups.elements.flatMap((group) => group.elements[2].elements.map((row) => row.elements[0].text))
}

export function extract() {
  const props = {}
  const examples = {}
  const definitions = {}
  const aliases = {}
  // Values provided by the theme fallback or by useLiquidGlass, rather than
  // by a destructured parameter in the component itself.
  const defaults = {
    GlassButton: { size: "'md'" },
    GlassSurface: { radius: '24', blur: '10', refraction: '36', saturation: '1.7' },
    GlassVirtualList: { overscan: '8' },
  }
  for (const file of files('src')) {
    const ast = source(file)
    const visit = (node) => {
      if (ts.isTypeAliasDeclaration(node) && node.parent === ast) {
        const name = node.name.text
        if (
          (name.startsWith('Glass') && name !== 'GlassMessages') ||
          [
            'RowId',
            'Selection',
            'TreeSelection',
            'Trigger',
            'Side',
            'Placement',
            'StatusType',
            'NoticeMethod',
            'MessageMethod',
            'MessageOptions',
            'TypedNotice',
          ].includes(name)
        ) {
          aliases[name] = node.getText().replace(/^export\s+/, '')
        }
      }
      if (ts.isInterfaceDeclaration(node)) {
        const name = node.name.text
        const own = node.members.filter(ts.isPropertySignature).map((field) => ({
          key: field.name.getText().replace(/['"]/g, ''),
          type: field.type?.getText().replace(/\s+/g, ' ') || 'unknown',
          required: !field.questionToken,
          doc: field.jsDoc?.[0]?.comment ?? '',
        }))
        const bases =
          node.heritageClauses?.flatMap((h) =>
            h.types.map((t) => {
              const op = t.expression.getText()
              if (!['Omit', 'Pick'].includes(op)) return { name: op }
              const [target, keys] = t.typeArguments
              return {
                name: target.typeName?.getText(),
                op,
                keys: keys
                  .getText()
                  .split('|')
                  .map((key) => key.trim().replace(/['"]/g, '')),
              }
            }),
          ) ?? []
        definitions[name] = { own, bases }
      }
      if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) {
        const name = node.name?.text
        const first = node.parameters[0]?.name
        if (name && first && ts.isObjectBindingPattern(first)) {
          for (const param of first.elements) {
            if (!param.initializer) continue
            const key = (param.propertyName || param.name).getText()
            const value = param.initializer.getText()
            if (value.length < 35) (defaults[name] ??= {})[key] = value
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(ast)
  }
  function fields(name, seen = new Set()) {
    const entry = definitions[name]
    if (!entry || seen.has(name)) return []
    seen.add(name)
    const inherited = entry.bases.flatMap((base) => {
      const rows = fields(base.name, new Set(seen))
      if (!base.op) return rows
      return rows.filter((r) => base.keys.includes(r.key) === (base.op === 'Pick'))
    })
    return [...entry.own, ...inherited]
  }
  for (const name of Object.keys(definitions)) {
    if (!name.startsWith('Glass') || !name.endsWith('Props')) continue
    const comp = name.slice(0, -5)
    const seen = new Set()
    props[comp.slice(5)] = fields(name)
      .filter(({ key }) => !seen.has(key) && seen.add(key))
      .map((f) => ({ ...f, initial: defaults[comp]?.[f.key] }))
  }
  const linked = {}
  for (const name of Object.keys(definitions)) {
    if (!(name.startsWith('Glass') || name === 'ToastOptions') || name.endsWith('Props')) continue
    linked[name] = fields(name)
  }
  for (const file of files('demo/docs/examples')) {
    const ast = source(file)
    const imports = ast.statements.filter(ts.isImportDeclaration)
    for (const node of ast.statements.filter(
      (n) => ts.isFunctionDeclaration(n) && n.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
    )) {
      const name = node.name.text
      if (examples[name]) throw new Error('Duplicate documentation sample ' + name)
      const fn = node.getText()
      const lines = []
      const needsToaster = /\btoast\b/.test(fn)
      const hasLocale = node.parameters.length > 0
      const wrap = needsToaster || hasLocale
      for (const imp of imports) {
        const names =
          imp.importClause?.namedBindings?.elements
            ?.filter((n) => new RegExp('\\b' + n.name.text + '\\b').test(fn))
            .map((n) => n.getText()) || []
        if (imp.moduleSpecifier.text === '../../../src' && wrap) {
          for (const field of ['GlassLocaleProvider', 'enUS', 'zhCN', ...(needsToaster ? ['GlassToaster'] : [])]) {
            if (!names.includes(field)) names.push(field)
          }
        }
        if (names.length) {
          const pkg = imp.moduleSpecifier.text === '../../../src' ? 'liquid-glass-ui' : imp.moduleSpecifier.text
          lines.push(`import { ${names.join(', ')} } from '${pkg}'`)
        }
      }
      let code = fn
        .replace('export function ' + name + '(', wrap ? 'function Demo(' : 'export default function Example(')
        .replace(/\{\s*zh\s*\}\s*:\s*ExampleProps/, '{ zh }: { zh: boolean }')
      if (wrap) {
        code += [
          '',
          '',
          'export default function Example({ zh = true }: { zh?: boolean } = {}) {',
          '  return (',
          '    <GlassLocaleProvider locale={zh ? zhCN : enUS}>',
          hasLocale ? '      <Demo zh={zh} />' : '      <Demo />',
          ...(needsToaster ? ['      <GlassToaster />'] : []),
          '    </GlassLocaleProvider>',
          '  )',
          '}',
        ].join('\n')
      }
      examples[name] = [...lines, "import 'liquid-glass-ui/style.css'", '', code].join('\n')
    }
  }
  return { props, examples, linked, aliases }
}
export function docPlugin() {
  const id = 'virtual:glass-docs'
  return {
    name: 'glass-docs',
    resolveId(name) {
      if (name === id) return '\0' + id
    },
    load(name) {
      if (name !== '\0' + id) return
      const { props, examples, linked, aliases } = extract()
      return (
        'export const api=' +
        JSON.stringify(props) +
        ';export const examples=' +
        JSON.stringify(examples) +
        ';export const linked=' +
        JSON.stringify(linked) +
        ';export const aliases=' +
        JSON.stringify(aliases)
      )
    },
    handleHotUpdate({ file, server }) {
      const path = relative(project, file)
      if (!path.match(/^(src|demo\/docs\/examples)\/.*\.tsx?$/)) return
      const mod = server.moduleGraph.getModuleById('\0' + id)
      if (mod) server.moduleGraph.invalidateModule(mod)
    },
  }
}
