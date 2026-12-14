import assert from 'node:assert/strict'
import test from 'node:test'
import { campaign, step, start, type Action, type Game } from '../packages/simulation/game.ts'
import { grade, outlook, dataFor, currentPhase } from '../packages/simulation/frontier/release.ts'
import { live } from '../packages/simulation/frontier/race.ts'
import { restore } from '../packages/simulation/save.ts'
import { rehearse } from '../packages/simulation/launch.ts'
import { productionRules } from '../content/frontier/release.ts'
const load = (g: unknown) => restore(JSON.stringify(g))
const act = (g: Game, a: Action) => {
  const n = step(g, a)
  assert.ok(live(n))
  assert.deepEqual(load(n), n)
  return n
}
function ready(seed = 42) {
  const g = campaign(0, seed)
  g.labs[0]!.progress = 100
  return g
}
const tick = (g: Game) => act(g, { type: 'tick' })
const release = (g: Game, open = false) => act(g, { type: 'release', open })
test('studio invests once, locks source and works exactly at displayed thresholds', () => {
  let g = campaign()
  assert.equal(currentPhase(g.labs[0]!), 1)
  assert.equal(step(g, { type: 'blind-test' }), g)
  assert.equal(step(g, { type: 'lite' }), g)
  assert.equal(step(g, { type: 'corpus', choice: 8 }), g)
  const active = act(g, { type: 'corpus', choice: 2 })
  assert.equal(active.labs[0]!.cash, 76)
  assert.equal(step(active, { type: 'corpus', choice: 1 }), active)
  assert.ok(outlook(active).risk > outlook(g).risk)
  for (let i = 0; i < 5; i++) g = tick(g)
  assert.equal(g.labs[0]!.progress, 75)
  assert.equal(currentPhase(g.labs[0]!), 3)
  assert.equal(step(g, { type: 'corpus', choice: 1 }), g)
  const polished = act(g, { type: 'polish' })
  assert.equal(polished.labs[0]!.cash, g.labs[0]!.cash - productionRules.finishCost)
  assert.ok(outlook(polished).risk < outlook(g).risk)
  assert.equal(step(polished, { type: 'polish' }), polished)
  const lite = act(polished, { type: 'lite' })
  assert.equal(lite.labs[0]!.progress, 100)
  assert.ok(outlook(lite).basis < outlook(polished).basis)
  const reviewed = release(lite, true)
  assert.equal(reviewed.front.studio.recent[0]!.lite, true)
  assert.equal(grade(lite, lite.labs[0]!, true).verdict, reviewed.front.studio.recent[0]!.verdict)
  assert.deepEqual(dataFor(reviewed), dataFor(campaign()))
  assert.equal(reviewed.front.studio.receipt, true)
  assert.equal(step(reviewed, { type: 'release', open: false }), reviewed)
  assert.ok(!act(reviewed, { type: 'read-review' }).front.studio.receipt)
})
test('blind test narrows risk, deliberate delay can save a bad launch but loses a race', () => {
  const initial = ready(8)
  initial.labs[4]!.progress = 100
  const tested = act(initial, { type: 'blind-test' })
  assert.equal(outlook(tested).signal, '盲测发现异常')
  const now = release(tested)
  assert.equal(now.front.studio.recent[0]!.verdict, 0)
  assert.equal(now.front.studio.recent[0]!.first, true)
  const wait = act(tested, { type: 'delay' })
  assert.equal(step(wait, { type: 'maneuver', choice: 0 }), wait)
  assert.equal(step(wait, { type: 'lite' }), wait)
  const back = tick(wait)
  assert.equal(back.labs[0]!.progress, 100)
  assert.equal(step(back, { type: 'delay' }), back)
  const late = release(back)
  assert.equal(late.front.studio.recent[0]!.verdict, 1)
  assert.equal(late.front.studio.recent[0]!.first, false)
  assert.ok(late.labs[0]!.score > now.labs[0]!.score)
})
test('license, save and forecast cannot reroll the hidden verdict', () => {
  const g = ready()
  assert.equal(rehearse(g), null)
  const paid = release(g),
    free = release(load(g), true)
  const p = paid.front.studio.archive[0]!,
    f = free.front.studio.archive[0]!
  assert.equal(p.verdict, f.verdict)
  assert.equal(p.score, f.score)
  assert.equal(p.income, f.income + 8)
  assert.ok(f.metrics[4]! > p.metrics[4]!)
  assert.deepEqual(release(g), paid)
  const broken = structuredClone(paid)
  broken.front.studio.archive[0]!.metrics[2] = 200
  assert.throws(() => load(broken))
})
test('a 100-point model awaits replication, old campaigns do not fabricate releases', () => {
  const g = ready()
  g.labs[0]!.score = 99
  const done = release(g)
  assert.equal(done.end, null)
  assert.ok(done.labs[0]!.score >= 100)
  assert.equal(act(done, { type: 'read-review' }).front.studio.receipt, false)
  const legacy = JSON.parse(JSON.stringify(done))
  legacy.front.revision = 2
  delete legacy.front.studio
  assert.deepEqual(load(legacy).front!.studio.archive, [])
  const classic = start()
  assert.equal(step(classic, { type: 'blind-test' }), classic)
})
