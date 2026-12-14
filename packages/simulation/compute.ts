import { spot } from './frontier/supply.ts'
import { capacity as regional, type Lease } from './leases.ts'
import { contribution } from './talent.ts'
import {
  blockSize,
  chips,
  maxLevel,
  modes,
  upgrades,
  rental,
  type Chip,
  type Upgrade,
} from '../../content/compute.ts'
import type { Game, Lab } from './game.ts'
import { bonus, availability } from './effects.ts'

export type Build = Chip | Upgrade
export type Order = {
  lot?: number
  item: Build
  replace: number | null
  cost: number
  left: number
  total: number
}
export type Facility = {
  racks: Chip[]
  legacyKW: number
  power: number
  cooling: number
  mode: number
  order: Order | null
  cloud: number
  lease: Lease | null
}
export type ComputeAction =
  | { type: 'order'; item: Build; replace?: number }
  | { type: 'cancel-order' | 'rent' }
  | { type: 'power-mode'; value: number }

export function facility(count = 2): Facility {
  return {
    racks: Array<Chip>(count).fill('v100'),
    legacyKW: Math.max(0, count - 4) * chips.v100.kw,
    power: 0,
    cooling: 0,
    mode: 1,
    order: null,
    cloud: 0,
    lease: null,
  }
}
export const installed = (l: Lab) => l.facility.racks.length * blockSize
export const isChip = (id: Build): id is Chip => Object.hasOwn(chips, id)
export const nameOf = (id: Build) => (isChip(id) ? chips[id].name : upgrades[id].name)
export const hasAccess = (g: Game, l: Lab, c: Chip) =>
  g.month >= chips[c].month || l.known.includes(chips[c].early)

export function cluster(l: Lab) {
  const f = l.facility
  let train = 0,
    serve = 0,
    watts = 0,
    bill = 0
  for (const id of f.racks) {
    const chip = chips[id]
    train += chip.train * blockSize
    serve += chip.serve * blockSize
    watts += chip.kw
    bill += chip.bill
  }
  const mode = modes[f.mode]!
  const capacity = f.legacyKW + upgrades.power.base + upgrades.power.increment * f.power
  const cooling =
    (f.legacyKW + upgrades.cooling.base + upgrades.cooling.increment * f.cooling) *
    (l.known.includes('liquid') ? 1.35 : 1)
  const load = (1 - contribution(l, 'power') / 100) * (1 - bonus(l, 'grid') / 100)
  const request = watts * mode.power * load
  const ratio = Math.min(1, capacity / request, cooling / request)
  const performance = mode.throughput * ratio
  // Even throttled equipment still incurs its fixed equipment maintenance cost.
  const cost =
    (bill * (0.32 + 0.68 * mode.bill * ratio * load) + f.power * 0.095 + f.cooling * 0.08) *
    (1 - bonus(l, 'upkeep') / 100)
  const external = f.lease ? regional(f.lease.region, f.lease.signed) : undefined
  const training = train * performance + (f.cloud > 0 ? rental.train : 0) + (external?.train ?? 0)
  const servingBoost = 1 + contribution(l, 'serving') / 100
  const servingTech = 1 + bonus(l, 'serve') / 100
  const service =
    (serve * performance + (f.cloud > 0 ? rental.serve : 0) + (external?.serve ?? 0)) *
    servingBoost *
    servingTech
  const available = availability(l)
  return {
    local: {
      train: (performance * available * l.allocation) / 100,
      serve: (performance * servingBoost * servingTech * available * (100 - l.allocation)) / 100,
      power: mode.power * load * ratio,
    },
    cost,
    capacity,
    cooling,
    request,
    ratio,
    draw: request * ratio,
    bottleneck: ratio === 1 ? null : capacity < cooling ? 'power' : 'cooling',
    training,
    service,
    trainUsed: (training * available * l.allocation) / 100,
    serviceUsed: (service * available * (100 - l.allocation)) / 100,
  } as const
}

// Physical racks contribute only the local part of a lab's throughput. Rentals have their own capacity.
export function rackUsage(id: Chip, work: ReturnType<typeof cluster>) {
  const data = chips[id]
  return {
    train: data.train * blockSize * work.local.train,
    serve: data.serve * blockSize * work.local.serve,
    draw: data.kw * work.local.power,
  }
}

export function canReplace(trade: Chip, next: Chip) {
  return next !== trade && chips[next].tier >= chips[trade].tier
}
export function proposal(g: Game, l: Lab, item: Build, replace: number | null = null) {
  const f = l.facility
  const chip = isChip(item)
  const offer = chip ? spot(g, l, item) : null
  const data = chip ? chips[item] : upgrades[item]
  const trade = replace === null ? undefined : f.racks[replace]
  let issue: string | null = null
  if (f.order) issue = '已有工程在进行'
  else if (chip && !hasAccess(g, l, item)) issue = '供应尚未开放'
  else if (offer && !offer.available) issue = '现货已售罄，试试远期竞价'
  else if (!chip && f[item] >= maxLevel) issue = '已达最高等级'
  else if (
    replace !== null &&
    (!chip || !trade || !Number.isInteger(replace) || !canReplace(trade, item))
  )
    issue = '请选择不同的同代或更新设备'
  const factor = (l.id === 2 ? 0.7 : 1) * (1 - Math.min(60, bonus(l, 'cost')) / 100)
  const cost = chip
    ? Math.max(
        2,
        Math.round((data.cost * factor * offer!.factor - (trade ? chips[trade].cost * 0.22 : 0)) * 10) /
          10,
      )
    : data.cost + f[item] * 3
  if (!issue && l.cash < cost) issue = '资金不足'
  const total = Math.max(
    1,
    data.months + (offer?.delay ?? 0) - (chip && l.known.includes('rack') ? 1 : 0),
  )
  return {
    order: {
      item,
      replace,
      cost,
      total,
      left: total,
      ...(g.front && offer && !offer.foundry ? { lot: g.front.supply.deadline } : {}),
    },
    issue,
  }
}
export function placeOrder(g: Game, l: Lab, item: Build, replace: number | null = null) {
  if (!isChip(item) && !Object.hasOwn(upgrades, item)) return false
  const { order, issue } = proposal(g, l, item, replace)
  if (issue !== null) return false
  if (isChip(item) && order.lot && g.front) g.front.supply.stock[item]--
  l.cash -= order.cost
  l.facility.order = order
  return true
}
export const refund = (o: Order) => Math.floor(o.cost * 0.75 * 10) / 10
export function cancelOrder(l: Lab) {
  const f = l.facility
  if (!f.order) return false
  l.cash += refund(f.order)
  f.order = null
  return true
}
export const cloudAvailable = (l: Lab) => l.known.includes(rental.need) && !l.facility.cloud
export function reserveCloud(l: Lab) {
  if (!cloudAvailable(l) || l.cash < rental.cost) return false
  l.cash -= rental.cost
  l.facility.cloud = rental.months
  return true
}
function commission(f: Facility, order: Order) {
  const { item, replace } = order
  if (!isChip(item)) f[item]++
  else if (replace !== null) f.racks[replace] = item
  else f.racks.push(item)
  f.order = null
}
export function projectLab(l: Lab, order: Order) {
  const f = { ...l.facility, racks: [...l.facility.racks] }
  commission(f, order)
  return { ...l, facility: f }
}
// Keep power, demand, staffing and construction fixed while projecting guaranteed rental expiries.
export function afterRentals(l: Lab, months: number): Lab {
  const f = l.facility
  if (!f.cloud && !f.lease) return l
  return {
    ...l,
    facility: {
      ...f,
      cloud: Math.max(0, f.cloud - months),
      lease: f.lease && f.lease.left > months ? { ...f.lease, left: f.lease.left - months } : null,
    },
  }
}
export function finishLease(f: Facility) {
  const lease = f.lease
  if (!lease || --lease.left > 0) return null
  f.lease = null
  return lease
}

export function runFacility(l: Lab) {
  const f = l.facility
  if (f.cloud) f.cloud--
  const order = f.order
  if (!order || --order.left > 0) return null
  commission(f, order)
  return order
}

export function suggestBuild(g: Game, l: Lab, serve = false): Build | null {
  if (l.facility.order) return null
  const live = cluster(l)
  // Invest in the limiting utility before buying idle capacity.
  if (live.bottleneck && !proposal(g, l, live.bottleneck).issue) return live.bottleneck
  const preferred: Chip[] = serve
    ? ['mi300x', 'b200', 'a100', 'h100', 'v100']
    : ['b200', 'h100', 'a100', 'mi300x', 'v100']
  for (const id of preferred) {
    const { issue, order } = proposal(g, l, id)
    if (issue || l.cash - order.cost < 16) continue
    const after = cluster(projectLab(l, order))
    if (after.ratio < 0.88 && after.bottleneck && !proposal(g, l, after.bottleneck).issue)
      return after.bottleneck
    if (serve ? after.service > live.service : after.training > live.training) return id
  }
  return null
}
