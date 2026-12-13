import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { experts, expertById, levels, professions, recruitment } from '../content/talent.ts'
import { byId } from '../content/tech.ts'
import { start, step, market, rate, type Game } from '../packages/simulation/game.ts'
import {
  sign,
  fee,
  bidFor,
  contenders,
  myBid,
  hiring,
  contribution,
  expert,
  terms,
  fit,
  staff,
  wages,
  peopleMonth,
  renewFee,
  output,
} from '../packages/simulation/talent.ts'
import { quote } from '../packages/simulation/research.ts'
import { cluster } from '../packages/simulation/compute.ts'
import { restore } from '../packages/simulation/save.ts'

const tick = (g: Game) => step(g, { type: 'tick' })
const saved = (g: Game) => restore(JSON.stringify(g))

test('18 个原创专家头像互不相同，技能和各等级完整，每季名单可复现且优先不同方向', async () => {
  assert.equal(expertById.size, 18)
  const files = new Set()
  for (const p of experts) {
    const bytes = await readFile('assets/runtime/portraits/portraits-' + p.art + '.webp')
    const { width, height, hasAlpha } = await sharp(bytes).metadata()
    assert.equal(width, 444)
    assert.equal(height, width)
    assert.ok(hasAlpha && bytes.length < 36000)
    files.add(bytes.toString('base64'))
  }
  assert.equal(files.size, experts.length)
  for (const role in professions)
    assert.deepEqual(
      experts
        .filter((p) => p.role === role)
        .map((p) => p.level)
        .sort(),
      [0, 1, 2],
    )
  const seen = new Set()
  for (let n = 0; n < 120; n += 3) {
    const { pool } = hiring(98, n)
    assert.equal(new Set(pool.map((id) => expert(id).role)).size, 4)
    assert.deepEqual(hiring(98, n + 2).pool, pool)
    pool.forEach((id) => seen.add(id))
  }
  assert.equal(seen.size, experts.length)
})

test('每家一份意向，改价或改投只付差额，撤回全退，非法输入不动资金', () => {
  let g = start()
  const id = g.hiring.pool[0]!
  const other = g.hiring.pool[1]!
  for (const [key, premium] of [
    ['not-real', 1],
    [id, -1],
    [id, 0.8],
    [id, 8],
  ] as const)
    assert.deepEqual(step(g, { type: 'bid', id: key, premium }), g)
  g = step(g, { type: 'bid', id, premium: 2 })
  assert.equal(g.labs[0]!.cash, 80 - fee(myBid(g)!))
  assert.deepEqual(step(g, { type: 'bid', id, premium: 2 }), g)
  const noFunds = saved(g)
  noFunds.labs[0]!.cash = 0
  assert.deepEqual(step(noFunds, { type: 'bid', id, premium: 3 }), noFunds)
  g = step(g, { type: 'bid', id: other, premium: 1 })
  assert.equal(g.hiring.bids.length, 1)
  assert.equal(g.labs[0]!.cash, 80 - fee(myBid(g)!))
  assert.equal(contenders(g, id).length, 0)
  g = step(g, { type: 'withdraw' })
  assert.deepEqual(g.hiring.bids, [])
  assert.equal(g.labs[0]!.cash, 80)
  assert.equal(fee({ lab: 6, id, premium: 2 }), fee({ lab: 0, id, premium: 2 }) * 0.5)
})

test('季度结算同分按递交顺序，匹配可逆转，落选者退款，重载不会重复签约', () => {
  const g = start()
  g.month = 2
  g.hiring.pool = ['kai', 'lan', 'lin', 'ava']
  const bid = { id: 'kai', premium: 1, lab: 0 }
  assert.ok(bidFor(g, bid) && bidFor(g, { ...bid, lab: 1 }))
  assert.equal(contenders(g, bid.id)[0]!.lab, 0)
  assert.ok(terms(g, bid).leads)
  const winner = tick(g)
  assert.equal(winner.labs[0]!.leads[0]!.id, bid.id)
  assert.equal(winner.labs[1]!.leads.length, 0)
  assert.equal(winner.hiring.bids.length, 0)
  assert.ok(!winner.hiring.pool.includes(bid.id))
  assert.deepEqual(tick(saved(g)), winner)
  g.labs[1]!.tier = 1
  assert.ok(fit(g.labs[1]!, expert(bid.id)) > 0)
  const lost = tick(g)
  assert.equal(lost.labs[1]!.leads[0]!.id, bid.id)
  assert.equal(lost.labs[0]!.leads.length, 0)
  assert.equal(lost.labs[0]!.cash, g.labs[0]!.cash + market(g)[0]!.net + fee(bid))
  assert.ok(lost.news.some((n) => n.text.includes('已退回')))
  assert.deepEqual(saved(lost), lost)
  const actual = tick(tick(start()))
  assert.ok(actual.hiring.bids.length > 0 && actual.hiring.bids.every((b) => b.lab !== actual.player))
})

test('六个岗位分别改变训练、科研、能耗、推理、收入和吸引力，带教期间专项暂停', () => {
  for (const p of experts) {
    const g = start()
    const l = g.labs[0]!
    const contract = sign(p.id)
    l.leads = [contract]
    assert.equal(contribution(l, p.role), output(p))
    const active = {
      speed: rate(l),
      lab: quote(g, l, byId.get('moe')!).months,
      power: cluster(l).request,
      serving: cluster(l).service,
      revenue: market(g)[0]!.income,
      demand: market(g)[0]!.share,
    }
    contract.mentor = true
    assert.equal(contribution(l, p.role), 0)
    switch (p.role) {
      case 'speed':
        assert.ok(active.speed > rate(l))
        break
      case 'lab':
        assert.ok(active.lab < quote(g, l, byId.get('moe')!).months)
        break
      case 'power':
        assert.ok(active.power < cluster(l).request)
        break
      case 'serving':
        assert.ok(active.serving > cluster(l).service)
        break
      case 'revenue':
        assert.ok(active.revenue > market(g)[0]!.income)
        break
      case 'demand':
        assert.ok(active.demand > market(g)[0]!.share)
        break
    }
  }
})

test('带教积累、成长、续约和到期的效果及薪酬可重放', () => {
  let g = start()
  const id = 'rui'
  const p = expert(id)
  g.labs[0]!.leads = [sign(id)]
  g = step(g, { type: 'assignment', id })
  const update = () => {
    g.month++
    peopleMonth(g, () => {})
    g = saved(g)
  }
  for (let i = 0; i < 5; i++) update()
  assert.equal(g.labs[0]!.team, 24)
  g = step(g, { type: 'assignment', id })
  update()
  assert.equal(g.labs[0]!.team, 24)
  assert.equal(contribution(g.labs[0]!, p.role), output(p) + 2)
  g = step(g, { type: 'assignment', id })
  update()
  assert.equal(g.labs[0]!.team, 24 + levels[p.level].mentored)
  assert.equal(staff(g.labs[0]!), 29)
  assert.equal(wages(g.labs[0]!), 28 * 0.07 + levels[p.level].salary)
  assert.deepEqual(step(g, { type: 'renew', id }), g)
  while (g.month < 12) update()
  const renewed = step(g, { type: 'renew', id })
  assert.equal(renewed.labs[0]!.cash, g.labs[0]!.cash - renewFee(g.labs[0]!, id))
  assert.equal(renewed.labs[0]!.leads[0]!.left, 24)
  assert.deepEqual(saved(renewed), renewed)
  assert.deepEqual(step(renewed, { type: 'renew', id }), renewed)
  while (g.month < 18) update()
  assert.equal(g.labs[0]!.leads.length, 0)
  assert.equal(wages(g.labs[0]!), g.labs[0]!.team * 0.07)
  assert.equal(output(p, 250), output(p, 18))
})

test('从 v3 载入时无在岗专家，保留原团队；重复人物、冲突意向、无效合同被拦截', () => {
  const g = start()
  const { hiring: _, ...rest } = g
  const legacy = { ...rest, version: 3, labs: g.labs.map(({ leads: _, ...l }) => l) }
  assert.deepEqual(restore(JSON.stringify(legacy)), g)
  const invalid = (patch: (state: Game) => void) => {
    const state = structuredClone(g)
    patch(state)
    assert.throws(() => saved(state))
  }
  invalid((state) => state.labs[0]!.leads.push(sign(state.hiring.pool[1]!)))
  invalid((state) => (state.hiring.pool[0] = 'unknown'))
  invalid((state) => (state.hiring.pool[1] = state.hiring.pool[0]!))
  invalid((state) => state.labs[1]!.leads.push({ ...sign('rui'), months: 3 }))
  invalid((state) => state.labs[1]!.leads.push({ ...sign('rui'), left: 17 }))
  invalid((state) => state.hiring.bids.push({ lab: 0, premium: 0, id: 'rui' }))
  invalid((state) =>
    state.hiring.bids.push(...state.hiring.pool.map((id) => ({ lab: 1, premium: 0, id }))),
  )
  const full = start()
  full.labs[0]!.leads = experts
    .filter((p) => !g.hiring.pool.includes(p.id))
    .slice(0, recruitment.slots)
    .map((p) => sign(p.id))
  assert.deepEqual(step(full, { type: 'bid', id: full.hiring.pool[0]!, premium: 0 }), full)
})

test('仅可解约自己的有效合同，结清一次补偿，工资和席位立刻释放', () => {
  const g = start()
  const l = g.labs[0]!
  l.leads = [sign('rui')]
  const fail = saved(g)
  fail.labs[0]!.cash = 0
  const leave = { type: 'dismiss', id: 'rui' } as const
  assert.deepEqual(step(fail, leave), fail)
  const left = step(g, leave)
  assert.equal(left.labs[0]!.cash, l.cash - levels[2].salary * 2)
  assert.equal(left.labs[0]!.leads.length, 0)
  assert.equal(wages(left.labs[0]!), l.team * 0.07)
  assert.ok(!left.hiring.pool.includes(leave.id))
  assert.deepEqual(step(left, leave), left)
  assert.deepEqual(saved(left), left)
})
