import { shifts, cycleRules as rules, agreement } from '../../../content/frontier/cycles.ts'
import { labs } from '../../../content/labs.ts'
import { delivery } from './markets.ts'
import { installed } from '../compute.ts'
import type { Game, Lab } from '../game.ts'
import { headline, mix, live, type World } from './race.ts'
import type { Wave } from './schema.ts'
export type IndustryAction = { type: 'respond'; plan: number }
export const activation = (w: Wave) => w.month + rules.notice
export const expiration = (w: Wave) => activation(w) + rules.duration
export function current(g: Game) {
  const w = g.front?.cycles.at(-1)
  return w && g.month < expiration(w) ? w : null
}
export function pending(g: Game) {
  const w = current(g)
  return w && g.month < activation(w) ? w : null
}
function contribution(g: World, kind: number, l: Lab) {
  if (l.cash < 0) return 0
  const r = g.front.studio.recent[l.id]
  switch (kind) {
    case 0:
      return Number(!!r && r.metrics[4]! >= 65)
    case 1:
      return Number(!!r?.open)
    case 2:
      return installed(l)
    case 3:
      return Number(l.price === 0 && !!r && r.metrics[3]! >= 67)
    case 4:
      return r?.metrics[0] ?? 0
    default:
      return Number(l.known.includes('tools') && l.score >= 60)
  }
}
// Expose the same observable industry totals used for triggering the next period.
export function readings(g: World) {
  return shifts.map((s, kind) => {
    const rows = g.labs
      .map((l) => ({ id: l.id, n: contribution(g, kind, l), tie: mix(g.seed, l.id + 12, kind) }))
      .sort((a, b) => b.n - a.n || a.tie - b.tie)
    const value = kind === 4 ? rows[0]!.n : rows.reduce((sum, r) => sum + r.n, 0)
    const previous = g.front.cycles.find((w) => w.kind === kind)
    return { kind, value, source: rows[0]!.id, ratio: value / s.target, previous }
  })
}
export function qualifies(g: World, kind: number, l: Lab) {
  if (l.cash < 0) return false
  const r = g.front.studio.recent[l.id],
    m = r?.metrics ?? []
  const tech = l.known.includes(shifts[kind]!.tech)
  switch (kind) {
    case 0:
      return (m[4] ?? 0) >= 65 || tech
    case 1:
      return !!r?.open
    case 2:
      return l.facility.mode === 0 || tech
    case 3:
      return l.price === 0 && ((m[3] ?? 0) >= 67 || tech)
    case 4:
      return (m[0] ?? 0) >= 78 || tech
    default:
      return tech || ((m[2] ?? 0) >= 72 && delivery(g, l).income > 0)
  }
}
export function actIndustry(g: World, plan: number) {
  const w = pending(g)
  if (!w || !Number.isInteger(plan) || !agreement[plan] || w.plans[g.player] !== -1) return false
  const me = g.labs[g.player]!,
    s = shifts[w.kind]!,
    cost = plan === 1 ? s.stake : 0
  if (me.cash < cost) return false
  me.cash -= cost
  w.plans[g.player] = plan
  headline(g, s.name + ' · ' + [agreement[0], s.offer, s.shield][plan], g.player, 'economy')
  return true
}
function others(g: World, w: Wave) {
  const shift = shifts[w.kind]!
  for (const l of g.labs) {
    if (l.id === g.player) continue
    const ready = qualifies(g, w.kind, l)
    const aim = ready && l.cash >= shift.stake + 24 && mix(g.seed, w.month, l.id) % 4 !== 0
    const defend = !ready && (l.cash < 28 || (w.kind === 2 && installed(l) > 512))
    w.plans[l.id] = l.cash < 0 ? 0 : aim ? 1 : defend ? 2 : 0
    if (aim && l.cash >= 0) l.cash -= shift.stake
  }
}

function activate(g: World, w: Wave) {
  const head = Math.max(...g.labs.filter((l) => l.cash >= 0).map((l) => l.score))
  const sector = shifts[w.kind]!
  for (const l of g.labs) {
    if (w.plans[l.id] === -1) w.plans[l.id] = 0
    if (l.cash < 0) continue
    const plan = w.plans[l.id],
      ready = qualifies(g, w.kind, l)
    if (ready) w.met.push(l.id)
    if (plan === 1 && ready) l.cash += rules.payout
    if (plan === 2) l.cash += rules.stipend
    if ((w.kind === 1 && head - l.score >= rules.distance) || (w.kind === 4 && !ready && plan === 0)) {
      if (l.progress < 100) {
        l.progress = Math.min(100, l.progress + rules.catchup)
        w.catchup.push(l.id)
      }
    }
  }
  const plan = w.plans[g.player]
  const result =
    plan === 2
      ? '兑现保底 $' + rules.stipend + 'M'
      : plan === 1
        ? w.met.includes(g.player)
          ? '夺得推广席位 · $' + rules.payout + 'M'
          : '未能达标，推广落空'
        : '独立经营'
  headline(
    g,
    sector.name + ' · ' + result + (w.catchup.includes(g.player) ? ' · 追赶加速' : ''),
    g.player,
    'economy',
  )
}
export function industryMonth(g: World) {
  const active = current(g)
  if (active) {
    if (activation(active) === g.month) activate(g, active)
    return
  }
  if (g.month < rules.first || g.month + rules.notice >= 120 || g.front.cycles.length >= shifts.length)
    return
  const next = readings(g)
    .filter((r) => !r.previous && r.ratio >= 1)
    .sort((a, b) => b.ratio - a.ratio || a.kind - b.kind)[0]
  if (!next) return
  const { source, kind, value } = next
  const wave: Wave = {
    kind,
    month: g.month,
    source,
    value,
    plans: labs.map(() => -1),
    met: [],
    catchup: [],
  }
  others(g, wave)
  g.front.cycles.push(wave)
  headline(
    g,
    shifts[kind]!.name +
      '将在 ' +
      rules.notice +
      ' 个月后到来 · ' +
      shifts[kind]!.signal +
      '达到 ' +
      value,
    source,
    'economy',
  )
}
// Locked sponsorships reward meeting the launch deadline. The rest of the industry
// bonus follows actual service and pricing each month to prevent switch-back exploits.
export function impact(g: Game, l: Lab) {
  const effects = { reach: 1, price: 1, credit: 0, cost: 0 }
  const w = current(g)
  if (!w || g.month < activation(w) || l.cash < 0 || !live(g)) return effects
  const plan = w.plans[l.id],
    hedged = plan === 2
  const ready = qualifies(g, w.kind, l)
  effects.reach = hedged
    ? rules.penalty
    : plan === 1
      ? w.met.includes(l.id)
        ? rules.stakeReach
        : rules.missReach
      : 1
  switch (w.kind) {
    case 0:
      effects.price = 1.2
      if (ready) effects.reach *= 1.25
      break
    case 1:
      effects.reach *= ready ? 1.3 : hedged ? 1 : 0.85
      break
    case 2: {
      const excess = (installed(l) - rules.allowance) / rules.block
      if (excess <= 0) effects.credit = rules.cloudCredit
      else if (!hedged) effects.cost = excess * rules.writeDown * (ready ? 0.5 : 1)
      break
    }
    case 3:
      if (ready) effects.reach *= 1.4
      else if (!hedged) effects.price = 0.8
      break
    case 4:
      effects.reach *= ready ? 1.35 : hedged ? 1 : 0.85
      break
    case 5:
      if (ready) {
        effects.reach *= 1.3
        effects.credit = 2
      } else if (!hedged) effects.price = 0.9
  }
  return effects
}
export function validCycles(g: World) {
  const waves = g.front.cycles,
    unique = (v: number[]) => v.length === new Set(v).size
  if (!unique(waves.map((w) => w.kind))) return false
  return waves.every((w, i) => {
    const before = g.month < activation(w)
    return (
      w.month >= rules.first &&
      activation(w) < 120 &&
      w.month <= g.month &&
      (!i || w.month >= expiration(waves[i - 1]!)) &&
      w.value >= shifts[w.kind]!.target &&
      w.plans.every((p, id) => p !== -1 || (id === g.player && (before || !!g.end))) &&
      unique(w.met) &&
      unique(w.catchup) &&
      (!before || (!w.met.length && !w.catchup.length)) &&
      ([1, 4].includes(w.kind) || w.catchup.length === 0)
    )
  })
}
