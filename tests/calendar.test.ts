import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calendar, horizon } from '../packages/simulation/calendar.ts'
import { limit, start, step, type Game } from '../packages/simulation/game.ts'
import { releaseProjection } from '../packages/simulation/competition.ts'
import { sign } from '../packages/simulation/talent.ts'
import { hasAccess, installed, proposal } from '../packages/simulation/compute.ts'
import { activeLease } from '../packages/simulation/tenders.ts'
import { matureCampus } from '../tools/campus-fixture.ts'
const tick = (g: Game) => step(g, { type: 'tick' })

test('经营日历列出当前公开信息，截止在签约前一月，报价与交付可核对', () => {
  let g = start()
  g = step(g, { type: 'bid', id: g.hiring.pool[0]!, premium: 4 })
  g = step(g, { type: 'order', item: 'v100' })
  g = step(g, { type: 'research', id: 'decoder', policy: 0 })
  const before = structuredClone(g)
  const rows = calendar(g, 4)
  assert.deepEqual(g, before)
  assert.deepEqual(
    rows.slice(0, 6).map((r) => [r.month, r.title]),
    [
      [0, '区域竞价开放'],
      [1, 'V100 投运'],
      [2, '区域竞价截止'],
      [2, '季度竞聘截止'],
      [3, 'Decoder-only 完成'],
      [3, '季度签约'],
    ],
  )
  assert.equal(rows.find((r) => r.kind === 'peer')!.month, releaseProjection(g, g.labs[4]!)!.due)
  assert.equal(rows.find((r) => r.kind === 'model')!.month, releaseProjection(g, g.labs[0]!)!.due)
  assert(rows.filter((e) => e.kind === 'peer' || e.kind === 'model').every((r) => r.estimated))
  assert.equal(
    calendar(g, 0).some((e) => e.kind === 'peer'),
    false,
  )
  assert.deepEqual(calendar(g, 4), rows)
  assert(!JSON.stringify(rows).includes('counter'))
  assert(!calendar(step(g, { type: 'cancel-order' })).some((e) => e.title === 'V100 投运'))
  g = tick(g)
  assert.equal(installed(g.labs[0]!), 384)
  g = tick(g)
  assert(
    calendar(g).some((e) => e.month === g.month && e.title === '季度竞聘截止' && e.note.includes('凯')),
  )
  g = tick(g)
  assert.deepEqual(g.labs[0]!.known, ['decoder'])
  assert.equal(g.labs[0]!.leads[0]!.id, 'kai')
})

test('路线、资金不足、提前供应与折扣报告沿用当前规则，不显示已开放的采购', () => {
  const game = matureCampus()
  const stages = calendar(game).filter((r) => r.kind === 'science')
  assert.equal(stages.length, 3)
  assert.deepEqual(
    stages.map((r) => [r.month, !!r.estimated]),
    [
      [54, false],
      [57, true],
      [61, true],
    ],
  )
  // The A100 arrives with the first completion, before the next research quote is fixed.
  let replay = game
  const actual: number[] = []
  for (let i = 0; i < 20 && replay.month < 61 && !replay.end; i++) {
    const lab = replay.labs[replay.player]!
    replay = step(
      replay,
      replay.event !== null
        ? { type: 'choose', value: 0 }
        : lab.progress >= 100
          ? { type: 'release', open: true }
          : { type: 'tick' },
    )
    if (replay.labs[replay.player]!.known.length > lab.known.length) actual.push(replay.month)
  }
  assert.deepEqual(
    actual,
    stages.map((s) => s.month),
  )
  const g = start(2)
  g.month = 26
  const me = g.labs[2]!
  const a100 = () => calendar(g).filter((e) => e.title.startsWith('A100'))
  assert.equal(a100()[0]!.month, 36)
  assert(a100()[0]!.note.includes('$' + proposal(g, me, 'a100').order.cost.toFixed(1) + 'M'))
  me.project = { id: 'bf16', left: 2, total: 3, policy: 1 }
  assert.equal(a100()[0]!.month, 28)
  const h = tick(tick(g))
  assert(hasAccess(h, h.labs[2]!, 'a100'))
  assert(!calendar(h).some((e) => e.title.startsWith('A100')))
  const poor = start()
  poor.labs[0]!.cash = 21
  const waiting = step(poor, { type: 'schedule', id: 'moe', policy: 1, reserve: 20 })
  assert.deepEqual(
    calendar(waiting)
      .filter((e) => e.kind === 'science')
      .map((e) => e.title),
    ['研究路线待款'],
  )
  poor.labs[0]!.cash = 0
  poor.labs[0]!.allocation = 100
  assert.equal(calendar(poor).find((e) => e.kind === 'capital')?.month, 0)
  assert(tick(poor).end)
})

test('带教、合同和区域租约保留决策窗口，续约后立即刷新，短租到期互不覆盖', () => {
  const initial = start()
  const l = initial.labs[0]!
  l.known.push('cloud')
  const id = 'kai'
  l.leads = [{ ...sign(id), left: 7, mentor: true, coached: 5 }]
  let g = step(step(initial, { type: 'rent' }), { type: 'tender', amount: 13, region: 'singapore' })
  assert.equal(activeLease(g)?.owner, 4)
  const rows = calendar(g)
  assert.deepEqual(
    rows.filter((e) => e.title.includes('带教结业')).map((e) => e.month),
    [1, 7],
  )
  assert.deepEqual(
    rows.filter((e) => e.title.includes('续约')).map((e) => e.month),
    [1, 6],
  )
  assert.deepEqual(
    rows.filter((e) => e.kind === 'lease').map((e) => e.month),
    [6, 6, 8, 12],
  )
  assert.equal(rows.find((e) => e.title.includes('云算力'))?.month, 3)
  g = tick(g)
  assert(g.labs[0]!.team > l.team)
  assert(!calendar(step(g, { type: 'renew', id })).some((e) => e.title.includes('续约')))
  assert(!calendar(step(g, { type: 'assignment', id })).some((e) => e.title.includes('带教结业')))
  g = tick(tick(g))
  assert.equal(g.labs[0]!.facility.cloud, 0)
  assert.equal(activeLease(g)?.lease.left, 3)
})

test('日历只展示当前及未来十二个月，最终月仅结算，退场后无日程', () => {
  const g = start()
  for (let month = 0; month < limit; month++) {
    g.month = month
    const rows = calendar(g)
    assert.equal(horizon(g), Math.min(month + 12, limit))
    assert(
      rows.every(
        (r, i) => r.month >= month && r.month <= horizon(g) && (!i || r.month >= rows[i - 1]!.month),
      ),
    )
    assert(rows.every((r) => r.month !== limit || r.title === '十年竞赛结算'))
    assert(rows.every((r) => !r.title.includes('签约') || r.month !== limit))
  }
  assert.deepEqual(
    calendar(g).map((e) => e.title),
    ['最后决策月', '十年竞赛结算'],
  )
  const end = tick(g)
  assert(end.end)
  assert.deepEqual(calendar(end), [])
})
