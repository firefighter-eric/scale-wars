import { labs } from '../../../content/labs.ts'
import { expansionMonth } from '../../../content/frontier/race.ts'
import { finalRules } from '../../../content/frontier/finale.ts'
import { corpora, productionRules as rules, reviews } from '../../../content/frontier/release.ts'
import { gain } from '../economy.ts'
import { cluster } from '../compute.ts'
import type { Lab, Game } from '../game.ts'
import { ambition, headline, signal, mix, type World } from './race.ts'
import type { Studio, Run, Review } from './schema.ts'
export type StudioAction =
  | { type: 'corpus'; choice: number }
  | { type: 'blind-test' | 'polish' | 'delay' | 'lite' | 'read-review' }
const fresh = (): Run => ({ corpus: 0, tested: false, fine: false, lite: false, repair: 0 })
export function newStudio(): Studio {
  return { runs: labs.map(fresh), receipt: false, recent: labs.map(() => null), archive: [] }
}
export const dataFor = (g: World, l = g.labs[g.player]!) => g.front.studio.runs[l.id]!
export const currentPhase = (l: Lab) =>
  l.progress >= 100 ? 4 : l.progress >= 75 ? 3 : l.progress >= rules.lock ? 2 : l.progress >= 25 ? 1 : 0
const clamp = (n: number, min = 1, max = 100) => Math.max(min, Math.min(max, Math.round(n)))
function draw(g: World, l: Lab) {
  return mix(g.seed, 300 + l.id, l.tier + 1) % 100
}
// Only the risk and a noisy signal are shown before the keynote. The latent roll is
// independent of elapsed months, opening the forecast, and the publication license.
export function outlook(g: World, l = g.labs[g.player]!, run = dataFor(g, l)) {
  const source = corpora[run.corpus]!
  const congested = cluster(l).ratio < 0.86
  const rushed = l.id === g.player && g.front.move === 0
  const risk = clamp(
    23 +
      (congested ? 12 : 0) +
      (rushed ? 9 : 0) +
      (run.lite ? 13 : 0) -
      source.stability -
      (run.tested ? 5 : 0) -
      (run.fine ? 12 : 0) -
      (run.repair ? 24 : 0) -
      (l.known.includes('rlhf') ? 5 : 0) -
      Math.min(6, l.leads.length * 2),
    rules.minimumRisk,
    rules.maxRisk,
  )
  const basis =
    l.score + Math.max(1, gain(l) + source.boost + (run.fine ? 1 : 0) - (run.lite ? rules.slowdown : 0))
  const chance = Math.min(100 - risk, 16 + (l.track === 1 ? 6 : 0) + (run.fine ? 4 : 0))
  const hint = draw(g, l) + (mix(g.seed, l.id + 851, l.tier) % 19) - 9
  return {
    risk,
    chance,
    basis,
    low: Math.max(l.score + 1, basis - 3),
    high: basis + 2,
    congested,
    rushed,
    signal: !run.tested
      ? '未盲测'
      : hint < risk + 7
        ? '盲测发现异常'
        : hint >= 104 - chance
          ? '有望突破'
          : '样本稳定',
  }
}
export function targetsLite(g: World, l: Lab) {
  if (l.id === g.player) return false
  const aim = ambition(g, l.id)
  if (!aim.expanding) return false
  if (aim.route === 2) return g.front.finish.counts[l.id]!.opens < finalRules.editions - 1
  const missingEfficiency =
    g.front.clients.ledgers[l.id]!.delivered >= finalRules.invoices * 0.75 &&
    (g.front.studio.recent[l.id]?.metrics[3] ?? 0) < finalRules.efficiency
  return l.tier < 4 || (aim.route === 3 && missingEfficiency)
}
// A public lightweight release pays the same quality tradeoff for every lab.
export function freezeLite(g: World, l: Lab) {
  const r = dataFor(g, l)
  if (r.lite || r.repair || l.progress < rules.liteThreshold || l.progress >= 100) return false
  l.progress = 100
  r.lite = true
  return true
}
export function changeStudio(g: World, action: StudioAction) {
  const l = g.labs[g.player]!,
    r = dataFor(g, l)
  if (r.repair > g.month) return false
  const pay = (n: number, text: string) => {
    if (l.cash < n) return false
    l.cash -= n
    headline(g, text + (n ? ' · 支付 $' + n + 'M' : ''), l.id, 'science')
    return true
  }
  switch (action.type) {
    case 'corpus': {
      const source = corpora[action.choice]
      if (
        !Number.isInteger(action.choice) ||
        !source ||
        !action.choice ||
        r.corpus !== 0 ||
        l.progress >= rules.lock ||
        !pay(source.cost, '本代选定' + source.title)
      )
        return false
      r.corpus = action.choice
      signal(g, 3)
      return true
    }
    case 'blind-test':
      if (r.tested || l.progress < rules.check || !pay(rules.sampleCost, '完成独立盲测')) return false
      r.tested = true
      return true
    case 'polish':
      if (r.fine || l.progress < 75 || !pay(rules.finishCost, '完成专项后训练')) return false
      r.fine = true
      return true
    case 'delay':
      if (
        r.repair ||
        r.lite ||
        l.progress < 100 ||
        g.month >= 119 ||
        !pay(rules.fixCost, '延期一个月修复模型')
      )
        return false
      r.repair = g.month + 1
      l.progress = 99
      return true
    case 'lite':
      if (!freezeLite(g, l)) return false
      headline(g, '提前冻结轻量版，准备发布', l.id, 'science')
      return true
    default:
      return false
  }
}
export function studioMonth(g: World) {
  const me = g.labs[g.player]!
  if (dataFor(g).repair === g.month) me.progress = 100
  // Rivals invest in the same data, tests and tuning from their own accounts.
  for (const l of g.labs) {
    if (l.id === g.player || l.cash < 30) continue
    const spec = g.month >= expansionMonth && ambition(g, l.id).expanding
    const r = dataFor(g, l)
    if (!r.corpus && l.progress < rules.lock && l.cash > 45 && l.tier > 0) {
      const pick = spec
        ? l.tier >= 7
          ? 1
          : 0
        : [1, 3, 6].includes(l.id)
          ? 1
          : [0, 5, 8].includes(l.id)
            ? 2
            : 0
      l.cash -= corpora[pick]!.cost
      r.corpus = pick
    }
    if (
      !r.tested &&
      l.progress >= rules.check &&
      ((spec && l.tier >= 6) || [1, 3, 6, 7].includes(l.id))
    ) {
      l.cash -= rules.sampleCost
      r.tested = true
    }
    if (
      !r.fine &&
      l.progress >= 75 &&
      l.cash > 44 &&
      (spec ? l.tier >= 7 : [0, 1, 3, 5].includes(l.id))
    ) {
      l.cash -= rules.finishCost
      r.fine = true
    }
  }
}
export function grade(g: World, l: Lab, open: boolean): Review {
  const run = dataFor(g, l),
    report = outlook(g, l, run),
    roll = draw(g, l)
  const verdict = roll < report.risk ? 0 : roll >= 100 - report.chance ? 2 : 1
  const review = reviews[verdict]
  const score = Math.max(l.score + 1, report.basis + review.ability)
  const precision = run.corpus === 1 ? 7 : run.corpus === 2 ? -4 : 0
  const tech = Math.min(8, l.known.length)
  const base = 30 + score * 0.54 + tech
  const metrics = [
    base + (l.track === 1 ? 14 : 0),
    base + (run.corpus === 2 ? 11 : 0) + (l.known.includes('tools') ? 9 : 0),
    54 +
      precision +
      (run.tested ? 6 : 0) +
      (run.repair ? 10 : 0) +
      (run.fine ? 7 : 0) +
      verdict * 9 -
      report.risk * 0.35,
    49 + (l.track === 2 ? 18 : 0) + (run.lite ? 14 : 0) + (l.known.includes('moe') ? 15 : 0) + tech,
    45 + (open ? 14 : 0) + (l.known.includes('rlhf') ? 13 : 0) + (run.fine ? 6 : 0) + verdict * 9,
  ].map((v, i) => clamp(v + (mix(g.seed, l.id + 2000 + i, l.tier) % 9) - 4))
  const income = review.income + (open ? 0 : 8) + (metrics[2]! >= 82 ? 3 : 0)
  return {
    id: l.id,
    month: g.month,
    tier: l.tier + 1,
    track: l.track,
    prior: l.score,
    score,
    open,
    metrics,
    verdict,
    income,
    first: g.front.firsts.length === l.tier,
    risk: report.risk,
    lite: run.lite,
    corpus: run.corpus,
    tested: run.tested,
    fine: run.fine,
    repaired: !!run.repair,
  }
}
export function publishReport(g: World, l: Lab, review: Review) {
  const s = g.front.studio
  s.recent[l.id] = review
  s.runs[l.id] = fresh()
  const assessment = reviews[review.verdict]!
  l.cash += review.income
  l.appeal = Math.max(0.3, l.appeal + assessment.appeal + (review.metrics[4]! >= 82 ? 0.12 : 0))
  if (l.id === g.player) {
    s.archive.push(review)
    s.receipt = true
  }
  const name = labs[l.id]!.name
  if (l.id === g.player || review.verdict !== 1)
    headline(
      g,
      name + ' · ' + assessment.tag + '，能力 ' + review.score + '，收入 $' + review.income + 'M',
      l.id,
    )
}
export function validStudio(g: World) {
  const s = g.front.studio,
    latest = s.archive.at(-1)
  const valid = (r: Review) =>
    r.month <= g.month &&
    r.prior < r.score &&
    r.tier <= g.labs[r.id]!.tier &&
    r.first === (g.front.firsts[r.tier - 1]?.id === r.id) &&
    !(r.repaired && r.lite)
  return (
    (!s.receipt || latest?.month === g.month) &&
    s.runs.every(
      (r, i) =>
        r.repair <= g.month + 1 && (!r.lite || g.labs[i]!.progress >= 100) && !(r.lite && r.repair),
    ) &&
    s.recent.every(
      (r, i) =>
        !r || (r.id === i && r.tier === g.labs[i]!.tier && r.score === g.labs[i]!.score && valid(r)),
    ) &&
    s.archive.every(
      (r, i) =>
        r.id === g.player &&
        valid(r) &&
        (!i ||
          (r.tier === s.archive[i - 1]!.tier + 1 &&
            r.prior === s.archive[i - 1]!.score &&
            r.month >= s.archive[i - 1]!.month)),
    ) &&
    JSON.stringify(latest ?? null) === JSON.stringify(s.recent[g.player])
  )
}
// Classic campaigns retain their exact projections.
export function estimatedScore(g: Game, l: Lab) {
  return g.front ? outlook({ ...g, front: g.front }, l).basis : l.score + gain(l)
}
