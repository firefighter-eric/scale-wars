import { myOffer, priceOf } from '../packages/simulation/frontier/supply.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { campaign, start, step, market, type Action, type Game } from '../packages/simulation/game.ts'
import { spotlight, live, type World } from '../packages/simulation/frontier/race.ts'
import { raceRules as rule } from '../content/frontier/race.ts'
import { restore } from '../packages/simulation/save.ts'
const play = (g: Game, a: Action) => {
  const next = step(g, a)
  assert.ok(live(next))
  return next
}
const tick = (g: World) => play(g, { type: 'tick' })
const load = (g: Game) => restore(JSON.stringify(g))
function sprint(choice?: number) {
  let g = campaign(0, 42)
  if (choice !== undefined) g = play(g, { type: 'maneuver', choice })
  for (let n = 0; n < 24 && !g.front.firsts.length; n++)
    g = play(
      g,
      g.event !== null
        ? { type: 'choose', value: 1 }
        : g.labs[0]!.progress >= 100
          ? { type: 'release', open: false }
          : { type: 'tick' },
    )
  return g
}
test('race decisions change the winner and cost money without altering the original', () => {
  const g = campaign(),
    paid = play(g, { type: 'maneuver', choice: 0 })
  assert.equal(g.labs[0]!.cash - paid.labs[0]!.cash, rule.sprintCost)
  assert.equal(paid.labs[0]!.progress - g.labs[0]!.progress, rule.points)
  assert.equal(step(paid, { type: 'maneuver', choice: 1 }), paid)
  const original = sprint(),
    fast = sprint(0)
  assert.deepEqual(original.front.firsts, [{ id: 4, month: 8 }])
  assert.deepEqual(fast.front.firsts, [{ id: 0, month: 7 }])
  assert.equal(fast.front.move, null)
  assert.deepEqual(load(fast), fast)
  assert.ok(spotlight(fast, 0) > 1)
  const off = structuredClone(fast)
  off.front.firsts = []
  assert.ok(market(fast)[0]!.share > market(off)[0]!.share)
  assert.equal(spotlight({ ...fast, month: fast.month + rule.featured }, 0), 1)
})
test('a competing lab can buy the same early seats and pays for them', () => {
  const seed = Array.from({ length: 100 }, (_, i) => i).find((i) => campaign(0, i).front.log.length > 1)!
  const g = campaign(0, seed),
    base = start(0, seed),
    id = g.front.rival
  const bid = myOffer(g, id)
  assert.equal(
    base.labs[id]!.cash - g.labs[id]!.cash,
    rule.sprintCost + (bid ? priceOf(g.front.supply, bid.level) : 0),
  )
  assert.equal(g.labs[id]!.progress - base.labs[id]!.progress, rule.points)
  assert.deepEqual(load(g), g)
})
test('presale pays once, first lost costs the agreed amount and cannot be sold again', () => {
  const g = sprint(1)
  assert.equal(g.front.firsts[0]!.id, 4)
  assert.equal(g.front.log.filter((m) => m.text.includes('首发失约')).length, 1)
  assert.equal(step(g, { type: 'maneuver', choice: 1 }), g)
  assert.deepEqual(load(g), g)
  const again = sprint()
  assert.equal(step(again, { type: 'maneuver', choice: 1 }), again)
})
test('reaction gives advance notice, happens once and can be cancelled for insufficient funds', () => {
  const g = play(campaign(), { type: 'price', value: 0 })
  const p = g.front.response!
  assert.equal(p.at, 2)
  assert.equal(tick(g).front.tactics[p.id]!.hits, 0)
  const done = tick(tick(g))
  assert.equal(done.front.tactics[p.id]!.hits, 1)
  assert.equal(done.front.response, null)
  assert.equal(play(done, { type: 'team' }).front.response, null)
  const dry = tick(g)
  dry.labs[p.id]!.cash = -1
  assert.equal(tick(dry).front.tactics[p.id]!.hits, 0)
})
test('research effort diverts training and earns one global award', () => {
  const g = play(campaign(), { type: 'schedule', id: 'scaling', policy: 0, reserve: 0 })
  const l = g.labs[0]!
  assert.ok(l.project)
  const next = play(g, { type: 'maneuver', choice: 2 })
  assert.equal(next.labs[0]!.progress, l.progress - rule.pivotPoints)
  assert.equal(next.labs[0]!.project!.left, Math.max(1, l.project.left - rule.pivotMonths))
  const won = sprint(0)
  assert.ok(won.front.honors.some(Boolean))
  assert.deepEqual(load(won), won)
})
test('classic saves remain classic, invalid commitments and corrupted records are rejected', () => {
  const classic = start()
  assert.equal(step(classic, { type: 'maneuver', choice: 0 }), classic)
  assert.deepEqual(load(classic), classic)
  const g = campaign()
  for (const choice of [-1, 3, 0.2, NaN, 2]) assert.equal(step(g, { type: 'maneuver', choice }), g)
  for (const fault of [
    { rival: g.player },
    { move: 3 },
    { firsts: [{ id: 0, month: 1 }] },
    { honors: [] },
    { response: { id: g.front.rival, at: 0, cause: 0 } },
  ]) {
    assert.throws(() => load({ ...g, front: { ...g.front, ...fault } }))
  }
  assert.throws(() => load({ ...g, version: 8 }))
  assert.throws(() => load({ ...classic, version: 9 }))
})
