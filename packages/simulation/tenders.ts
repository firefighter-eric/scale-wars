import { regions, regionIds, terms, type Region } from '../../content/regions.ts'
import type { Game, Lab } from './game.ts'

import { market, rate, burn } from './economy.ts'
import { remaining, availableAt, capacity, type Lease } from './leases.ts'
export { remaining, availableAt, capacity } from './leases.ts'

export type TenderAction = { type: 'tender'; region: Region; amount: number }

export const activeLease = (g: Game) => {
  const owner = g.labs.find((l) => l.facility.lease)
  return owner ? { owner: owner.id, lease: owner.facility.lease! } : null
}
export function charge(lease: Lease) {
  return Math.max(lease.offer, lease.counter ?? 0)
}
// A bid is fixed for a region and round, including across a save/reload or a change to the player's allocation.
function sample(seed: number, month: number, region: Region, lab: number, salt: number) {
  let x =
    Math.imul(seed, 0x45d9f3b) ^
    Math.imul(Math.floor(month / terms.period) + 1, 0x27d4eb2d) ^
    Math.imul(regionIds.indexOf(region) + 1, 0x9e3779b1) ^
    Math.imul(lab + salt, 0x119de1f3)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}
function competingPrice(seed: number, month: number, region: Region, opponent: number) {
  return capacity(region, month).floor + (sample(seed, month, region, opponent, 27) % (terms.spread + 1))
}

// Value time saved at the cost of operating the lab, plus the service income it can earn.
// This is computed before the sealed price, so refusing a bad lot does not reveal an opponent's bid.
export function valuation(g: Game, l: Lab, region: Region, base = market(g)) {
  const lease: Lease = {
    region,
    signed: g.month,
    left: remaining(g.month),
    opponent: null,
    counter: null,
    offer: 0,
  }
  const withLease = { ...l, facility: { ...l.facility, lease } }
  const secured = market({ ...g, labs: g.labs.map((v) => (v.id === l.id ? withLease : v)) })[l.id]!
  const pace = rate(l)
  const extraTime = pace > 0 ? Math.max(0, rate(withLease) / pace - 1) * lease.left : 0
  const services = (secured.income - base[l.id]!.income) * lease.left
  return services + extraTime * (burn(l) + terms.monthValue)
}
export function tender(g: Game, region: Region) {
  const active = activeLease(g)
  const signed = active ? g.month + active.lease.left : availableAt(g.month)
  const { train, serve, floor } = capacity(region, signed)
  const upper = floor + terms.spread
  // Rivals price this round against a neutral competitor mix. Editing a slider cannot fish for bids.
  const marketCase = {
    ...g,
    labs: g.labs.map((l) => (l.id === g.player ? { ...l, allocation: 60, price: 1 } : l)),
  }
  const economy = market(marketCase)
  let opponent: number | null = null,
    score = -Infinity
  for (const l of g.labs) {
    // Rivals invest only from available cash. They favour their workload and a close release.
    if (l.id === g.player || l.cash < upper + terms.buffer) continue
    if (valuation(marketCase, l, region, economy) < upper) continue
    const usage = (train * l.allocation + serve * (100 - l.allocation)) / 100
    const urgency = l.progress >= 70 && train > serve ? 1.18 : 1
    const scarcity = (4 / (l.facility.racks.length + 2)) ** 0.34
    const preferred = [1, 3, 5].includes(l.id)
      ? 'reykjavik'
      : [4, 7, 8].includes(l.id)
        ? 'singapore'
        : 'saopaulo'
    const interest =
      usage *
      urgency *
      scarcity *
      (preferred === region ? 1.43 : 1) *
      (0.65 + (sample(g.seed, signed, region, l.id, 11) % 96) / 100)
    if (interest > score) {
      score = interest
      opponent = l.id
    }
  }
  const open =
    !g.end && g.event === null && g.labs[g.player]!.progress < 100 && !active && signed === g.month
  return {
    region,
    train,
    serve,
    opponent,
    floor,
    upper: opponent === null ? floor : upper,
    minimum: floor + (opponent === null ? 0 : 1),
    maximum: opponent === null ? floor : upper + 1,
    open,
    signed,
    left: remaining(signed),
  }
}
export function wonByPlayer(lease: Lease) {
  return lease.counter === null || lease.offer > lease.counter
}
export function award(g: Game, action: TenderAction) {
  const { region, amount } = action
  if (!Object.hasOwn(regions, region) || !Number.isInteger(amount)) return null
  const lot = tender(g, region)
  if (!lot.open || amount < lot.minimum || amount > lot.maximum || amount > g.labs[g.player]!.cash)
    return null
  const { opponent, signed, left } = lot
  const counter = opponent === null ? null : competingPrice(g.seed, signed, region, opponent)
  const lease = { region, signed, left, opponent, offer: amount, counter }
  const owner = wonByPlayer(lease) ? g.player : opponent!
  const l = g.labs[owner]!
  l.cash -= charge(lease)
  l.facility.lease = lease
  return { owner, lease }
}
export function validLease(g: Game, l: Lab) {
  const lease = l.facility.lease
  if (!lease) return true
  const { region, opponent, signed, offer, counter, left } = lease
  if (
    signed > g.month ||
    availableAt(signed) !== signed ||
    signed + remaining(signed) !== g.month + left
  )
    return false
  const { floor } = capacity(region, signed)
  if (opponent === null) return counter === null && offer === floor && l.id === g.player
  return (
    opponent !== g.player &&
    counter === competingPrice(g.seed, signed, region, opponent) &&
    offer > floor &&
    offer <= floor + terms.spread + 1 &&
    l.id === (wonByPlayer(lease) ? g.player : opponent)
  )
}
