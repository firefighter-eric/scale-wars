import { newFinish } from './finale.ts'
import { clientBook } from './markets.ts'
import { newCrew } from './people.ts'
import { newStudio } from './release.ts'
import { newLot } from './supply.ts'
import { labs } from '../../../content/labs.ts'
import {
  breakthroughs,
  ambitions,
  ambitionsByLab,
  expansionMonth,
  expansionPlans,
  maneuvers,
  rivals,
  triggers,
  raceRules as rules,
} from '../../../content/frontier/race.ts'
import { byId } from '../../../content/tech.ts'
import type { Game, Lab } from '../game.ts'
import { rate } from '../economy.ts'
import { pathway, begin } from '../research.ts'
import { placeOrder, suggestBuild } from '../compute.ts'
import type { Frontier } from './schema.ts'

export type RaceAction = { type: 'maneuver'; choice: number }
export type World = Game & { front: Frontier }
export function live(g: Game): g is World {
  return !!g.front
}
export function mix(seed: number, a: number, b: number) {
  let n =
    Math.imul(seed ^ Math.floor(seed / 4294967296), 0x9e3779b1) ^
    Math.imul(a + 3, 0x85ebca6b) ^
    Math.imul(b + 11, 0xc2b2ae35)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
export function headline(
  g: World,
  text: string,
  id = g.player,
  kind: Frontier['log'][number]['kind'] = 'release',
) {
  const item = { text, id, month: g.month, kind }
  g.front.log.unshift(item)
  if (g.front.log.length > 100) g.front.log.pop()
  g.news.unshift(item)
  if (g.news.length > 100) g.news.pop()
}

function challenger(g: Game) {
  const priority = (l: Lab) =>
    l.cash < 0 || l.id === g.player ? -Infinity : l.tier * 100 + l.progress + rate(l) * 6 + l.score
  return g.labs
    .filter((l) => l.id !== g.player)
    .reduce((best, l) => (priority(l) > priority(best) ? l : best)).id
}
export function newFront(g: Game): Frontier {
  return {
    revision: 7,
    finish: newFinish(),
    cycles: [],
    clients: clientBook(),
    crew: newCrew(),
    studio: newStudio(),
    supply: newLot(g.seed, g.month),
    rival: challenger(g),
    response: null,
    coolUntil: 0,
    tactics: labs.map(() => ({ until: 0, hits: 0 })),
    firsts: [],
    honors: breakthroughs.map(() => null),
    move: null,
    log: [],
  }
}

export function openingRival(g: World) {
  const lab = g.labs[g.front.rival]!
  if (mix(g.seed, 0, 10) % 100 >= rules.earlyPercent || lab.cash < rules.sprintCost + 24) return
  lab.cash -= rules.sprintCost
  lab.progress = Math.min(100, lab.progress + rules.points)
  headline(
    g,
    labs[lab.id]!.name + ' 已支付 $' + rules.sprintCost + 'M 买到封测席位，抢先训练',
    lab.id,
    'economy',
  )
}
export function signal(g: World, cause: number) {
  const f = g.front
  if (g.end || f.response || g.month < f.coolUntil) return
  let id = f.rival
  if (g.labs[id]!.cash < 0) id = challenger(g)
  if (id === g.player || g.labs[id]!.cash < 0) return
  f.rival = id
  f.response = { id, cause, at: g.month + rules.responseDelay }
  headline(
    g,
    '你方' +
      triggers[cause] +
      '，' +
      labs[id]!.name +
      ' 将在 ' +
      rules.responseDelay +
      ' 个月后启动「' +
      rivals[id]!.title +
      '」',
    id,
    'economy',
  )
}

export function maneuverQuote(g: World, choice: number) {
  const me = g.labs[g.player]!,
    lost = g.front.firsts.length > me.tier
  const cost =
    choice === 0
      ? lost
        ? rules.followCost
        : rules.sprintCost
      : choice === 1
        ? -rules.presale
        : rules.pivot
  const issue =
    !Number.isInteger(choice) || !maneuvers[choice]
      ? '未知行动'
      : g.front.move !== null
        ? '本代已行动'
        : me.progress >= 100
          ? '训练已完成'
          : choice === 1 && lost
            ? '首发已有归属'
            : choice === 1 && me.progress > 75
              ? '在进度 75% 前签约'
              : choice === 2 && (!me.project || me.project.left < 2)
                ? '需有至少还剩 2 个月的研究'
                : choice === 2 && me.progress < rules.pivotPoints
                  ? '训练进度不足'
                  : me.cash < cost
                    ? '资金不足'
                    : null
  return { cost, issue }
}
export function commit(g: World, choice: number) {
  const { issue, cost } = maneuverQuote(g, choice)
  if (issue) return false
  const me = g.labs[g.player]!
  me.cash -= cost
  g.front.move = choice
  if (choice === 0) me.progress = Math.min(100, me.progress + rules.points)
  if (choice === 2) {
    me.progress -= rules.pivotPoints
    me.project!.left = Math.max(1, me.project!.left - rules.pivotMonths)
  }
  headline(
    g,
    '决定' + maneuvers[choice] + (choice === 1 ? '，失约须赔付 $' + rules.breach + 'M' : ''),
    me.id,
    choice === 2 ? 'science' : 'release',
  )
  signal(g, choice === 2 ? 3 : 0)
  return true
}

export function firstLaunch(g: World, l: Lab) {
  const f = g.front,
    me = g.labs[g.player]!
  if (f.firsts.length < l.tier) {
    const prize = l.tier === 1 ? rules.award : rules.repeatAward
    f.firsts.push({ id: l.id, month: g.month })
    l.cash += prize
    headline(
      g,
      labs[l.id]!.name +
        ' 拿下第 ' +
        l.tier +
        ' 代首发 · +$' +
        prize +
        'M，获 ' +
        rules.featured +
        ' 个月推荐',
      l.id,
    )
    if (l.id !== g.player && f.move === 1 && me.tier + 1 === l.tier) {
      me.cash -= rules.breach
      headline(g, '首发失约 · 向客户赔付 $' + rules.breach + 'M', me.id, 'economy')
      if (me.cash < 0) g.end = { winner: -1, reason: '首发违约赔付耗尽现金' }
    }
  }
  if (l.id === g.player) {
    if (f.firsts[l.tier - 1]!.id !== l.id)
      headline(
        g,
        '第 ' + l.tier + ' 代慢于 ' + labs[f.firsts[l.tier - 1]!.id]!.name + ' · 下一代仍可争夺首发',
      )
    f.move = null
    signal(g, 5)
  }
}

export function spotlight(g: Game, id: number) {
  if (!g.front) return 1
  let strength = 0
  for (const item of [...g.front.firsts, ...g.front.honors]) {
    if (item?.id === id) strength = Math.max(strength, 1 - (g.month - item.month) / rules.featured)
  }
  return 1 + strength * rules.reach
}

export function breakthroughsThisMonth(g: World) {
  // Joint completions are resolved by seed, independently of the order in the lab array.
  for (const [i, item] of breakthroughs.entries()) {
    if (g.front.honors[i]) continue
    const candidates = g.labs.filter((l) => l.cash >= 0 && l.known.includes(item.id))
    const winner = candidates.sort((a, b) => mix(g.seed, i, a.id) - mix(g.seed, i, b.id))[0]
    if (!winner) continue
    g.front.honors[i] = { id: winner.id, month: g.month }
    winner.cash += item.prize
    winner.team += item.gift
    headline(
      g,
      labs[winner.id]!.name +
        ' 首次突破「' +
        item.title +
        '」· ' +
        item.reason +
        ' +$' +
        item.prize +
        'M' +
        (item.gift ? '、研究员 +' + item.gift : ''),
      winner.id,
      'science',
    )
  }
}

function routeOf(g: Game, id: number) {
  const choices = ambitionsByLab[id]!
  return choices[mix(g.seed, 841, id) % choices.length]!
}
// A seeded business rivalry is visible before either side commits money.
// There can be a single aggressive bidder or none. It never rotates on reload.
export function expansionLab(g: Game) {
  let rank = 0x100000000 / 3,
    selected = -1
  for (const l of g.labs) {
    if (l.id === g.player || routeOf(g, l.id) < 2) continue
    const score = mix(g.seed, 934, l.id)
    if (score < rank) {
      rank = score
      selected = l.id
    }
  }
  return selected
}
export function ambition(g: Game, id: number) {
  const mode = routeOf(g, id),
    expanding = mode >= 2 && expansionLab(g) === id
  const route = expanding && mix(g.seed, 916, id) % 3 === 0 ? 4 : mode
  return { ...ambitions[route], route, expanding }
}
export function expansion(g: Game) {
  if (!live(g)) return null
  const id = expansionLab(g)
  if (id < 0 || g.labs[id]!.cash < 0) return null
  const plan = ambition(g, id)
  if (plan.route !== 2 && plan.route !== 3 && plan.route !== 4) return null
  return { id, month: expansionMonth, name: plan.name, detail: expansionPlans[plan.route] }
}
export function pursue(g: World, l: Lab) {
  const aim = ambition(g, l.id)
  if (l.cash < (aim.expanding ? 36 : 30) || l.project || (!aim.expanding && (g.month + l.id) % 5)) return
  const target = aim.targets.find((k) => !l.known.includes(k))
  const project = target && pathway(l, byId.get(target)!)[0]
  if (project) begin(g, l, project, aim.expanding || aim.route === 2 ? 2 : aim.route === 3 ? 3 : 1)
}
export function priorityResearch(g: World, l: Lab) {
  if (l.project || l.cash < 24 || l.cash < 0) return
  const goal = rivals[l.id]!.tech
  if (l.known.includes(goal)) return
  const project = pathway(l, byId.get(goal)!)[0]
  if (project) begin(g, l, project, [0, 1, 3, 0, 2, 2, 1, 3, 2, 0][l.id]!)
}

export function counter(g: World) {
  const f = g.front,
    p = f.response
  if (!p && g.month % 6 === 0) f.rival = challenger(g)
  if (!p || g.month < p.at) return
  const l = g.labs[p.id]!,
    name = labs[p.id]!.name,
    style = rivals[p.id]!
  f.coolUntil = g.month + rules.responseInterval
  f.response = null
  if (l.cash < style.cost + 8) {
    headline(g, name + ' 资金紧张，取消「' + style.title + '」', l.id, 'economy')
    return
  }
  const tactic = f.tactics[p.id]!
  tactic.hits++
  tactic.until = g.month + 4
  let detail = ''
  const accelerate = (points: number) => {
    const before = l.progress
    l.progress = Math.min(100, before + points)
    return '训练 +' + (l.progress - before).toFixed(1) + ' 个百分点'
  }
  const item = p.id === 2 ? suggestBuild(g, l, false) : null
  if (item && placeOrder(g, l, item)) {
    detail = '追加机房工程'
  } else {
    l.cash -= style.cost
    switch (l.id) {
      case 1:
      case 6:
        l.team += 6
        detail = '研究员 +6'
        break
      case 3:
      case 5:
        priorityResearch(g, l)
        if (l.project && l.project.left > 1) {
          l.project.left = Math.max(1, l.project.left - 2)
          detail = '科研冲刺 · 剩 ' + l.project.left + ' 个月'
        } else detail = accelerate(l.id === 5 ? 13 : 10)
        break
      case 4:
      case 7:
        l.appeal += 0.18
        detail = '低价获客 4 个月'
        break
      case 8:
        detail = accelerate(10) + '，筹备开源'
        break
      case 9:
        detail = accelerate(8) + '，限时低价'
        break
      default:
        detail = accelerate(l.id === 0 ? 15 : 12)
    }
  }
  headline(g, name + ' 启动「' + style.title + '」· ' + detail, l.id, 'economy')
}
export function posture(g: World, l: Lab) {
  const f = g.front
  if ((g.month + l.id) % 3 === 0) priorityResearch(g, l)
  if (f.tactics[l.id]!.until <= g.month) return
  if ([4, 7, 9].includes(l.id)) {
    l.price = 0
    l.allocation = Math.min(45, l.allocation)
  }
  if (l.id === 0 || l.id === 5) l.allocation = Math.max(80, l.allocation)
}

export function validRace(g: World) {
  const f = g.front,
    me = g.labs[g.player]!
  const valid = (x: { id: number; month: number }) => x.month <= g.month
  return (
    f.rival !== g.player &&
    f.coolUntil <= g.month + rules.responseInterval &&
    (!f.response ||
      (f.response.id === f.rival &&
        (g.end || f.response.at > g.month) &&
        f.response.at <= g.month + rules.responseDelay)) &&
    f.log.every((x, i) => valid(x) && (!i || f.log[i - 1]!.month >= x.month)) &&
    f.firsts.length === Math.max(...g.labs.map((l) => l.tier)) &&
    f.firsts.every(
      (x, i) => valid(x) && g.labs[x.id]!.tier > i && (!i || f.firsts[i - 1]!.month <= x.month),
    ) &&
    f.honors.every((x, i) =>
      x
        ? valid(x) && g.labs[x.id]!.known.includes(breakthroughs[i]!.id)
        : !g.labs.some((l) => l.known.includes(breakthroughs[i]!.id)),
    ) &&
    (f.move !== 1 || f.firsts[me.tier]?.id !== me.id) &&
    f.tactics.every((t) => t.until <= g.month + 4)
  )
}
