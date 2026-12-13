import { cp, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { packager } from '@electron/packager'
import manifest from '../package.json' with { type: 'json' }
import desktop from '../apps/desktop/package.json' with { type: 'json' }

const require = createRequire(import.meta.url)
export const electronVersion: string = require('electron/package.json').version
export const targets = ['darwin', 'win32', 'linux'] as const
export type Target = (typeof targets)[number]
const { name, productName, author, main } = desktop
export const description = { name, productName, author, main, version: manifest.version }
export const architecture = (target: Target) =>
  target === process.platform && process.arch === 'arm64' ? 'arm64' : 'x64'
export const appName = desktop.productName
export const executable = (target: Target) =>
  target === 'linux' ? 'scale-wars' : appName + (target === 'win32' ? '.exe' : '')

// An ad-hoc signature only authenticates the structure of a local test build.
// Seal nested frameworks and helper executables first, then the application.
async function sealMac(bundle: string) {
  const frameworks = join(bundle, 'Contents', 'Frameworks')
  const sign = (path: string) =>
    execFileSync('codesign', ['--force', '--sign', '-', '--timestamp=none', path], { stdio: 'pipe' })
  const files = await readdir(frameworks, { recursive: true, withFileTypes: true })
  for (const entry of files) {
    if (
      entry.isFile() &&
      (entry.name.endsWith('.dylib') ||
        ['app_shim_loader', 'chrome_crashpad_handler', 'ShipIt'].includes(entry.name))
    )
      sign(join(entry.parentPath, entry.name))
  }
  const units = files.filter((entry) => entry.isDirectory() && /\.(framework|app)$/.test(entry.name))
  for (const entry of units.sort((a, b) => b.parentPath.length - a.parentPath.length))
    sign(join(entry.parentPath, entry.name))
  sign(bundle)
  execFileSync('codesign', ['--verify', '--deep', '--strict', bundle])
}

export async function buildDesktop(target: Target) {
  if (!targets.includes(target)) throw Error('Unknown desktop OS')
  await mkdir('.cache', { recursive: true })
  const dir = await mkdtemp('.cache/desktop-')
  try {
    await cp('dist', join(dir, 'web'), { recursive: true })
    await cp('apps/desktop/main.cjs', join(dir, 'main.cjs'))
    if (target === 'linux') await cp('assets/runtime/game.png', join(dir, 'game.png'))
    await writeFile(join(dir, 'package.json'), JSON.stringify(description))
    const [path] = await packager({
      name: appName,
      dir,
      platform: target,
      arch: architecture(target),
      electronVersion,
      prune: false,
      appBundleId: 'com.scalewars.game',
      appVersion: description.version,
      asar: true,
      icon: target === 'linux' ? undefined : 'assets/runtime/game',
      executableName: target === 'linux' ? executable(target) : undefined,
      overwrite: true,
      out: 'output/desktop',
    })
    if (!path) throw Error('Empty build for ' + target)
    if (target === 'darwin' && process.platform === 'darwin') await sealMac(join(path, appName + '.app'))
    return path
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

if (import.meta.main) console.log(await buildDesktop((process.argv[2] ?? process.platform) as Target))
