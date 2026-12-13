import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3, Mesh, OrthographicCamera } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { assemblePrototype, prototypeView } from '../packages/renderer/prototypeModel.ts'
import { branches, byId, techs } from '../content/tech.ts'
import { labs } from '../content/labs.ts'
import { recruitment } from '../content/talent.ts'
import { start, step, rate, market, limit, type Game } from '../packages/simulation/game.ts'
import { estimate, proceed, progressResearch, schedule } from '../packages/simulation/research.ts'
import { cluster, runFacility, finishLease } from '../packages/simulation/compute.ts'
import { sign, peopleMonth } from '../packages/simulation/talent.ts'
import { currentSetup, prepare } from '../packages/simulation/preparation.ts'
import { previewSetup, fasterSetup } from '../packages/simulation/workbench.ts'
import { restore } from '../packages/simulation/save.ts'

const moe = byId.get('moe')!
const decoder = byId.get('decoder')!
const tick = { type: 'tick' } as const

test('对照十个阵营的全部 125 个目标，首项开支、有效算力、净额和训练进度与实际立项一致', () => {
  for (const [player] of labs.entries()) {
    const g = start(player)
    const original = structuredClone(g)
    const setup = { groups: 1, mode: 2, cloud: false, recall: [] }
    const prepared = step(g, { type: 'prepare', setup })
    for (const target of techs) {
      const result = previewSetup(g, target, 1, setup)!
      assert.equal(result.cost, player === 6 ? 6 : 12)
      assert.equal(result.lab.cash, prepared.labs[player]!.cash)
      const scheduled = step(prepared, { type: 'schedule', id: target.id, policy: 1, reserve: 0 })
      const lab = scheduled.labs[player]!
      assert.equal(lab.project?.id, result.entry!.tech.id)
      assert.equal(lab.project?.total, result.entry!.months)
      assert.equal(lab.cash, result.cash)
      assert.equal(cluster(lab).training, result.training)
      assert.equal(rate(lab), result.rate)
      assert.equal(market(scheduled)[player]!.net, result.net)
    }
    assert.deepEqual(g, original)
  }
})

test('最低前期支出试算遵循预算和工期，配置独立确认，刷新保留配置与原在研进度', () => {
  let g = start()
  const setup = currentSetup(g.labs[0]!)
  const before = previewSetup(g, moe, 0, setup)!
  assert.equal(before.elapsed, 34)
  const faster = fasterSetup(g, moe, 0, 20, [])!
  assert.equal(faster.result.elapsed, 33)
  assert.equal(faster.result.cost, 12)
  assert(faster.result.net! < 0)
  assert.equal(faster.result.cash, 65)
  assert.deepEqual(faster.setup, { ...setup, groups: 1 })
  assert.equal(fasterSetup(g, decoder, 0, 20, []), null)
  assert.equal(fasterSetup(g, byId.get('cluster')!, 0, 10, [])!.result.cost, 0)
  g = step(g, { type: 'prepare', setup: faster.setup })
  assert.equal(g.labs[0]!.cash, 68)
  assert.equal(g.labs[0]!.project, null)
  assert.deepEqual(restore(JSON.stringify(g)), g)
  g = step(g, { type: 'schedule', id: moe.id, policy: 0, reserve: 20 })
  const team = step(g, { type: 'prepare', setup: { ...setup, groups: 1, mode: 2 } })
  assert.deepEqual(team.labs[0]!.project, g.labs[0]!.project)
  assert.deepEqual(team.labs[0]!.agenda, g.labs[0]!.agenda)
  assert.equal(fasterSetup(team, decoder, 0, 0, []), null)
  assert.deepEqual(restore(JSON.stringify(team)), team)
  g.month = limit - 1
  assert.equal(fasterSetup(g, moe, 0, 0, []), null)
  assert.equal(previewSetup(g, moe, 0, setup)!.within, false)
})

test('整单验证租期、扩招、价格和换岗。获取同一资源的单项操作与组合操作相同', () => {
  const g = start(6)
  const l = g.labs[6]!
  const base = currentSetup(l)
  const valid = { groups: 2, mode: 0, cloud: true, recall: ['lan'] }
  const run = (setup: typeof base) => step(g, { type: 'prepare', setup })
  assert.equal(run(base), g)
  assert.equal(run({ ...base, cloud: true }), g)
  l.known.push('cloud')
  l.leads = [{ ...sign('lan'), mentor: true, months: 4, coached: 4, left: 14 }]
  assert.equal(fasterSetup(g, moe, 0, 10, [])?.setup.recall.length ?? 0, 0)
  const automatic = run(valid)
  assert.equal(automatic.labs[6]!.leads[0]!.coached, 4)
  assert(!automatic.labs[6]!.leads[0]!.mentor)
  let manually = step(step(g, { type: 'team' }), { type: 'team' })
  manually = step(step(manually, { type: 'rent' }), { type: 'power-mode', value: 0 })
  manually = step(manually, { type: 'assignment', id: 'lan' })
  assert.deepEqual(automatic.labs, manually.labs)
  assert.equal(step(automatic, { type: 'prepare', setup: valid }), automatic)
  for (const problem of [
    { groups: 1.2 },
    { groups: recruitment.labGroups + 1 },
    { groups: -1 },
    { mode: -1 },
    { mode: 3 },
    { recall: ['kai'] },
    { recall: ['lan', 'lan'] },
  ]) {
    assert.equal(run({ ...valid, ...problem }), g)
    assert.equal(prepare(l, { ...valid, ...problem }), null)
  }
  l.cash = 17
  assert.equal(run(valid), g)
  assert.equal(previewSetup(g, moe, 0, valid)!.net, null)
  assert.equal(l.facility.mode, 1)
  assert.equal(l.team, 24)
  assert(l.leads[0]!.mentor)
})

test('面谈签下林澜并开始带教，实验台恢复专项后掌握科技更快且带教进度保留', () => {
  let g = step(start(), { type: 'bid', id: 'lan', premium: 4 })
  for (let n = 0; n < 3; n++) g = step(g, tick)
  g = step(g, { type: 'assignment', id: 'lan' })
  const setup = currentSetup(g.labs[0]!)
  const base = previewSetup(g, moe, 0, setup)!
  const work = { ...setup, recall: ['lan'] }
  const specialist = previewSetup(g, moe, 0, work)!
  assert(base.elapsed > specialist.elapsed)
  assert(base.path.graduates > specialist.path.graduates)
  const cash = g.labs[0]!.cash
  const next = step(g, { type: 'prepare', setup: work })
  assert.equal(next.labs[0]!.cash, cash)
  assert(!next.labs[0]!.leads[0]!.mentor)
  assert.deepEqual(restore(JSON.stringify(next)), next)
})

function settle(g: Game) {
  const me = g.labs[g.player]!
  const times: number[] = []
  while (me.project && g.month < limit) {
    g.month++
    if (progressResearch(g, me) !== undefined) times.push(g.month)
    runFacility(me)
    finishLease(me.facility)
    peopleMonth(g, () => {})
    proceed(g, me)
  }
  return times
}
test('路线依次处理到货、短租与区域租约到期、带教、人员成长和合约终止', () => {
  for (const policy of [0, 1, 2, 3]) {
    for (const coach of [true, false]) {
      const g = start()
      const me = g.labs[0]!
      me.cash = 560
      me.facility.cloud = 3
      me.facility.lease = {
        region: 'reykjavik',
        left: 6,
        signed: 0,
        opponent: null,
        offer: 9,
        counter: null,
      }
      me.facility.order = { item: 'a100', cost: 29, replace: null, total: 2, left: 2 }
      me.leads = [{ ...sign('lan'), mentor: coach, months: 5, left: 13, coached: coach ? 5 : 0 }]
      const before = structuredClone(g)
      const plan = estimate(g, me, moe, policy)
      assert.deepEqual(g, before)
      assert(schedule(g, me, moe, policy, 0))
      const actual = settle(g)
      assert.deepEqual(
        actual,
        plan.stages.map((s) => s.start + s.months),
      )
      assert.equal(plan.months, actual.at(-1))
      assert.equal(me.team, 24 + plan.graduates + plan.newStaff)
      assert.equal(me.facility.cloud, 0)
      assert.equal(me.facility.lease, null)
    }
  }
})

test('十组真实科研网格解码后可拆解和复位，旋转时底座与活动部件均在镜头范围内', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const names = new Set<string>()
  for (const [branch] of branches.entries()) {
    const data = await readFile('assets/runtime/prototypes/prototype-' + (branch + 1) + '.glb')
    assert(data.length < 145000)
    const source = (await loader.parseAsync(Uint8Array.from(data).buffer, '')).scene
    const display = assemblePrototype(source, branch)
    const model = display.model
    const node = model.getObjectByName('Exhibit' + branch)
    assert(node)
    names.add(node.name)
    const pivot = model.children.map((child) => child.position.toArray())
    const camera = new OrthographicCamera(-200, 200, 200, -200, 0.5, 32)
    const point = new Vector3()
    const maximum = [0, 0]
    for (const split of [0, 1]) {
      const lens = prototypeView(branch, split, 400, 400)
      camera.position.set(0, 7.15 + lens.height, 14)
      camera.lookAt(0, lens.height, 0)
      camera.zoom = lens.zoom
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      for (let i = 0; i < 8; i++) {
        display.pose(i * 0.73, split, (i * Math.PI) / 4)
        model.updateMatrixWorld(true)
        model.traverse((mesh) => {
          if (!(mesh instanceof Mesh)) return
          const vertices = mesh.geometry.getAttribute('position')
          for (let j = 0; j < vertices.count; j++) {
            point.fromBufferAttribute(vertices, j).applyMatrix4(mesh.matrixWorld).project(camera)
            maximum[0] = Math.max(maximum[0]!, Math.abs(point.x))
            maximum[1] = Math.max(maximum[1]!, Math.abs(point.y))
          }
        })
      }
    }
    assert(Math.max(...maximum) < 0.987, branch + ' ' + maximum)
    assert.notDeepEqual(
      model.children.map((child) => child.position.toArray()),
      pivot,
    )
    display.pose(0, 0, 0)
    assert.deepEqual(
      model.children.map((child) => child.position.toArray()),
      pivot,
    )
    assert.deepEqual(
      source.children.map((child) => child.position.toArray()),
      pivot,
    )
    display.dispose()
  }
  assert.equal(names.size, 10)
})
