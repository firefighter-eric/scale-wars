import type { Region } from '../../content/regions.ts'
import { market, type Game, type Lab } from './game.ts'
import { afterRentals } from './compute.ts'
import { monthsToRelease } from './outlook.ts'
import { tender } from './tenders.ts'

// Compare a hypothetical win with passing. Never peek at the rival's sealed price.
function compare(g: Game, candidate: Lab) {
  const player = g.player
  const lab = g.labs[player]!
  const changed = { ...g, labs: g.labs.map((v) => (v.id === player ? candidate : v)) }
  const base = market(g)[player]!
  const next = market(changed)[player]!
  const before = monthsToRelease(lab)
  const after = monthsToRelease(candidate)
  return { base, next, before, after }
}
export function leaseForecast(g: Game, region: Region, offer: number) {
  const lot = tender(g, region)
  if (!lot.open) return null
  const l = g.labs[g.player]!
  const lease = { region, signed: g.month, left: lot.left, opponent: lot.opponent, offer, counter: null }
  const candidate = { ...l, facility: { ...l.facility, lease } }
  const cash = l.cash - offer
  const metrics = compare(g, candidate)
  // Approximate total incremental service receipts with fixed demand and prices.
  let receipts = 0
  for (let n = 0; n < lot.left; n++) {
    const labs = g.labs.map((v) => afterRentals(v, n))
    const base = market({ ...g, labs })[g.player]!
    labs[g.player] = afterRentals(candidate, n)
    receipts += market({ ...g, labs })[g.player]!.income - base.income
  }
  return { ...metrics, cash, receipts, margin: receipts - offer }
}
