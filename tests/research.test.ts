import { test } from 'node:test'
import assert from 'node:assert/strict'
import { techs, byId } from '../content/tech.ts'
import { start, step, rate, gain } from '../packages/simulation/game.ts'
import { begin, quote, bonus, progressResearch, recommend } from '../packages/simulation/research.ts'
import { restore } from '../packages/simulation/save.ts'

test('125 个节点可达，跨分支依赖生效，每个节点改变对应参数', () => {
  const g = start()
  const l = g.labs[0]!
  assert.equal(byId.size, 125)
  assert.equal(techs.length, 125)
  assert.deepEqual(quote(g, l, byId.get('moe')!).missing, ['gqa', 'swiglu', 'parallel'])
  for (let n = 0; n < 125; n++) {
    const t = recommend(l, 0)!
    const initial = bonus(l, t.effect)
    l.cash = 100
    begin(g, l, t, 0)
    assert.ok(l.project)
    while (l.project) progressResearch(g, l)
    assert.equal(bonus(l, t.effect), initial + t.value)
  }
  assert.equal(recommend(l, 0), undefined)
  assert.deepEqual(restore(JSON.stringify(g)), g)
})
test('2017 同起点，前置、并发、成本与训练占用，完工后恢复', () => {
  const g = start()
  const study = { type: 'research', id: 'decoder', policy: 0 } as const
  assert.equal(g.month, 0)
  assert.ok(g.labs.every((l) => !l.known.length))
  for (const id of ['moe', 'unknown', 'constructor']) assert.deepEqual(step(g, { ...study, id }), g)
  let next = step(g, study)
  assert.equal(next.labs[0]!.cash, 77)
  assert.equal(rate(next.labs[0]!), rate(g.labs[0]!) * 0.8)
  assert.deepEqual(step(next, { ...study, id: 'kv' }), next)
  next = step(next, { type: 'tick' })
  assert.deepEqual(restore(JSON.stringify(next)), next)
  for (let n = 0; n < 2; n++) next = step(next, { type: 'tick' })
  assert.equal(next.labs[0]!.project, null)
  assert.equal(rate(next.labs[0]!), rate(g.labs[0]!))
  assert.equal(gain(next.labs[0]!), gain(g.labs[0]!) + 1)
  assert.deepEqual(step(next, study), next)
  g.labs[0]!.cash = 2
  assert.deepEqual(step(g, study), g)
})
test('保密、论文、开源与授权对其他实验室产生不同影响', () => {
  for (const policy of [0, 1, 2, 3]) {
    const g = start()
    const [owner, buyer] = [g.labs[0]!, g.labs[1]!]
    const tech = byId.get('kv')!
    begin(g, owner, tech, policy)
    while (owner.project) progressResearch(g, owner)
    const q = quote(g, buyer, tech)
    assert.equal(q.months, [3, 2, 1, 2][policy])
    assert.equal(q.cost, policy === 2 ? 0 : 3)
    const cash = owner.cash
    begin(g, buyer, tech, 1)
    assert.equal(owner.cash, cash + (policy === 3 ? 3 : 0))
    while (buyer.project) progressResearch(g, buyer)
    assert.equal(g.disclosures.kv?.owner, policy === 0 ? 1 : 0)
  }
})
test('自动与手动方案受解锁限制，实际变化时清空进度', () => {
  const g = start()
  assert.deepEqual(step(g, { type: 'plan', value: 2 }), g)
  g.labs[0]!.known = ['sft', 'reward']
  const auto = step(g, { type: 'plan', value: -1 })
  assert.equal(auto.labs[0]!.progress, 0)
  assert.equal(gain(auto.labs[0]!), gain(g.labs[0]!) + 4)
  assert.ok(rate(auto.labs[0]!) < rate(g.labs[0]!))
  assert.equal(gain(step(g, { type: 'plan', value: 2 }).labs[0]!), gain(auto.labs[0]!))
})
test('旧存档可迁移，损坏的科研依赖和项目不加载', () => {
  const g = start(3, 13)
  const old = {
    ...g,
    version: 1,
    disclosures: undefined,
    labs: g.labs.map(({ known, project, plan, facility, ...base }) => ({ ...base, gpu: 256 })),
  }
  assert.deepEqual(restore(JSON.stringify(old)), g)
  g.labs[0]!.known = ['moe']
  assert.throws(() => restore(JSON.stringify(g)))
  g.labs[0]!.known = []
  g.labs[0]!.project = { id: 'kv', left: 0, total: 3, policy: 0 }
  assert.throws(() => restore(JSON.stringify(g)))
})
