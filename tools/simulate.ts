import { expert, myBid, deadline, terms } from '../packages/simulation/talent.ts'
import { installed, suggestBuild } from '../packages/simulation/compute.ts'
import { recommend } from '../packages/simulation/research.ts'
import { start, step, type Game, type Action } from '../packages/simulation/game.ts'
import { labs } from '../content/labs.ts'

export function simulate(
  player: number,
  seed: number,
  strategy: 'tech' | 'market' | 'baseline',
  goal?: string,
  policy = 1,
  opportunity?: (game: Game) => Action | undefined,
) {
  let g = start(player, seed)
  const act = (a: Action) => {
    g = step(g, a)
  }
  if (strategy !== 'baseline') {
    act({ type: 'order', item: 'v100' })
    act({ type: 'allocate', value: strategy === 'tech' ? 70 : 45 })
    if (goal) {
      act({ type: 'schedule', id: goal, policy, reserve: 20 })
      act({ type: 'plan', value: -1 })
    }
    if (strategy === 'market') {
      act({ type: 'track', value: 2 })
      act({ type: 'price', value: 0 })
    }
  }
  for (let n = 0; n < 300 && !g.end; n++) {
    const lease = opportunity?.(g)
    if (lease) act(lease)
    const l = g.labs[player]!
    const target = recommend(l, strategy === 'tech' ? 2 : 3)
    const build =
      strategy !== 'baseline' &&
      l.cash > 47 &&
      !l.facility.order &&
      installed(l) < (strategy === 'market' ? 1024 : 768)
        ? suggestBuild(g, l, strategy === 'market')
        : null
    const preferred = strategy === 'tech' ? ['speed', 'lab', 'power'] : ['demand', 'serving', 'revenue']
    let hire: Action | undefined
    if (
      strategy !== 'baseline' &&
      l.cash > 56 &&
      l.leads.length < 2 &&
      !myBid(g) &&
      deadline(g.month) === 1
    ) {
      const candidates = g.hiring.pool
        .map(expert)
        .filter((p) => preferred.includes(p.role))
        .sort((a, b) => preferred.indexOf(a.role) - preferred.indexOf(b.role))
      for (const p of candidates) {
        const premium = [0, 1, 2].find((n) => terms(g, { id: p.id, lab: l.id, premium: n }).leads)
        if (premium !== undefined) {
          hire = { type: 'bid', id: p.id, premium }
          break
        }
      }
    }
    const powerMode = l.cash > 24 && installed(l) <= 384 ? 2 : 1
    if (g.event !== null)
      act({
        type: 'choose',
        value: strategy === 'tech' && l.cash >= 15 ? [1, 1, 0, 1, 0][g.event]! : g.event === 2 ? 1 : 0,
      })
    else if (strategy === 'tech' && l.allocation !== (l.cash < 26 ? 50 : 70))
      act({ type: 'allocate', value: l.cash < 26 ? 50 : 70 })
    else if (hire) act(hire)
    else if (strategy === 'tech' && l.facility.mode !== powerMode)
      act({ type: 'power-mode', value: powerMode })
    else if (l.progress >= 100)
      act({ type: 'release', open: strategy === 'market' || (strategy === 'tech' && l.tier === 0) })
    else if (strategy === 'tech' && l.tier === 1 && l.track !== 1 && l.id === 1)
      act({ type: 'track', value: 1 })
    else if (
      !goal &&
      strategy !== 'baseline' &&
      target &&
      !l.project &&
      l.cash > 35 &&
      l.known.length < 7
    )
      act({ type: 'research', id: target.id, policy: strategy === 'tech' ? 1 : 2 })
    else if (strategy !== 'baseline' && l.cash < 10 && l.funding < 3) act({ type: 'fund' })
    else if (strategy === 'market' && l.cash > 105 && build) act({ type: 'order', item: build })
    else if (strategy === 'tech' && l.cash > 51 && l.team < 36) act({ type: 'team' })
    else if (strategy === 'tech' && l.cash > 68 && build) act({ type: 'order', item: build })
    else act({ type: 'tick' })
  }
  if (!g.end) throw new Error('对局没有结束')
  return g
}

if (import.meta.main) {
  const table = labs.map(({ name }, i) => {
    const row: Record<string, string | number> = { name }
    for (const strategy of ['baseline', 'market', 'tech'] as const) {
      const games = Array.from({ length: 38 }, (_, s) => simulate(i, s, strategy))
      row[strategy] = games.filter((g) => g.end?.winner === i).length
      row[strategy + 'Months'] = Math.round(games.reduce((n, g) => n + g.month, 0) / games.length)
    }
    return row
  })
  console.log('每个阵营、每种策略各跑 38 个种子。表中为胜局数和平均月数。')
  console.table(table)
}
