import { attention } from './frontier/finale.ts'
import { impact } from './frontier/cycles.ts'
import { audience, delivery } from './frontier/markets.ts'
import { live, spotlight } from './frontier/race.ts'
import { prices, tracks, competition, financing } from '../../content/labs.ts'
import { availability, bonus } from './effects.ts'
import { cluster } from './compute.ts'
import { staff, wages, contribution } from './talent.ts'
import { blueprint } from './research.ts'
import type { Game, Lab } from './game.ts'

export const rate = (l: Lab) =>
  (7.8 *
    Math.sqrt((cluster(l).training * l.allocation) / 17920) *
    Math.pow((staff(l) / 24) * (l.id === 1 ? 1.25 : 1), 0.45) *
    (l.id === 5 ? 1.14 : 1) *
    tracks[l.track]!.speed *
    blueprint(l).speed *
    (1 + bonus(l, 'speed') / 100) *
    (1 + contribution(l, 'speed') / 100) *
    availability(l)) /
  (1 + l.tier * 0.19)
export const gain = (l: Lab) =>
  Math.round(tracks[l.track]!.gain * (l.id === 0 ? 1.1 : 1)) +
  bonus(l, 'gain') +
  bonus(l, (['dense', 'reason', 'small'] as const)[l.track]!) +
  blueprint(l).gain
export const burn = (l: Lab) => (l.id === 9 ? 0.5 : 1) + wages(l) + cluster(l).cost
export function market(g: Game) {
  const cycle = g.labs.map((l) => impact(g, l))
  const weights = g.labs.map((l) =>
    l.cash < 0
      ? 0
      : attention(g, l.id) *
        cycle[l.id]!.reach *
        spotlight(g, l.id) *
        Math.pow(l.score, 1.45) *
        Math.pow(l.appeal, competition.appealExponent) *
        (1 + bonus(l, 'demand') / 100) *
        (1 + contribution(l, 'demand') / 100) *
        prices[l.price]!.demand *
        Math.pow(cluster(l).serviceUsed, competition.serviceExponent),
  )
  const total = weights.reduce((a, b) => a + b, 0) || 1
  const bills = live(g) ? g.labs.map((l) => delivery(g, l)) : null
  const coverage = live(g) && bills ? audience(g, weights, bills) : null
  return g.labs.map((l, i) => {
    const share = coverage?.[i] ?? weights[i]! / total
    const income =
      (bills?.[i]?.income ?? 0) +
      cycle[i]!.credit +
      cycle[i]!.price *
        share *
        (37 + g.month * 0.65) *
        prices[l.price]!.price *
        (l.id === 4 ? 1.15 : 1) *
        (1 - l.funding * financing.cut) *
        (1 + bonus(l, 'revenue') / 100) *
        (1 + contribution(l, 'revenue') / 100) *
        (l.price === 2 ? 1 + bonus(l, 'enterprise') / 100 : 1)
    return { share: share * 100, income, net: income - burn(l) - cycle[i]!.cost }
  })
}
