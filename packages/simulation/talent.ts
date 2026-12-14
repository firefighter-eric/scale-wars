import {
  experts,
  expertById,
  levels,
  professions,
  recruitment as rules,
  type Expert,
  type Specialty,
} from '../../content/talent.ts'
import { bonus } from './effects.ts'
import { labs } from '../../content/labs.ts'
import type { Lab, Game } from './game.ts'

export type Contract = { id: string; left: number; months: number; mentor: boolean; coached: number }
export type Bid = { id: string; lab: number; premium: number }
export type Hiring = { pool: string[]; bids: Bid[] }
export type TalentAction =
  | { type: 'bid'; id: string; premium: number }
  | { type: 'withdraw' }
  | { type: 'renew' | 'assignment' | 'dismiss'; id: string }
type Report = (text: string, id?: number) => void

export const expert = (id: string) => expertById.get(id)!
export const talentCost = (l: Lab) =>
  Math.round((l.id === 6 ? 60 : 120) * (1 - bonus(l, 'recruit') / 100)) / 10
export const availableSeats = (l: Lab) => rules.slots - l.leads.length
export const staff = (l: Lab) => l.team + l.leads.length
export const wages = (l: Lab) =>
  l.team * 0.07 + l.leads.reduce((n, c) => n + levels[expert(c.id).level].salary, 0)
export const rankBonus = (months: number) =>
  Math.min(rules.maxGrowth, Math.floor(months / rules.training)) * rules.growth
export function output(p: Expert, months = 0) {
  return professions[p.role].values[p.level] + rankBonus(months)
}
export function contribution(l: Lab, key: Specialty) {
  let value = 0
  for (const c of l.leads) {
    const p = expert(c.id)
    if (!c.mentor && p.role === key) value += output(p, c.months)
  }
  return value
}
export function sign(id: string): Contract {
  return { id, left: rules.term, months: 0, mentor: false, coached: 0 }
}
export const myBid = (g: Game, lab = g.player) => g.hiring.bids.find((b) => b.lab === lab)
export const deadline = (month: number) => rules.round - (month % rules.round)
export const bonusFor = (bid: Bid) => levels[expert(bid.id).level].bonus + bid.premium
export const fee = (bid: Bid) => bonusFor(bid) * (bid.lab === 6 ? 0.5 : 1)
export const severance = (c: Contract) =>
  levels[expert(c.id).level].salary * Math.min(c.left, rules.severance)
export const renewFee = (l: Lab, id: string) =>
  Math.round(10 * rules.renewRate * fee({ lab: l.id, id, premium: 0 })) / 10

// Make a given campaign repeatable without depending on unrelated random draws.
function roll(seed: number, month: number, salt: number) {
  let x =
    Math.imul(seed, 0x9e3779b1) ^ Math.imul(month + 9, 0x85ebca6b) ^ Math.imul(salt + 23, 0xc2b2ae35)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}
export function hiring(
  seed: number,
  month: number,
  employed: string[] = [],
  prior: string[] = [],
): Hiring {
  const eligible = experts.filter((p) => !employed.includes(p.id))
  const priority = (p: Expert) =>
    Number(prior.includes(p.id)) * 2 ** 32 + roll(seed, month - (month % rules.round), p.art)
  eligible.sort((a, b) => priority(a) - priority(b))
  const selected: Expert[] = []
  // Prefer different specialties and new faces. Fill remaining spots if hiring has depleted the pool.
  for (const p of eligible) if (!selected.some((s) => s.role === p.role)) selected.push(p)
  for (const p of eligible) if (!selected.includes(p)) selected.push(p)
  return { pool: selected.slice(0, rules.list).map((p) => p.id), bids: [] }
}

const signals: Record<
  Specialty,
  { label: string; unit: string; value: (l: Lab) => number; start: number; step: number }
> = {
  speed: { label: '本地集群', unit: '组', value: (l) => l.facility.racks.length, start: 2, step: 1 },
  lab: { label: '已掌握科技', unit: '项', value: (l) => l.known.length, start: 0, step: 2 },
  serving: { label: '已发布模型', unit: '代', value: (l) => l.tier, start: 0, step: 1 },
  power: {
    label: '供电与散热升级',
    unit: '次',
    value: (l) => l.facility.power + l.facility.cooling,
    start: 0,
    step: 1,
  },
  demand: { label: '产品吸引力', unit: '', value: (l) => l.appeal, start: 1, step: 0.5 },
  revenue: { label: '模型能力', unit: '', value: (l) => l.score, start: 0, step: 20 },
}
export function fit(l: Lab, p: Expert) {
  const s = signals[p.role]
  return Math.min(3, Math.max(0, Math.floor((s.value(l) - s.start) / s.step)))
}
export function matchDetails(l: Lab, p: Expert) {
  const { label, unit, value, start, step } = signals[p.role]
  const score = fit(l, p)
  return { label, unit, value: value(l), score, next: score === 3 ? null : start + step * (score + 1) }
}
export const attraction = (g: Game, b: Bid) => b.premium + fit(g.labs[b.lab]!, expert(b.id))
export function contenders(g: Game, id: string, bids = g.hiring.bids) {
  return bids
    .filter((b) => b.id === id && g.labs[b.lab]!.cash >= 0)
    .sort((a, b) => attraction(g, b) - attraction(g, a))
}
export function terms(g: Game, b: Bid) {
  const l = g.labs[b.lab]!
  const current = myBid(g, b.lab)
  const unchanged = !!current && current.id === b.id && current.premium === b.premium
  const candidates = unchanged
    ? g.hiring.bids
    : [...g.hiring.bids.filter((other) => other.lab !== b.lab), b]
  const ranking = contenders(g, b.id, candidates)
  const cost = fee(b)
  const due = cost - (current ? fee(current) : 0)
  const issue =
    availableSeats(l) <= 0 ? '席位已满' : due > l.cash ? '签约金不足' : unchanged ? '已递交意向' : null
  return { cost, due, issue, ranking, leads: ranking[0]?.lab === l.id }
}

function withdraw(g: Game, l: Lab) {
  const offer = myBid(g, l.id)
  if (!offer) return false
  l.cash += fee(offer)
  g.hiring.bids.splice(g.hiring.bids.indexOf(offer), 1)
  return true
}
export function bidFor(g: Game, b: Bid) {
  if (
    !g.hiring.pool.includes(b.id) ||
    !Number.isInteger(b.premium) ||
    b.premium < 0 ||
    b.premium > rules.maxPremium
  )
    return false
  const l = g.labs[b.lab]!
  if (l.cash < 0 || terms(g, b).issue) return false
  withdraw(g, l)
  l.cash -= fee(b)
  g.hiring.bids.push(b)
  return true
}
function renew(l: Lab, c: Contract) {
  const price = renewFee(l, c.id)
  if (c.left > rules.renewWindow || price > l.cash) return false
  l.cash -= price
  c.left += rules.term
  return true
}

export function manageTalent(g: Game, action: TalentAction, report: Report) {
  const l = g.labs[g.player]!
  if (action.type === 'bid') {
    if (bidFor(g, { id: action.id, premium: action.premium, lab: l.id }))
      report('向' + expert(action.id).name + '发出签约意向')
  } else if (action.type === 'withdraw') {
    if (withdraw(g, l)) report('已撤回意向，退回签约金')
  } else {
    const c = l.leads.find((c) => c.id === action.id)
    if (!c) return
    if (action.type === 'dismiss') {
      const cost = severance(c)
      if (l.cash < cost) return
      l.cash -= cost
      l.leads.splice(l.leads.indexOf(c), 1)
      report('已与' + expert(c.id).name + '协商解约')
    } else if (action.type === 'assignment') {
      c.mentor = !c.mentor
      report(expert(c.id).name + (c.mentor ? '开始带教研究员' : '回到专业岗位'))
    } else if (renew(l, c)) report(expert(c.id).name + '续约 ' + rules.term + ' 个月')
  }
}

const interests: Specialty[] = [
  'speed',
  'lab',
  'power',
  'lab',
  'revenue',
  'speed',
  'lab',
  'demand',
  'demand',
  'serving',
]
function recruitRival(g: Game, report: Report) {
  const employed = g.labs.reduce((total, l) => total + l.leads.length, 0)
  if (
    employed + (g.front?.crew.startups.length ?? 0) + g.hiring.bids.length >=
    experts.length - rules.list - 1
  )
    return
  const rivals = g.labs.filter(
    (l) =>
      l.id !== g.player && l.cash > 54 && l.leads.length < (l.cash > 115 ? 2 : 1) && !myBid(g, l.id),
  )
  const rank = (l: Lab) => roll(g.seed, g.month, 130 + l.id)
  const l = rivals.sort((a, b) => rank(a) - rank(b))[0]
  if (!l) return
  const priority = (p: Expert) =>
    (interests[l.id] === p.role ? 4 : 0) +
    fit(l, p) +
    p.level +
    (roll(g.seed, g.month, l.id * 50 + p.art) % 5) -
    (l.leads.some((c) => expert(c.id).role === p.role) ? 6 : 0) -
    (contenders(g, p.id).length ? 1 : 0)
  const person = g.hiring.pool.map(expert).sort((a, b) => priority(b) - priority(a))[0]
  if (!person) return
  const premium = roll(g.seed, g.month, l.id + 991) % (l.cash > 70 ? 5 : 3)
  const player = myBid(g)
  const bid = { lab: l.id, id: person.id, premium }
  if (bidFor(g, bid) && player?.id === person.id) {
    const first = contenders(g, person.id)[0]!.lab
    report(
      labs[l.id]!.name +
        ' 竞聘' +
        person.name +
        (first === g.player ? '，你的意向仍领先' : '，你的意向已落后'),
      l.id,
    )
  }
}
function closeMarket(g: Game, report: Report) {
  const { pool, bids } = g.hiring
  for (const id of pool) {
    const winner = contenders(g, id)[0]
    if (!winner) continue
    const l = g.labs[winner.lab]!
    l.leads.push(sign(id))
    const p = expert(id)
    const lost = bids.some((b) => b.lab === g.player && b.id === id) && winner.lab !== g.player
    report(
      labs[winner.lab]!.name +
        ' 签下' +
        professions[p.role].label +
        ' ' +
        p.name +
        (lost ? '，你的签约金已退回' : ''),
      l.id,
    )
    for (const b of bids)
      if (b.id === id && b.lab !== l.id && g.labs[b.lab]!.cash >= 0) g.labs[b.lab]!.cash += fee(b)
  }
  const employed = g.labs.flatMap((l) => l.leads.map((c) => c.id))
  g.hiring = hiring(
    g.seed,
    g.month,
    [...employed, ...(g.front?.crew.startups.map((s) => s.id) ?? [])],
    pool,
  )
}

// Training can finish on the last month of a contract. Renewal and bidding are separate decisions.
export function contractMonth(c: Contract) {
  c.months++
  c.left--
  if (!c.mentor || ++c.coached < rules.training) return 0
  c.coached = 0
  return levels[expert(c.id).level].mentored
}

export function peopleMonth(g: Game, report: Report) {
  for (const l of g.labs) {
    if (l.cash < 0) {
      l.leads = []
      g.hiring.bids = g.hiring.bids.filter((b) => b.lab !== l.id)
      continue
    }
    for (const c of l.leads) {
      const p = expert(c.id)
      const count = contractMonth(c)
      if (count) {
        l.team += count
        if (l.id === g.player) report(p.name + '完成带教，新增 ' + count + ' 名研究员')
      }
      if (l.id === g.player) {
        if (c.left === rules.renewWindow || c.left === 1)
          report(p.name + '的合约剩余 ' + c.left + ' 个月，可提前续约')
        if (c.left === 0) report(p.name + '的合约到期，已离开团队')
        else if (!c.mentor && rankBonus(c.months) !== rankBonus(c.months - 1))
          report(p.name + '积累了新经验，专业能力提升')
      } else if (c.left === rules.renewWindow && c.months < rules.term && l.cash > 62) renew(l, c)
    }
    l.leads = l.leads.filter((c) => c.left > 0)
  }
  if (g.month % rules.round === 0) closeMarket(g, report)
  else recruitRival(g, report)
}
