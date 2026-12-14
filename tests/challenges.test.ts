import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { challenges, challengeById, type ChallengeId } from '../content/challenges.ts'
import { scenario, challengeResult } from '../packages/simulation/challenges.ts'
import { recorded } from '../packages/simulation/recap.ts'
import { market, step, start, type Action } from '../packages/simulation/game.ts'
import { restore } from '../packages/simulation/save.ts'
import { bests, record } from '../packages/persistence/records.ts'
import { openSession, practiceSession } from '../packages/game-client/session.ts'
import { matureCampus } from '../tools/campus-fixture.ts'
import { launchDilemma } from '../tools/launch-fixture.ts'

function attempt(id: ChallengeId) {
  const c = challengeById(id)!
  let game = scenario(c)
  const current = () => challengeResult(c, game)
  const act = (a: Action) => {
    assert.ok(!current().over)
    game = step(game, a)
    return current()
  }
  const next = () => act({ type: 'tick' })
  const finish = (open = false) => {
    for (let i = 0; i < 40 && !current().over; i++) {
      if (game.event !== null) act({ type: 'choose', value: 1 })
      else if (game.labs[game.player]!.progress >= 100) act({ type: 'release', open })
      else next()
    }
    assert.ok(current().over)
    return current()
  }
  return { act, next, finish, current, game: () => game }
}

test('所有挑战从实战演进，可读档且不会污染下一次开局', () => {
  assert.deepEqual(
    challenges.map((c) => c.id),
    ['offer', 'power', 'moe', 'market', 'launch', 'duel'],
  )
  for (const c of challenges) {
    const g = scenario(c)
    assert.deepEqual(restore(JSON.stringify(g)), g)
    assert.equal(challengeResult(c, g).over, false)
    assert.equal(challengeResult(c, g).stars, 0)
    assert.equal(g.labs[g.player]!.funding, 0)
    assert.equal(g.month, g.history.length)
    const next = scenario(c)
    assert.deepEqual(next, g)
    g.labs[g.player]!.cash = 0
    assert.notEqual(next.labs[g.player]!.cash, 0)
  }
  assert.deepEqual(scenario(challengeById('market')!), matureCampus())
  assert.deepEqual(scenario(challengeById('launch')!), launchDilemma())
  assert.equal(challengeById('constructor'), undefined)
})

test('季度签约在竞聘结算后评分，落选、超额、精准出价和融资分别计分', () => {
  for (const [premium, funded, score] of [
    [0, false, 0],
    [1, false, 3],
    [2, false, 2],
    [3, true, 1],
  ] as const) {
    const a = attempt('offer')
    if (funded) a.act({ type: 'fund' })
    a.act({ type: 'bid', id: 'kai', premium })
    assert.equal(a.next().over, false)
    const result = a.next()
    assert.equal(result.stars, score)
    assert.equal(result.turn, 2)
    assert.equal(result.failed, score === 0)
  }
})
test('集群同时考核供电、冷却与本地卡数，节能只能临时缓解', () => {
  const a = attempt('power')
  a.act({ type: 'price', value: 2 })
  a.act({ type: 'power-mode', value: 0 })
  a.act({ type: 'order', item: 'power' })
  a.next()
  a.next()
  a.act({ type: 'order', item: 'cooling' })
  a.next()
  a.act({ type: 'choose', value: 1 })
  if (a.game().labs[5]!.progress >= 100) a.act({ type: 'release', open: false })
  assert.equal(a.next().over, false)
  const result = a.act({ type: 'power-mode', value: 1 })
  assert.equal(result.stars, 3)
  assert.equal(result.turn, 4)
  assert.equal(attempt('power').finish().stars, 0)
})
test('研究冲刺接受最后一个月完工，提前扩招六名研究员可多得一星', () => {
  for (const [count, time, stars] of [
    [0, 7, 2],
    [1, 6, 3],
    [2, 6, 2],
  ] as const) {
    const a = attempt('moe')
    for (let i = 0; i < count; i++) a.act({ type: 'team' })
    a.act({ type: 'schedule', id: 'moe', reserve: 0, policy: 0 })
    const result = a.finish()
    assert.equal(result.stars, stars)
    assert.equal(result.turn, time)
  }
  assert.equal(attempt('moe').finish().stars, 0)
})
test('市场胜利兼顾收入与连续份额，发布竞速兼顾训练用量与剩余现金', () => {
  for (const [price, score] of [
    [0, 2],
    [1, 3],
    [2, 0],
  ] as const) {
    const a = attempt('market')
    a.act({ type: 'price', value: price })
    assert.equal(a.finish(true).stars, score)
  }
  for (const [allocation, score] of [
    [50, 0],
    [65, 2],
    [90, 3],
    [100, 2],
  ] as const) {
    const a = attempt('launch')
    a.act({ type: 'release', open: false })
    a.act({ type: 'allocate', value: allocation })
    assert.equal(a.finish().stars, score)
  }
  assert.equal(attempt('launch').finish(true).stars, 0)
})
test('终局以月结份额为准，排除对手调价后不会发生的下一次预测', () => {
  const a = attempt('market')
  a.act({ type: 'price', value: 1 })
  const active = a.game()
  assert.match(a.current().detail, /上月结算 .*本月预计/)
  assert.equal(recorded(active, 'shares').length, active.history.length + 1)
  const final = a.finish(true)
  const g = a.game()
  const settled = g.history.at(-1)!.shares[g.player]!
  assert.ok(settled >= 40)
  assert.ok(market(g)[g.player]!.share < 40)
  assert.equal(final.detail, '上月结算 ' + settled.toFixed(1) + '% · 连续 6/6 月')
  assert.deepEqual(recorded(g, 'shares'), g.history)
  assert.equal(recorded(g, 'scores').at(-1)!.month, g.month)
  assert.equal(recorded({ ...g, history: [] }, 'shares').length, 1)
})
test('挑战与原战役分离，不读写任何存档位，不接受代入其他对局', async () => {
  const calls: string[] = []
  const platform = {
    name: 'Web' as const,
    legacy: () => null,
    storage: {
      read: async (key: string) => {
        calls.push('get' + key)
        return null
      },
      write: async (key: string) => {
        calls.push('put' + key)
      },
    },
  }
  const original = await openSession(platform)
  original.store.getState().dispatch({ type: 'tick' })
  await original.store.getState().save('I')
  await original.flush()
  const snapshot = structuredClone(original.store.getState().game)
  const prior = [...calls]
  const practice = practiceSession(platform, scenario(challenges[0]))
  practice.store.getState().dispatch({ type: 'tick' })
  assert.equal(practice.store.getState().game.month, 2)
  await assert.rejects(() => practice.store.getState().save('I'))
  practice.store.getState().replace(start(2))
  assert.equal(practice.store.getState().game.month, 2)
  await practice.flush()
  assert.deepEqual(calls, prior)
  assert.deepEqual(original.store.getState().game, snapshot)
  assert.deepEqual(original.store.getState().manual[0], snapshot)
})
test('个人最佳只更新当前关的最高星数，忽略非法值并允许存储被禁用', () => {
  const data = new Map<string, string>()
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
  }
  assert.equal(record('market', 2, storage), 2)
  assert.equal(record('market', 1, storage), 2)
  assert.equal(record('moe', 3, storage), 3)
  assert.equal(record('launch', 4, storage), null)
  assert.equal(bests(storage).market, 2)
  assert.equal(bests(storage).moe, 3)
  for (const key of data.keys()) data.set(key, '3.0')
  assert.equal(bests(storage).moe, 0)
  const broken = {
    ...storage,
    getItem: () => {
      throw new Error()
    },
  }
  assert.equal(record('offer', 1, broken), null)
  assert.deepEqual(bests(broken), {})
})

test('六件微缩模型保留透明边缘，卡片放大时不会裁去管线和底座', async () => {
  const names = new Set<number>()
  for (const c of challenges) {
    assert.ok(!names.has(c.art))
    names.add(c.art)
    const picture = sharp('assets/runtime/challenges/challenges-' + c.art + '.webp')
    const { width, height, hasAlpha } = await picture.metadata()
    assert.deepEqual([width, height, hasAlpha], [904, 688, true])
    const alpha = await picture.extractChannel('alpha').raw().toBuffer()
    let opaque = 0
    for (let i = 0; i < alpha.length; i++) {
      if (!alpha[i]) continue
      opaque++
      const x = i % width
      const y = Math.floor(i / width)
      if (x < 20 || x >= width - 20 || y < 20 || y >= height - 20) assert.fail(c.id + ' 图像边缘被裁切')
    }
    assert.ok(opaque > width * height * 0.22)
  }
})
