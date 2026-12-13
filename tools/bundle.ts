import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir, stat, open } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { join, sep } from 'node:path'
import { extractFile, listPackage, uncache } from '@electron/asar'
import {
  appName,
  description,
  executable,
  electronVersion,
  architecture,
  type Target,
} from './desktop.ts'

export const digest = (buffer: Buffer) => createHash('sha256').update(buffer).digest('hex')

export async function checksum(path: string) {
  const hash = createHash('sha256')
  for await (const bytes of createReadStream(path)) hash.update(bytes)
  return hash.digest('hex')
}

// Compare the exact packed app against Vite output. Extra scripts/assets are not expected.
export async function inspectArchive(archive: string, target: Target, dist = 'dist') {
  const sources = new Map<string, string>([['main.cjs', 'apps/desktop/main.cjs']])
  if (target === 'linux') sources.set('game.png', 'assets/runtime/game.png')
  const paths = await readdir(dist, { recursive: true, withFileTypes: true })
  const required = new Set([
    'index.html',
    'Scale-Wars-Han-OFL.txt',
    'THIRD-PARTY-NOTICES.txt',
    'licenses.md',
    'icon.svg',
  ])
  const expected = ['package.json']
  for (const file of paths) {
    assert(!file.isSymbolicLink(), 'Unexpected link in production output')
    const path = join(file.parentPath, file.name)
    const relative = path.slice(dist.length + 1)
    const packed = join('web', relative)
    if (file.isDirectory()) expected.push(packed)
    else {
      assert(file.isFile())
      required.delete(relative)
      sources.set(packed, path)
    }
  }
  assert.equal(required.size, 0, 'Missing ' + [...required].join(', '))
  expected.push('web', ...sources.keys())
  try {
    const inventory = listPackage(archive, { isPack: false }).map((path) =>
      path.split(sep).filter(Boolean).join(sep),
    )
    assert.deepEqual(inventory.sort(), expected.sort(), 'Unexpected contents of app.asar')
    const client = JSON.parse(extractFile(archive, 'package.json').toString('utf8'))
    assert.deepEqual(client, description, 'Stale version or manifest')
    for (const [path, file] of sources) {
      const hash = digest(extractFile(archive, path))
      assert.equal(hash, digest(await readFile(file)), 'Different bundled asset ' + path)
    }
    return inventory.length
  } finally {
    uncache(archive)
  }
}

export async function inspectDesktop(path: string, target: Target) {
  const mac = target === 'darwin'
  const bundle = join(path, appName + '.app')
  const resources = mac ? join(bundle, 'Contents', 'Resources') : join(path, 'resources')
  const archive = join(resources, 'app.asar')
  assert.equal((await readFile(join(path, 'version'), 'utf8')).trim(), electronVersion)
  for (const license of ['LICENSE', 'LICENSES.chromium.html'])
    assert((await stat(join(path, license))).size > 500)
  const exe = join(mac ? join(bundle, 'Contents', 'MacOS') : path, executable(target))
  const entry = await open(exe, 'r')
  const header = Buffer.alloc(4096)
  const arm = architecture(target) === 'arm64'
  try {
    assert((await entry.stat()).size > 10000)
    const { bytesRead } = await entry.read(header, 0, header.length, 0)
    assert.equal(bytesRead, header.length)
    if (mac) {
      assert.equal(header.readUInt32LE(0), 0xfeedfacf)
      assert.equal(header.readUInt32LE(4), arm ? 0x100000c : 0x1000007)
      assert.equal(
        await checksum(join(resources, 'electron.icns')),
        await checksum('assets/runtime/game.icns'),
      )
    } else if (target === 'win32') {
      assert.equal(header.toString('ascii', 0, 2), 'MZ')
      const pe = header.readUInt32LE(0x3c)
      assert.equal(header.readUInt32LE(pe), 0x4550)
      assert.equal(header.readUInt16LE(pe + 4), arm ? 0xaa64 : 0x8664)
    } else {
      assert.equal(header.readUInt32BE(0), 0x7f454c46)
      assert.equal(header.readUInt16LE(18), arm ? 183 : 62)
      assert((await entry.stat()).mode & 0o100, 'Not executable')
    }
  } finally {
    await entry.close()
  }
  const assets = await inspectArchive(archive, target)
  return { exe, bundle, assets, asar: await checksum(archive) }
}
