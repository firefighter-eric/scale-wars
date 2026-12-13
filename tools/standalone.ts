// Build a portable, single-file copy without touching the normal dist directory.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'
import assert from 'node:assert/strict'
import { Script } from 'node:vm'

const result = await build({
  publicDir: false,
  build: {
    assetsInlineLimit: 8 * 1024 * 1024,
    write: false,
    rolldownOptions: { output: { codeSplitting: false } },
    lib: { entry: 'apps/web/main.tsx', name: 'ScaleWars', formats: ['iife'] },
  },
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
})
const files = (Array.isArray(result) ? result : [result]).flatMap((r) => ('output' in r ? r.output : []))
const js = files.find((f) => f.type === 'chunk')
const css = files.find((f) => f.type === 'asset' && f.fileName.endsWith('.css'))
assert(js?.type === 'chunk' && css?.type === 'asset' && typeof css.source === 'string')
const licenses = files.find((f) => f.fileName === 'licenses.md')
assert(licenses?.type === 'asset')
assert.equal(files.length, 3)
assert(css.source.includes('data:image/webp') && css.source.includes('data:font/'))
assert(js.code.includes('data:application/json') && js.code.includes('data:image/svg+xml'))
const script = js.code.replace(/<\/script/gi, '<\\/script')
new Script(script)
const notice = [
  await readFile('public/THIRD-PARTY-NOTICES.txt', 'utf8'),
  await readFile('public/Scale-Wars-Han-OFL.txt', 'utf8'),
  licenses.source,
].join('\n')
const html = (await readFile('index.html', 'utf8'))
  .replace(
    './icon.svg',
    'data:image/svg+xml;base64,' + (await readFile('public/icon.svg')).toString('base64'),
  )
  .replace('</head>', () => '<style>' + css.source + '</style></head>')
  .replace(
    '<script type="module" src="/apps/web/main.tsx"></script>',
    () => '<script>' + script + '</script>',
  )
  .replace('</html>', () => '</html>\n<!-- ' + notice.replaceAll('--', '—') + ' -->')
assert(!html.includes('/apps/web/main.tsx'))
await mkdir('output', { recursive: true })
await writeFile('output/Scale-Wars.html', html)
