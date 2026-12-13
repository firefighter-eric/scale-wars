import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { fit, initialRig, pan, zoomAt } from '../packages/renderer/rig.ts'
import { route, length, rotary } from '../packages/renderer/traffic.ts'

test('园区包可离线解码，保留地标、旋转中心、发光面和四个机柜组', async () => {
  await MeshoptDecoder.ready
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
  const path = 'assets/runtime/campus.glb'
  const doc = await io.read(path)
  const root = doc.getRoot()
  assert((await stat(path)).size < 2400000)
  assert.equal(root.listTextures().length, 0)
  const nodes = new Map(root.listNodes().map((node) => [node.getName(), node]))
  for (const id of [
    'Institute',
    'Observatory',
    'Commons',
    'Compute',
    'Coast',
    'Shore',
    'Bridge',
    'Orbit',
    'Bank0',
    'Bank1',
    'Bank2',
    'Bank3',
    'Chiller4',
    'Rotor2',
    'Ferry2',
    'Staff3',
    'Shuttle2',
  ]) {
    assert(nodes.get(id)?.listChildren().length, id)
  }
  assert(nodes.has('Institute_Light_Surface'))
  assert(nodes.has('Institute_Window_Surface'))
  assert(nodes.get('Rotor2')!.getTranslation()[1] > 5)
  assert(nodes.get('Bank3')!.getTranslation()[0] > nodes.get('Bank2')!.getTranslation()[0])
  assert(
    root
      .listMeshes()
      .every((mesh) => mesh.listPrimitives().every((primitive) => primitive.getAttribute('COLOR_0'))),
  )
})

test('正交镜头宽窄屏自适应、平移和缩放有界', () => {
  const rig = initialRig()
  const base = fit(1280, 720)
  assert(fit(390, 844) < base)
  zoomAt(rig, 1.5, 170, 0, base)
  assert(rig.x > 0 && rig.z < 0)
  zoomAt(rig, 200)
  assert.equal(rig.zoom, 2.72)
  pan(rig, 1e7, -1e7, base)
  assert(Math.abs(rig.x) <= 19 && Math.abs(rig.z) <= 13)
  zoomAt(rig, 0.001)
  assert.equal(rig.zoom, 0.8)
})

test('通勤车沿环岛连续行驶且不穿越中心花坛', () => {
  for (let d = 0; d < length; d += 0.05) {
    const { x, z } = route(d)
    if (x >= rotary.x - 1) assert(Math.hypot(x - rotary.x, z - rotary.z) > 1.86)
    const next = route(d + 0.05)
    if (x > -55.9) assert(Math.hypot(x - next.x, z - next.z) < 0.069)
  }
})
