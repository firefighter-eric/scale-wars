import test from 'node:test'
import assert from 'node:assert/strict'
import { finalRules as r, paths } from '../content/frontier/finale.ts'
import { challengeById } from '../content/challenges.ts'
import { campaign, market, step, start, type Game, type Action } from '../packages/simulation/game.ts'
import { scenario, challengeResult } from '../packages/simulation/challenges.ts'
import { restore } from '../packages/simulation/save.ts'
import {
  used,
  partner,
  attention,
  paused,
  finishBoard,
  standing,
  quoteFinal,
  recordPublication,
  decide,
  tieBreak,
} from '../packages/simulation/frontier/finale.ts'
import { distribute } from '../packages/simulation/frontier/markets.ts'
import { legacy } from '../packages/simulation/frontier/story.ts'
import { live, expansion, type World } from '../packages/simulation/frontier/race.ts'
import { run } from '../tools/frontier.ts'
import { winningGames } from '../tools/finale-fixture.ts'
import { calendar } from '../packages/simulation/calendar.ts'
import { releaseProjection } from '../packages/simulation/competition.ts'

const read = (g: unknown) => restore(JSON.stringify(g))
const duel = challengeById('duel')!
function enter() {
  const g = scenario(duel)
  assert.ok(live(g))
  return g
}
function act(g: Game, a: Action) {
  const n = step(g, a)
  assert.ok(live(n))
  assert.deepEqual(read(n), n)
  return n
}
const challenge: Action = { type: 'final', move: 2, target: 5 }

test('四条终局路线各有从 2017 年靠正常操作赢得的完整对局，胜负和复盘可以读档', () => {
  for (const [i, [id, seed, style]] of winningGames.entries()) {
    const { g } = run(id, seed, style)
    assert.ok(g.end && g.front.finish.start)
    assert.equal(g.end.winner, id)
    assert.equal(g.front.finish.result, i)
    assert.equal(g.end.reason, paths[i]!.result)
    assert.deepEqual(read(g), g)
    assert.equal(step(g, { type: 'tick' }), g)
    const story = legacy(g)
    assert.equal(story.record.peak[i], paths[i]!.need)
    assert.equal(story.record.points[i], paths[i]!.need)
    assert.ok(
      story.moments.every((m, j, all) => m.month <= g.month && (!j || all[j - 1]!.month <= m.month)),
    )
    assert.equal(story.peak?.shares[id], Math.max(...g.history.map((h) => h.shares[id]!)))
  }
  const { g } = run(0, 42, 'wait')
  assert.notEqual(g.end!.winner, 0)
  assert.match(legacy(g).hint, /终局行动/)
})

test('追踪只改提示，不消耗行动。决胜前、经典战役、无效目标和资金不足均不能付费', () => {
  const g = campaign(),
    classic = start()
  assert.equal(step(g, challenge), g)
  assert.equal(step(classic, challenge), classic)
  assert.equal(step(classic, { type: 'goal', path: 1 }), classic)
  const copy = act(g, { type: 'goal', path: 1 })
  copy.front.finish.focus = 0
  assert.deepEqual(copy, g)
  for (const path of [-1, 4, 1.4, NaN]) assert.equal(step(g, { type: 'goal', path }), g)
  const a = enter()
  for (const [move, target] of [
    [-1, 9],
    [0, 5],
    [1, 9],
    [1, 5],
    [2, 10],
    [2, 3.2],
    [3, 5],
  ] as const)
    assert.equal(step(a, { type: 'final', move, target }), a)
  a.labs[a.player]!.cash = 1
  assert.equal(step(a, challenge), a)
})

test('最后四个月，公开挑战和欧洲投标会改变赢家、获胜路线与星级', () => {
  for (const [press, bid, stars, path] of [
    [false, false, 0, 0],
    [false, true, 0, 0],
    [true, false, 2, 3],
    [true, true, 3, 2],
  ] as const) {
    let g = enter()
    const board = finishBoard(g, market(g))
    assert.deepEqual(
      board.slice(0, 2).map((b) => [b.l.id, b.best.eta]),
      [
        [5, 4],
        [9, 4],
      ],
    )
    if (press) {
      g = act(g, challenge)
      assert.equal(standing(g, 5, market(g)).best.eta, 8)
      assert.equal(step(g, challenge), g)
      assert.equal(quoteFinal(g, 2, 5, 7).issue, '已接受过挑战')
    }
    for (let i = 0; i < 4; i++) {
      assert.equal(challengeResult(duel, g).over, false)
      if (i === 1 && bid) g = act(g, { type: 'pitch', area: 2, deal: 1 })
      g = act(g, { type: 'tick' })
      if (press) assert.equal(g.front.finish.counts[5]!.points[0], 6)
    }
    const result = challengeResult(duel, g)
    assert.equal(result.turn, 4)
    assert.equal(result.stars, stars)
    assert.equal(g.end!.winner, press ? 9 : 5)
    assert.equal(g.front.finish.result, path)
    if (!press) assert.match(result.reason!, /同月达标/)
  }
})

test('冲刺需要牺牲产品推广，联盟的预付款、训练激励和行动限制对双方生效', () => {
  const g = enter(),
    l = g.labs[9]!,
    b = g.labs[7]!
  const sprint = act(g, { type: 'final', move: 0, target: 9 })
  assert.equal(sprint.labs[9]!.cash, l.cash - r.launchCost)
  assert.equal(sprint.labs[9]!.progress, l.progress + r.boost)
  assert.equal(attention(sprint, 9), r.attention)
  assert.equal(step(sprint, challenge), sprint)
  sprint.month += r.duration
  assert.equal(attention(sprint, 9), 1)
  const pact = act(g, { type: 'final', move: 1, target: 7 })
  assert.equal(pact.labs[9]!.cash, l.cash - r.pactCost)
  assert.equal(pact.labs[7]!.cash, b.cash + r.pactCost)
  assert.equal(pact.labs[7]!.progress, Math.min(100, b.progress + r.benefit))
  assert.equal(pact.labs[9]!.progress, Math.min(100, l.progress + r.benefit))
  assert.equal(partner(pact, 7)?.id, 9)
  assert.equal(partner(pact, 9)?.id, 7)
  assert.equal(used(pact, 9), used(pact, 7))
  assert.equal(quoteFinal(pact, 0, 7, 7).issue, '已经行动')
  pact.labs[7]!.cash = -1
  assert.equal(partner(pact, 9), undefined)
  pact.month += r.duration
  assert.equal(partner(pact, 7), undefined)
})

test('公开挑战用真实的最大评测优势，必须由被挑战方达标发布才能提前恢复', () => {
  const g = act(enter(), challenge)
  const hold = paused(g, 5)!
  assert.deepEqual([hold.metric, hold.bar], [4, 90])
  const response = structuredClone(g.front.studio.recent[5]!)
  response.open = false
  response.metrics[hold.metric] = hold.bar - 1
  recordPublication(g, response)
  assert.ok(paused(g, 5))
  response.metrics[hold.metric] = hold.bar
  recordPublication(g, response)
  assert.equal(paused(g, 5), null)
  assert.equal(hold.closed, true)
})

test('竞争对手的供给上限限制份额，多轮溢出可以再分配，全球短缺时只计算真实服务量', () => {
  assert.deepEqual(
    distribute([7, 2, 1], [0.2, 0.4, 1]).map((v) => Math.round(v * 100)),
    [20, 40, 40],
  )
  assert.deepEqual(
    distribute([1, 1, 0], [0.1, 0.3, 10]).map((v) => Math.round(v * 100)),
    [25, 75, 0],
  )
  assert.deepEqual(distribute([2, 0], [0, 2]), [0, 0])
  const g = enter(),
    row = standing(g, g.player, market(g))
  assert.equal(row.routes[2]!.ok, true)
  assert.equal(row.routes[3]!.ok, true)
  g.labs[9]!.price = 2
  const after = act(g, { type: 'tick' }).front.finish.counts[9]!
  assert.deepEqual([after.points[2], after.peak[2]], [0, 2])
})

test('第 120 个月无人完成路线时综合计分，持有现金不足不能单凭份额获胜', () => {
  const g = campaign()
  const table = g.labs.map(() => ({ net: 0, share: 10 }))
  g.month = 119
  const lead = g.labs[1]!
  lead.cash = r.reserve - 1
  g.front.finish.counts[1]!.points[3] = r.hold
  decide(g, table)
  assert.equal(Boolean(g.end), false)
  g.month++
  g.labs[4]!.score = 99
  g.labs[1]!.score = 100
  g.front.finish.counts[4]!.opens = 4
  decide(g, table)
  assert.equal(g.front.finish.result, 4)
  assert.equal(g.end?.winner, 4)
})

test('旧全球竞赛从发布记录重建开源次数，保留战况，不倒扣费用。重复行动和异常倒计时拒绝读档', () => {
  const g = enter()
  const old = JSON.parse(JSON.stringify(g))
  old.front.revision = 6
  delete old.front.finish
  const migrated = read(old)
  assert.ok(live(migrated))
  assert.equal(migrated.front.revision, 7)
  assert.equal(migrated.front.finish.counts[9]!.opens, g.front.finish.counts[9]!.opens)
  assert.equal(migrated.front.finish.start, null)
  assert.deepEqual(migrated.labs, g.labs)
  assert.deepEqual(migrated.history, g.history)
  for (const apply of [
    (h: World) => h.front.finish.moves.push(h.front.finish.moves.at(-1)!),
    (h: World) => (h.front.finish.moves[0]!.at = 119),
    (h: World) => h.front.finish.counts[h.player]!.opens++,
    (h: World) => (h.front.finish.counts[5]!.peak[0] = 0),
    (h: World) => (h.front.finish.counts[h.player]!.peak[1] = 10),
    (h: World) => (h.front.finish.result = 0),
  ]) {
    const h = structuredClone(g)
    apply(h)
    assert.throws(() => read(h))
  }
})

test('预估和结算统一比较能力、当月份额、现金与阵营，日历只列公开可见的预计达标月份', () => {
  const g = enter(),
    a = g.labs[5]!,
    b = g.labs[9]!
  const share = market(g).map((row) => row.share)
  const forecasts = calendar(g).filter((e) => e.kind === 'finish' && e.estimated)
  assert.deepEqual(
    forecasts.map((e) => [e.month, e.title]),
    [
      [59, 'Mistral AI · 普惠算力'],
      [59, 'DeepSeek · AGI 验证'],
    ],
  )
  assert.equal(tieBreak(a, b, share).criterion, '模型能力')
  const f = act(g, challenge)
  assert.deepEqual(
    calendar(f)
      .filter((e) => e.kind === 'finish' && e.estimated)
      .map((e) => e.month),
    [59, 61],
  )
  b.score = a.score
  assert.equal(tieBreak(a, b, share).criterion, '市场份额')
  share[9] = share[5]!
  assert.equal(tieBreak(a, b, share).criterion, '现金储备')
  b.cash = a.cash
  assert.equal(tieBreak(a, b, share).criterion, '阵营顺序')
  assert.ok(tieBreak(a, b, share).order < 0)
})

test('竞争者能拦住接近市场胜利的对手，不把达到份额条件直接当胜利', () => {
  const { g } = run(4, 166, 'sales')
  assert.ok(g.front.finish.moves.some((m) => m.kind === 2 && m.target === g.player))
  assert.equal(g.end!.winner, 8)
  assert.equal(g.front.finish.result, 0)
  assert.deepEqual(read(g), g)
})

test('对手也能靠四类终局取胜，公开账本满足和玩家相同的门槛', () => {
  const examples = [
    [2, 42],
    [7, 383],
    [1, 259],
    [0, 42],
  ] as const
  for (const [i, [id, seed]] of examples.entries()) {
    const { g } = run(id, seed, 'wait')
    const who = g.end!.winner
    assert.ok(who >= 0 && who !== id)
    assert.equal(g.front.finish.result, i)
    assert.equal(g.front.finish.counts[who]!.points[i], paths[i]!.need)
    if (i === 1) assert.ok(g.front.finish.counts[who]!.opens >= r.editions)
    if (i === 2) assert.ok(g.front.clients.ledgers[who]!.delivered >= r.invoices)
    if (i === 3) assert.ok(g.labs[who]!.cash >= r.reserve)
    assert.deepEqual(read(g), g)
  }
})
test('扩张会提前见报并进入日历。对手可按轻量版门槛抢跑，预测不泄露评测抽样', () => {
  const samples: World[] = []
  run(0, 42, 'wait', false, 1, (g, a) => {
    if (a.type === 'tick' && live(g) && [13, 21, 22].includes(g.month)) samples.push(g)
  })
  const early = samples[0]!,
    plan = expansion(early)!
  assert.equal(plan.id, 9)
  assert.equal(plan.month, 16)
  assert.deepEqual(expansion(read(early)), plan)
  assert.ok(early.news.some((n) => n.id === 9 && n.text.includes('三个月后扩张')))
  assert.ok(
    calendar(early).some((n) => n.kind === 'peer' && n.lab === plan.id && n.month === plan.month),
  )
  const before = samples[1]!,
    next = samples[2]!
  const view = releaseProjection(before, before.labs[9]!)
  assert.ok(view?.lite)
  assert.equal(view.due, 22)
  assert.equal(next.front.studio.recent[9]!.month, 22)
  assert.equal(next.front.studio.recent[9]!.lite, true)
  assert.equal(expansion(start()), null)
})
