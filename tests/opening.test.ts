import { test } from 'node:test'
import assert from 'node:assert/strict'
import { labs, openings } from '../content/labs.ts'
import { start, step } from '../packages/simulation/game.ts'
import { openingPlan } from '../packages/simulation/opening.ts'
import { deadline, expert } from '../packages/simulation/talent.ts'
import { interviewOffer } from '../packages/simulation/interview.ts'

test('开局建议使用当前研究、机房、招聘的实际价格，各阵营各难度均能执行，试算不付款', () => {
  for (const player of labs.keys())
    for (const difficulty of openings.keys())
      for (const seed of [0, 5, 42, 7686])
        for (const route of ['science', 'market'] as const) {
          let g = start(player, seed, difficulty)
          const previous = structuredClone(g)
          const plan = openingPlan(g, route)
          assert.deepEqual(g, previous)
          assert.equal(plan.done, 0)
          const [science, , talent, train] = plan.tasks
          assert.equal(science!.tech, route === 'science' ? 'decoder' : 'kv')
          assert.equal(train!.allocation, route === 'science' ? 80 : 50)
          const p = expert(talent!.person!)
          const offer = interviewOffer(g, p)!.best!
          assert.equal(offer.cost, talent!.cost)
          assert.equal(offer.premium, talent!.premium)
          assert.equal(offer.issue, null)
          g = step(g, { type: 'research', id: science!.tech!, policy: 0 })
          g = step(g, { type: 'order', item: 'v100' })
          g = step(g, { type: 'bid', id: p.id, premium: offer.premium })
          assert.equal(g.labs[player]!.cash, plan.remaining)
          assert.ok(plan.remaining > 0)
          const other = openingPlan(g, route === 'science' ? 'market' : 'science')
          assert.equal(other.done, 3)
          assert.equal(other.total, 0)
          assert.equal(other.tasks[0]?.tech, science!.tech)
          assert.equal(other.tasks[2]?.person, p.id)
          assert.match(other.tasks[2]!.detail, /当前领先/)
          assert.equal(deadline(g.month), 3)
          assert.match(other.tasks[2]!.detail, /2017.04/)
        }
})

test('竞聘受阻时可改选人选，撤回、撤单和科研优惠按当下重新计算', () => {
  let g = start()
  const plan = openingPlan(g, 'science')
  const person = plan.tasks[2]!.person!
  assert.equal(expert(person).name, '林澜')
  assert.equal(plan.remaining, 49)
  assert.equal(expert(openingPlan(g, 'market').tasks[2]!.person!).name, '凯')
  g.hiring.bids.push({ id: person, premium: 5, lab: 1 })
  assert.notEqual(openingPlan(g, 'science').tasks[2]!.person, person)
  g.disclosures.decoder = { owner: 1, policy: 2 }
  assert.equal(openingPlan(g, 'science').tasks[0]?.cost, 0)
  g = step(g, { type: 'order', item: 'v100' })
  g = step(g, { type: 'bid', id: person, premium: 0 })
  const bid = openingPlan(g, 'science')
  assert.equal(bid.done, 2)
  assert.match(bid.tasks[2]!.detail, /报价落后/)
  assert.match(bid.tasks[1]!.detail, /2017.02/)
  g = step(step(g, { type: 'withdraw' }), { type: 'cancel-order' })
  const after = openingPlan(g, 'science')
  assert.equal(after.done, 0)
  assert.equal(after.tasks[1]?.cost, 20)
  assert.equal(after.remaining, 75 - after.total)
})

test('现金不足的计划明确缺口，任务可以采用其他科技、团队和发布方式完成', () => {
  let g = start(6)
  g.labs[6]!.cash = 1
  const poor = openingPlan(g, 'market')
  assert.ok(poor.remaining < 0)
  assert.equal(poor.tasks[2]?.person, undefined)
  assert.equal(poor.tasks[2]?.cost, 6)
  g = start(6)
  g = step(g, { type: 'research', id: 'kv', policy: 2 })
  g = step(g, { type: 'team' })
  g = step(g, { type: 'order', item: 'v100' })
  assert.equal(openingPlan(g, 'science').done, 3)
  for (let i = 0; i < 18 && g.labs[6]!.tier === 0; i++) {
    if (g.event !== null) g = step(g, { type: 'choose', value: 0 })
    if (g.labs[6]!.progress >= 100) g = step(g, { type: 'release', open: true })
    else g = step(g, { type: 'tick' })
  }
  const complete = openingPlan(g, 'science')
  assert.equal(complete.done, 4)
  assert.equal(complete.total, 0)
  assert.equal(complete.tasks[3]?.allocation, undefined)
})
