// Convert the authored Blender scene to a compact offline GLB. Keep one transform per moving part.
import { NodeIO, type Node } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { createRequire } from 'node:module'
import { readFile, stat } from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function packModel(input: string, output: string) {
  const { validateBytes } = createRequire(import.meta.url)('gltf-validator')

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
    const key = child.getName().replace(/_(Light|Window|Ceramic|Glaze)$/, '')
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
}
