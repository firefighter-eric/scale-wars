// Convert the authored Blender scene to a compact offline GLB. Keep one transform per moving part.
import { NodeIO, type Node } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { readFile, stat } from 'node:fs/promises'
import assert from 'node:assert/strict'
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
const { validateBytes } = createRequire(import.meta.url)('gltf-validator')
const input = '.cache/art/campus-source.glb'
const output = 'assets/runtime/campus.glb'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
})
async function verify(bytes: Uint8Array) {
  const { issues, info } = await validateBytes(bytes)
  if (issues.numErrors) console.error(issues.messages.slice(0, 4))
  assert.equal(issues.numErrors, 0)
  console.log(
    info.totalTriangleCount,
    'triangles',
    info.drawCallCount,
    'draws',
    issues.numWarnings,
    'warnings',
  )
  assert(info.drawCallCount <= 80 && info.totalTriangleCount < 200000)
}
await verify(await readFile(input))
const doc = await io.read(input)
const root = doc.getRoot()
const scene = root.listScenes()[0]!
const groups = new Map<string, Node>()
for (const child of [...scene.listChildren()]) {
  const key = child.getName().replace(/_(Light|Window)$/, '')
  if (!groups.has(key)) {
    const parent = doc.createNode(key).setTranslation(child.getTranslation())
    scene.addChild(parent)
    groups.set(key, parent)
  }
  const parent = groups.get(key)!
  assert.deepEqual(child.getTranslation(), parent.getTranslation())
  child.setName(child.getName() + '_Surface').setTranslation([0, 0, 0])
  parent.addChild(child)
}
for (const mat of root.listMaterials()) {
  if (mat.getName() === 'Light') {
    mat.setEmissiveFactor([0, 0, 0])
    mat.setExtension('KHR_materials_emissive_strength', null)
  }
}
await doc.transform(
  dedup(),
  weld(),
  prune({ keepLeaves: true }),
  meshopt({
    encoder: MeshoptEncoder,
    level: 'high',
    quantizePosition: 16,
    quantizeColor: 8,
    quantizeNormal: 10,
  }),
)
await io.write(output, doc)
const shipped = await io.read(output)
const actual = shipped.getRoot()
for (const [name, part] of groups) {
  const item = actual.listNodes().find((n) => n.getName() === name)
  assert(item, name)
  assert.deepEqual(item.getTranslation(), part.getTranslation())
}
for (const extension of actual.listExtensionsUsed()) {
  if (extension.extensionName === 'EXT_meshopt_compression') extension.dispose()
}
await verify(await io.writeBinary(shipped))
console.log('GLB', (await stat(output)).size, 'bytes')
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
