import assert from 'node:assert/strict'
import test from 'node:test'
import { calendar } from '../packages/simulation/calendar.ts'
import { proposal, placeOrder, installed } from '../packages/simulation/compute.ts'
import { campaign, start, step, type Game, type Action } from '../packages/simulation/game.ts'
import { restore } from '../packages/simulation/save.ts'
import {
  newLot,
  ranking,
  slots,
  priceOf,
  spot,
  myOffer,
} from '../packages/simulation/frontier/supply.ts'
import { live, type World } from '../packages/simulation/frontier/race.ts'
import { supplyRules as rules } from '../content/frontier/supply.ts'
const restoreGame = (g: unknown) => restore(JSON.stringify(g))
function act(g: Game, a: Action) {
  const n = step(g, a)
  assert.ok(live(n))
  assert.deepEqual(restoreGame(n), n)
  return n
}
const tick = (g: Game) => act(g, { type: 'tick' })
const offer = (g: World, level: number | null) => act(g, { type: 'futures', level })
test('cash and inventory are shared, cancelling returns only a reserved spot unit', () => {
  const g = campaign(),
    me = g.labs[0]!,
    other = g.labs[1]!
  const fresh = proposal(g, me, 'v100')
  assert.equal(fresh.order.total, 2)
  assert.equal(fresh.order.cost, 25)
  const bought = act(g, { type: 'order', item: 'v100' })
  assert.equal(bought.front.supply.stock.v100, 0)
  assert.match(proposal(bought, other, 'v100').issue!, /售罄/)
  assert.equal(placeOrder(bought, bought.labs[1]!, 'v100'), false)
  assert.equal(proposal(bought, other, 'cooling').issue, null)
  const cancel = act(bought, { type: 'cancel-order' })
  assert.equal(cancel.front.supply.stock.v100, 1)
  assert.ok(cancel.labs[0]!.cash < me.cash)
  const commissioned = tick(tick(bought))
  assert.equal(installed(commissioned.labs[0]!), 384)
  assert.equal(commissioned.front.supply.stock.v100, 0)
  const early = { ...other, known: ['asic'] }
  assert.ok(spot(bought, early, 'v100').foundry)
  assert.equal(proposal(bought, early, 'v100').issue, null)
  assert.equal(proposal(bought, early, 'a100').issue, '供应尚未开放')
})
test('take a spot lot before rivals, prices respond and classic mode stays unlimited', () => {
  const seed = Array.from({ length: 40 }, (_, i) => i).find((i) => newLot(i, 0).situation === 0)!
  const g = campaign(0, seed)
  const before = proposal(g, g.labs[1]!, 'v100')
  assert.ok(placeOrder(g, g.labs[2]!, 'v100'))
  assert.ok(proposal(g, g.labs[1]!, 'v100').order.cost > before.order.cost)
  const classic = start()
  assert.equal(step(classic, { type: 'futures', level: 1 }), classic)
  assert.equal(proposal(classic, classic.labs[1]!, 'v100').order.cost, 20)
})
test('futures escrow supports amendment and refund, outbids cost nothing extra', () => {
  const g = campaign(),
    lot = g.front.supply
  assert.equal(myOffer(g), undefined)
  const low = offer(g, 0),
    high = offer(low, rules.increments)
  assert.equal(g.labs[0]!.cash - high.labs[0]!.cash, priceOf(lot, rules.increments))
  assert.equal(offer(high, null).labs[0]!.cash, g.labs[0]!.cash)
  assert.equal(step(high, { type: 'futures', level: rules.increments }), high)
  const failed = tick(tick(tick(low)))
  const settled = failed.history.reduce((sum, h) => sum + h.net, low.labs[0]!.cash)
  assert.ok(!failed.front.supply.transit.some((t) => t.id === 0))
  assert.ok(failed.front.log.some((t) => t.text.includes('预付款已退回')))
  assert.equal(failed.labs[0]!.cash, settled + priceOf(lot, 0))
  for (const level of [-1, 0.5, 50, Infinity]) assert.equal(step(g, { type: 'futures', level }), g)
})
test('arrivals follow calendar, highest bids win and shipment survives reload', () => {
  const g = offer(campaign(), rules.increments)
  assert.equal(calendar(g).find((e) => e.kind === 'supply')?.month, 3)
  const last = tick(tick(g))
  const booked = tick(last)
  assert.deepEqual(
    booked.front.supply.transit.map((t) => t.id),
    ranking(last.seed, last.front.supply)
      .slice(0, slots(last.front.supply))
      .map((t) => t.id)
      .sort(),
  )
  assert.ok(calendar(booked).some((e) => e.kind === 'supply' && e.month === 5))
  assert.equal(installed(tick(booked).labs[0]!), 256)
  const arrival = tick(tick(restoreGame(booked)))
  assert.equal(installed(arrival.labs[0]!), 384)
  assert.equal(arrival.front.supply.transit.length, 0)
})
test('revision one joins a clean supply cycle without retrospective invoices, damaged lots rejected', () => {
  const old = campaign()
  const raw = JSON.parse(JSON.stringify(old))
  delete raw.front.supply
  raw.front.revision = 1
  const converted = restoreGame(raw)
  assert.deepEqual(converted.labs, old.labs)
  assert.deepEqual(converted.front!.supply.bids, [])
  const lot = old.front.supply
  for (const change of [
    { stock: { ...lot.stock, v100: 3 } },
    { goods: 'h100' },
    { deadline: 2 },
    { bids: [...lot.bids, ...lot.bids] },
    { transit: [{ id: 0, due: 2, paid: 15, goods: 'v100' }] },
  ]) {
    assert.throws(() => restoreGame({ ...old, front: { ...old.front, supply: { ...lot, ...change } } }))
  }
})
