import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Mesh, Object3D } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { site, landmarks, growthReport } from '../packages/renderer/development.ts'
import { applySite, animate, dispose, prepare } from '../packages/renderer/model.ts'
import { viewpoint } from '../packages/renderer/viewpoints.ts'
import { start, step } from '../packages/simulation/game.ts'
import { matureCampus } from '../tools/campus-fixture.ts'

function bounds(node: Object3D) {
  return new Box3().setFromObject(node, true)
}
async function load() {
  const bytes = await readFile('assets/runtime/campus.glb')
  const file = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer, '')
  return prepare(file.scene)
}

test('存档可复现四楼扩建、开工吊装与巡览，读回新局后不残留扩建', async () => {
  const early = start().labs[0]!
  const campaign = matureCampus()
  const late = campaign.labs[campaign.player]!
  const a = site(early),
    b = site(late)
  assert.deepEqual(
    growthReport(early).map((v) => v.level),
    [0, 0, 0, 0],
  )
  assert.deepEqual(
    growthReport(late).map((v) => v.level),
    [2, 2, 2, 2],
  )
  assert(b.research && b.order && b.receiver && !a.order && !a.receiver)
  const model = await load()
  applySite(model, a, false, 0)
  const decks = Object.values(model.decks).flat()
  assert.equal(decks.filter((d) => d.visible).length, 0)
  const low = landmarks(a),
    high = landmarks(b)
  for (const [i, base] of low.entries()) {
    const raised = high[i]!
    const gain = raised.point[1] - base.point[1]
    assert(gain > 2.9)
    assert(Math.abs(gain - (raised.size[1] - base.size[1])) < 1e-5)
    assert(Math.abs(gain / 2 - (raised.position[1] - base.position[1])) < 1e-5)
  }
  const base = bounds(model.crown)
  applySite(model, b, true, 1)
  const now = bounds(model.crown)
  assert(now.max.y - base.max.y > 3.4)
  assert.equal(decks.filter((d) => d.visible).length, 8)
  assert(model.dish.visible && model.cargo.visible)
  assert.equal(model.racks.filter((r) => r.node.visible).length, 4)
  assert.equal('#' + model.crest.color.getHexString(), b.identity)
  assert.equal('#' + model.indicators[3]!.color.getHexString(), b.lamps[3])
  for (const pair of Object.values(model.decks)) {
    assert.equal((pair[0]!.children[0]! as Mesh).geometry, (pair[1]!.children[0]! as Mesh).geometry)
    assert(Math.abs(bounds(pair[0]!).max.y - bounds(pair[1]!).min.y) < 0.04)
  }
  for (let i = 0; i < 5; i++) {
    const lens = viewpoint(i, b, -Math.PI * 9.2)
    assert(Math.abs(lens.azimuth + Math.PI * 9.2) <= Math.PI)
    assert(lens.zoom >= 1 && lens.zoom <= 2.72)
  }
  applySite(model, a, false, 2)
  assert(!model.dish.visible && !model.cargo.visible)
  assert.equal(model.racks.filter((r) => r.node.visible).length, 2)
  assert.equal(decks.filter((d) => d.visible).length, 0)
  assert.deepEqual(bounds(model.crown), base)
  dispose(model)
})

test('吊钩、吊索与箱体连动，所有扩建阶段都留出机柜上方的净空', async () => {
  const model = await load()
  const active = site(step(start(), { type: 'order', item: 'v100' }).labs[0]!)
  for (const deck of [0, 1, 2]) {
    const growth = { ...active, deck }
    applySite(model, growth, false, 0)
    const top = bounds(model.racks[0]!.node).max.y
    for (let t = 0; t < 22; t += 0.12) {
      animate(model, t, growth)
      const cable = bounds(model.cables)
      const cargo = bounds(model.cargo)
      assert(cargo.min.y - top > 0.3)
      assert(Math.abs(cargo.max.y - cable.min.y) < 0.02)
      assert(Math.abs(cable.max.y - 11.569) < 0.01)
    }
  }
  dispose(model)
})
