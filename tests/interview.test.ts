import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { experts, levels, recruitment as rules } from '../content/talent.ts'
import { labs } from '../content/labs.ts'
import { limit, market, rate, start, step } from '../packages/simulation/game.ts'
import { cluster } from '../packages/simulation/compute.ts'
import { bidFor, contenders, expert, fit, sign, wages } from '../packages/simulation/talent.ts'
import { interviewOffer, interviewPlan } from '../packages/simulation/interview.ts'
import { assembleInterview } from '../packages/renderer/interviewModel.ts'

const kai = expert('kai')
test('凯的面谈在同分时让先递交者领先，填入建议不扣款，签约与分工收益一致', () => {
  let g = step(start(), { type: 'tick' })
  const before = structuredClone(g)
  const quote = interviewOffer(g, kai)!
  assert.deepEqual(quote.rivals, [{ lab: 9, premium: 0, fit: 0, score: 0 }])
  assert.equal(quote.offers[0]!.leads, false)
  assert.equal(quote.best!.premium, 1)
  assert.equal(quote.best!.cost, 9)
  assert.equal(quote.scheduled, 3)
  const plan = interviewPlan(g, kai)
  assert.equal(plan.match.next, 1)
  assert.equal(plan.start, 3)
  assert.equal(plan.end, 21)
  assert.equal(plan.first, 9)
  assert.equal(plan.graduates, 9)
  assert.deepEqual(plan.promotion, { month: 9, percent: 20 })
  assert.deepEqual(g, before)
  g = step(g, { type: 'bid', id: kai.id, premium: quote.best!.premium })
  assert.equal(g.labs[0]!.cash, before.labs[0]!.cash - 9)
  const renewed = interviewOffer(g, kai)!.best!
  assert.equal(renewed.due, 0)
  assert(renewed.held && !renewed.issue)
  g = step(step(g, { type: 'tick' }), { type: 'tick' })
  assert.equal(g.month, 3)
  assert.equal(interviewOffer(g, kai), null)
  const next = interviewPlan(g, kai)
  assert.deepEqual(next.assigned, sign(kai.id))
  assert.equal(next.specialist.net, market(g)[0]!.net)
  assert.equal(next.specialist.service, cluster(g.labs[0]!).serviceUsed)
  const mentor = step(g, { type: 'assignment', id: kai.id })
  assert.equal(next.mentor.net, market(mentor)[0]!.net)
  assert.equal(next.mentor.service, cluster(mentor.labs[0]!).serviceUsed)
  assert(next.mentor.service < next.specialist.service)
  assert.equal(next.specialist.pay, next.mentor.pay)
})

test('所有实验室和专家组合逐档核对实付、分工、匹配与真实竞聘结果', () => {
  for (const [player] of labs.entries())
    for (const p of experts) {
      const g = start(player)
      g.hiring.pool = [p.id]
      const rival = (player + 1) % labs.length
      assert(bidFor(g, { lab: rival, id: p.id, premium: 2 }))
      const before = structuredClone(g)
      const offer = interviewOffer(g, p)!
      const plan = interviewPlan(g, p)
      assert.deepEqual(g, before)
      assert.equal(offer.offers.length, rules.maxPremium + 1)
      assert.equal(plan.match.score, fit(g.labs[player]!, p))
      assert.equal(plan.match.next === null, plan.match.score === 3)
      if (plan.match.next != null) assert(plan.match.next > plan.match.value)
      const expected = Math.max(0, 3 + fit(g.labs[rival]!, p) - plan.match.score)
      assert.equal(offer.best?.premium, expected > rules.maxPremium ? undefined : expected)
      for (const option of offer.offers) {
        const trial = structuredClone(g)
        assert(bidFor(trial, { lab: player, id: p.id, premium: option.premium }))
        assert.equal(option.leads, contenders(trial, p.id)[0]!.lab === player)
        assert.equal(option.cost, (levels[p.level].bonus + option.premium) * (player === 6 ? 0.5 : 1))
        assert.equal(trial.labs[player]!.cash, before.labs[player]!.cash - option.due)
      }
      const me = g.labs[player]!
      const contract = sign(p.id)
      me.leads.push(contract)
      for (const mentor of [false, true]) {
        contract.mentor = mentor
        const result = mentor ? plan.mentor : plan.specialist
        assert.equal(result.monthly, rate(me))
        assert.equal(result.pay, wages(me))
        assert.equal(result.net, market(g)[player]!.net)
        assert.equal(result.demand, cluster(me).request)
      }
    }
})

test('保留原报价优先级，扣除预付差额，识别满员、缺钱及无法超越的对手', () => {
  const g = start()
  const me = g.labs[0]!
  assert(bidFor(g, { id: kai.id, lab: 0, premium: 1 }))
  assert(bidFor(g, { id: kai.id, lab: 1, premium: 1 }))
  assert(interviewOffer(g, kai)!.best!.held)
  const other = interviewOffer(g, expert('lan'))!
  assert.equal(other.best!.due, other.best!.cost - 9)
  assert(bidFor(g, { id: kai.id, lab: 1, premium: rules.maxPremium }))
  assert.equal(interviewOffer(g, kai)!.best, null)
  me.tier = 3
  const best = interviewOffer(g, kai)!.best!
  assert.equal(best.premium, 3)
  assert.equal(best.due, 2)
  assert.equal(interviewPlan(g, kai).match.next, null)
  me.cash = 1
  assert.equal(interviewOffer(g, kai)!.best!.issue, '签约金不足')
  me.leads = experts
    .filter((p) => p.id !== kai.id)
    .slice(0, rules.slots)
    .map((p) => sign(p.id))
  assert(interviewPlan(g, kai).full)
  assert.equal(interviewOffer(g, kai)!.best!.issue, '席位已满')
})

test('带教保留未满一期的进度，预测受合同和战役结束限制', () => {
  const g = start()
  g.month = limit - 1
  assert(interviewOffer(g, kai)!.lastRound)
  const candidate = interviewPlan(g, kai)
  assert.equal(candidate.first, null)
  assert.equal(candidate.graduates, 0)
  assert.equal(candidate.available, 0)
  const contract = { ...sign(kai.id), coached: 5, months: 5, left: 13 }
  g.labs[0]!.leads.push(contract)
  const plan = interviewPlan(g, kai)
  assert.equal(plan.available, 1)
  assert.equal(plan.graduates, 3)
  assert.equal(plan.first, limit)
  assert.equal(plan.promotion, null)
  g.month = 17
  contract.months = 17
  contract.left = 1
  assert.equal(interviewPlan(g, kai).graduates, 3)
  assert.equal(interviewPlan(g, kai).promotion, null)
  contract.coached = 4
  assert.equal(interviewPlan(g, kai).first, null)
})

test('18 名原创专家与面谈室可解码，眨眼和转头仅作用于本次会面，静态前后景同尺寸', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const signatures = new Set<string>()
  async function scene(path: string, maxSize: number) {
    const data = await readFile('assets/runtime/' + path + '.glb')
    assert(data.length < maxSize)
    signatures.add(createHash('sha256').update(data).digest('hex'))
    return (await loader.parseAsync(Uint8Array.from(data).buffer, '')).scene
  }
  const room = await scene('interview/office', 265000)
  assert.equal(experts.length, 18)
  assert.equal(new Set(experts.map((p) => p.introduction)).size, experts.length)
  for (const { art, introduction } of experts) {
    assert(introduction.trim().length > 8)
    const source = await scene('cast/expert-' + art, 185000)
    const item = assembleInterview(room, source, art)
    const id = art - 1
    const head = item.model.getObjectByName('Head' + id)!
    const eyes = item.model.getObjectByName('Eyes' + id)!
    assert(item.model.getObjectByName('Body' + id))
    assert.equal(eyes.parent, head)
    assert.equal(head.position.y, 0.707)
    const rest = head.rotation.y
    item.pose(2.24 - art * 0.057, 1, 1)
    assert(head.rotation.y > rest + 0.18)
    assert(head.rotation.x > 0.08)
    assert(eyes.scale.y < 0.08)
    assert.equal(source.getObjectByName('Eyes' + id)!.scale.y, 1)
    assert.notEqual(source.getObjectByName('Eyes' + id)!.parent!.name, head.name)
    item.pose(0, 0, 0)
    assert.equal(eyes.scale.y, 1)
    item.dispose()
  }
  assert.equal(signatures.size, experts.length + 1)
  for (const n of [1, 2]) {
    const meta = await sharp('assets/runtime/interview/interview-' + n + '.webp').metadata()
    assert.deepEqual([meta.width, meta.height], [844, 648])
    if (n === 2) assert(meta.hasAlpha)
  }
})
