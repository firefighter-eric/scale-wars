import test from 'node:test'
import assert from 'node:assert/strict'
import { campaign, start, market, step, type Action } from '../packages/simulation/game.ts'
import {
  activation,
  expiration,
  current,
  pending,
  impact,
  readings,
  industryMonth,
} from '../packages/simulation/frontier/cycles.ts'
import { live, type World } from '../packages/simulation/frontier/race.ts'
import { cycleRules as rules, shifts } from '../content/frontier/cycles.ts'
import { restore } from '../packages/simulation/save.ts'
import { calendar } from '../packages/simulation/calendar.ts'
import { run } from '../tools/frontier.ts'
const read = (g: unknown) => restore(JSON.stringify(g))
function act(g: World, a: Action) {
  const n = step(g, a)
  assert.ok(live(n))
  assert.deepEqual(read(n), n)
  return n
}
function tick(g: World, months = 1, open = true) {
  for (let i = 0; i < months; i++) {
    if (g.event !== null) g = act(g, { type: 'choose', value: 1 })
    if (g.labs[g.player]!.progress === 100) g = act(g, { type: 'release', open })
    g = act(g, { type: 'tick' })
  }
  return g
}
const launch = (open = true) => tick(campaign(), 12, open)
test('commercial and open publication part ways on the same seed; a warning precedes effective terms', () => {
  const free = launch(),
    paid = launch(false),
    pre = tick(campaign(), 11)
  assert.equal(pending(pre), null)
  assert.equal(pending(free)!.kind, 1)
  assert.equal(readings(free)[1]!.value, 4)
  assert.equal(readings(paid)[1]!.value, 3)
  assert.equal(pending(paid), null)
  assert.equal(current(tick(paid, 3, false)), null)
  assert.equal(impact(free, free.labs[0]!).reach, 1)
  assert.ok(calendar(free).some((e) => e.kind === 'industry' && e.month === 15))
  const c = start()
  assert.equal(step(c, { type: 'respond', plan: 0 }), c)
})
test('the same bet settles once, defaults to independence, expires, and never pays on reload', () => {
  const g = launch()
  const me = g.labs[0]!,
    wave = pending(g)!
  assert.equal(step(g, { type: 'respond', plan: 3 }), g)
  assert.equal(step(g, { type: 'respond', plan: -1 }), g)
  const short = structuredClone(g)
  short.labs[0]!.cash = shifts[1]!.stake - 1
  assert.equal(step(short, { type: 'respond', plan: 1 }), short)
  const bet = act(g, { type: 'respond', plan: 1 })
  assert.equal(bet.labs[0]!.cash, me.cash - shifts[1]!.stake)
  assert.equal(step(bet, { type: 'respond', plan: 2 }), bet)
  const a = tick(bet, rules.notice),
    b = tick(g, rules.notice),
    c = tick(act(g, { type: 'respond', plan: 2 }), rules.notice)
  assert.equal(a.month, activation(wave))
  assert.equal(pending(a), null)
  assert.equal(current(b)!.plans[0], 0)
  assert.ok(Math.abs(a.labs[0]!.cash - (b.labs[0]!.cash - shifts[1]!.stake + rules.payout)) < 0.0001)
  assert.ok(Math.abs(c.labs[0]!.cash - (b.labs[0]!.cash + rules.stipend)) < 0.0001)
  assert.equal(impact(a, a.labs[0]!).reach, 1.3 * rules.stakeReach)
  assert.ok(market(a)[0]!.share > market(b)[0]!.share)
  const ended = tick(a, rules.duration)
  assert.equal(ended.month, expiration(wave))
  assert.notEqual(current(ended)?.kind, 1)
  assert.equal(impact(ended, ended.labs[0]!).reach, 1)
})
test('a shock is costly for oversized fleets and can be avoided or reduced before settlement', () => {
  const g = campaign()
  g.month = 12
  for (const l of g.labs) l.facility.racks = Array(5).fill('v100')
  industryMonth(g)
  const w = current(g)!
  assert.equal(w.kind, 2)
  g.month = activation(w)
  const me = g.labs[0]!
  me.facility.mode = 1
  w.plans[0] = 0
  industryMonth(g)
  assert.equal(impact(g, me).cost, 1.8)
  const before = market(g)[0]!.net
  me.facility.mode = 0
  assert.equal(impact(g, me).cost, 0.9)
  w.plans[0] = 2
  assert.equal(impact(g, me).cost, 0)
  assert.ok(Number.isFinite(before))
  me.facility.racks = me.facility.racks.slice(0, 2)
  assert.equal(impact(g, me).credit, rules.cloudCredit)
})
test('technology diffusion reaches only laggards and does not produce another activation in the next month', () => {
  const g = launch(),
    w = pending(g)!
  g.month = activation(w)
  const leader = g.labs[1]!,
    lag = g.labs[2]!
  leader.score = 75
  lag.score = 40
  leader.progress = 50
  lag.progress = 70
  industryMonth(g)
  assert.equal(leader.progress, 50)
  assert.equal(lag.progress, 82)
  assert.ok(w.catchup.includes(2))
  g.month++
  industryMonth(g)
  assert.equal(lag.progress, 82)
})
test('all six distinct periods occur in unedited play, never overlap and change order', () => {
  const games = [run(3, 42, 'sales').g, run(0, 73, 'sales').g, run(1, 66, 'sales').g]
  assert.equal(new Set(games.flatMap((g) => g.front.cycles.map((w) => w.kind))).size, shifts.length)
  assert.ok(new Set(games.map((g) => g.front.cycles[0]!.kind)).size > 1)
  for (const g of games) {
    const cycles = g.front.cycles
    assert.equal(new Set(cycles.map((w) => w.kind)).size, cycles.length)
    assert.ok(cycles.every((w, i) => !i || w.month >= expiration(cycles[i - 1]!)))
    assert.deepEqual(read(g), g)
  }
})
test('revision 5 resumes without retroactive booms, rejecting duplicate and future events', () => {
  const g = launch(),
    old = JSON.parse(JSON.stringify(g))
  delete old.front.cycles
  old.front.revision = 5
  assert.deepEqual(read(old).front!.cycles, [])
  const w = pending(g)!
  for (const cycles of [
    [w, w],
    [{ ...w, value: 1 }],
    [{ ...w, month: 13 }],
    [{ ...w, met: [0] }],
    [{ ...w, plans: [] }],
  ]) {
    assert.throws(() => read({ ...g, front: { ...g.front, cycles } }))
  }
})
