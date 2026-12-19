// Keep declaration imports usable in both NodeNext and bundler projects.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

for (const file of readdirSync('dist', { recursive: true })) {
  if (!file.endsWith('.d.ts')) continue
  const path = join('dist', file)
  const types = readFileSync(path, 'utf8')
    .replace(/^import ['"]\.\/styles\/index\.css['"];?\s*/m, '')
    .replace(
      /(from\s*|import\()(['"])(\.{1,2}\/[^'"]+)\2/g,
      (_, prefix, quote, id) => prefix + quote + (id.endsWith('.js') ? id : id + '.js') + quote,
    )
  writeFileSync(path, types)
}
writeFileSync('dist/style.d.ts', 'export {}\n')
