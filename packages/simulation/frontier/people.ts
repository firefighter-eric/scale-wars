import { experts, levels } from '../../../content/talent.ts'
import { labs } from '../../../content/labs.ts'
import { aspirations, motives, talentRules as rules } from '../../../content/frontier/people.ts'
import { expert, fit, myBid, availableSeats, type Contract } from '../talent.ts'
import { headline, mix, signal, type World } from './race.ts'
import type { Lab } from '../game.ts'
import type { Crew } from './schema.ts'
export type CrewAction =
  | { type: 'approach'; id: string; premium: number }
  | { type: 'retain'; method: 'match' | 'promise' | 'leave' }
  | { type: 'joint'; a: string; b: string }
  | { type: 'incubate'; id: string }
export function newCrew(): Crew {
  return {
    careers: experts.map((p) => ({
      trust: 51 + p.level * 4,
      influence: 15 + p.level * 15,
      protected: 0,
      lastMove: 0,
    })),
    incoming: null,
    search: null,
    promises: [],
    pair: null,
    startups: [],
    cool: 0,
  }
}
export const career = (g: World, id: string) =>
  g.front.crew.careers[experts.findIndex((p) => p.id === id)]!
export const goal = (id: string) => motives[aspirations[id]!]!
const range = (n: number) => Math.max(0, Math.min(100, n))
const member = (l: Lab, id: string) => l.leads.find((c) => c.id === id)
const room = (g: World, l: Lab) => l.cash >= 0 && availableSeats(l) > (myBid(g, l.id) ? 1 : 0)
const pay = (g: World, id: string) =>
  levels[expert(id).level].bonus + Math.floor(career(g, id).influence / 12)
export const followers = (g: World, id: string) => 1 + Math.floor(career(g, id).influence / 20)
export const employer = (g: World, id: string) => g.labs.find((l) => member(l, id))
function retainer(g: World, lab: number, price: number) {
  const owner = g.labs[lab]!
  if (owner.cash >= 0) owner.cash += price
}
function exit(g: World, source: Lab, id: string, dest?: Lab, backed = false) {
  const crew = g.front.crew,
    c = member(source, id)!,
    cv = career(g, id)
  const count = Math.min(source.team - 1, followers(g, id))
  source.team -= count
  source.leads = source.leads.filter((v) => v.id !== id)
  cv.lastMove = g.month
  cv.protected = g.month + rules.hold
  cv.trust = 58
  crew.promises = crew.promises.filter((v) => v.id !== id)
  if (crew.pair?.a === id || crew.pair?.b === id) crew.pair = null
  if (dest) {
    dest.leads.push({ ...c, mentor: false })
    dest.team += count
  } else crew.startups.push({ id, count, backed, until: g.month + rules.venture })
  headline(
    g,
    expert(id).name +
      ' 带领 ' +
      count +
      ' 人离开 ' +
      labs[source.id]!.name +
      (dest ? '，加入 ' + labs[dest.id]!.name : backed ? '，获得孵化投资' : '，成立独立公司'),
    source.id,
    'talent',
  )
}
export function approachQuote(g: World, id: string, premium: number) {
  const me = g.labs[g.player]!,
    source = employer(g, id),
    crew = g.front.crew
  if (
    !source ||
    source.id === me.id ||
    source.cash < 0 ||
    !Number.isInteger(premium) ||
    premium < 0 ||
    premium > 2
  )
    return null
  const cv = career(g, id),
    p = expert(id),
    price = pay(g, id) + premium * rules.raise
  const left = member(source, id)!.left
  const issue = crew.search
    ? '已有外部邀约'
    : !room(g, me)
      ? '需预留一个席位'
      : left <= rules.window
        ? '合约即将结束'
        : cv.protected > g.month
          ? '处于留任期'
          : g.month >= 118
            ? '来不及签约'
            : me.cash < price
              ? '资金不足'
              : null
  const odds = range(68 - cv.trust * 0.75 + (fit(me, p) - fit(source, p)) * 8 + premium * 22)
  return { issue, price, odds: Math.round(odds), source, left }
}
function searchDecision(g: World) {
  const crew = g.front.crew,
    deal = crew.search
  if (!deal) return
  const q = approachQuote(g, deal.id, deal.premium)
  const me = g.labs[g.player]!
  if (q && q.source.id === deal.lab && deal.due > g.month) return
  crew.search = null
  const name = expert(deal.id).name
  if (!q || !room(g, me) || q.source.id !== deal.lab) {
    retainer(g, me.id, deal.price)
    headline(g, name + ' 邀约取消，预付款退回', me.id, 'talent')
    return
  }
  const counter =
    q.source.cash >= 35 && career(g, deal.id).influence >= 35 && mix(g.seed, deal.lab, g.month) % 2 === 0
  const cost = counter ? Math.ceil(deal.price * 0.45) : 0
  const accepted = mix(g.seed, expert(deal.id).art + 321, g.month) % 100 < q.odds - (counter ? 18 : 0)
  if (counter) {
    q.source.cash -= cost
    headline(
      g,
      labs[deal.lab]!.name + ' 追加 $' + cost + 'M 留人，签约机会下降 18 点',
      deal.lab,
      'talent',
    )
  }
  if (accepted) exit(g, q.source, deal.id, me)
  else {
    retainer(g, me.id, deal.price - 1)
    const cv = career(g, deal.id)
    cv.protected = g.month + 4
    cv.trust = range(cv.trust + 6)
    headline(g, name + ' 婉拒邀约，退回 $' + (deal.price - 1) + 'M，另扣 $1M 接洽成本', me.id, 'talent')
  }
}
function defense(g: World, method: 'match' | 'promise' | 'leave') {
  const crew = g.front.crew,
    deal = crew.incoming
  if (!deal) return false
  const me = g.labs[g.player]!,
    c = member(me, deal.id),
    dest = g.labs[deal.lab]!,
    cv = career(g, deal.id),
    p = expert(deal.id)
  if (!c || !room(g, dest)) {
    retainer(g, dest.id, deal.price)
    headline(g, labs[dest.id]!.name + ' 的邀约作废', dest.id, 'talent')
  } else if (method === 'leave') exit(g, me, deal.id, dest)
  else if (method === 'match' || method === 'promise') {
    if (method === 'match') {
      if (me.cash < deal.price) return false
      me.cash -= deal.price
      cv.trust = range(cv.trust + 24)
      headline(g, '支付 $' + deal.price + 'M 留任奖金，' + p.name + ' 决定留下', me.id, 'talent')
    } else {
      if (c.left <= rules.promise || g.month + rules.promise >= 120) return false
      crew.promises.push({
        id: deal.id,
        due: g.month + rules.promise,
        baseline: aspirations[deal.id] === 2 ? me.known.length : me.team,
      })
      headline(
        g,
        '答应' + p.name + '在 ' + rules.promise + ' 个月内' + goal(deal.id).want,
        me.id,
        'talent',
      )
    }
    cv.protected = g.month + rules.hold
    retainer(g, dest.id, deal.price)
  } else return false
  crew.incoming = null
  crew.cool = g.month + rules.cool
  return true
}
export function actCrew(g: World, a: CrewAction) {
  const crew = g.front.crew,
    me = g.labs[g.player]!
  switch (a.type) {
    case 'retain':
      return defense(g, a.method)
    case 'approach': {
      const q = approachQuote(g, a.id, a.premium)
      if (!q || q.issue) return false
      me.cash -= q.price
      crew.search = {
        id: a.id,
        lab: q.source.id,
        price: q.price,
        premium: a.premium,
        due: g.month + rules.window,
      }
      headline(
        g,
        '向 ' +
          labs[q.source.id]!.name +
          ' 的' +
          expert(a.id).name +
          ' 发出外部邀约，预付 $' +
          q.price +
          'M',
        me.id,
        'talent',
      )
      signal(g, 2)
      return true
    }
    case 'joint': {
      if (
        crew.pair ||
        a.a === a.b ||
        !member(me, a.a) ||
        !member(me, a.b) ||
        me.cash < rules.collabFee ||
        g.month >= 119
      )
        return false
      me.cash -= rules.collabFee
      crew.pair = { a: a.a, b: a.b, until: g.month + rules.collab }
      headline(g, expert(a.a).name + ' 和' + expert(a.b).name + ' 组建联合小组', me.id, 'talent')
      return true
    }
    case 'incubate': {
      const c = member(me, a.id)
      if (
        !c ||
        c.months < rules.tenure ||
        me.cash < rules.privateFund ||
        g.month + rules.venture >= 120 ||
        crew.incoming?.id === a.id ||
        crew.promises.some((d) => d.id === a.id)
      )
        return false
      me.cash -= rules.privateFund
      exit(g, me, a.id, undefined, true)
      return true
    }
  }
}
function checkPromises(g: World, pub?: boolean) {
  const crew = g.front.crew,
    me = g.labs[g.player]!
  for (const item of [...crew.promises]) {
    const { id, due } = item,
      cv = career(g, id)
    const fulfilled = [
      pub === true,
      pub === false,
      me.known.length > item.baseline,
      me.team >= item.baseline + 4,
    ][aspirations[id]!]
    if (fulfilled) {
      cv.trust = range(cv.trust + 30)
      cv.influence = range(cv.influence + 8)
      headline(g, '履行与' + expert(id).name + '的约定，忠诚提升', me.id, 'talent')
    } else if (due <= g.month && pub === undefined) {
      headline(g, '未能兑现承诺，' + expert(id).name + ' 决定离开', me.id, 'talent')
      if (member(me, id)) exit(g, me, id)
    } else continue
    crew.promises = crew.promises.filter((d) => d.id !== id)
  }
}
export function respondToRelease(g: World, l: Lab, open: boolean) {
  for (const c of l.leads) {
    const cv = career(g, c.id),
      a = aspirations[c.id]!
    cv.influence = range(cv.influence + 6)
    if (a === 0 || a === 1) cv.trust = range(cv.trust + ((a === 0) === open ? 12 : -13))
  }
  if (l.id === g.player) checkPromises(g, open)
}
// Reconcile changes made by regular hiring, retirement, insolvency, or a manual dismissal.
export function syncCrew(g: World) {
  const me = g.labs[g.player]!,
    crew = g.front.crew,
    d = crew.incoming
  if (d && (!member(me, d.id) || !room(g, g.labs[d.lab]!))) defense(g, 'leave')
  if (crew.pair && (!member(me, crew.pair.a) || !member(me, crew.pair.b))) crew.pair = null
  crew.promises = crew.promises.filter((p) => member(me, p.id))
}
export function crewMonth(g: World) {
  const me = g.labs[g.player]!,
    crew = g.front.crew
  syncCrew(g)
  for (const s of crew.startups) {
    if (s.until !== g.month) continue
    if (s.backed) me.cash += rules.dividend
    headline(
      g,
      expert(s.id).name +
        ' 的创业项目到期' +
        (s.backed ? '，投资分红 $' + rules.dividend + 'M' : '，重新进入人才市场'),
      me.id,
      'talent',
    )
  }
  crew.startups = crew.startups.filter((s) => s.until > g.month)
  for (const l of g.labs) {
    if (l.cash < 0) continue
    for (const c of l.leads) {
      const cv = career(g, c.id)
      if (!c.months) cv.trust = Math.max(cv.trust, 50)
      if (c.months && c.months % 3 === 0) {
        cv.influence = range(cv.influence + 3)
        cv.trust = range(
          cv.trust + fit(l, expert(c.id)) - 2 + (c.mentor && aspirations[c.id] === 3 ? 5 : 0),
        )
      }
    }
  }
  if (crew.pair) {
    const { a, b, until } = crew.pair
    const different = expert(a).role !== expert(b).role
    const opposite = aspirations[a]! + aspirations[b]! === 1
    for (const id of [a, b]) {
      const cv = career(g, id)
      cv.trust = range(cv.trust + (opposite ? -2 : 2))
      cv.influence = range(cv.influence + 1)
    }
    if (different) me.progress = Math.min(100, me.progress + 1.5)
    if (until === g.month) {
      if (!different && me.project) me.project.left = Math.max(1, me.project.left - 2)
      if (!different && !me.project) me.team += 2
      crew.pair = null
      headline(
        g,
        '联合小组完成合作' +
          (different ? '，共同加速训练' : me.project ? '，在研工期缩短' : '，新增 2 名研究员'),
        me.id,
        'talent',
      )
    }
  }
  checkPromises(g)
  searchDecision(g)
  if (crew.incoming && crew.incoming.due <= g.month) defense(g, 'leave')
  if (crew.incoming || g.month < crew.cool || g.month >= 118) return
  const score = (c: Contract) => career(g, c.id).influence - career(g, c.id).trust
  const person = me.leads
    .filter(
      (c) =>
        c.months >= rules.tenure &&
        c.left > rules.window &&
        career(g, c.id).protected <= g.month &&
        career(g, c.id).trust < 80 &&
        !crew.promises.some((d) => d.id === c.id),
    )
    .sort((a, b) => score(b) - score(a))[0]
  if (!person) return
  const price = pay(g, person.id)
  const lab = g.labs
    .filter((l) => l.id !== me.id && room(g, l) && l.cash >= price + 18)
    .sort(
      (a, b) => Number(b.id === g.front.rival) - Number(a.id === g.front.rival) || b.cash - a.cash,
    )[0]
  if (!lab) return
  lab.cash -= price
  crew.incoming = { id: person.id, lab: lab.id, price, due: g.month + rules.window }
  headline(
    g,
    labs[lab.id]!.name +
      ' 出价 $' +
      price +
      'M 挖走' +
      expert(person.id).name +
      '，还有 ' +
      rules.window +
      ' 个月可挽留',
    lab.id,
    'talent',
  )
}
export function validCrew(g: World) {
  const crew = g.front.crew,
    me = g.labs[g.player]!,
    a = crew.incoming,
    b = crew.search
  const pending = (month: number, max: number) =>
    (month > g.month || (!!g.end && month === g.month)) && month <= g.month + max
  return (
    crew.careers.every((c) => c.lastMove <= g.month && c.protected <= g.month + rules.hold) &&
    crew.cool <= g.month + rules.cool &&
    (!a || (a.lab !== me.id && member(me, a.id) && pending(a.due, rules.window))) &&
    (!b || (b.lab !== me.id && member(g.labs[b.lab]!, b.id) && pending(b.due, rules.window))) &&
    new Set(crew.promises.map((p) => p.id)).size === crew.promises.length &&
    crew.promises.every((p) => member(me, p.id) && pending(p.due, rules.promise)) &&
    (!crew.pair ||
      (crew.pair.a !== crew.pair.b &&
        member(me, crew.pair.a) &&
        member(me, crew.pair.b) &&
        pending(crew.pair.until, rules.collab))) &&
    crew.startups.every((s) => pending(s.until, rules.venture))
  )
}
