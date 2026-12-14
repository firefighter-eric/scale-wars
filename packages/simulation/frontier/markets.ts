import { territories, sectors, deals, clientRules as rules } from '../../../content/frontier/markets.ts'
import { expansionMonth } from '../../../content/frontier/race.ts'
import { labs, prices } from '../../../content/labs.ts'
import { cluster } from '../compute.ts'
import type { Lab, Game } from '../game.ts'
import { expansionLab, headline, mix, signal, type World } from './race.ts'
import type { Account, Clients, Pitch } from './schema.ts'
export type ClientAction =
  { type: 'office'; area: number } | { type: 'pitch'; area: number; deal: number }
export function clientBook(): Clients {
  return {
    offices: labs.map(() => []),
    requests: [],
    active: [],
    ledgers: labs.map(() => ({ won: 0, lost: 0, delivered: 0, income: 0 })),
  }
}
export function nextRound(month: number) {
  return month < rules.first
    ? rules.first
    : rules.first + (1 + Math.floor((month - rules.first) / rules.window)) * rules.window
}
export function areas(seed: number, due: number) {
  const index = (((due - rules.first) / rules.window) * 2 + mix(seed, 41, 99)) % territories.length
  return [index, (index + 1) % territories.length]
}
export function tenderFor(seed: number, due: number, area: number) {
  const region = territories[area]!
  const cycle = Math.floor((due - rules.first) / rules.window / 4)
  return (region.focus + cycle) % sectors.length
}
export function nextFor(g: Game, area: number) {
  let due = nextRound(g.month)
  while (due < 120 && !areas(g.seed, due).includes(area)) due += rules.window
  return { due, sector: tenderFor(g.seed, due, area) }
}
export const ownPitch = (g: World, id = g.player) => g.front.clients.requests.find((p) => p.lab === id)
export const revenue = (c: Account) =>
  Math.round(sectors[c.sector]!.income * deals[c.deal]!.margin * 100) / 100
export const load = (sector: number, deal: number) =>
  sectors[sector]!.volume + (deal === 2 ? rules.extra : 0)
function tariff(l: Lab, deal: number) {
  return deal === 1 && l.price !== 0 ? '需低价普及' : deal === 2 && l.price === 0 ? '需标准或溢价' : null
}
// Deduct available inference in signing order. The same GPU cannot cover two contracts in a month.
export function delivery(g: World, l: Lab) {
  const accounts = g.front.clients.active.filter((c) => c.lab === l.id)
  let spare = l.cash < 0 ? 0 : cluster(l).serviceUsed
  let income = 0
  const rows = accounts.map((c) => {
    const units = load(c.sector, c.deal)
    const issue = tariff(l, c.deal) ?? (spare + 1e-6 < units ? '推理容量不足' : null)
    if (!issue) {
      spare -= units
      income += revenue(c)
    }
    return { c, issue, units }
  })
  return { spare, rows, income }
}
function match(g: World, l: Lab, area: number, sector: number) {
  const a = territories[area]!,
    s = sectors[sector]!,
    r = g.front.studio.recent[l.id]
  const baseline = Math.min(68, l.score + 14)
  const product = (r?.metrics[s.metric] ?? baseline) * 0.55
  const local = (r?.metrics[a.metric] ?? baseline) * 0.2
  const tech = l.known.includes(s.tech) ? 11 : 0
  const price = (l.price === s.preference ? 9 : 0) + (l.price === a.need ? 5 : 0)
  const license = r && r.open === s.open ? 8 : 0
  const office = g.front.clients.offices[l.id]!.includes(area) ? rules.localScore : 0
  return { skill: Math.round(product + local), price, tech, license, office }
}
export function quotePitch(g: World, p: Pitch, due = nextRound(g.month)) {
  const l = g.labs[p.lab]!,
    client = tenderFor(g.seed, due, p.area),
    terms = deals[p.deal]!
  const factors = match(g, l, p.area, client)
  const score = Object.values(factors).reduce((a, b) => a + b, terms.score)
  const spare = delivery(g, l).spare
  const units = load(client, p.deal)
  const issue =
    tariff(l, p.deal) ?? (l.cash < 0 ? '已退出' : spare + 1e-6 < units ? '推理容量不足' : null)
  return { p, client, score, factors, issue, units, spare }
}
export function offers(g: World, area: number, due = nextRound(g.month), preview?: Pitch) {
  const bids = g.front.clients.requests.filter((p) => p.area === area && p.lab !== preview?.lab)
  if (preview) bids.push(preview)
  return bids
    .map((b) => quotePitch(g, b, due))
    .sort(
      (a, b) =>
        Number(!!a.issue) - Number(!!b.issue) ||
        b.score - a.score ||
        mix(g.seed, due, a.p.lab) - mix(g.seed, due, b.p.lab),
    )
}
export function signPitch(g: World, p: Pitch) {
  const term = deals[p.deal],
    l = g.labs[p.lab]!,
    due = nextRound(g.month)
  if (
    due >= 120 ||
    !Number.isInteger(p.deal) ||
    !term ||
    !areas(g.seed, due).includes(p.area) ||
    ownPitch(g, p.lab) ||
    l.cash < term.cost
  )
    return false
  l.cash -= term.cost
  g.front.clients.requests.push(p)
  return true
}
export function tradeClient(g: World, a: ClientAction) {
  const l = g.labs[g.player]!,
    cl = g.front.clients,
    region = territories[a.area]
  if (!Number.isInteger(a.area) || !region) return false
  if (a.type === 'office') {
    const list = cl.offices[l.id]!
    if (list.includes(a.area)) {
      cl.offices[l.id] = list.filter((id) => id !== a.area)
      headline(g, '撤出' + region.city + '服务站，投入不退', l.id, 'economy')
    } else {
      if (l.cash < rules.office || list.length >= rules.routeCap) return false
      list.push(a.area)
      l.cash -= rules.office
      headline(g, '在' + region.city + '开设服务站 · $' + rules.office + 'M', l.id, 'economy')
    }
  } else {
    if (!signPitch(g, { area: a.area, deal: a.deal, lab: l.id })) return false
    headline(g, '竞标' + region.name + '客户 · ' + deals[a.deal]!.title, l.id, 'economy')
    if (a.deal === 1) signal(g, 4)
  }
  return true
}
// The existing audience follows the global brand, the remainder chooses independently by region.
export function audience(g: World, weights: number[], service: ReturnType<typeof delivery>[]) {
  const total = weights.reduce((a, b) => a + b, 0) || 1
  const base = weights.map((v) => v / total)
  if (g.month < rules.first) return base
  const next = base.map((v) => v * 0.54)
  for (const [area, region] of territories.entries()) {
    const contract = g.front.clients.active.find((c) => c.area === area)
    const sector = contract?.sector ?? region.focus
    const regional = g.labs.map((l) => {
      if (!weights[l.id]) return 0
      const fit = match(g, l, area, sector)
      const affinity = Object.values(fit).reduce((a, b) => a + b, 12)
      const installed = service[l.id]!.rows.find((r) => r.c.area === area && !r.issue)
      const reach = installed ? (installed.c.deal === 1 ? 5 : 3) : 1
      return Math.pow(weights[l.id]!, 0.56) * Math.pow(affinity, 1.95) * reach
    })
    const pool = regional.reduce((a, b) => a + b, 0) || 1
    for (const i of next.keys()) next[i]! += (0.46 * regional[i]!) / pool / territories.length
  }
  return distribute(
    next,
    g.labs.map((l) => capacity(g, l, service[l.id])),
  )
}
// Existing clients count as served users. Their inference cannot be sold again
// to new customers. A lower price brings larger requests per paying user.
export function capacity(g: World, l: Lab, bill = delivery(g, l)) {
  if (g.month < rules.first) return 1
  const audience = rules.baseDemand + g.month * rules.monthlyDemand
  const accounts = bill.rows.reduce(
    (n, row) => n + (row.issue ? 0 : row.c.deal === 1 ? 0.021 : 0.014),
    0,
  )
  return accounts + bill.spare / (audience * prices[l.price]!.demand)
}
// Saturated operators give way to the rest in proportion to unmet demand.
// In a global shortage share still measures the audience actually served.
export function distribute(demand: number[], caps: number[]) {
  const result = demand.map(() => 0)
  let free = demand.map((_, i) => i).filter((i) => demand[i]! > 0 && caps[i]! > 0)
  const volume = Math.min(
    1,
    free.reduce((s, i) => s + caps[i]!, 0),
  )
  if (volume === 0) return result
  let left = volume
  while (free.length && left > 0) {
    const total = free.reduce((s, i) => s + demand[i]!, 0)
    const clipped = free.filter((i) => (demand[i]! / total) * left > caps[i]!)
    if (!clipped.length) {
      for (const i of free) result[i] = (demand[i]! / total) * left
      break
    }
    for (const i of clipped) {
      result[i] = caps[i]!
      left -= caps[i]!
    }
    free = free.filter((i) => !clipped.includes(i))
  }
  return result.map((n) => Math.min(1, n / volume))
}
function competitors(g: World, due: number) {
  const choices = areas(g.seed, due)
  const expanding = g.month >= expansionMonth ? expansionLab(g) : -1
  for (const l of g.labs) {
    const specialist = l.id === expanding
    if (
      l.id === g.player ||
      l.cash < 21 ||
      ownPitch(g, l.id) ||
      (!specialist && mix(g.seed, due + 62, l.id) % 5 === 0)
    )
      continue
    const targets = choices
      .map((area) => {
        const deal = l.price === 0 ? 1 : l.cash > 48 && [1, 3, 6].includes(l.id) ? 2 : 0
        return quotePitch(g, { area, lab: l.id, deal }, due)
      })
      .sort((a, b) => Number(!!a.issue) - Number(!!b.issue) || b.score - a.score)
    if (specialist) {
      const gap = (row: (typeof targets)[number]) =>
        row.issue ? -999 : row.score - (offers(g, row.p.area, due).find((r) => !r.issue)?.score ?? 0)
      targets.sort((a, b) => gap(b) - gap(a))
    }
    const best = targets[0]!
    if (best.issue) continue
    const offices = g.front.clients.offices[l.id]!
    if (
      !best.factors.office &&
      l.cash > (specialist ? 45 : 64) &&
      offices.length < rules.routeCap &&
      (specialist || mix(g.seed, due, l.id) % 4 === 0)
    ) {
      offices.push(best.p.area)
      l.cash -= rules.office
    }
    signPitch(g, best.p)
  }
}
export function clientsMonth(g: World, settled: ReturnType<typeof delivery>[]) {
  const cl = g.front.clients
  const inactive = new Set<Account>()
  for (const [id, bill] of settled.entries()) {
    const l = g.labs[id]!,
      ledger = cl.ledgers[id]!
    for (const { c, issue } of bill.rows) {
      const who = territories[c.area]!.name + sectors[c.sector]!.name
      if (l.cash < 0) {
        inactive.add(c)
        continue
      }
      if (issue) {
        c.missed++
        if (c.missed >= rules.outage) {
          inactive.add(c)
          ledger.lost++
          headline(g, labs[id]!.name + ' 连续未交付，失去' + who, id, 'economy')
        } else if (id === g.player)
          headline(g, who + ' · ' + issue + '，再失约一次将解约', id, 'economy')
      } else {
        c.missed = 0
        ledger.delivered++
        ledger.income += Math.round(revenue(c) * 100)
      }
      if (!inactive.has(c) && c.signed + rules.term === g.month) {
        inactive.add(c)
        if (id === g.player) headline(g, who + '合同到期', id, 'economy')
      }
    }
  }
  cl.active = cl.active.filter((c) => !inactive.has(c))
  const due = nextRound(g.month - 1)
  if (due >= 120) return
  if (g.month === due - 2) competitors(g, due)
  if (g.month !== due) return
  for (const area of areas(g.seed, due)) {
    const ranked = offers(g, area, due)
    const best = ranked.find((r) => !r.issue)
    if (best) {
      const p = best.p
      cl.active.push({ ...p, sector: best.client, signed: g.month, missed: 0 })
      cl.ledgers[p.lab]!.won++
      headline(
        g,
        territories[area]!.name +
          sectors[best.client]!.name +
          ' · ' +
          labs[p.lab]!.name +
          ' 以 ' +
          best.score +
          ' 分签约',
        p.lab,
        'economy',
      )
    }
    const mine = ranked.find((r) => r.p.lab === g.player)
    if (mine && mine !== best)
      headline(
        g,
        territories[area]!.name +
          ' 落选 · ' +
          (mine.issue ?? '相差 ' + (best!.score - mine.score) + ' 分，同分按种子裁决'),
        g.player,
        'economy',
      )
  }
  cl.requests = []
}
export function validClients(g: World) {
  const f = g.front.clients,
    due = nextRound(g.month)
  const unique = (a: number[]) => new Set(a).size === a.length
  return (
    f.offices.every(unique) &&
    unique(f.requests.map((r) => r.lab)) &&
    f.requests.every((p) => due < 120 && areas(g.seed, due).includes(p.area)) &&
    unique(f.active.map((c) => c.area)) &&
    f.active.every(
      (c, i) =>
        c.signed <= g.month &&
        c.signed + rules.term > g.month &&
        c.signed >= rules.first &&
        c.signed < 120 &&
        (c.signed - rules.first) % rules.window === 0 &&
        areas(g.seed, c.signed).includes(c.area) &&
        tenderFor(g.seed, c.signed, c.area) === c.sector &&
        (!i || c.signed >= f.active[i - 1]!.signed),
    )
  )
}
