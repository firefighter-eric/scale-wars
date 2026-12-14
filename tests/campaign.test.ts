import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { money, market, start, step, snapshot, type Action } from '../packages/simulation/game.ts'
import { advice, agenda, runway, forecast } from '../packages/simulation/outlook.ts'
import { recorded, closestPeer, milestones, resultMetric } from '../packages/simulation/recap.ts'
import { restore } from '../packages/simulation/save.ts'
import { openings } from '../content/labs.ts'

test('复盘跟随获胜阵营的实际胜因，且先判断发布和破产', () => {
  const g = start()
  const winner = g.labs[4]!
  g.end = { winner: 4, reason: '' }
  winner.cash = 80
  winner.streak = 6
  assert.equal(resultMetric(g), 'shares')
  winner.score = 100
  assert.equal(resultMetric(g), 'scores')
  winner.score = 60
  winner.cash = 79
  assert.equal(resultMetric(g), 'scores')
  g.end.winner = -1
  assert.equal(resultMetric(g), 'cash')
})
test('开局只改变玩家现金，种子可重开，拒绝未知参数', () => {
  for (const [i, option] of openings.entries()) {
    const g = start(4, 9859, i)
    assert.deepEqual(g, start(4, 9859, i))
    for (const l of g.labs) assert.equal(l.cash, l.id === 4 ? option.cash : 80)
    assert.ok(g.news.some((n) => n.text.includes(money(option.cash))))
    assert.deepEqual(restore(JSON.stringify(g)), g)
  }
  assert.throws(() => start(10))
  assert.throws(() => start(0, 0, 3))
  assert.throws(() => start(1, 1.5))
  // Old saves accepted any safe integer.
  assert.deepEqual(restore(JSON.stringify(start(7, -166))), start(7, -166))
})
test('组合配置原子提交，按实际方案决定是否清空进度', () => {
  const g = start()
  const base = { type: 'configure', allocation: 45, track: 0, plan: -1 } as const
  const l = g.labs[0]!
  assert.strictEqual(step(g, { ...base, plan: 0, allocation: l.allocation }), g)
  for (const err of [
    { allocation: 110 },
    { track: -1 },
    { plan: 1 },
    { allocation: 20.1 },
    { track: 1.1 },
    { plan: -2 },
  ]) {
    assert.strictEqual(step(g, { ...base, ...err }), g)
  }
  const n = step(g, base)
  assert.equal(n.labs[0]!.progress, l.progress)
  assert.equal(n.labs[0]!.allocation, 45)
  assert.equal(n.labs[0]!.plan, -1)
  assert.equal(step(n, { ...base, track: 2 }).labs[0]!.progress, 0)
  l.known = ['sft', 'reward']
  assert.equal(step(g, base).labs[0]!.progress, 0)
  l.progress = 100
  assert.strictEqual(step(g, base), g)
})
test('预演使用正式规则，比较价格、融资、调整、事件与模型发布不改原局', () => {
  const g = step(start(), { type: 'tick' })
  const next = (a: Action) => {
    const old = structuredClone(g)
    const before = forecast(g, a)
    assert.deepEqual(old, g)
    const actual = step(g, a)
    assert.deepEqual(before.lab, actual.labs[0])
    assert.equal(before.share, market(actual)[0]!.share)
    assert.equal(before.net, market(actual)[0]!.net)
    assert.deepEqual(old, g)
    assert.strictEqual(g.history, actual.history)
    return before
  }
  assert.equal(next({ type: 'configure', plan: 0, allocation: 0, track: 0 }).months, Infinity)
  assert.ok(next({ type: 'price', value: 0 }).share > forecast(g).share)
  assert.ok(next({ type: 'fund' }).income < forecast(g).income)
  g.event = 2
  assert.equal(next({ type: 'choose', value: 0 }).team, 36)
  g.event = null
  g.labs[0]!.progress = 100
  assert.ok(next({ type: 'release', open: true }).catchup > 0)
  assert.equal(next({ type: 'release', open: false }).catchup, 0)
})
test('开局练习、限期警示和下月破产优先级', () => {
  const g = start(3)
  const after = step(step(step(g, { type: 'team' }), { type: 'order', item: 'v100' }), {
    type: 'research',
    id: 'decoder',
    policy: 0,
  })
  assert.deepEqual(
    agenda(g).map((t) => t.done),
    [false, false, false, false],
  )
  assert.deepEqual(
    agenda(after).map((t) => t.done),
    [true, true, true, false],
  )
  assert.equal(advice(after)?.to, 0)
  const l = g.labs[3]!
  l.allocation = 0
  assert.equal(advice(g)?.title, '模型训练已暂停')
  l.allocation = 100
  l.cash = 0
  assert.equal(advice(g)?.to, 4)
  assert.equal(advice(g)?.title, '下月有破产风险')
  l.funding = 3
  assert.equal(advice(g)?.to, 0)
  const end = step(g, { type: 'tick' })
  assert.equal(end.end?.winner, -1)
  assert.equal(advice(end), null)
  assert.deepEqual(restore(JSON.stringify(end)), end)
  assert.equal(runway(10, 0), Infinity)
  assert.equal(runway(10, -3), 3)
})
test('结算前记录、当前样本和旧局月度记录迁移', () => {
  let g = start(5)
  const first = snapshot(g)
  const next = step(g, { type: 'tick' })
  assert.deepEqual(next.history, [first])
  assert.equal(next.labs[5]!.cash, first.cash + first.net)
  assert.deepEqual(g.history, [])
  g = step(next, { type: 'fund' })
  assert.deepEqual(recorded(g), [first, snapshot(g)])
  const loaded = restore(JSON.stringify({ ...g, history: undefined, opening: undefined, version: 5 }))
  assert.equal(loaded.opening, 1)
  assert.deepEqual(loaded.history, [])
  assert.deepEqual(step(loaded, { type: 'tick' }).history, [snapshot(g)])
  for (const e of [
    { month: 1 },
    { scores: [0, 0] },
    { gpu: 65 },
    { shares: first.shares.map((v) => v / 2) },
  ]) {
    assert.throws(() => restore(JSON.stringify({ ...g, history: [{ ...first, ...e }] })))
  }
})
test('复盘跳过平局，定位最后一次易主、首次发布、份额峰值与现金低点', () => {
  const g = start()
  const rows = [21, 20, 35, 36, 38, 39].map((v, i) => ({
    ...snapshot(g),
    tier: i < 2 ? 0 : 1,
    month: i,
    cash: [5, 3, 6, 8, 9, 10][i]!,
    scores: [v, [23, 20, 30, 36, 40, 42][i]!],
    shares: [i * 10, 100 - i * 10],
  }))
  const scores = milestones(g, rows, 1, 'scores')
  assert.deepEqual(
    scores.map((m) => m.index),
    [2, 4, 5],
  )
  assert.equal(scores[1]!.label, '对手反超')
  assert.equal(milestones(g, rows, 1, 'cash').find((m) => m.label === '现金低点')?.index, 1)
  assert.equal(milestones(g, rows, 1, 'shares').find((m) => m.label === '份额峰值')?.index, 5)
  assert.ok(!milestones(g, rows.slice(2), 1, 'cash').some((m) => m.label === '首次发布'))
  g.end = { winner: 7, reason: '测试' }
  assert.equal(closestPeer(g), 7)
})
test('六幅决策场景均有独立的透明 WebP', async () => {
  const files = await Promise.all(
    Array.from({ length: 6 }, (_, i) => readFile('assets/runtime/stories/stories-' + (i + 1) + '.webp')),
  )
  assert.equal(new Set(files.map((f) => f.toString('base64'))).size, 6)
  for (const data of files) {
    assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8X')
    assert.ok(data[20]! & 16)
    assert.equal(data.readUIntLE(24, 3) + 1, 768)
    assert.equal(data.readUIntLE(27, 3) + 1, 524)
  }
})
