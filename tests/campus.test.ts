import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Mesh, Object3D } from 'three'
import { site, landmarks, growthReport } from '../packages/renderer/development.ts'
import { applySite, animate, dispose, prepare } from '../packages/renderer/model.ts'
import { shots, sourceCampus } from '../tools/studio.ts'
import { panorama, tourDuration } from '../packages/renderer/panorama.ts'
import { viewpoint } from '../packages/renderer/viewpoints.ts'
import { start, step } from '../packages/simulation/game.ts'
import { matureCampus } from '../tools/campus-fixture.ts'

function bounds(node: Object3D) {
  return new Box3().setFromObject(node, true)
}
async function load() {
  return prepare(await sourceCampus())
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

test('自动巡览从当前镜头平滑接管，循环五处，跨屋顶时维持高度与角度边界', () => {
  const late = matureCampus()
  for (const lab of [start().labs[0]!, late.labs[late.player]!]) {
    const built = site(lab)
    for (let first = 0; first < 5; first++) {
      const rig = viewpoint(first, built, -Math.PI * 9.2)
      const original = { ...rig }
      const visited: number[] = []
      const run = panorama(rig, built, first, (i) => visited.push(i))
      run(0)
      assert.deepEqual(rig, original)
      for (let frame = 0; frame < 45 * 30; frame++) {
        const prev = { ...rig }
        run(1 / 30)
        assert(rig.zoom >= 0.8 && rig.zoom <= 2.72)
        assert(rig.pitch >= 0.372 && rig.pitch <= 1.06)
        assert(Math.abs(rig.azimuth - prev.azimuth) < 0.06)
        assert(Math.abs(rig.zoom - prev.zoom) < 0.06)
        assert(Math.hypot(rig.x - prev.x, rig.y - prev.y, rig.z - prev.z) < 0.8)
        assert(Math.abs(rig.x) <= 19 && Math.abs(rig.z) <= 13)
      }
      assert.deepEqual(
        visited,
        Array.from({ length: 5 }, (_, i) => (i + first + 1) % 5),
      )
    }
  }
})
test('高低画质在相同巡览时刻使用相同的取景', () => {
  const built = site(start().labs[0]!)
  const pose = (fps: number) => {
    const rig = viewpoint(0, built, Math.PI / 3)
    const run = panorama(rig, built, 0, () => {})
    for (let frame = 0; frame < fps * 27; frame++) run(1 / fps)
    return Object.values(rig)
  }
  const high = pose(60)
  for (const fps of [15, 24, 30]) pose(fps).forEach((v, i) => assert(Math.abs(v - high[i]!) < 1e-8))
})
test('可编辑园区烘焙开局与扩建存档的设备、运动和完整五站轨迹，镜头回到首帧', async () => {
  const source = await sourceCampus()
  const early = shots(source, start(), false)
  const late = shots(source, matureCampus(), true)
  for (const [detail, loaded] of [
    [early, false],
    [late, true],
  ] as const) {
    const { camera, stops, stride, frameRate, parts, lights } = detail
    assert.equal((camera.length - 1) * stride, Math.round(frameRate * tourDuration))
    assert.deepEqual(
      stops.map(([, name]) => name),
      ['海湾园区', '模型研发', '科研中心', '计算集群', '人才中心', '海湾园区'],
    )
    assert(camera.every((frame) => frame.every(Number.isFinite) && frame[5]! > 0))
    assert(camera[0]!.every((v, i) => Math.abs(v - camera.at(-1)![i]!) < 1e-7))
    const assets = new Map(parts.map((p) => [p.name, p]))
    assert.equal(assets.has('Delivery'), loaded)
    assert.equal(assets.has('GalleryUpper'), loaded)
    assert.equal(assets.has('Bank2'), loaded)
    assert.equal(assets.get('Shuttle0')!.keys.length, camera.length)
    assert.equal(assets.get('Bridge')!.keys.length, 1)
    assert.equal(Object.keys(lights).length, loaded ? 5 : 3)
    assert.equal(assets.size, parts.length)
    for (const part of parts) {
      assert(part.meshes.length > 0 && part.meshes.every((name) => !name.endsWith('_Surface')))
      assert(part.keys.every((key) => key.length === 10 && key.every(Number.isFinite)))
    }
  }
})
