import test from 'node:test'
import assert from 'node:assert/strict'
import { campaign, start, market, step, type Action } from '../packages/simulation/game.ts'
import { restore } from '../packages/simulation/save.ts'
import { live, type World } from '../packages/simulation/frontier/race.ts'
import {
  delivery,
  offers,
  areas,
  nextRound,
  tenderFor,
  clientBook,
  quotePitch,
} from '../packages/simulation/frontier/markets.ts'
import { clientRules as rules } from '../content/frontier/markets.ts'
const read = (g: unknown) => restore(JSON.stringify(g))
function act(g: World, a: Action) {
  const n = step(g, a)
  assert.ok(live(n))
  assert.deepEqual(read(n), n)
  return n
}
const tick = (g: World) => act(g, { type: 'tick' })
function finalists() {
  let g = act(campaign(), { type: 'office', area: 4 })
  g = act(g, { type: 'pitch', area: 4, deal: 2 })
  for (let m = 0; m < 8; m++) {
    if (g.event !== null) g = act(g, { type: 'choose', value: 1 })
    g = tick(g)
  }
  return g
}
const sign = (open = true) => tick(act(finalists(), { type: 'release', open }))
test('one regional pitch per round, service stations paid once and bounded', () => {
  let g = campaign()
  assert.equal(step(g, { type: 'office', area: 7 }), g)
  assert.equal(step(g, { type: 'pitch', area: 0, deal: 0 }), g)
  assert.equal(step(g, { type: 'pitch', area: 4, deal: -1 }), g)
  for (const area of [4, 0, 1]) g = act(g, { type: 'office', area })
  assert.equal(g.labs[0]!.cash, 80 - 3 * rules.office)
  assert.equal(step(g, { type: 'office', area: 2 }), g)
  const left = act(g, { type: 'office', area: 1 })
  assert.equal(left.labs[0]!.cash, g.labs[0]!.cash)
  const bid = act(left, { type: 'pitch', area: 4, deal: 1 })
  assert.equal(bid.labs[0]!.cash, left.labs[0]!.cash - 4)
  assert.equal(step(bid, { type: 'pitch', area: 5, deal: 0 }), bid)
  assert.equal(offers(bid, 4)[0]!.issue, '需低价普及')
  const classic = start()
  assert.equal(step(classic, { type: 'office', area: 4 }), classic)
})
test('same seed and investment, release license changes the actual regional winner', () => {
  const g = finalists()
  assert.equal(g.month, 8)
  assert.deepEqual(
    offers(g, 4).map((o) => [o.p.lab, o.score]),
    [
      [4, 72],
      [6, 69],
      [0, 56],
    ],
  )
  assert.equal(offers(act(g, { type: 'release', open: true }), 4)[0]!.score, 76)
  const a = sign(),
    b = sign(false)
  assert.equal(a.front.clients.active.find((c) => c.area === 4)!.lab, 0)
  assert.equal(b.front.clients.active.find((c) => c.area === 4)!.lab, 4)
  assert.equal(a.front.clients.requests.length, 0)
  assert.equal(a.front.clients.ledgers[0]!.income, 0)
  assert.equal(delivery(a, a.labs[0]!).income, 2.22)
  assert.equal(tick(a).front.clients.ledgers[0]!.income, 222)
  const solo = structuredClone(a)
  solo.front.clients.active = []
  assert.ok(market(a)[0]!.share > market(solo)[0]!.share)
  assert.ok(Math.abs(market(a).reduce((s, r) => s + r.share, 0) - 100) < 1e-8)
})
test('misses are consecutive, lost delivery pays zero and a correction protects the account', () => {
  const g = sign()
  const low = act(g, { type: 'price', value: 0 })
  const warned = tick(low)
  assert.equal(warned.front.clients.active[0]!.missed, 1)
  assert.equal(warned.front.clients.ledgers[0]!.income, 0)
  const fixed = tick(act(warned, { type: 'price', value: 1 }))
  assert.equal(fixed.front.clients.active[0]!.missed, 0)
  assert.equal(fixed.front.clients.ledgers[0]!.income, 222)
  const lost = tick(warned)
  assert.equal(lost.front.clients.ledgers[0]!.lost, 1)
  assert.equal(
    lost.front.clients.active.some((c) => c.lab === 0),
    false,
  )
})
test('monthly invoices share finite inference, older customers served first, expiry stops invoices', () => {
  let g = sign()
  const slim = structuredClone(g)
  slim.labs[0]!.allocation = 95
  const bill = delivery(slim, slim.labs[0]!)
  assert.equal(bill.rows[0]!.issue, '推理容量不足')
  assert.equal(bill.income, 0)
  assert.equal(quotePitch(slim, { lab: 0, area: 5, deal: 2 }).issue, '推理容量不足')
  const full = structuredClone(g)
  full.labs[0]!.allocation = 85
  full.front.clients.active[1]!.lab = 0
  assert.deepEqual(
    delivery(full, full.labs[0]!).rows.map((b) => b.issue),
    [null, '推理容量不足'],
  )
  for (let m = 0; m < rules.term; m++) {
    if (g.labs[0]!.progress >= 100) g = act(g, { type: 'release', open: false })
    g = tick(g)
  }
  assert.equal(g.month, 21)
  assert.equal(g.front.clients.ledgers[0]!.delivered, rules.term)
  assert.ok(!g.front.clients.active.find((c) => c.lab === 0))
})
test('current book migrates from revision four and rejects forged or duplicated regional entries', () => {
  const g = sign()
  const old = JSON.parse(JSON.stringify(g))
  delete old.front.clients
  old.front.revision = 4
  assert.deepEqual(read(old).front!.clients, clientBook())
  const f = g.front.clients
  for (const invalid of [
    { active: [f.active[0], f.active[0]] },
    { active: [{ ...f.active[0], signed: 8 }] },
    { active: [{ ...f.active[0], sector: 0 }] },
    { offices: [[1, 1], ...f.offices.slice(1)] },
    { requests: [{ lab: 0, area: 4, deal: 1 }] },
  ]) {
    assert.throws(() => read({ ...g, front: { ...g.front, clients: { ...f, ...invalid } } }))
  }
})
test('two tenders every round, seven regions and all sectors without overlapping contract periods', () => {
  for (const seed of [42, 73, 104, 0, 999999]) {
    const last = new Map<number, number>(),
      sectors = new Set<number>()
    for (let due = nextRound(0); due < 120; due = nextRound(due)) {
      const selected = areas(seed, due)
      assert.equal(new Set(selected).size, 2)
      for (const a of selected) {
        assert.ok(due - (last.get(a) ?? -20) >= rules.term)
        last.set(a, due)
        sectors.add(tenderFor(seed, due, a))
      }
    }
    assert.equal(last.size, 7)
    assert.equal(sectors.size, 7)
  }
})
