import { test } from 'node:test'
import assert from 'node:assert/strict'
import { labs } from '../content/labs.ts'
import { market, money, start, step, rate, limit } from '../packages/simulation/game.ts'
import { restore } from '../packages/simulation/save.ts'
import { simulate } from '../tools/simulate.ts'

test('发布前后的微小盈利与亏损保留方向，不显示负零', () => {
  assert.equal(money(0), '$0.0M')
  assert.equal(money(-0.052), '−$0.1M')
  assert.equal(money(-0.024185), '−$24K')
  assert.equal(money(0.000862), '$862')
  assert.equal(money(-0.00000018), '−<$1')
  assert.equal(money(8), '$8.0M')
})

test('十家阵营均有可获胜的完整对局，结算后停止', () => {
  assert.deepEqual(
    labs.map((l) => l.name),
    [
      'OpenAI',
      'Anthropic',
      'xAI',
      'Google DeepMind',
      'Qwen',
      'DeepSeek',
      'GLM',
      'MiniMax',
      'Meta AI',
      'Mistral AI',
    ],
  )
  for (let i = 0; i < labs.length; i++) {
    const games = [simulate(i, 42, 'tech'), simulate(i, 42, 'market')]
    assert.ok(
      games.some((g) => g.end?.winner === i),
      labs[i]!.name,
    )
    for (const g of games) {
      assert.ok(g.month <= limit)
      assert.equal(step(g, { type: 'tick' }), g)
      assert.deepEqual(restore(JSON.stringify(g)), g)
    }
  }
})
test('算力约束、开销、融资上限与竞争市场', () => {
  const g = start()
  assert.ok(Math.abs(market(g).reduce((sum, m) => sum + m.share, 0) - 100) < 1e-8)
  assert.deepEqual(step(g, { type: 'allocate', value: 101 }), g)
  const train = step(g, { type: 'allocate', value: 100 })
  assert.ok(rate(train.labs[0]!) > rate(g.labs[0]!))
  assert.equal(market(train)[0]?.income, 0)
  const service = step(g, { type: 'allocate', value: 0 })
  assert.equal(rate(service.labs[0]!), 0)
  assert.ok(market(service)[1]!.share < market(g)[1]!.share)
  let funded = g
  for (let n = 0; n < 4; n++) funded = step(funded, { type: 'fund' })
  assert.equal(funded.labs[0]!.cash, 185)
  assert.equal(g.labs[0]!.cash, 80)
  g.labs[0]!.cash = 1
  assert.deepEqual(step(g, { type: 'order', item: 'v100' }), g)
  assert.deepEqual(step(g, { type: 'team' }), g)
})
test('发布时机、开源追赶、付费授权、技术胜利', () => {
  const g = start()
  assert.deepEqual(step(g, { type: 'release', open: true }), g)
  g.labs[0]!.progress = 100
  const open = step(g, { type: 'release', open: true })
  const paid = step(g, { type: 'release', open: false })
  assert.equal(open.labs[1]!.progress, paid.labs[1]!.progress + 16)
  assert.equal(open.labs[0]!.cash + 8, paid.labs[0]!.cash)
  assert.equal(open.labs[0]!.progress, 0)
  g.labs[0]!.score = 95
  assert.equal(step(g, { type: 'release', open: false }).end?.winner, 0)
})
test('连续占领市场才获胜，掉出门槛重算', () => {
  let g = start()
  Object.assign(g.labs[0]!, { appeal: 100, allocation: 0 })
  for (let i = 0; i < 5; i++) g = step(g, { type: 'tick' })
  assert.equal(g.end, null)
  const interrupted = step(step(g, { type: 'allocate', value: 100 }), { type: 'tick' })
  assert.equal(interrupted.labs[0]!.streak, 0)
  assert.equal(step(g, { type: 'tick' }).end?.winner, 0)
})
test('战略事件锁定时间，存档恢复能确定性续玩', () => {
  let g = start(3, 131)
  for (let n = 0; n < 6; n++) g = step(g, { type: 'tick' })
  assert.equal(g.event, 0)
  assert.equal(step(g, { type: 'tick' }), g)
  const loaded = restore(JSON.stringify(g))
  assert.deepEqual(step(loaded, { type: 'choose', value: 1 }), step(g, { type: 'choose', value: 1 }))
  assert.throws(() => restore('{'))
  assert.throws(() => restore(JSON.stringify({ ...g, version: 99 })))
  assert.throws(() => restore(JSON.stringify({ ...g, player: 99 })))
})
test('出局和期限结算', () => {
  const g = start()
  g.labs[0]!.cash = 0
  g.labs[0]!.allocation = 100
  assert.equal(step(g, { type: 'tick' }).end?.winner, -1)
  const late = start()
  late.month = limit - 1
  assert.equal(step(late, { type: 'tick' }).end?.winner, 3)
})

test('结算后重开并读档，不继承上一局的事件、进度或胜负', () => {
  const previous = simulate(5, 42, 'tech')
  assert.ok(previous.end)
  const fresh = restore(JSON.stringify(start(0, 73)))
  assert.equal(fresh.player, 0)
  assert.equal(fresh.month, 0)
  assert.equal(fresh.end, null)
  assert.equal(fresh.event, null)
  assert.ok(fresh.labs.every((l) => l.tier === 0 && l.cash === 80 && l.streak === 0))
  assert.equal(step(fresh, { type: 'tick' }).month, 1)
})
