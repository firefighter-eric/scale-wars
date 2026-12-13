import { cp, mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { packager } from '@electron/packager'
import manifest from '../package.json' with { type: 'json' }

const require = createRequire(import.meta.url)
const electronVersion: string = require('electron/package.json').version
const target = process.argv[2] ?? process.platform
if (target !== 'darwin' && target !== 'win32' && target !== 'linux') throw Error('Unknown desktop OS')
const arch = target === process.platform && process.arch === 'arm64' ? 'arm64' : 'x64'
await mkdir('.cache', { recursive: true })
const dir = await mkdtemp('.cache/desktop-')
await cp('dist', dir + '/web', { recursive: true })
await cp('apps/desktop/main.cjs', dir + '/main.cjs')
const desktop: object = require('../apps/desktop/package.json')
await writeFile(dir + '/package.json', JSON.stringify({ ...desktop, version: manifest.version }))
const paths = await packager({
  name: 'Scale Wars',
  dir,
  platform: target,
  arch,
  electronVersion,
  prune: false,
  appBundleId: 'com.scalewars.game',
  appVersion: manifest.version,
  asar: true,
  icon: target === 'linux' ? undefined : 'assets/runtime/game',
  overwrite: true,
  out: 'output/desktop',
})
console.log(paths.join('\n'))
