import { finishBoard, quoteFinal, used } from '../packages/simulation/frontier/finale.ts'
import { byId } from '../content/tech.ts'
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
import { market, campaign, step, type Game, type Action } from '../packages/simulation/game.ts'
import { live, maneuverQuote } from '../packages/simulation/frontier/race.ts'
import { installed, suggestBuild } from '../packages/simulation/compute.ts'
import { pathway } from '../packages/simulation/research.ts'
import { myBid, expert, deadline, terms } from '../packages/simulation/talent.ts'
import { labs } from '../content/labs.ts'
import { restore } from '../packages/simulation/save.ts'
import { strict as assert } from 'node:assert'
export const strategies = ['wait', 'rush', 'lab', 'sales', 'open', 'market'] as const
export type Policy = (typeof strategies)[number]
// Each policy sees what the player sees. Never inject money, technology or calendar progress.
export function run(
  player: number,
  seed: number,
  policy: Policy,
  verify = false,
  opening = 1,
  observe?: (g: Game, a: Action) => void,
) {
  let g: Game = campaign(player, seed, opening)
  let decisions = 0
  const act = (a: Action) => {
    observe?.(g, a)
    const after = step(g, a)
    if (g !== after && a.type !== 'tick') decisions++
    g = after
    if (verify) assert.deepEqual(restore(JSON.stringify(g)), g)
  }
  const labsFirst = policy === 'lab',
    sales = ['sales', 'open', 'market'].includes(policy),
    rush = policy === 'rush',
    community = policy === 'open',
    control = policy === 'market'
  const targets = community
    ? ['tools', 'sft', 'distill', 'rlhf', 'moe']
    : control
      ? ['rlhf', 'window', 'int4', 'tools']
      : sales
        ? ['int4', 'moe', 'tools', 'rlhf']
        : ['decoder', 'rms', 'swiglu', 'sft', 'distributed', 'bf16', 'scaling', 'moe', 'ssm']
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
      act({ type: 'release', open: sales ? me.cash > 17 : me.tier < 2 && me.cash > 30 })
      continue
    }
    if (policy !== 'wait') {
      if (g.front.finish.start && !used(g)) {
        const board = finishBoard(g, market(g)),
          world = g
        const threat = board.find(
          (x) => x.l.id !== player && x.best.eta <= 4 && !quoteFinal(world, 2, x.l.id).issue,
        )
        const ally = board.find(
          (x) => x.l.id !== player && x.review?.open && !quoteFinal(world, 1, x.l.id).issue,
        )
        if (threat) act({ type: 'final', move: 2, target: threat.l.id })
        else if (community && ally && me.tier >= 5) act({ type: 'final', move: 1, target: ally.l.id })
        else if (!sales && me.score >= 81 && me.cash > 27 && me.progress < 68)
          act({ type: 'final', move: 0, target: player })
        if (g.labs[player]!.progress >= 100) continue
      }
      const w = pending(g)
      if (w && w.plans[player] === -1) {
        const match = qualifies(g, w.kind, me)
        act({ type: 'respond', plan: me.cash > 31 && match ? 1 : me.cash < 22 || w.kind === 2 ? 2 : 0 })
      }
      if (community && me.tier >= 5 && me.cash > 52 && !dataFor(g).corpus && me.progress < 60)
        act({ type: 'corpus', choice: 1 })
      if (labsFirst && me.cash > 43 && !dataFor(g).corpus && me.progress < 60)
        act({ type: 'corpus', choice: 2 })
      if (
        ((community && me.tier < 4) || (rush && me.tier < 2)) &&
        me.progress >= 72 &&
        g.front.firsts.length === me.tier &&
        !dataFor(g).repair
      ) {
        act({ type: 'lite' })
        continue
      }
      if (me.cash < 16 && me.funding < 3) act({ type: 'fund' })
      const allocation =
        control && me.tier >= 4 ? 18 : sales && me.tier >= 7 ? 40 : me.cash < 20 ? 50 : 70
      if (me.allocation !== allocation) act({ type: 'allocate', value: allocation })
      if (sales && me.price !== 0) act({ type: 'price', value: 0 })
      if (sales && me.track !== 2 && me.tier > 0) act({ type: 'track', value: 2 })
      if (!me.project && me.cash > (sales ? 38 : 25)) {
        const target = targets.find((t) => !me.known.includes(t))
        const tech = target && pathway(me, byId.get(target)!)[0]
        if (tech) act({ type: 'research', id: tech.id, policy: sales ? 2 : 1 })
      }
      if (live(g) && !g.end && g.front.move === null) {
        const choice =
          rush && me.tier < 3
            ? 0
            : sales && me.progress >= 55
              ? 1
              : labsFirst && me.cash > 52 && me.project?.left && me.project.left > 2
                ? 2
                : -1
        if (
          choice >= 0 &&
          (me.cash > 32 || (sales && me.progress >= 55)) &&
          !maneuverQuote(g, choice).issue
        )
          act({ type: 'maneuver', choice })
      }
      if (g.labs[player]!.progress >= 100) continue
      if (me.cash > 64 && me.team < 32 && !sales) act({ type: 'team' })
      if (me.cash > 64 && installed(me) < (sales ? 896 : 512) && !me.facility.order) {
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
      if (me.cash > 76 && me.leads.length < 2 && !myBid(g) && deadline(g.month) === 1) {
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
    const endings: Record<string, number> = {},
      victories = [0, 0, 0, 0, 0]
    for (let i = 0; i < count; i++)
      for (const [id] of labs.entries()) {
        const { g, decisions } = run(id, 42 + i * 31, policy, process.argv.includes('--check'))
        totals.runs++
        if (g.end!.winner === id) {
          totals.wins++
          victories[g.front.finish.result!]!++
        }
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
        victories,
        months: +(totals.months / totals.runs).toFixed(1),
        choices: +(totals.choices / totals.runs).toFixed(1),
        endings,
      }),
    )
  }
}
