import { chipIds, chips, type Chip } from '../../../content/compute.ts'
import { labs } from '../../../content/labs.ts'
import { supplies, supplyRules as rules } from '../../../content/frontier/supply.ts'
import type { Game, Lab } from '../game.ts'
import { cluster, isChip, type Order } from '../compute.ts'
import { mix, headline, signal, type World } from './race.ts'
import type { Lot } from './schema.ts'
export type SupplyAction = { type: 'futures'; level: number | null }
export function newLot(seed: number, month: number): Lot {
  const deadline =
    rules.firstDeadline +
    rules.window * Math.max(0, Math.floor((month - rules.firstDeadline) / rules.window) + 1)
  const d = mix(seed, deadline, 102) % 100
  const situation = d < rules.crisisRisk ? 2 : d < 78 ? 1 : 0
  const available = chipIds.filter((id) => chips[id].month <= deadline + rules.shipment)
  const max = Math.max(...available.map((id) => chips[id].tier))
  const top = available.filter((id) => chips[id].tier === max)
  const goods = top[mix(seed, deadline, 137) % top.length]!
  const total = supplies[situation]!.stock
  return {
    deadline,
    situation,
    goods,
    stock: { v100: total, a100: total, h100: total, mi300x: total, b200: total },
    bids: [],
    transit: [],
  }
}
export const isOpen = (lot: Lot) => lot.deadline + rules.shipment < 120
export const slots = (lot: Lot) => supplies[lot.situation]!.lots
export const priceOf = (lot: Lot, level: number) =>
  Math.round(chips[lot.goods].cost * rules.reserve) + rules.raise * level
export const myOffer = (g: World, id = g.player) => g.front.supply.bids.find((b) => b.id === id)
export function ranking(seed: number, lot: Lot) {
  return [...lot.bids].sort(
    (a, b) => b.level - a.level || mix(seed, lot.deadline, a.id) - mix(seed, lot.deadline, b.id),
  )
}
export function spot(g: Game, l: Lab, item: Chip) {
  const lot = g.front?.supply
  if (!lot) return { available: Infinity, factor: 1, delay: 0, foundry: false }
  const available = lot.stock[item]
  const foundry = l.known.includes('asic')
  if (foundry) return { available: Infinity, factor: rules.foundry, delay: 0, foundry }
  const scarcity = (supplies[lot.situation]!.stock - available) * rules.scarcity
  const crisis = lot.situation === 2
  return {
    available,
    factor: 1 + scarcity + (crisis ? rules.riskPremium : 0),
    delay: crisis ? rules.extraDelay : 0,
    foundry,
  }
}
export function returnStock(g: World, order: Order) {
  const lot = g.front.supply
  if (isChip(order.item) && order.lot === lot.deadline)
    lot.stock[order.item] = Math.min(supplies[lot.situation]!.stock, lot.stock[order.item] + 1)
}
function offer(g: World, id: number, level: number | null) {
  const lot = g.front.supply,
    l = g.labs[id]!,
    old = myOffer(g, id)
  if (
    !isOpen(lot) ||
    level === undefined ||
    l.cash < 0 ||
    (level === null && !old) ||
    level === old?.level
  )
    return false
  if (level !== null && (!Number.isInteger(level) || level < 0 || level > rules.increments)) return false
  const delta = (level === null ? 0 : priceOf(lot, level)) - (old ? priceOf(lot, old.level) : 0)
  if (l.cash < delta) return false
  l.cash -= delta
  lot.bids = lot.bids.filter((b) => b.id !== id)
  if (level !== null) lot.bids.push({ id, level })
  return true
}
export function bidChips(g: World, level: number | null) {
  const lot = g.front.supply
  if (!offer(g, g.player, level)) return false
  headline(
    g,
    level === null
      ? '已撤回远期报价并收回预付款'
      : '参与 ' + chips[lot.goods].name + ' 竞价，预付 $' + priceOf(lot, level) + 'M',
    g.player,
    'fleet',
  )
  if (level !== null) signal(g, 1)
  return true
}
// Other labs pay the same escrow. One last round of offers occurs before the final month.
export function rebid(g: World, last = false) {
  const lot = g.front.supply
  if (!isOpen(lot)) return
  const candidates = g.labs
    .filter(
      (l) =>
        l.id !== g.player &&
        !myOffer(g, l.id) &&
        l.cash > 34 &&
        l.facility.racks.length < 9 &&
        cluster(l).ratio > 0.85,
    )
    .sort((a, b) => mix(g.seed, lot.deadline + 23, a.id) - mix(g.seed, lot.deadline + 23, b.id))
  for (const lab of candidates.slice(0, last ? 1 : slots(lot) + 1)) {
    const level = mix(g.seed, lot.deadline + 61, lab.id) % (last ? 6 : 5)
    if (lab.cash < priceOf(lot, level) + 24) continue
    if (offer(g, lab.id, level) && last && myOffer(g))
      headline(g, labs[lab.id]!.name + ' 加入远期竞价，下一次月结截标', lab.id, 'fleet')
  }
}
export function clearSupply(g: World) {
  const lot = g.front.supply
  for (const order of lot.transit) {
    if (order.due !== g.month) continue
    const lab = g.labs[order.id]!
    if (lab.cash < 0) continue
    lab.facility.racks.push(order.goods)
    headline(
      g,
      labs[order.id]!.name + ' · 远期 ' + chips[order.goods].name + ' 到港投运',
      order.id,
      'fleet',
    )
  }
  lot.transit = lot.transit.filter((t) => t.due > g.month)
  if (lot.deadline === g.month + 1) rebid(g, true)
  if (lot.deadline !== g.month) return
  const next = newLot(g.seed, g.month)
  const winners = ranking(g.seed, lot)
    .filter((b) => g.labs[b.id]!.cash >= 0)
    .slice(0, slots(lot))
  for (const bid of lot.bids) {
    const lab = g.labs[bid.id]!,
      paid = priceOf(lot, bid.level)
    if (lab.cash < 0) continue
    if (winners.includes(bid))
      next.transit.push({ id: bid.id, paid, due: g.month + rules.shipment, goods: lot.goods })
    else lab.cash += paid
  }
  g.front.supply = next
  if (winners.length)
    headline(
      g,
      chips[lot.goods].name +
        ' 远期中标 · ' +
        winners.map((b) => labs[b.id]!.name + ' $' + priceOf(lot, b.level) + 'M').join('、') +
        '，' +
        rules.shipment +
        ' 个月后投运',
      -1,
      'fleet',
    )
  if (lot.bids.some((b) => b.id === g.player) && !next.transit.some((t) => t.id === g.player))
    headline(g, '远期落标 · 预付款已退回，现货已补货', g.player, 'fleet')
  rebid(g)
}
export function validSupply(g: World) {
  const lot = g.front.supply,
    expected = newLot(g.seed, g.month)
  const unique = (rows: { id: number }[]) => new Set(rows.map((r) => r.id)).size === rows.length
  if (
    lot.deadline !== expected.deadline ||
    lot.goods !== expected.goods ||
    lot.situation !== expected.situation ||
    chipIds.some((id) => lot.stock[id] > expected.stock[id]) ||
    !unique(lot.bids) ||
    !unique(lot.transit) ||
    (!isOpen(lot) && lot.bids.length)
  )
    return false
  const previous = lot.deadline - rules.window
  if (previous < rules.firstDeadline) return lot.transit.length === 0
  const last = newLot(g.seed, previous - 1)
  return (
    lot.transit.length <= slots(last) &&
    lot.transit.every(
      (t) =>
        t.due === previous + rules.shipment &&
        t.due > g.month &&
        t.goods === last.goods &&
        Number.isInteger((t.paid - priceOf(last, 0)) / rules.raise) &&
        t.paid >= priceOf(last, 0) &&
        t.paid <= priceOf(last, rules.increments),
    )
  )
}
