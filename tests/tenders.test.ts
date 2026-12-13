import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { regionIds, terms } from '../content/regions.ts'
import { start, step, market, rate, type Action } from '../packages/simulation/game.ts'
import { tender, activeLease, capacity, availableAt, remaining } from '../packages/simulation/tenders.ts'
import { leaseForecast } from '../packages/simulation/lease-preview.ts'
import { restore } from '../packages/simulation/save.ts'
import { monthsToRelease } from '../packages/simulation/outlook.ts'
import { cluster, installed, afterRentals } from '../packages/simulation/compute.ts'

const win = { type: 'tender', region: 'reykjavik', amount: 10 } as const
const tie = { type: 'tender', region: 'singapore', amount: 13 } as const

test('开价前只给估价区间，赢家付款，同价对手优先。读档、切换分配和重试都不能改价', () => {
  const g = start()
  const lot = tender(g, 'singapore')
  assert.equal(lot.opponent, 4)
  assert.equal(lot.open, true)
  assert.equal('counter' in lot, false)
  const h = step(g, tie)
  assert.equal(h.labs[0]!.cash, 80)
  assert.equal(h.labs[4]!.cash, 67)
  assert.equal(activeLease(h)?.owner, 4)
  assert.equal(activeLease(h)?.lease.counter, 13)
  assert.equal(
    activeLease(step(step(restore(JSON.stringify(g)), { type: 'allocate', value: 40 }), tie))?.lease
      .counter,
    13,
  )
  assert.equal(activeLease(g), null)
  assert(market(h)[0]!.share < market(g)[0]!.share)
  assert.strictEqual(step(h, win), h)
  const acquired = step(g, { ...tie, amount: 14 })
  assert.equal(activeLease(acquired)?.owner, 0)
  assert.equal(acquired.labs[4]!.cash, 80)
  assert.equal(acquired.labs[0]!.cash, 66)
  assert.deepEqual(restore(JSON.stringify(h)), h)
})
test('投标预演不泄露对手价格，租约收益、发布时间和服务收入与成交后相符', () => {
  const g = start()
  const me = g.labs[0]!
  const initial = structuredClone(g)
  for (const region of regionIds) {
    const amount = tender(g, region).maximum
    const p = leaseForecast(g, region, amount)!
    const h = step(g, { type: 'tender', region, amount })
    assert.equal(activeLease(h)?.owner, 0)
    const buyer = h.labs[0]!
    assert.equal(buyer.cash, p.cash)
    assert.deepEqual(p.next, market(h)[0])
    assert.equal(p.after, monthsToRelease(buyer))
    assert.equal(cluster(buyer).draw, cluster(me).draw)
    assert.equal(installed(me), installed(buyer))
    assert.equal(cluster(buyer).cost, cluster(me).cost)
    assert(Math.abs(p.margin + amount - (p.next.income - p.base.income) * 6) < 1e-7)
  }
  assert.deepEqual(g, initial)
})
test('同一半年三个月内可签约，租期按剩余月份、算力按签约时批次，闭市和无效行动不能成交', () => {
  const g = start()
  for (const m of [0, 1, 2, 3, 4, 5, 6, 11, 12, 35, 59, 83, 116, 119]) {
    g.month = m
    const t = tender(g, 'saopaulo')
    assert.equal(t.open, m % 6 < 3)
    assert.equal(t.signed, availableAt(m))
    const h = step(g, { type: 'tender', region: 'saopaulo', amount: t.maximum })
    if (t.open) {
      assert.equal(activeLease(h)!.lease.left, remaining(m))
      assert.equal(t.serve, capacity('saopaulo', m).serve)
    } else assert.strictEqual(g, h)
  }
  assert(capacity('reykjavik', 36).train > capacity('reykjavik', 0).train)
  const first = start()
  for (const a of [
    { ...win, amount: 9 },
    { ...win, amount: 15 },
    { ...win, amount: 11.9 },
    { ...win, amount: NaN },
    { ...win, region: 'constructor' },
  ] as Action[])
    assert.strictEqual(step(first, a), first)
  first.labs[0]!.cash = 9
  assert.strictEqual(step(first, win), first)
  first.labs[0]!.cash = 80
  first.labs[0]!.progress = 100
  assert.strictEqual(step(first, win), first)
})
test('租约与云短租叠加，预测只计算有效月份，期满不续费且对手退出不冻结合约', () => {
  const g = start()
  g.labs[0]!.known.push('cloud')
  let h = step(step(g, { type: 'rent' }), win)
  const me = h.labs[0]!
  let progress = me.progress,
    actual = 0
  while (progress < 100) {
    progress += rate(afterRentals(me, actual))
    actual++
  }
  assert.equal(monthsToRelease(me), actual)
  assert(afterRentals(me, 3).facility.lease)
  assert.equal(afterRentals(me, 3).facility.cloud, 0)
  assert.equal(afterRentals(me, 6).facility.lease, null)
  for (let i = 0; i < 6; i++) {
    assert.equal(activeLease(h)?.lease.left, 6 - i)
    h = step(restore(JSON.stringify(h)), { type: 'tick' })
  }
  assert.equal(activeLease(h), null)
  assert(h.news.some((n) => n.text.includes('租约到期')))
  const gone = step(start(), tie)
  gone.labs[4]!.cash = -1
  assert.equal(activeLease(step(gone, { type: 'tick' }))?.lease.left, 5)
})
test('无人跟价时按底价签约。联合校验获胜方、报价、唯一性和有效期， v6 无损升级', () => {
  const g = start()
  for (const l of g.labs.slice(1)) l.cash = terms.buffer
  const t = tender(g, 'singapore')
  assert.equal(t.opponent, null)
  assert.equal(t.minimum, t.maximum)
  const h = step(g, { ...tie, amount: t.floor })
  assert.equal(activeLease(h)?.owner, 0)
  assert.equal(h.labs[0]!.cash, 80 - t.floor)
  assert.deepEqual(restore(JSON.stringify(h)), h)
  const rigged = step(start(), tie)
  for (const patch of [
    { counter: 10 },
    { offer: 14 },
    { left: 4 },
    { signed: 1 },
    { opponent: 0 },
    { region: 'evil' },
  ]) {
    const copy = structuredClone(rigged)
    Object.assign(activeLease(copy)!.lease, patch)
    assert.throws(() => restore(JSON.stringify(copy)))
  }
  rigged.labs[0]!.facility.lease = activeLease(h)!.lease
  assert.throws(() => restore(JSON.stringify(rigged)))
  const old = {
    ...g,
    version: 6,
    labs: g.labs.map(({ facility: { lease, ...facility }, ...l }) => ({ ...l, facility })),
  }
  assert.deepEqual(restore(JSON.stringify(old)), g)
})
test('各地区对应独立的透明 WebP 微缩场景', async () => {
  const scenes = await Promise.all(
    regionIds.map((_, i) => readFile('assets/runtime/regions/regions-' + (i + 1) + '.webp')),
  )
  for (const s of scenes) {
    assert.equal(s.toString('ascii', 8, 12), 'WEBP')
    assert(s.includes(Buffer.from('ALPH')))
    assert(s.length > 20000 && s.length < 160000)
  }
  assert.equal(new Set(scenes.map((b) => b.toString('base64'))).size, 3)
})

test('报价候选同时满足现金与经营收益门槛，开标前玩家策略预演不会改变对手', () => {
  const game = start(0, 42)
  for (const id of regionIds) {
    const t = tender(game, id)
    assert.notEqual(t.opponent, null)
    for (const value of [0, 15, 80, 100]) {
      const changed = step(step(game, { type: 'allocate', value }), { type: 'price', value: 2 })
      assert.deepEqual(tender(changed, id), t)
    }
  }
  const stable = game.labs.slice(1)
  for (const l of stable) {
    l.facility.racks = Array(14).fill('b200')
    l.facility.power = 6
    l.facility.cooling = 6
    l.allocation = 0
  }
  assert(stable.every((l) => l.cash === 80))
  assert.equal(tender(game, 'reykjavik').opponent, null)
})
