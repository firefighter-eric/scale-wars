import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { Box3, OrthographicCamera, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { chips, chipIds, maxLevel, modes, blockSize, rental } from '../content/compute.ts'
import { start, step } from '../packages/simulation/game.ts'
import {
  rackUsage,
  cluster,
  facility,
  projectLab,
  proposal,
  type Order,
} from '../packages/simulation/compute.ts'
import { roomView, projectHall, hallLens, rackX } from '../packages/renderer/hall.ts'
import { assembleHall } from '../packages/renderer/hallModel.ts'
import { matureCampus } from '../tools/campus-fixture.ts'

function close(n: number, expected: number) {
  assert(Math.abs(n - expected) < 0.00001, n + ' vs ' + expected)
}

test('分组功率与有效算力之和等于本地机房，研究预留、降频、硬件和推理加成不重复计算', () => {
  for (const game of [start(), matureCampus()]) {
    const l = structuredClone(game.labs[game.player]!)
    l.facility.racks = [...chipIds]
    for (const [mode] of modes.entries())
      for (const allocation of [0, 55, 100]) {
        l.facility.mode = mode
        l.allocation = allocation
        const work = cluster(l)
        const stats = l.facility.racks.map((id) => rackUsage(id, work))
        close(
          stats.reduce((n, v) => n + v.train, 0),
          work.trainUsed,
        )
        close(
          stats.reduce((n, v) => n + v.serve, 0),
          work.serviceUsed,
        )
        close(
          stats.reduce((n, v) => n + v.draw, 0),
          work.draw,
        )
      }
  }
  const lab = start().labs[0]!
  const own = cluster(lab)
  lab.facility.cloud = 1
  const combined = cluster(lab)
  assert.deepEqual(combined.local, own.local)
  close(combined.training - own.training, rental.train)
  close(combined.service - own.service, rental.serve)
  close(rackUsage('v100', own).train, blockSize * 0.7)
})
test('第五组设备进入独立的在建机房，撤销后回退，预览和实际投运一致', () => {
  let g = start()
  for (let n = 0; n < 2; n++) g = step(step(g, { type: 'order', item: 'v100' }), { type: 'tick' })
  const before = g.labs[0]!
  const { order } = proposal(g, before, 'v100')
  const future = projectLab(before, order)
  const preview = roomView(before.facility, order, future.facility, 1, true)
  assert.equal(preview.pages, 2)
  assert.deepEqual(preview.racks, ['v100'])
  assert.equal(preview.construction, null)
  assert.equal(before.facility.racks.length, 4)
  const next = step(g, { type: 'order', item: 'v100' })
  const installing = roomView(next.labs[0]!.facility, order, future.facility, 1, false)
  assert.equal(installing.page, 1)
  assert.equal(installing.freight, true)
  assert.equal(installing.construction, 0)
  assert.deepEqual(installing.racks, [])
  const offPage = roomView(next.labs[0]!.facility, order, future.facility, 0, false)
  assert.equal(offPage.construction, null)
  const cancelled = step(next, { type: 'cancel-order' }).labs[0]!
  assert.equal(roomView(cancelled.facility, order, future.facility, 1, false).page, 0)
  const built = step(next, { type: 'tick' }).labs[0]!
  assert.deepEqual(built.facility, future.facility)
  assert.deepEqual(cluster(built), cluster(future))
  assert.equal(cluster(built).bottleneck, 'cooling')
})

test('实时投影与五张静态底板共用正交镜头和机柜定位', async () => {
  const l = hallLens
  const cam = new OrthographicCamera(-l.width / 2, l.width / 2, l.pixels / 2, -l.pixels / 2, 0.5, 60)
  cam.position.set(l.x * 16, l.height + l.y * 16, l.z * 16)
  cam.zoom = l.width / l.span
  cam.lookAt(0, l.height, 0)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  for (let n = 0; n <= 4; n++) {
    const meta = await sharp('assets/runtime/hall/hall-' + n + '.webp').metadata()
    assert.deepEqual([meta.width, meta.height, meta.hasAlpha], [l.width, l.pixels, true])
    if (n === 4) continue
    for (const y of [0.25, 2.92]) {
      const v = new Vector3(rackX(n), y, 0.82).project(cam)
      const point = projectHall(rackX(n), y, 0.82)
      close(point.x, ((1 + v.x) * l.width) / 2)
      close(point.y, ((1 - v.y) * l.pixels) / 2)
    }
  }
})

test('解码真实机房网格，验证每个机位的安装架、货箱净空、机柜灯色与旋转轴', async () => {
  const bytes = await readFile('assets/runtime/hall/hall.glb')
  assert(bytes.length < 550000)
  const file = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer, '')
  const model = assembleHall(file.scene)
  const pods = model.pods.map((p, i) => {
    close(p.position.x, rackX(i))
    return new Box3().setFromObject(p, true)
  })
  for (let i = 0; i < 4; i++) {
    const f = facility(i)
    const order: Order = { item: 'v100', replace: null, cost: 20, left: 1, total: 1 }
    f.order = order
    const after = facility(i + 1)
    model.update(roomView(f, order, after, 0, false))
    assert.equal(model.pods.filter((m) => m.visible).length, i)
    assert(model.scaffold.visible && model.freight.visible)
    const load = new Box3().setFromObject(model.freight, true)
    const frame = new Box3().setFromObject(model.scaffold, true)
    assert(frame.containsBox(load))
    for (const [j, pod] of pods.entries()) if (i !== j) assert(!frame.intersectsBox(pod))
    const changing = { ...f, racks: ['v100', 'v100', 'v100', 'v100'] as const }
    order.replace = i
    order.item = 'a100'
    model.update(roomView({ ...changing, racks: [...changing.racks] }, order, after, 0, false))
    assert.equal(model.pods.filter((m) => m.visible).length, 4)
    assert(model.scaffold.visible && !model.freight.visible)
    after.racks[i] = 'a100'
    after.power = after.cooling = maxLevel
    model.update(roomView(f, order, after, 0, true))
    assert.equal(model.lamps[i]!.color.getHexString(), chips.a100.tint.slice(1))
    assert(!model.scaffold.visible && !model.freight.visible)
    assert(model.relays.every((m) => m.visible) && model.valves.every((m) => m.visible))
  }
  const initial = model.fans.map((f) => f.position.clone())
  model.animate(0.1, 1, 1)
  for (const [i, fan] of model.fans.entries()) {
    assert(fan.rotation.y !== 0)
    assert(fan.position.equals(initial[i]!))
  }
  model.dispose()
})
