import { pending, qualifies } from '../packages/simulation/frontier/cycles.ts'
import {
  areas,
  nextRound,
  offers,
  ownPitch,
  quotePitch,
} from '../packages/simulation/frontier/markets.ts'
import { clientRules } from '../content/frontier/markets.ts'
import { myOffer, isOpen } from '../packages/simulation/frontier/supply.ts'
import { dataFor, outlook } from '../packages/simulation/frontier/release.ts'
import { campaign, step, type Game, type Action } from '../packages/simulation/game.ts'
import { live, maneuverQuote } from '../packages/simulation/frontier/race.ts'
import { installed, suggestBuild } from '../packages/simulation/compute.ts'
import { recommend } from '../packages/simulation/research.ts'
import { myBid, expert, deadline, terms } from '../packages/simulation/talent.ts'
import { labs } from '../content/labs.ts'
import { restore } from '../packages/simulation/save.ts'
import { strict as assert } from 'node:assert'
export const strategies = ['wait', 'rush', 'lab', 'sales'] as const
export type Policy = (typeof strategies)[number]
// Each policy sees what the player sees. Never inject money, technology or calendar progress.
export function run(player: number, seed: number, policy: Policy, verify = false, opening = 1) {
  let g: Game = campaign(player, seed, opening)
  let decisions = 0
  const act = (a: Action) => {
    const after = step(g, a)
    if (g !== after && a.type !== 'tick') decisions++
    g = after
    if (verify) assert.deepEqual(restore(JSON.stringify(g)), g)
  }
  const labsFirst = policy === 'lab',
    sales = policy === 'sales',
    rush = policy === 'rush'
  for (let n = 0; n < 500 && !g.end; n++) {
    if (!live(g)) throw Error('Lost campaign state')
    const me = g.labs[player]!
    if (g.event !== null) {
      act({ type: 'choose', value: g.event === 0 && me.cash >= 25 ? 1 : g.event === 2 ? 1 : 0 })
      continue
    }
    const poach = g.front.crew.incoming
    if (policy !== 'wait' && poach) {
      const term = me.leads.find((c) => c.id === poach.id)!.left
      act({
        type: 'retain',
        method: me.cash >= poach.price + 28 ? 'match' : term > 6 && g.month < 114 ? 'promise' : 'leave',
      })
      continue
    }
    if (me.progress >= 100 && labsFirst && me.cash > 18 && !dataFor(g).repair) {
      if (!dataFor(g).tested) act({ type: 'blind-test' })
      if (live(g) && outlook(g).signal === '盲测发现异常' && g.month < 119) {
        act({ type: 'delay' })
        continue
      }
    }
    if (me.progress >= 100) {
      act({ type: 'release', open: sales && me.cash > 30 })
      continue
    }
    if (policy !== 'wait') {
      const w = pending(g)
      if (w && w.plans[player] === -1) {
        const match = qualifies(g, w.kind, me)
        act({ type: 'respond', plan: me.cash > 31 && match ? 1 : me.cash < 22 || w.kind === 2 ? 2 : 0 })
      }
      if (labsFirst && me.cash > 43 && !dataFor(g).corpus && me.progress < 60)
        act({ type: 'corpus', choice: 2 })
      if (rush && me.progress >= 72 && g.front.firsts.length === me.tier && !dataFor(g).repair) {
        act({ type: 'lite' })
        continue
      }
      if (me.cash < 16 && me.funding < 3) act({ type: 'fund' })
      if ((rush || labsFirst) && me.allocation !== (me.cash < 24 ? 45 : 70))
        act({ type: 'allocate', value: me.cash < 24 ? 45 : 70 })
      if (sales && me.price !== 0) act({ type: 'price', value: 0 })
      if (sales && me.track !== 2) act({ type: 'track', value: 2 })
      if (labsFirst && !me.project && me.cash > 32) {
        const tech = recommend(me, 2)
        if (tech) act({ type: 'research', id: tech.id, policy: 1 })
      }
      if (live(g) && !g.end && g.front.move === null) {
        const choice = rush ? 0 : labsFirst ? 2 : 1
        if ((me.cash > 32 || (sales && me.progress >= 55)) && !maneuverQuote(g, choice).issue)
          act({ type: 'maneuver', choice })
      }
      if (g.labs[player]!.progress >= 100) continue
      if (me.cash > 52 && me.team < 36 && !sales) act({ type: 'team' })
      if (me.cash > 58 && installed(me) < (sales ? 896 : 768) && !me.facility.order) {
        const item = suggestBuild(g, me, sales)
        if (item) act({ type: 'order', item })
      }
      if (
        sales &&
        live(g) &&
        g.labs[player]!.cash > 54 &&
        !myOffer(g) &&
        isOpen(g.front.supply) &&
        g.front.supply.deadline === g.month + 1 &&
        installed(me) < 640
      )
        act({ type: 'futures', level: 4 })
      if (
        sales &&
        live(g) &&
        g.labs[player]!.cash > 21 &&
        !ownPitch(g) &&
        g.month + 1 === nextRound(g.month) &&
        g.month < 118
      ) {
        const world = g,
          due = g.month + 1
        const bids = areas(g.seed, due)
          .map((area) => {
            const row = quotePitch(world, { lab: player, deal: 1, area })
            const rival = offers(world, area).find((other) => !other.issue)?.score ?? 0
            return { ...row, gap: row.score - rival }
          })
          .filter((row) => !row.issue)
          .sort((a, b) => b.gap - a.gap)
        const best = bids[0]
        if (best) {
          const { area } = best.p
          const local =
            best.gap < 0 &&
            !best.factors.office &&
            best.gap + clientRules.localScore >= 0 &&
            world.front.clients.offices[player]!.length < clientRules.routeCap
          if (local) act({ type: 'office', area })
          if (local || best.gap >= 0) act({ type: 'pitch', area, deal: 1 })
        }
      }
      if (me.cash > 60 && me.leads.length < 2 && !myBid(g) && deadline(g.month) === 1) {
        const pick = g.hiring.pool
          .map(expert)
          .find((p) =>
            (sales ? ['demand', 'serving', 'revenue'] : ['speed', 'lab', 'power']).includes(p.role),
          )
        if (pick) {
          const premium = [0, 1, 2].find((k) => terms(g, { id: pick.id, lab: player, premium: k }).leads)
          if (premium !== undefined) act({ type: 'bid', id: pick.id, premium })
        }
      }
    }
    act({ type: 'tick' })
  }
  if (!g.end || !live(g)) throw Error('Stalled ' + [player, seed, policy, g.month])
  return { g, decisions }
}
if (import.meta.main) {
  const count = Number(process.argv[2] ?? 3)
  assert.ok(Number.isInteger(count) && count >= 1 && count <= 1000)
  for (const policy of strategies) {
    const totals = { runs: 0, wins: 0, first: 0, bankrupt: 0, months: 0, choices: 0 }
    const endings: Record<string, number> = {}
    for (let i = 0; i < count; i++)
      for (const [id] of labs.entries()) {
        const { g, decisions } = run(id, 42 + i * 31, policy, process.argv.includes('--check'))
        totals.runs++
        if (g.end!.winner === id) totals.wins++
        if (g.front.firsts[0]?.id === id) totals.first++
        if (g.end!.winner < 0) totals.bankrupt++
        totals.months += g.month
        totals.choices += decisions
        const reason = g.end!.reason
        endings[reason] = (endings[reason] ?? 0) + 1
      }
    console.log(
      policy,
      JSON.stringify({
        ...totals,
        months: +(totals.months / totals.runs).toFixed(1),
        choices: +(totals.choices / totals.runs).toFixed(1),
        endings,
      }),
    )
  }
}
