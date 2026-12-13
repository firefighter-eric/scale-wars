// Transparent, orthographic Cycles plates keep UI panels independent of WebGL.
import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const directory = process.argv[2]
const sizes = {
  cast: 18,
  interview: 2,
  calendar: 1,
  hall: 4,
  portraits: 18,
  disciplines: 10,
  stories: 6,
  regions: 3,
  medals: 16,
}
if (!directory || !Object.hasOwn(sizes, directory))
  throw new Error(
    '选择 interview、cast、calendar、hall、portraits、disciplines、stories、regions 或 medals',
  )
const kit = directory as keyof typeof sizes
const count = sizes[kit]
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
      'assets/source/' + (kit === 'cast' ? 'portraits' : kit) + '/build.py',
      ...(kit === 'cast' ? ['--', '--interview'] : []),
    ],
    { stdio: 'inherit' },
  )
}
await mkdir('assets/runtime/' + kit, { recursive: true })
if (kit === 'interview') {
  const { packModel } = await import('./glb.ts')
  await packModel('.cache/art/interview-source.glb', 'assets/runtime/interview/office.glb')
}
if (kit === 'hall') {
  const { packModel } = await import('./glb.ts')
  await packModel('.cache/art/hall-source.glb', 'assets/runtime/hall/hall.glb')
}
for (let i = kit === 'hall' ? 0 : 1; i <= count; i++) {
  if (kit === 'cast') {
    const { packModel } = await import('./glb.ts')
    await packModel('.cache/art/expert-' + i + '-source.glb', 'assets/runtime/cast/expert-' + i + '.glb')
    continue
  }
  const label = kit + '-' + i
  const result = await sharp('.cache/art/' + label + '.png')
    .webp({ quality: 89, effort: 6 })
    .toFile('assets/runtime/' + kit + '/' + label + '.webp')
  console.log(label, result.size)
}
