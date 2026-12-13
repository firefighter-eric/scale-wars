import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { cp, mkdir, mkdtemp, writeFile, rm, rename } from 'node:fs/promises'
import { createPackage } from '@electron/asar'
import { description } from '../tools/desktop.ts'
import { inspectArchive } from '../tools/bundle.ts'

test('离线包逐文件验证生效，能发现旧版本、多余脚本、遗漏声明和同长度的内容变更', async (t) => {
  const tmp = await mkdtemp(join(tmpdir(), 'scale-wars-archive-'))
  t.after(() => rm(tmp, { recursive: true, force: true }))
  const base = join(tmp, 'client')
  const web = join(base, 'web')
  const dist = join(tmp, 'dist')
  const config = join(base, 'package.json')
  const archive = join(tmp, 'game.asar')
  await mkdir(join(web, 'assets'), { recursive: true })
  for (const f of [
    'index.html',
    'Scale-Wars-Han-OFL.txt',
    'THIRD-PARTY-NOTICES.txt',
    'licenses.md',
    'icon.svg',
    'assets/image.webp',
  ])
    await writeFile(join(web, f), f)
  await cp(web, dist, { recursive: true })
  await cp('apps/desktop/main.cjs', join(base, 'main.cjs'))
  await writeFile(config, JSON.stringify(description))
  await createPackage(base, archive)
  const inspect = () => inspectArchive(archive, 'darwin', dist)
  assert.equal(await inspect(), 10)
  await assert.rejects(inspectArchive(archive, 'linux', dist), /Unexpected contents/)
  const bitmap = join(dist, 'assets', 'image.webp')
  await writeFile(bitmap, 'assets/Image.webp')
  await assert.rejects(inspect(), /Different bundled asset/)
  await writeFile(bitmap, 'assets/image.webp')
  await writeFile(config, JSON.stringify({ ...description, version: '0.0.1' }))
  await createPackage(base, archive)
  await assert.rejects(inspect(), /Stale version/)
  await writeFile(config, JSON.stringify(description))
  await writeFile(join(base, 'debug.cjs'), '')
  await createPackage(base, archive)
  await assert.rejects(inspect(), /Unexpected contents/)
  await rename(join(dist, 'licenses.md'), join(dist, 'missing.md'))
  await assert.rejects(inspect(), /Missing licenses/)
})
