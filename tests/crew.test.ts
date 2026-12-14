import test from 'node:test'
import assert from 'node:assert/strict'
import { campaign, step, start, type Action, type Game } from '../packages/simulation/game.ts'
import { live, type World } from '../packages/simulation/frontier/race.ts'
import { career, employer, approachQuote, followers } from '../packages/simulation/frontier/people.ts'
import { experts } from '../content/talent.ts'
import { aspirations, talentRules } from '../content/frontier/people.ts'
import { restore } from '../packages/simulation/save.ts'
const load = (g: unknown) => restore(JSON.stringify(g))
const act = (g: Game, a: Action) => {
  const next = step(g, a)
  assert.ok(live(next))
  assert.deepEqual(load(next), next)
  return next
}
function until(g: World, month: number, open = false) {
  for (let i = 0; i < 100 && g.month < month && !g.end; i++)
    g = act(
      g,
      g.event !== null
        ? { type: 'choose', value: 1 }
        : g.labs[g.player]!.progress >= 100
          ? { type: 'release', open }
          : { type: 'tick' },
    )
  assert.equal(g.month, month)
  return g
}
function deal() {
  const g = until(act(campaign(), { type: 'bid', id: 'kai', premium: 5 }), 7)
  assert.equal(g.front.crew.incoming!.id, 'kai')
  return g
}
test('timed retention is paid by both sides and a promise is settled by commercial launch', () => {
  const g = deal(),
    d = g.front.crew.incoming!
  const saved = act(g, { type: 'retain', method: 'match' })
  assert.equal(g.labs[0]!.cash - saved.labs[0]!.cash, d.price)
  assert.equal(saved.labs[d.lab]!.cash, g.labs[d.lab]!.cash + d.price)
  assert.ok(career(saved, 'kai').trust > career(g, 'kai').trust)
  const pledged = act(g, { type: 'retain', method: 'promise' })
  assert.equal(step(pledged, { type: 'dismiss', id: 'kai' }), pledged)
  assert.equal(pledged.front.crew.promises.length, 1)
  const kept = until(pledged, 9)
  assert.equal(employer(kept, 'kai')!.id, 0)
  assert.equal(kept.front.crew.promises.length, 0)
  assert.ok(kept.front.log.some((t) => t.text.includes('履行')))
  const broken = until(pledged, 13, true)
  assert.equal(employer(broken, 'kai'), undefined)
  assert.ok(broken.front.crew.startups.some((s) => s.id === 'kai' && !s.backed))
  assert.ok(!broken.hiring.pool.includes('kai'))
})
test('unanswered offer transfers the actual expert, staff and remaining contract exactly once', () => {
  const g = deal(),
    d = g.front.crew.incoming!
  const left = act(g, { type: 'retain', method: 'leave' })
  const n = followers(g, 'kai')
  assert.equal(left.labs[0]!.team, g.labs[0]!.team - n)
  assert.equal(left.labs[d.lab]!.team, g.labs[d.lab]!.team + n)
  assert.equal(employer(left, 'kai')!.id, d.lab)
  const elapsed = until(g, d.due)
  assert.equal(employer(elapsed, 'kai')!.id, d.lab)
  assert.equal(elapsed.labs.flatMap((l) => l.leads).filter((c) => c.id === 'kai').length, 1)
  assert.equal(elapsed.front.crew.incoming, null)
  assert.equal(step(elapsed, { type: 'retain', method: 'match' }), elapsed)
})
test('competing for a lateral hire supports refusal, counter offers and joint projects', () => {
  const g = act(deal(), { type: 'retain', method: 'match' })
  assert.equal(step(g, { type: 'approach', id: 'unknown', premium: 0 }), g)
  assert.equal(approachQuote(g, 'kai', 1), null)
  const low = until(act(g, { type: 'approach', id: 'wen', premium: 0 }), 9)
  const high = until(act(g, { type: 'approach', id: 'wen', premium: 2 }), 9)
  assert.notEqual(employer(low, 'wen')!.id, 0)
  assert.equal(employer(high, 'wen')!.id, 0)
  const rival = until(act(g, { type: 'approach', id: 'ava', premium: 1 }), 9)
  assert.ok(rival.front.log.some((t) => t.text.includes('追加') && t.kind === 'talent'))
  const pair = act(high, { type: 'joint', a: 'kai', b: 'wen' })
  assert.equal(step(pair, { type: 'joint', a: 'kai', b: 'wen' }), pair)
  assert.ok(until(pair, 10).labs[0]!.progress > until(high, 10).labs[0]!.progress)
})
test('sponsored spinouts exclude founders from the pool and pay a single dividend', () => {
  const g = act(deal(), { type: 'retain', method: 'match' })
  const spin = act(g, { type: 'incubate', id: 'kai' })
  assert.equal(spin.front.crew.startups.length, 1)
  assert.equal(spin.labs[0]!.cash, g.labs[0]!.cash - talentRules.privateFund)
  const later = until(spin, 15)
  assert.equal(later.front.crew.startups.length, 0)
  assert.equal(later.front.log.filter((t) => t.text.includes('投资分红')).length, 1)
})
test('career records reject stale or duplicate identities while classic contracts remain supported', () => {
  assert.deepEqual(Object.keys(aspirations).sort(), experts.map((e) => e.id).sort())
  const legacy = start()
  assert.equal(step(legacy, { type: 'incubate', id: 'kai' }), legacy)
  const g = deal(),
    crew = g.front.crew
  for (const invalid of [
    { careers: [] },
    { incoming: { ...crew.incoming, lab: 0 } },
    { incoming: { ...crew.incoming, due: g.month } },
    { startups: [{ id: 'kai', until: 10, count: 2, backed: false }] },
  ]) {
    assert.throws(() => load({ ...g, front: { ...g.front, crew: { ...crew, ...invalid } } }))
  }
  const old = JSON.parse(JSON.stringify(g))
  delete old.front.crew
  old.front.revision = 3
  assert.equal(load(old).front!.crew.careers.length, experts.length)
})
