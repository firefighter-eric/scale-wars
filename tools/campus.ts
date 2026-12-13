import { packModel } from './glb.ts'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

if (process.argv.includes('--build')) {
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
      'assets/source/campus/build.py',
      '--',
      '--review',
    ],
    { stdio: 'inherit' },
  )
}
await packModel('.cache/art/campus-source.glb', 'assets/runtime/campus.glb')
for (const name of ['campus-night', 'campus-tall', 'campus-night-tall']) {
  await sharp('.cache/art/' + name + '.png')
    .webp({ quality: 88 })
    .toFile('assets/runtime/' + name + '.webp')
}
await sharp('.cache/art/review.png').webp({ quality: 89 }).toFile('assets/runtime/campus.webp')

await sharp(await readFile('.cache/art/shore.raw'), { raw: { width: 768, height: 768, channels: 1 } })
  .greyscale()
  .png()
  .toFile('assets/runtime/shore.png')
