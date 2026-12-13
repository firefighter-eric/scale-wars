import { test } from 'node:test'
import assert from 'node:assert/strict'
import { labs } from '../content/labs.ts'
import { gain, limit, start, step } from '../packages/simulation/game.ts'
import { launchReport, projectionWindow, rehearse } from '../packages/simulation/launch.ts'
import { releaseProjection } from '../packages/simulation/competition.ts'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { Box3, Mesh, OrthographicCamera, Vector3 } from 'three'
import { experts } from '../content/talent.ts'
import { assembleStage, keynoteView } from '../packages/renderer/keynoteModel.ts'
import { launchDilemma } from '../tools/launch-fixture.ts'

test('首发预告与玩家实选同源，列出真实的同行外溢与发售提前量', () => {
  for (const player of labs.keys())
    for (const seed of [1, 25, 42, 17215]) {
      let g = start(player, seed)
      assert.equal(launchReport(g), null)
      for (let i = 0; i < 20 && g.labs[player]!.progress < 100; i++) {
        g = step(g, { type: 'tick' })
        if (g.event !== null) {
          assert.equal(launchReport(g), null)
          g = step(g, { type: 'choose', value: 0 })
        }
      }
      const before = structuredClone(g)
      const report = launchReport(g)!
      assert.deepEqual(g, before)
      assert.equal(report.rows.length, 9)
      const closed = step(g, { type: 'release', open: false })
      const shared = step(g, { type: 'release', open: true })
      assert.equal(report.score, closed.labs[player]!.score)
      for (const row of report.rows) {
        assert.notEqual(row.id, g.player)
        assert.equal(row.from, closed.labs[row.id]!.progress)
        assert.equal(row.to, shared.labs[row.id]!.progress)
        assert.deepEqual(row.open, releaseProjection(shared, shared.labs[row.id]!))
        assert.deepEqual(row.paid, releaseProjection(closed, closed.labs[row.id]!))
      }
      if (player === 0 && seed === 42) {
        assert.equal(report.rank, 1)
        assert.equal(report.boosted, 6)
        assert.equal(report.accelerated, 6)
        assert.equal(report.rows.find((r) => r.id === 6)?.saved, 3)
      }
    }
})

test('同分、退场和已满进度不会受益，开源后的对手最快下个月达标', () => {
  const g = start()
  const [me, a, b, c, d, e] = g.labs
  me!.score = 85
  me!.progress = 100
  a!.score = 95
  a!.progress = 85
  b!.score = me!.score + gain(me!)
  c!.cash = -1
  d!.progress = 100
  e!.progress = 94
  assert.ok(a!.score + gain(a!) >= 100)
  const result = launchReport(g)!
  assert.equal(result.urgent?.id, a!.id)
  assert.equal(result.rows[0]?.open?.months, 1)
  assert.equal(result.rows[0]?.change, 15)
  for (const l of [b, c, d]) assert.equal(result.rows.find((r) => r.id === l!.id)?.change, 0)
  assert.equal(result.rows.find((r) => r.id === e!.id)?.change, 6)
  const won = step(step(g, { type: 'release', open: true }), { type: 'tick' })
  assert.equal(won.end?.winner, a!.id)
})

test('期限外变成期内时标记提前，玩家已夺冠时无后续预估', () => {
  const g = start()
  const [me, peer] = g.labs
  g.month = limit - 1
  me!.progress = 100
  peer!.progress = 84
  const report = launchReport(g)!
  const row = report.rows.find((r) => r.id === peer!.id)!
  assert.equal(row.paid, null)
  assert.equal(row.open?.due, limit)
  assert.equal(row.saved, null)
  assert.ok(row.earlier)
  me!.score = 99
  const final = launchReport(g)!
  assert.equal(final.won, true)
  assert.equal(final.accelerated, 0)
  assert.ok(final.rows.every((r) => r.paid === null && r.open === null))
  assert.equal(launchReport(step(g, { type: 'release', open: false })), null)
})

test('发布会的舞台和灯架不被全景裁切，18 位主讲的头部在近景内，复用角色不改原网格', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const scene = async (path: string) => {
    const data = await readFile('assets/runtime/' + path + '.glb')
    assert.ok(data.length < 320000)
    return (await loader.parseAsync(Uint8Array.from(data).buffer, '')).scene
  }
  const room = await scene('keynote/stage')
  const show = assembleStage(room, '#34fea4')
  const cam = new OrthographicCamera(-215, 215, 135, -135, 0.5, 35)
  assert.equal(room.getObjectByName('ScreenPrint'), undefined)
  for (const turn of [-1, 0, 1]) {
    show.pose(1.42, turn)
    keynoteView(cam, 430, 270, 0, turn)
    cam.updateMatrixWorld()
    show.model.updateMatrixWorld()
    const vertex = new Vector3()
    let right = 0,
      top = 0
    show.model.traverseVisible((node) => {
      if (!(node instanceof Mesh)) return
      const positions = node.geometry.getAttribute('position')
      for (let n = 0; n < positions.count; n++) {
        vertex.fromBufferAttribute(positions, n).applyMatrix4(node.matrixWorld).project(cam)
        right = Math.max(right, Math.abs(vertex.x))
        top = Math.max(top, Math.abs(vertex.y))
      }
    })
    assert.ok(top < 0.99 && right < 0.99, JSON.stringify({ turn, right, top }))
  }
  show.dispose()
  for (const { art } of experts) {
    const person = await scene('cast/expert-' + art)
    const item = assembleStage(room, '#8cbaff', { person, art })
    assert.equal(item.model.getObjectByName('Host')?.visible, false)
    assert.equal(room.getObjectByName('Host')?.visible, true)
    const eyes = 'Eyes' + (art - 1)
    item.pose(2.24 - art * 0.057, 0.4)
    assert.equal(person.getObjectByName(eyes)!.scale.y, 1)
    assert(item.model.getObjectByName(eyes)!.scale.y < 0.08)
    for (const turn of [-1, 1]) {
      keynoteView(cam, 430, 270, 1, turn)
      cam.updateMatrixWorld()
      item.model.updateMatrixWorld()
      const bounds = new Box3().setFromObject(item.model.getObjectByName('Head' + (art - 1))!, true)
      for (const v of [bounds.min, bounds.max]) {
        const q = v.clone().project(cam)
        assert.ok(Math.abs(q.y) < 0.94 && Math.abs(q.x) < 0.95, JSON.stringify({ art, x: q.x, y: q.y }))
      }
    }
    item.dispose()
  }
})

test('发布会推演还原同行连锁开源，调整训练占比可逆转结局，不写入真实战役', () => {
  const g = launchDilemma()
  const before = structuredClone(g)
  const urgent = launchReport(g)!.urgent!
  assert.equal(urgent.id, 6)
  assert.equal(urgent.saved, 5)
  assert.equal(urgent.open!.months, 20)
  const { paid, shared, span } = rehearse(g)!
  assert.equal(span, 14)
  assert.equal(paid.last.month, 77)
  assert.equal(paid.last.end?.winner, g.player)
  assert.equal(paid.last.score, 111)
  assert.equal(shared.last.month, 69)
  assert.equal(shared.last.end?.winner, 6)
  assert.equal(shared.last.score, 97)
  assert.deepEqual(
    shared.frames.map((f) => f.releases.filter((n) => n.text.includes('开源')).map((n) => n.id)),
    [[8], [3], [], [], [4], [5, 7], []],
  )
  assert.equal(paid.frames[0]!.cash, shared.frames[0]!.cash + 8)
  assert.deepEqual(
    shared.frames[6]!.releases.map((n) => n.id),
    [2, 6],
  )
  assert.equal(rehearse(g, 50)!.paid.last.end?.winner, 6)
  assert.equal(rehearse(g, 80)!.paid.last.month, 76)
  assert.deepEqual(g, before)
})
test('推演只在可发布时进行，服从月数上限、终局和胜利当月，不接受无效训练比例', () => {
  let g = start()
  assert.equal(rehearse(g), null)
  g.labs[g.player]!.progress = 100
  for (const value of [-1, 100.5, 101, NaN]) assert.equal(rehearse(g, value), null)
  for (const value of [0, 100]) {
    const trial = rehearse(g, value)!
    assert.equal(trial.span, projectionWindow)
    assert.equal(trial.paid.frames.length, projectionWindow + 1)
    assert.equal(trial.shared.last.month, projectionWindow)
    assert.ok(trial.paid.frames.every((f, i) => f.month === i))
  }
  g.event = 0
  assert.equal(rehearse(g), null)
  g.event = null
  g.month = limit - 1
  assert.equal(rehearse(g)!.span, 1)
  g.labs[g.player]!.score = 98
  const trial = rehearse(g)!
  assert.equal(trial.span, 0)
  assert.equal(trial.shared.last.end?.winner, g.player)
  assert.equal(trial.paid.last.month, limit - 1)
  g = step(g, { type: 'release', open: false })
  assert.equal(rehearse(g), null)
})
