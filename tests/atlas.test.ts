import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { branches, branchOrder, fields, byId, techs, plans } from '../content/tech.ts'
import {
  availablePlans,
  openImpact,
  estimate,
  pathway,
  proceed,
  progressResearch,
  schedule,
} from '../packages/simulation/research.ts'
import { researchLoad } from '../packages/simulation/effects.ts'
import { start, step, talentCost, market, researchBudget } from '../packages/simulation/game.ts'
import { cluster, proposal } from '../packages/simulation/compute.ts'
import { restore } from '../packages/simulation/save.ts'

const tick = { type: 'tick' } as const
const route = { type: 'schedule', id: 'moe', policy: 1, reserve: 10 } as const
const target = byId.get('moe')!

test('十个分支无环、坐标互斥，每个项目在可达的前置之后，每种模型方案均可解锁', () => {
  const l = start().labs[0]!
  assert.deepEqual(
    [...branchOrder].sort(),
    branches.map((_, i) => i),
  )
  assert.deepEqual(
    fields.map((g) => g.length),
    [15, 15, 15, 12, 12, 12, 12, 12, 10, 10],
  )
  assert.equal(new Set(techs.map((t) => t.name)).size, techs.length)
  for (const group of fields) {
    assert.equal(group.filter((t) => !t.needs.length).length, 1)
    for (const t of group) {
      assert.ok(t.level >= 1 && t.level <= 6 && t.lane >= 0 && t.lane <= 2, t.id)
      const local = t.needs.map((id) => byId.get(id)!).filter((p) => p.branch === t.branch)
      if (t.level === 1) assert.equal(t.lane, 1)
      else assert.ok(local.length && local.every((p) => p.level === t.level - 1), t.id)
      for (const peer of group.filter((p) => p.level === t.level && p !== t))
        assert.ok(Math.abs(t.lane - peer.lane) >= 1, t.id)
      const path = pathway(l, t)
      const ready = new Set<string>()
      for (const step of path) {
        assert.ok(!ready.has(step.id) && step.needs.every((n) => ready.has(n)), t.id)
        ready.add(step.id)
      }
      assert.equal(path.at(-1), t)
    }
  }
  assert.equal(plans.length, 10)
  for (const p of plans.slice(1)) {
    const known = pathway(l, byId.get(p.need)!).map((t) => t.id)
    assert.ok(!availablePlans(l).includes(p))
    assert.ok(availablePlans({ ...l, known }).includes(p))
  }
})

test('路线只收取当前项目费用，去重跨分支前置，预估计入后续科研效率和论文招募', () => {
  for (const policy of [0, 1, 2, 3]) {
    const g = start(),
      l = g.labs[0]!
    const before = structuredClone(g)
    const plan = estimate(g, l, target, policy)
    assert.deepEqual(g, before)
    const ids = plan.stages.map(({ tech }) => tech.id)
    assert.deepEqual(ids, ['decoder', 'rope', 'gqa', 'rms', 'swiglu', 'distributed', 'parallel', 'moe'])
    assert.equal(plan.cost, 34)
    assert.ok(schedule(g, l, target, policy, 10))
    assert.equal(l.cash, 77)
    assert.equal(l.project?.id, 'decoder')
    const active = estimate(g, l, target)
    assert.equal(active.months, plan.months)
    assert.equal(active.cost, plan.cost - 3)
    let months = 0
    while (l.project && months++ < 100) {
      progressResearch(g, l)
      proceed(g, l)
    }
    assert.equal(months, plan.months)
    assert.deepEqual(l.known, ids)
    assert.equal(l.agenda, null)
    assert.equal(l.team, policy === 1 ? 40 : 24)
    assert.equal(l.cash, 80 - plan.cost + (policy <= 1 ? 16 : 0))
    assert.deepEqual(restore(JSON.stringify(g)), g)
  }
})

test('现金不足先等待，有收入后续研。同行开源免项目费，商业授权从第二项转账', () => {
  const g = start()
  g.labs[0]!.cash = 12
  const hold = step(g, route)
  assert.equal(hold.labs[0]!.project, null)
  assert.equal(hold.labs[0]!.cash, 12)
  assert.deepEqual(step(hold, { type: 'research', id: 'kv', policy: 2 }), hold)
  const funded = step(hold, { type: 'fund' })
  const resume = step(funded, tick)
  assert.equal(resume.labs[0]!.project?.id, 'decoder')
  assert.equal(resume.labs[0]!.project?.left, resume.labs[0]!.project?.total)
  const l = hold.labs[0]!,
    other = hold.labs[1]!
  other.known = ['decoder', 'rope']
  hold.disclosures.decoder = { owner: 1, policy: 2 }
  assert.equal(proceed(hold, l)?.id, 'decoder')
  assert.equal(l.cash, 12)
  assert.equal(l.project?.left, 1)
  progressResearch(hold, l)
  assert.equal(proceed(hold, l), undefined)
  hold.disclosures.rope = { owner: 1, policy: 3 }
  l.cash = 13
  assert.equal(proceed(hold, l)?.id, 'rope')
  assert.equal(other.cash, 83)
  assert.equal(l.cash, 10)
  assert.deepEqual(restore(JSON.stringify(hold)), hold)
})

test('换目标和停止自动立项均不丢在研进度，不重复收费，不能勾销旧项目', () => {
  const base = step(step(start(), route), tick)
  const project = base.labs[0]!.project!
  for (const invalid of [
    { id: 'decoder' },
    { id: 'absent' },
    { reserve: -3 },
    { policy: 1.5 },
    { policy: 4 },
  ]) {
    assert.deepEqual(step(base, { ...route, ...invalid }), base)
  }
  const change = step(base, { ...route, id: 'bf16', policy: 3, reserve: 20 })
  assert.equal(change.labs[0]!.cash, base.labs[0]!.cash)
  assert.deepEqual(change.labs[0]!.project, project)
  const plan = estimate(change, change.labs[0]!, byId.get('bf16')!)
  assert.deepEqual(
    plan.stages.map((s) => s.tech.id),
    ['distributed', 'bf16'],
  )
  assert.equal(plan.months, project.left + 7)
  const stop = step(change, { type: 'unschedule' })
  assert.equal(stop.labs[0]!.agenda, null)
  assert.deepEqual(stop.labs[0]!.project, project)
  const next = step(step(change, tick), tick)
  assert.equal(next.labs[0]!.project?.policy, 3)
  assert.equal(next.labs[0]!.project?.id, 'distributed')
  const ended = step(step(stop, tick), tick)
  assert.equal(ended.labs[0]!.project, null)
  assert.deepEqual(ended.labs[0]!.known, ['decoder'])
  assert.deepEqual(step(ended, { ...route, id: 'decoder' }), ended)
})

test('新科技实际改变采购、机房、占用、推理、招聘与企业收入', () => {
  const g = start(),
    l = g.labs[0]!
  const all = { ...l, known: techs.map((t) => t.id) }
  assert.ok(researchLoad(all) < researchLoad(l))
  assert.ok(researchLoad(all) > 0)
  assert.ok(talentCost(all) < talentCost(l))
  assert.ok(cluster(all).service > cluster(l).service)
  assert.ok(cluster(all).cost > 0 && cluster(all).cost < cluster(l).cost)
  assert.ok(cluster(all).request > 0 && cluster(all).request < cluster(l).request)
  assert.ok(proposal(g, all, 'v100').order.cost < proposal(g, l, 'v100').order.cost)
  const premiums = techs.filter((t) => t.effect === 'enterprise').map((t) => t.id)
  for (const price of [0, 1, 2]) {
    l.price = price
    l.known = []
    const before = market(g)[0]!.income
    l.known = premiums
    const after = market(g)[0]!.income
    assert.ok(price === 2 ? after > before : after === before)
  }
})

test('v4 存档原样保留已掌握技术与在研项目，新路线可续玩，拒绝越权与异常预算', () => {
  const g = step(start(), { type: 'research', id: 'kv', policy: 2 })
  const old = { ...g, version: 4, labs: g.labs.map(({ agenda, ...l }) => l) }
  assert.deepEqual(restore(JSON.stringify(old)), g)
  const planned = step(g, route)
  const resumed = restore(JSON.stringify(planned))
  assert.deepEqual(step(resumed, tick), step(planned, tick))
  for (const invalid of [{ target: 'bad' }, { policy: -1 }, { reserve: 3 }]) {
    resumed.labs[0]!.agenda = { ...planned.labs[0]!.agenda!, ...invalid }
    assert.throws(() => restore(JSON.stringify(resumed)))
  }
  resumed.labs[0]!.agenda = null
  resumed.labs[2]!.agenda = planned.labs[0]!.agenda
  assert.throws(() => restore(JSON.stringify(resumed)))
})

test('十个分支对应十个独立透明展品，缩略图可随客户端分发', async () => {
  const items = new Set()
  for (const i of branchOrder) {
    const raw = await readFile('assets/runtime/disciplines/disciplines-' + (i + 1) + '.webp')
    const image = await sharp(raw).metadata()
    assert.equal(image.width, 396)
    assert.equal(image.height, 396)
    assert.ok(image.hasAlpha && raw.length < 32000)
    items.add(raw.toString('base64'))
  }
  assert.equal(items.size, branches.length)
})

test('首项预算与实际月净额相符，预估计入新增工资，重复开源收益只对原作者递减', () => {
  const g = start(),
    l = g.labs[0]!
  const p = estimate(g, l, target, 1)
  const b = researchBudget(g, p.stages[0])
  const started = step(g, route)
  assert.equal(b.net, market(started)[0]!.net)
  assert.equal(b.cash, started.labs[0]!.cash)
  assert.equal(p.newStaff, 16)
  assert.ok(Math.abs(p.payroll - 1.12) < 1e-7)
  l.cash = 4
  l.allocation = 100
  assert.equal(researchBudget(g, p.stages[0]).runway, 0)
  const impact = openImpact(g, l)
  const first = step(g, { ...route, policy: 2, reserve: 0 })
  const author = first.labs[0]!
  while (author.project) progressResearch(first, author)
  assert.equal(author.appeal, 1 + impact)
  assert.ok(openImpact(first, author) < impact)
  assert.equal(openImpact(first, first.labs[1]!), impact)
})
