import { labs } from '../../content/labs.ts'
import { installed } from './compute.ts'
import { staff } from './talent.ts'
import { expansionMonth } from '../../content/frontier/race.ts'
import { productionRules } from '../../content/frontier/release.ts'
import { live } from './frontier/race.ts'
import { outlook, dataFor, targetsLite, estimatedScore } from './frontier/release.ts'
import { limit, market, snapshot, stamp, type Game, type Lab } from './game.ts'
import { monthsToRelease } from './outlook.ts'

export type RankBy = 'scores' | 'shares' | 'gpu' | 'team' | 'known'
export type Source = 'all' | 'mine' | 'peers' | 'world' | 'watch'
export type Headline = Game['news'][number]
export type Economy = ReturnType<typeof market>

export function standings(g: Game, by: RankBy, data = market(g)) {
  const current = snapshot(g, data)
  const prior = g.history.at(-1)
  const scores = g.labs.map((l) =>
    by === 'gpu'
      ? installed(l)
      : by === 'team'
        ? staff(l)
        : by === 'known'
          ? l.known.length
          : current[by][l.id]!,
  )
  return g.labs
    .map((l) => {
      const value = scores[l.id]!
      const rank =
        l.cash < 0 ? null : 1 + scores.filter((v, i) => v > value && g.labs[i]!.cash >= 0).length
      const change = prior && (by === 'scores' || by === 'shares') ? value - prior[by][l.id]! : null
      return { id: l.id, rank, value, change }
    })
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.id - b.id)
}

export function reports(g: Game, scope: Source, watched: number | null, text = '') {
  const query = text.trim().toLocaleLowerCase()
  return g.news.filter((n) => {
    if (
      (scope === 'mine' && n.id !== g.player) ||
      (scope === 'peers' && (n.id < 0 || n.id === g.player)) ||
      (scope === 'world' && n.id !== -1) ||
      (scope === 'watch' && n.id !== watched)
    )
      return false
    return (
      !query ||
      (stamp(n.month) + ' ' + (labs[n.id]?.name ?? '全球') + ' ' + n.text)
        .toLocaleLowerCase()
        .includes(query)
    )
  })
}

export function releaseProjection(g: Game, l: Lab) {
  if (l.cash < 0 || g.end) return null
  // A rival pushed above 100% by a release still has to wait for the next settlement.
  const normal = Math.max(l.id === g.player ? 0 : 1, monthsToRelease(l))
  if (live(g) && targetsLite(g, l)) {
    const months = Math.max(
      1,
      expansionMonth - g.month,
      monthsToRelease(l, productionRules.liteThreshold),
    )
    if (months < normal && g.month + months <= limit) {
      const score = outlook(g, l, { ...dataFor(g, l), lite: true }).basis
      return { months, due: g.month + months, score, lite: true }
    }
  }
  const months = normal
  const due = g.month + months
  // At the ten-year cutoff rivals can release before scoring. The player cannot take another action.
  if (due > limit || (due === limit && l.id === g.player)) return null
  return { months, due, score: estimatedScore(g, l) }
}

export function racePlan(g: Game, other: number) {
  if (other === g.player || g.end || g.event !== null) return null
  const me = g.labs[g.player]!
  const opponent = g.labs[other]!
  const target = releaseProjection(g, opponent)
  if (!target || me.cash < 0 || me.progress >= 100) return null
  // The training control uses 5% steps. Equal dates cannot beat a rival.
  for (let allocation = 5; allocation <= 100; allocation += 5) {
    const lab = { ...me, allocation }
    const months = monthsToRelease(lab)
    if (months >= target.months) continue
    const { net, share } = market({ ...g, labs: g.labs.map((l) => (l.id === me.id ? lab : l)) })[me.id]!
    return {
      allocation,
      months,
      net,
      share,
      lead: target.months - months,
      shortfall: me.cash + net * months < 0,
    }
  }
  return null
}
export function hasReleased(g: Game, id: number) {
  if (g.front) return g.front.studio.recent[id]?.month === g.month
  return g.news.some((n) => n.month === g.month && n.id === id && n.kind === 'release')
}
export function watchTriggered(prev: Game, g: Game, watch: number | null) {
  return (
    watch !== null &&
    watch !== g.player &&
    prev.player === g.player &&
    prev.seed === g.seed &&
    g.month === prev.month + 1 &&
    g.labs[watch]!.tier > prev.labs[watch]!.tier
  )
}
