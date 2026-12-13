import { test } from 'node:test'
import assert from 'node:assert/strict'
import { labs } from '../content/labs.ts'
import { start, step, market, limit } from '../packages/simulation/game.ts'
import {
  racePlan,
  releaseProjection,
  standings,
  watchTriggered,
  hasReleased,
  reports,
} from '../packages/simulation/competition.ts'
import { forecast } from '../packages/simulation/outlook.ts'
import { restore } from '../packages/simulation/save.ts'

test('能力、份额、装机、人数和科技并列排名，退出后排到末尾', () => {
  const g = start()
  assert.deepEqual(
    standings(g, 'scores').map((r) => r.rank),
    [1, 2, 3, 3, 5, 6, 7, 7, 9, 9],
  )
  assert.equal(standings(g, 'team')[0]!.id, 3)
  assert.ok(standings(g, 'gpu').every((r) => r.value === 256 && r.rank === 1))
  assert.ok(standings(g, 'known').every((r) => r.value === 0 && r.rank === 1))
  g.labs[3]!.cash = -1
  assert.equal(standings(g, 'scores').at(-1)!.rank, null)
  assert.equal(standings(g, 'scores')[0]!.id, 0)
  const next = step(step(g, { type: 'tick' }), { type: 'price', value: 0 })
  assert.ok(standings(next, 'shares').find((r) => r.id === 0)!.change! > 0)
})
test('同月同行先发，自动计算可抢发的最低档位与月净额', () => {
  const g = start()
  const previous = structuredClone(g)
  assert.deepEqual(releaseProjection(g, g.labs[3]!), { due: 9, months: 9, score: 32 })
  assert.equal(racePlan(g, 0), null)
  assert.equal(racePlan(g, 4), null)
  assert.equal(racePlan(g, 3)?.allocation, 75)
  for (const lab of g.labs.slice(1)) {
    const target = releaseProjection(g, lab)!
    const plan = racePlan(g, lab.id)
    const times = Array.from({ length: 21 }, (_, i) =>
      forecast(g, { type: 'configure', track: 0, plan: 0, allocation: i * 5 }),
    )
    if (!plan) {
      assert.ok(times.every((x) => x.months >= target.months))
      continue
    }
    const match = times[plan.allocation / 5]!
    assert.equal(match.months, plan.months)
    assert.equal(match.net, plan.net)
    assert.ok(match.months < target.months)
    assert.ok(times[plan.allocation / 5 - 1]!.months >= target.months)
    assert.equal(plan.lead, target.months - plan.months)
  }
  assert.deepEqual(g, previous)
  g.labs[0]!.cash = 1
  assert.equal(racePlan(g, 1)?.shortfall, true)
})
test('暂停、出局、满进度和最终月份的预估边界', () => {
  const g = start()
  const me = g.labs[0]!,
    other = g.labs[3]!
  me.allocation = 0
  assert.equal(releaseProjection(g, me), null)
  other.progress = 100
  assert.equal(releaseProjection(g, other)?.months, 1)
  assert.equal(racePlan(g, other.id), null)
  g.month = limit - 1
  me.progress = other.progress = 99
  me.allocation = 100
  assert.equal(releaseProjection(g, me), null)
  assert.equal(releaseProjection(g, other)?.due, limit)
  other.cash = -1
  assert.equal(releaseProjection(g, other), null)
})
test('多人同月发布只触发正在追踪的实验室，当月提示可恢复', () => {
  let g = start()
  g.labs[1]!.progress = g.labs[2]!.progress = 100
  const next = restore(JSON.stringify(step(g, { type: 'tick' })))
  assert.ok(hasReleased(next, 1))
  assert.equal(watchTriggered(g, next, 1), true)
  assert.equal(watchTriggered(g, next, 2), true)
  assert.equal(watchTriggered(g, next, null), false)
  assert.equal(watchTriggered(g, next, 3), false)
  assert.equal(watchTriggered(g, next, 0), false)
  assert.equal(watchTriggered(start(0, 10), next, 2), false)
  g = step(next, { type: 'tick' })
  assert.equal(watchTriggered(next, g, 1), false)
  assert.equal(hasReleased(g, 1), false)
})
test('消息按来源、实验室和月份检索，旧局无分类可读', () => {
  const g = start(9)
  const next = step(g, { type: 'team' })
  assert.equal(reports(next, 'peers', 2).length, 0)
  assert.equal(reports(next, 'mine', null, labs[9]!.name.toLowerCase()).length, 3)
  assert.equal(reports(next, 'world', null, '2017.01').length, 1)
  assert.equal(reports(next, 'watch', null).length, 0)
  assert.equal(reports(next, 'all', null, '研究员')[0]!.kind, 'talent')
  const loaded = restore(JSON.stringify(next, (key, v) => (key === 'kind' ? undefined : v)))
  assert.deepEqual(
    reports(loaded, 'mine', null, '研究员').map((m) => m.id),
    [9],
  )
  assert.throws(() =>
    restore(JSON.stringify({ ...g, news: [{ id: 1, text: 'a', month: 0, kind: 'invalid' }] })),
  )
})
test('价格战开始与结束只在变化时报道', () => {
  const g = start()
  g.labs[0]!.appeal = 20
  assert.ok(market(g)[0]!.share > 30)
  let next = step(step(g, { type: 'tick' }), { type: 'tick' })
  assert.equal(reports(next, 'all', null, '价格战').length, 1)
  next.labs[0]!.appeal = 1
  next = step(next, { type: 'tick' })
  assert.equal(reports(next, 'all', null, '价格战结束').length, 1)
})
