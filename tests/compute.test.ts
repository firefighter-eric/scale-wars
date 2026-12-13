import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blockSize, chipIds, chips, maxLevel, rental } from '../content/compute.ts'
import { byId } from '../content/tech.ts'
import { start, step, rate, market, type Action } from '../packages/simulation/game.ts'
import {
  cluster,
  proposal,
  projectLab,
  installed,
  facility,
  canReplace,
  hasAccess,
  suggestBuild,
} from '../packages/simulation/compute.ts'
import { restore } from '../packages/simulation/save.ts'

test('预付后按月交付，旧设备在当月继续工作，撤单有损耗且不得重复退款', () => {
  const g = start()
  const bought = step(g, { type: 'order', item: 'v100' })
  const l = bought.labs[0]!
  assert.equal(installed(l), 256)
  assert.equal(l.cash, 60)
  assert.equal(l.facility.order?.left, 1)
  assert.deepEqual(step(bought, { type: 'order', item: 'power' }), bought)
  const canceled = step(bought, { type: 'cancel-order' })
  assert.equal(canceled.labs[0]!.cash, 75)
  assert.equal(canceled.labs[0]!.facility.order, null)
  assert.deepEqual(step(canceled, { type: 'cancel-order' }), canceled)
  const expected = projectLab(l, l.facility.order!)
  const live = step(restore(JSON.stringify(bought)), { type: 'tick' })
  assert.equal(live.labs[0]!.progress, l.progress + rate(l))
  assert.equal(live.labs[0]!.cash, 60 + market(bought)[0]!.net)
  assert.deepEqual(live.labs[0]!.facility, expected.facility)
  assert.equal(installed(live.labs[0]!), 384)
  assert.equal(installed(g.labs[0]!), 256)
  assert.ok(rate(expected) > rate(l))
})

test('降频取决于供电和冷却中较小的一项，模式与液冷有效，对手会先补瓶颈', () => {
  const g = start()
  const lab = g.labs[0]!
  lab.facility.racks.push('v100', 'v100', 'v100')
  const live = cluster(lab)
  assert.equal(live.bottleneck, 'cooling')
  assert.equal(live.draw, 222)
  assert.equal(suggestBuild(g, lab), 'cooling')
  assert.ok(live.ratio < 1)
  const boost = cluster(step(g, { type: 'power-mode', value: 2 }).labs[0]!)
  assert.ok(boost.training < live.training)
  const eco = cluster(step(g, { type: 'power-mode', value: 0 }).labs[0]!)
  assert.equal(eco.bottleneck, null)
  assert.ok(eco.training > live.training && eco.cost < live.cost)
  const cooled = projectLab(lab, proposal(g, lab, 'cooling').order)
  assert.equal(cluster(cooled).bottleneck, 'power')
  const ready = projectLab(cooled, proposal(g, cooled, 'power').order)
  assert.equal(cluster(ready).training, 640)
  assert.equal(cluster(ready).ratio, 1)
  lab.known = ['cloud', 'rack', 'liquid']
  assert.equal(cluster(lab).bottleneck, 'power')
  lab.facility.power = maxLevel
  assert.ok(proposal(g, lab, 'power').issue)
})

test('每代设备支持日历和独立研发解锁，置换只在交付时生效，训练和推理专用卡可以互换', () => {
  const g = start()
  const lab = g.labs[0]!
  for (const chip of chipIds.slice(1)) {
    const data = chips[chip]
    assert.ok(byId.has(data.early))
    g.month = data.month - 1
    assert.equal(hasAccess(g, lab, chip), false)
    assert.deepEqual(step(g, { type: 'order', item: chip }), g)
    g.month++
    assert.ok(hasAccess(g, lab, chip))
    g.month = 0
    assert.ok(hasAccess(g, { ...lab, known: [data.early] }, chip))
  }
  lab.known = ['distributed', 'bf16']
  const quote = proposal(g, lab, 'a100', 1)
  assert.equal(quote.issue, null)
  assert.ok(quote.order.cost < proposal(g, lab, 'a100').order.cost)
  const bought = step(g, { type: 'order', item: 'a100', replace: 1 })
  const midway = step(bought, { type: 'tick' })
  assert.deepEqual(midway.labs[0]!.facility.racks, ['v100', 'v100'])
  const arrived = step(restore(JSON.stringify(midway)), { type: 'tick' })
  assert.deepEqual(arrived.labs[0]!.facility.racks, ['v100', 'a100'])
  assert.ok(cluster(arrived.labs[0]!).training > cluster(lab).training)
  assert.ok(canReplace('h100', 'mi300x') && canReplace('mi300x', 'h100'))
  assert.ok(!canReplace('h100', 'a100') && !canReplace('b200', 'b200'))
  lab.known.push('cloud', 'rack')
  assert.equal(proposal(g, lab, 'a100').order.total, 1)
  assert.ok(
    proposal(g, lab, 'a100').order.cost <
      proposal(g, { ...lab, known: ['distributed', 'bf16'] }, 'a100').order.cost,
  )
})

test('云租约独立于现场负载，不能叠加，实际工作三个月并自动归还', () => {
  const g = start()
  assert.deepEqual(step(g, { type: 'rent' }), g)
  const lab = g.labs[0]!
  lab.known = ['cloud']
  lab.facility.racks.push('v100', 'v100', 'v100')
  const before = cluster(lab)
  let game = step(step(g, { type: 'order', item: 'power' }), { type: 'rent' })
  assert.deepEqual(step(game, { type: 'rent' }), game)
  assert.equal(game.labs[0]!.cash, 80 - 10 - rental.cost)
  for (let n = 0; n < rental.months; n++) {
    const live = cluster(game.labs[0]!)
    assert.equal(live.draw, before.draw)
    assert.equal(live.training, before.training + rental.train)
    assert.equal(live.service, before.service + rental.serve)
    game = step(restore(JSON.stringify(game)), { type: 'tick' })
  }
  assert.equal(game.labs[0]!.facility.cloud, 0)
  assert.equal(cluster(game.labs[0]!).service, before.service)
  assert.ok(game.news.some((n) => n.text.includes('租期已结束')))
})

test('旧局保留超额装机量和等效算力，损坏的机位、预付款及旧卡数被拒绝', () => {
  const g = start()
  const old = {
    ...g,
    version: 2,
    labs: g.labs.map(({ facility: _, ...l }) => ({ ...l, gpu: 8 * blockSize })),
  }
  const migrated = restore(JSON.stringify(old))
  const lab = migrated.labs[0]!
  assert.deepEqual(lab.facility, facility(8))
  assert.equal(cluster(lab).training, 1024)
  assert.equal(cluster(lab).cost, 4.8)
  old.labs[0]!.gpu = 7
  assert.throws(() => restore(JSON.stringify(old)))
  for (const action of [
    { type: 'order', item: 'power', replace: 0 },
    { type: 'order', item: 'v100', replace: 1 },
    { type: 'order', item: 'v100', replace: -1 },
    { type: 'order', item: 'constructor' },
    { type: 'power-mode', value: 3 },
  ] as Action[])
    assert.deepEqual(step(g, action), g)
  for (const patch of [{ left: 3 }, { replace: 2 }, { item: 'h100' }, { cost: -20 }]) {
    const bad = step(g, { type: 'order', item: 'v100' })
    Object.assign(bad.labs[0]!.facility.order!, patch)
    assert.throws(() => restore(JSON.stringify(bad)))
  }
})
