import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { medals, medalById } from '../content/medals.ts'
import { recruitment } from '../content/talent.ts'
import { expert } from '../packages/simulation/talent.ts'
import { progress } from '../packages/simulation/medals.ts'
import { step, start, type Game } from '../packages/simulation/game.ts'
import { restore } from '../packages/simulation/save.ts'
import { simulate } from '../tools/simulate.ts'
import { matureCampus } from '../tools/campus-fixture.ts'

function advance(game: Game) {
  let g = game
  for (let n = 0; n < 4; n++) {
    assert(!g.end)
    if (g.event !== null) g = step(g, { type: 'choose', value: g.event === 2 ? 1 : 0 })
    else if (g.labs[g.player]!.progress >= 100) g = step(g, { type: 'release', open: true })
    else return step(g, { type: 'tick' })
  }
  throw Error('推进停滞')
}
function team() {
  let g = start(8, 42, 0)
  for (let n = 0; n < 9; n++) {
    const leads = g.labs[8]!.leads
    if (n % 3 === 2) {
      const id = g.hiring.pool.find((id) => !leads.some((c) => expert(c.id).role === expert(id).role))
      assert(id)
      g = step(g, { type: 'bid', id, premium: recruitment.maxPremium })
    }
    if (n === 3) g = step(g, { type: 'assignment', id: leads[0]!.id })
    g = advance(g)
  }
  return g
}
function fields() {
  let g = start(0, 42, 0)
  for (const id of ['decoder', 'kv', 'distributed', 'eval']) {
    g = step(g, { type: 'research', id, policy: 0 })
    for (let n = 0; n < 12 && g.labs[0]!.project; n++) g = advance(g)
    if (g.event !== null) g = step(g, { type: 'choose', value: 0 })
    if (g.labs[0]!.progress >= 100) g = step(g, { type: 'release', open: true })
    assert(g.labs[0]!.known.includes(id))
  }
  return g
}
const region = () => step(start(), { type: 'tender', region: 'singapore', amount: 14 })

test('四组徽章都能在实战获得，每个稳定标识对应一枚独立的透明模型图', async () => {
  const runs = [
    team(),
    fields(),
    region(),
    matureCampus(),
    simulate(0, 42, 'tech', 'depth', 2),
    simulate(8, 42, 'market'),
  ]
  const earned = new Set(runs.flatMap((g) => g.awards.map((a) => a.id)))
  assert.deepEqual(earned, new Set(medalById.keys()))
  assert.equal(medalById.size, medals.length)
  assert.equal(new Set(medals.map((m) => m.art)).size, medals.length)
  for (const g of runs) assert.deepEqual(restore(JSON.stringify(g)), g)
  for (const { art } of medals) {
    const image = await sharp('assets/runtime/medals/medals-' + art + '.webp').metadata()
    assert.deepEqual([image.width, image.height, image.hasAlpha], [324, 324, true])
  }
})
test('一轮带教和第三名专家同月分别记功，解约后保留，下一轮不重复', () => {
  let g = team()
  assert.equal(progress(g).mentor, 0)
  assert.deepEqual(g.awards.slice(-2), [
    { id: 'mentor', month: 9 },
    { id: 'trio', month: 9 },
  ])
  g = step(g, { type: 'dismiss', id: g.labs[8]!.leads[2]!.id })
  assert.equal(progress(g).trio, 2)
  for (let n = 0; n < 6; n++) g = advance(g)
  assert.deepEqual(
    g.awards.filter((a) => a.id === 'mentor' || a.id === 'trio'),
    [
      { id: 'mentor', month: 9 },
      { id: 'trio', month: 9 },
    ],
  )
})
test('一月签约当天达成，落标、租云与建设中不会计作装机。里程碑不影响现金和事件', () => {
  const before = start()
  assert.deepEqual(step(before, { type: 'tender', region: 'singapore', amount: 13 }).awards, [])
  assert.deepEqual(step(before, { type: 'rent' }).awards, [])
  assert.deepEqual(step(before, { type: 'order', item: 'v100' }).awards, [])
  const g = region()
  assert.deepEqual(g.awards, [{ id: 'regional', month: 0 }])
  const parallel = { ...g, awards: [] }
  const a = advance(g),
    b = advance(parallel)
  assert.deepEqual({ ...a, awards: [] }, b)
  assert.deepEqual(before.awards, [])
  let expired = g
  for (let n = 0; n < 6; n++) expired = advance(expired)
  assert.equal(progress(expired).regional, 0)
  assert.deepEqual(restore(JSON.stringify(expired)).awards, g.awards)
  const legacy = restore(JSON.stringify({ ...expired, version: 7, awards: undefined }))
  assert.deepEqual(legacy.awards, [])
})
test('旧档按迁移月补记仍成立的条件，拒绝重复、未知、倒序、未来日期和伪终局记录', () => {
  const g = matureCampus()
  const legacy = restore(JSON.stringify({ ...g, version: 7, awards: undefined }))
  assert.equal(legacy.version, 8)
  assert.deepEqual(new Set(legacy.awards.map((a) => a.id)), new Set(g.awards.map((a) => a.id)))
  assert(legacy.awards.every((a) => a.month === g.month))
  assert.deepEqual(restore(JSON.stringify(legacy)), legacy)
  for (const awards of [
    [g.awards[0], g.awards[0]],
    [...g.awards].reverse(),
    [{ id: 'champion', month: g.month }],
    [{ id: 'unknown', month: 0 }],
    [{ id: 'online', month: -1 }],
    [{ id: 'online', month: g.month + 1 }],
  ])
    assert.throws(() => restore(JSON.stringify({ ...g, awards })))
})
