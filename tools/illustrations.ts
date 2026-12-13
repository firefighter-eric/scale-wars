// Transparent, orthographic Cycles plates keep UI panels independent of WebGL.
import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const kit = process.argv[2] === 'portraits' ? 'portraits' : 'hall'
const count = kit === 'hall' ? 4 : 18
if (!process.argv.includes('--export-only')) {
  const blender =
    process.env.BLENDER_BIN ??
    (process.platform === 'darwin' ? '/Applications/Blender.app/Contents/MacOS/Blender' : 'blender')
  execFileSync(
    blender,
    [
      '--background',
      '--factory-startup',
      '--python-exit-code',
      '1',
      '--python',
      'assets/source/' + kit + '/build.py',
    ],
    { stdio: 'inherit' },
  )
}
await mkdir('assets/runtime/' + kit, { recursive: true })
for (let i = 1; i <= count; i++) {
  const label = kit + '-' + i
  const result = await sharp('.cache/art/' + label + '.png')
    .webp({ quality: 89, effort: 6 })
    .toFile('assets/runtime/' + kit + '/' + label + '.webp')
  console.log(label, result.size)
}
