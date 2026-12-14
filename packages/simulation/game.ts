import { expansionMonth } from '../../content/frontier/race.ts'
import { finalRules } from '../../content/frontier/finale.ts'
import { actFinal, advanceFinal, decide, recordPublication, type EndAction } from './frontier/finale.ts'
import { actIndustry, industryMonth, type IndustryAction } from './frontier/cycles.ts'
import { clientsMonth, delivery, tradeClient, type ClientAction } from './frontier/markets.ts'
import { actCrew, crewMonth, respondToRelease, syncCrew, type CrewAction } from './frontier/people.ts'
import {
  changeStudio,
  freezeLite,
  targetsLite,
  studioMonth,
  dataFor,
  grade,
  publishReport,
  type StudioAction,
} from './frontier/release.ts'
import { bidChips, rebid, clearSupply, returnStock, type SupplyAction } from './frontier/supply.ts'
import {
  live,
  type World,
  type RaceAction,
  newFront,
  openingRival,
  ambition,
  expansion,
  pursue,
  headline,
  signal,
  commit,
  firstLaunch,
  breakthroughsThisMonth,
  counter,
  posture,
} from './frontier/race.ts'
import type { Frontier } from './frontier/schema.ts'
import { prepare, type Preparation } from './preparation.ts'
import { recruitment } from '../../content/talent.ts'
import { recordMedals, type Award } from './medals.ts'
import { regions } from '../../content/regions.ts'
import { award, charge, type TenderAction } from './tenders.ts'
import { market, rate, gain } from './economy.ts'
export { market, rate, gain, burn } from './economy.ts'
import {
  staff,
  talentCost,
  hiring,
  manageTalent,
  peopleMonth,
  type Hiring,
  type Contract,
  type TalentAction,
} from './talent.ts'
import {
  facility,
  installed,
  cluster,
  placeOrder,
  cancelOrder,
  reserveCloud,
  nameOf,
  finishLease,
  runFacility,
  suggestBuild,
  type ComputeAction,
  type Facility,
} from './compute.ts'
import { chips, chipIds, modes, rental } from '../../content/compute.ts'
import { byId, policies, plans } from '../../content/tech.ts'
import {
  type Research,
  type Disclosure,
  emptyResearch,
  proceed,
  schedule,
  progressResearch,
  begin,
  blueprint,
  opponentResearch,
  availablePlans,
} from './research.ts'
import {
  competition,
  labs,
  events,
  prices,
  tracks,
  openings,
  financing,
  victory,
} from '../../content/labs.ts'

export const limit = 120
export const stamp = (month: number) =>
  `${2017 + Math.floor(month / 12)}.${String((month % 12) + 1).padStart(2, '0')}`
export function money(n: number) {
  const amount = Math.abs(n)
  const sign = n < 0 ? '−' : ''
  // A small monthly loss still shortens the runway. Do not round it to negative zero.
  if (!amount || amount >= 0.05) return sign + '$' + amount.toFixed(1) + 'M'
  if (amount >= 0.001) return sign + '$' + Math.round(amount * 1000) + 'K'
  return sign + (amount < 0.000001 ? '<$1' : '$' + Math.round(amount * 1_000_000))
}
export type Lab = Research & {
  id: number
  cash: number
  facility: Facility
  team: number
  leads: Contract[]
  score: number
  progress: number
  allocation: number
  tier: number
  track: number
  price: number
  appeal: number
  funding: number
  streak: number
}
export type LedgerEntry = Readonly<{
  month: number
  scores: readonly number[]
  shares: readonly number[]
  cash: number
  net: number
  team: number
  gpu: number
  known: number
  tier: number
}>
export type NewsKind = 'release' | 'fleet' | 'talent' | 'science' | 'economy'
export type Game = {
  version: 8 | 9
  front?: Frontier
  awards: Award[]
  opening: number
  history: readonly LedgerEntry[]
  hiring: Hiring
  disclosures: Disclosure
  month: number
  player: number
  seed: number
  labs: Lab[]
  news: { month: number; text: string; id: number; kind?: NewsKind }[]
  event: number | null
  end: { winner: number; reason: string } | null
}
export type Training = Pick<Lab, 'plan' | 'track' | 'allocation'>
export type Action =
  | EndAction
  | IndustryAction
  | ClientAction
  | CrewAction
  | StudioAction
  | SupplyAction
  | RaceAction
  | ({ type: 'configure' } & Training)
  | { type: 'schedule'; id: string; policy: number; reserve: number }
  | { type: 'unschedule' }
  | { type: 'research'; id: string; policy: number }
  | { type: 'prepare'; setup: Preparation }
  | { type: 'plan'; value: number }
  | TenderAction
  | ComputeAction
  | TalentAction
  | { type: 'tick' | 'team' | 'fund' }
  | { type: 'allocate' | 'price' | 'track' | 'choose'; value: number }
  | { type: 'release'; open: boolean }

function report(g: Game, text: string, id = g.player, kind?: NewsKind) {
  g.news.unshift({ month: g.month, text, id, ...(kind ? { kind } : {}) })
  if (g.news.length > 100) g.news.pop()
}

export function start(player = 0, seed = 42, opening = 1): Game {
  if (
    !Number.isInteger(player) ||
    !labs[player] ||
    !Number.isInteger(opening) ||
    !openings[opening] ||
    !Number.isSafeInteger(seed)
  )
    throw Error('无法识别开局参数')
  const game: Game = {
    version: 8,
    awards: [],
    opening,
    history: [],
    hiring: hiring(seed, 0),
    disclosures: {},
    month: 0,
    player,
    seed,
    event: null,
    end: null,
    labs: labs.map(({ skill }, id) => ({
      ...emptyResearch(),
      id,
      cash: openings[id === player ? opening : 1]!.cash,
      score: skill,
      team: id === 3 ? 30 : 24,
      facility: facility(),
      leads: [],
      progress: id === player ? 36 : 12 + (((((seed % 38) + id * 17) % 38) + 38) % 38),
      allocation: 70,
      tier: 0,
      track: 0,
      price: 1,
      appeal: id === 7 ? 1.3 : 1,
      funding: 0,
      streak: 0,
    })),
    news: [],
  }
  report(game, '全球 AI 竞赛开启，十家实验室入场', -1)
  report(game, openings[opening]!.name + ' · 启动资金 ' + money(game.labs[player]!.cash))
  report(game, `${labs[player]!.line}-1 启动预训练`)
  return game
}

// Keep classic campaigns and authored challenge saves on their original rules.
export function campaign(player = 0, seed = 42, opening = 1): World {
  const base = start(player, seed, opening)
  const g: World = { ...base, version: 9, front: newFront(base) }
  openingRival(g)
  rebid(g)
  headline(g, '争夺全球首发 · 赶在 ' + labs[g.front.rival]!.name + ' 等同行之前发布', -1)
  return g
}
export { talentCost } from './talent.ts'
export const model = (l: Lab, next = false) => labs[l.id]!.line + '-' + (l.tier + (next ? 1 : 0))

// Immediate post-payment cash flow, holding all other decisions and demand constant.
export function researchBudget(g: Game, next?: { tech: { id: string }; cost: number; months: number }) {
  const me = g.labs[g.player]!
  const engaged = me.project
    ? me
    : next
      ? { ...me, project: { id: next.tech.id, policy: 0, total: next.months, left: next.months } }
      : me
  const cash = me.cash - (me.project ? 0 : (next?.cost ?? 0))
  const { net } = market({ ...g, labs: g.labs.map((l) => (l.id === me.id ? engaged : l)) })[me.id]!
  return { cash, net, runway: net < 0 ? Math.max(0, Math.floor(cash / -net)) : Infinity }
}

function release(g: Game, l: Lab, open: boolean) {
  if (l.progress < 100) return
  const review = live(g) ? grade(g, l, open) : null
  l.score = review?.score ?? l.score + gain(l)
  l.tier++
  l.progress = 0
  if (l.track === 2) l.appeal += 0.2
  if (open) {
    l.appeal += l.id === 8 ? 0.9 : 0.45
    for (const rival of g.labs) {
      if (rival.cash >= 0 && rival.score < l.score) rival.progress = Math.min(100, rival.progress + 16)
    }
  } else if (!review) l.cash += 8
  report(
    g,
    `${labs[l.id]!.name} ${open ? '开源' : '发布'} ${model(l)} · 能力 ${l.score}`,
    l.id,
    'release',
  )
  if (live(g) && review) {
    publishReport(g, l, review)
    recordPublication(g, review)
    respondToRelease(g, l, open)
    firstLaunch(g, l)
  }
  if (!live(g) && !g.end && l.score >= victory.score)
    g.end = { winner: l.id, reason: '率先发布 AGI 模型' }
}

function serviceAllocation(g: World, l: Lab, route: number) {
  let train = l.tier >= 5 ? 40 : 62
  if (route === 4 && l.tier >= 4) train = 15
  if (route === 2) train = g.front.finish.counts[l.id]!.opens >= finalRules.editions ? 12 : 65
  return l.cash < 34 ? Math.min(32, train) : train
}
// Rivals use their own runway, the shared market and their chosen specialization.
function rival(g: Game, l: Lab, pressure: boolean) {
  const plan = live(g) && g.month >= expansionMonth ? ambition(g, l.id) : null
  const reserve = plan?.expanding ? (plan.route === 2 ? 0 : 21) : 24
  if (plan?.expanding && live(g) && targetsLite(g, l)) freezeLite(g, l)
  if (l.progress >= 100)
    release(
      g,
      l,
      (l.id === 8 && live(g) && g.front.tactics[8]!.until > g.month) ||
        ((plan?.expanding || plan?.route === 2 || [5, 8, 4].includes(l.id) || pressure) &&
          l.cash > reserve),
    )
  if (l.cash < (plan?.expanding && l.funding < 1 ? 26 : 12) && l.funding < financing.max) {
    l.funding++
    l.cash += financing.amount
  }
  const invest =
    (g.month + l.id * 2) % (pressure ? competition.pressurePeriod : competition.investmentPeriod) === 0
  if (plan?.expanding && installed(l) < 1024 && l.cash > 49) {
    const item = suggestBuild(g, l, true)
    if (item) placeOrder(g, l, item)
  } else if (!plan?.expanding && invest && l.cash > 44) {
    if (([1, 3, 6].includes(l.id) && l.team < 42) || installed(l) > l.team * 12) {
      l.cash -= talentCost(l)
      l.team += recruitment.teamGroup
    } else {
      const item = suggestBuild(g, l, pressure || [4, 7].includes(l.id))
      if (item) placeOrder(g, l, item)
    }
  }
  l.facility.mode =
    l.cash < 20 || cluster({ ...l, facility: { ...l.facility, mode: 1 } }).ratio < 0.82 ? 0 : 1
  if (l.progress === 0)
    l.track = plan?.track ?? ([3, 1].includes(l.id) ? 1 : [4, 7].includes(l.id) ? 2 : 0)
  l.allocation = l.cash < 24 ? 35 : l.cash > 68 ? 75 : 60
  l.price = l.cash < 18 ? 2 : pressure || [7, 4].includes(l.id) ? 0 : 1
  if (plan && live(g)) {
    if (plan.expanding || plan.route === 3) l.price = 0
    pursue(g, l)
  } else opponentResearch(g, l, pressure)
  if (l.progress === 0) l.plan = -1
  if (pressure) l.allocation = Math.min(l.allocation, competition.pressureAllocation)
  if (live(g)) {
    posture(g, l)
    if (plan?.expanding) {
      l.allocation = serviceAllocation(g, l, plan.route)
      return
    }
    const record = g.front.finish.counts[l.id]!
    const clients = g.front.clients.ledgers[l.id]!
    if (
      record.opens >= finalRules.editions &&
      l.known.includes('tools') &&
      g.front.studio.recent[l.id]?.open &&
      l.score < finalRules.score
    ) {
      // Shift from training to serving users. Compare the same three previews available to the player.
      l.allocation = 15
      let best = -Infinity,
        chosen = l.price
      for (let price = 0; price < prices.length; price++) {
        l.price = price
        const view = market(g)[l.id]!,
          value = view.share + delivery(g, l).income * 1.7
        if (value > best) {
          best = value
          chosen = price
        }
      }
      l.price = chosen
    } else if (
      clients.delivered >= finalRules.invoices * 0.75 &&
      (g.front.studio.recent[l.id]?.metrics[3] ?? 0) >= finalRules.efficiency
    ) {
      l.price = 0
      l.allocation = 24
    }
  }
}

function checkMarket(g: Game) {
  const leader = g.labs.find((l) => l.cash >= victory.cash && l.streak >= victory.streak)
  if (leader) g.end = { winner: leader.id, reason: '连续 6 个月占据 40% 市场且持有 $80M' }
}

// A ledger entry describes a settled month at the moment decisions were locked in.
export function snapshot(g: Game, data = market(g)): LedgerEntry {
  const l = g.labs[g.player]!
  return {
    month: g.month,
    scores: g.labs.map((l) => l.score),
    shares: data.map((d) => d.share),
    cash: l.cash,
    net: data[g.player]!.net,
    team: staff(l),
    gpu: installed(l),
    known: l.known.length,
    tier: l.tier,
  }
}
function advance(g: Game) {
  const me = g.labs[g.player]!
  if (me.progress >= 100) return
  const data = market(g)
  const settled = live(g) ? g.labs.map((l) => delivery(g, l)) : null
  if (live(g) && settled) advanceFinal(g, data, settled)
  g.history = [...g.history, snapshot(g, data)]
  g.month++
  for (const chip of chipIds) {
    if (chips[chip].month === g.month)
      report(g, chips[chip].name + ' 开放采购，查看集群升级方案', -1, 'fleet')
  }
  for (const l of g.labs) {
    if (l.cash < 0) continue
    l.streak = data[l.id]!.share >= victory.share ? l.streak + 1 : 0
    l.cash += data[l.id]!.net
    if (l.cash < 0) {
      report(g, labs[l.id]!.name + ' 资金耗尽，退出竞赛', l.id, 'economy')
      continue
    }
    const nextProgress = l.progress + rate(l)
    l.progress = Math.min(100, g.front ? Math.round(nextProgress * 1e6) / 1e6 : nextProgress)
    const project = l.project
    const mode = progressResearch(g, l)
    const cloudEnding = l.facility.cloud === 1
    const delivered = runFacility(l)
    if (delivered && (l.id === g.player || ['h100', 'mi300x', 'b200'].includes(delivered.item)))
      report(g, labs[l.id]!.name + ' · ' + nameOf(delivered.item) + ' 已投运', l.id, 'fleet')
    if (cloudEnding && l.id === g.player) report(g, '云算力租期已结束', l.id, 'fleet')

    if (project && mode !== undefined && (l.id === g.player || mode > 0))
      report(
        g,
        labs[l.id]!.name + ' · ' + byId.get(project.id)!.name + ' · ' + (policies[mode] ?? '研究完成'),
        l.id,
        'science',
      )
  }
  // The lease expires after its final settlement, even if its owner has dropped out.
  for (const l of g.labs) {
    const lease = finishLease(l.facility)
    if (lease) {
      report(g, labs[l.id]!.name + ' · ' + regions[lease.region].name + ' 算力租约到期', l.id, 'fleet')
    }
  }
  if (live(g)) {
    breakthroughsThisMonth(g)
    clearSupply(g)
    studioMonth(g)
    clientsMonth(g, settled!)
  }
  if (me.cash < 0) {
    g.end = { winner: -1, reason: '现金耗尽，实验室停止运营' }
    return
  }
  peopleMonth(g, (text, id) => report(g, text, id, 'talent'))
  if (live(g)) {
    crewMonth(g)
    if (g.month === expansionMonth - 3 || g.month === expansionMonth) {
      const plan = expansion(g)
      if (plan)
        headline(
          g,
          labs[plan.id]!.name +
            (g.month < expansionMonth ? ' 将在三个月后扩张 · ' : ' 启动扩张 · ') +
            plan.name,
          plan.id,
          'economy',
        )
    }
    counter(g)
  }
  const threat = data.findIndex((m) => m.share >= 30)
  const previous = g.history.at(-2)?.shares.findIndex((s) => s >= 30) ?? -1
  if (threat >= 0 && previous !== threat)
    report(g, labs[threat]!.name + ' 份额达到 30%，同行发起价格战', threat, 'economy')
  if (threat < 0 && previous >= 0) report(g, '没有实验室守住 30% 份额，价格战结束', -1, 'economy')
  for (const l of g.labs) {
    if (l.id !== g.player && l.cash >= 0) rival(g, l, threat >= 0 && threat !== l.id)
    if (g.end) return
  }
  if (live(g)) {
    industryMonth(g)
    decide(g, data)
  } else checkMarket(g)
  if (g.end) return
  if (g.month >= limit) {
    const leader = g.labs
      .filter((l) => l.cash >= 0)
      .sort((a, b) => b.score - a.score || b.cash - a.cash)[0]!
    g.end = { winner: leader.id, reason: '十年期满，已发布模型能力领先（同分比较现金）' }
    return
  }
  const next = proceed(g, me)
  if (next) report(g, '路线立项 · ' + next.name, me.id, 'science')
  if (me.progress >= 100) report(g, model(me, true) + ' 训练完成，等待发布')
  const index = events.findIndex((e) => e.month === g.month)
  if (index !== -1) g.event = index
}

export function step(state: Game, action: Action): Game {
  if (action.type === 'read-review') {
    if (!state.front?.studio.receipt) return state
    return { ...state, front: { ...state.front, studio: { ...state.front.studio, receipt: false } } }
  }
  if (
    action.type === 'release' &&
    (typeof action.open !== 'boolean' || state.labs[state.player]!.progress < 100)
  )
    return state
  if (
    live(state) &&
    dataFor(state).repair > state.month &&
    ['configure', 'track', 'plan', 'maneuver', 'release'].includes(action.type)
  )
    return state
  if (state.end || (state.event !== null && action.type !== 'choose')) return state
  // Settled entries are immutable, so previewing an action only clones the live state.
  const { history, ...activeState } = state
  const g: Game = { ...structuredClone(activeState), history }
  const l = g.labs[g.player]!
  if (live(g) && g.front.studio.receipt) g.front.studio.receipt = false
  switch (action.type) {
    case 'goal':
    case 'final':
      if (!live(g) || !actFinal(g, action)) return state
      break
    case 'respond':
      if (!live(g) || !actIndustry(g, action.plan)) return state
      break
    case 'office':
    case 'pitch':
      if (!live(g) || !tradeClient(g, action)) return state
      break
    case 'approach':
    case 'joint':
    case 'retain':
    case 'incubate':
      if (!live(g) || !actCrew(g, action)) return state
      break
    case 'blind-test':
    case 'lite':
    case 'corpus':
    case 'polish':
    case 'delay':
      if (!live(g) || !changeStudio(g, action)) return state
      break
    case 'futures':
      if (!live(g) || !bidChips(g, action.level)) return state
      break
    case 'maneuver':
      if (!live(g) || !commit(g, action.choice)) return state
      break
    case 'configure': {
      const { allocation, plan, track } = action
      if (
        l.progress >= 100 ||
        !Number.isInteger(allocation) ||
        allocation < 0 ||
        allocation > 100 ||
        !Number.isInteger(track) ||
        !tracks[track] ||
        !Number.isInteger(plan) ||
        !(plan === -1 || availablePlans(l).includes(plans[plan]!))
      )
        return state
      const restart = track !== l.track || blueprint({ ...l, track, plan }) !== blueprint(l)
      const changed = track !== l.track || plan !== l.plan
      if (!changed && l.allocation === allocation) return state
      Object.assign(l, { allocation, plan, track })
      if (restart) l.progress = 0
      report(
        g,
        changed
          ? tracks[track]!.title + ' · ' + blueprint(l).name + (restart ? '，重新训练' : '，保留进度')
          : '训练算力调整至 ' + allocation + '%',
      )
      break
    }
    case 'schedule': {
      const target = byId.get(action.id)
      if (target && schedule(g, l, target, action.policy, action.reserve))
        report(g, '规划研究路线 · ' + target.name, l.id, 'science')
      break
    }
    case 'unschedule':
      if (l.agenda) {
        l.agenda = null
        report(g, '已停止后续自动立项')
      }
      break
    case 'research': {
      const t = byId.get(action.id)
      if (t && !l.project && !l.agenda) {
        begin(g, l, t, action.policy)
        if (l.project) report(g, '立项 · ' + t.name, l.id, 'science')
      }
      break
    }
    case 'plan': {
      const p = plans[action.value]
      if (
        l.progress < 100 &&
        l.plan !== action.value &&
        (action.value === -1 || (p && availablePlans(l).includes(p)))
      ) {
        const old = blueprint(l)
        l.plan = action.value
        if (old !== blueprint(l)) l.progress = 0
      }
      break
    }
    case 'tick':
      advance(g)
      break
    case 'allocate':
      if (Number.isInteger(action.value) && action.value >= 0 && action.value <= 100)
        l.allocation = action.value
      break
    case 'track':
      if (tracks[action.value] && l.track !== action.value && l.progress < 100) {
        l.progress = 0
        l.track = action.value
        report(g, '切换至' + tracks[l.track]!.title + '，重新训练')
      }
      break
    case 'price':
      if (prices[action.value] && l.price !== action.value) {
        l.price = action.value
        report(g, '定价调整为' + prices[action.value]!.title, l.id, 'economy')
      }
      break
    case 'release':
      release(g, l, action.open)
      break
    case 'bid':
    case 'withdraw':
    case 'dismiss':
    case 'renew':
    case 'assignment':
      if (
        live(g) &&
        action.type === 'dismiss' &&
        (g.front.crew.incoming?.id === action.id ||
          g.front.crew.promises.some((p) => p.id === action.id))
      )
        return state
      manageTalent(g, action, (text, id) => report(g, text, id, 'talent'))
      break
    case 'prepare': {
      const result = prepare(l, action.setup)
      if (!result || !result.changed || result.lab.cash < 0) return state
      g.labs[l.id] = result.lab
      report(
        g,
        '科研实验台 · ' +
          result.changes.join('、') +
          (result.cost > 0 ? ' · 支付 ' + money(result.cost) : ''),
        l.id,
        'science',
      )
      break
    }
    case 'team':
      if (l.cash >= talentCost(l)) {
        l.cash -= talentCost(l)
        l.team += recruitment.teamGroup
        report(g, recruitment.teamGroup + ' 位研究员加入团队', l.id, 'talent')
      }
      break
    case 'tender': {
      const result = award(g, action)
      if (!result) return state
      const { owner, lease } = result
      const bids =
        lease.counter === null
          ? '直接签约'
          : '我方 ' +
            money(lease.offer) +
            ' · ' +
            labs[lease.opponent!]!.name +
            ' ' +
            money(lease.counter)
      report(
        g,
        regions[lease.region].name +
          ' · ' +
          bids +
          ' · ' +
          labs[owner]!.name +
          ' 获得 ' +
          lease.left +
          ' 个月算力，支付 ' +
          money(charge(lease)),
        owner,
        'fleet',
      )
      break
    }
    case 'order':
      if (placeOrder(g, l, action.item, action.replace))
        report(g, nameOf(action.item) + ' · 工程启动', l.id, 'fleet')
      break
    case 'cancel-order':
      if (live(g) && l.facility.order) returnStock(g, l.facility.order)
      if (cancelOrder(l)) report(g, '工程已撤销，退回 75% 预付款', l.id, 'fleet')
      break
    case 'rent':
      if (reserveCloud(l)) report(g, '云算力已接入 · ' + rental.months + ' 个月', l.id, 'fleet')
      break
    case 'power-mode':
      if (Number.isInteger(action.value) && modes[action.value]) l.facility.mode = action.value
      break
    case 'fund':
      if (l.funding < financing.max) {
        l.cash += financing.amount
        l.funding++
        report(g, '新一轮融资到账 ' + money(financing.amount), l.id, 'economy')
      }
      break
    case 'choose': {
      if (g.event === null || ![0, 1].includes(action.value)) break
      const second = action.value === 1
      if (g.event === 2 && !second && l.cash < 12) break
      switch (g.event) {
        case 0:
          if (second) l.facility.racks.push('v100')
          else l.cash += 18
          break
        case 1:
          if (!second) l.appeal += 0.6
          l.progress = Math.max(0, Math.min(100, l.progress + (second ? 20 : -18)))
          break
        case 2:
          if (second) l.progress = Math.min(100, l.progress + 15)
          else {
            l.cash -= 12
            l.team += 12
          }
          break
        case 3:
          if (second) l.team += 6
          else l.appeal += 0.8
          break
        case 4:
          if (second) l.facility.racks.push('v100', 'v100')
          else l.cash += 25
          break
      }
      report(g, events[g.event]!.choices[action.value]!)
      g.event = null
    }
  }
  if (live(g)) {
    syncCrew(g)
    const prev = state.labs[g.player]!
    if (action.type === 'order' && l.facility.order && !prev.facility.order) signal(g, 1)
    if ((action.type === 'team' && l.team > prev.team) || (action.type === 'bid' && l.cash < prev.cash))
      signal(g, 2)
    if ((action.type === 'research' || action.type === 'schedule') && l.project && !prev.project)
      signal(g, 3)
    if (action.type === 'price' && l.price < prev.price) signal(g, 4)
  }
  recordMedals(g, state)
  return g
}
