import { labs } from '../../../content/labs.ts'
import { metrics } from '../../../content/frontier/release.ts'
import { finalRules as r, finalPlays, paths } from '../../../content/frontier/finale.ts'
import type { Game, Lab } from '../game.ts'
import { ambition, headline, mix, type World } from './race.ts'
import { delivery } from './markets.ts'
import type { FinalMove, Finish, Review, Studio } from './schema.ts'
export type EndAction = { type: 'goal'; path: number } | { type: 'final'; move: number; target: number }
type Table = { net: number; share: number }[]
export function newFinish(player?: number, studio?: Studio): Finish {
  return {
    start: null,
    result: null,
    focus: 0,
    moves: [],
    counts: labs.map((_, id) => ({
      opens:
        player === id
          ? (studio?.archive?.filter((x) => x?.open).length ?? 0)
          : Number(!!studio?.recent?.[id]?.open),
      points: [0, 0, 0, 0],
      peak: [0, 0, 0, 0],
    })),
  }
}
export const used = (g: World, id = g.player) =>
  g.front.finish.moves.find((m) => m.lab === id || (m.kind === 1 && m.target === id))
export const challenged = (g: World, id: number) =>
  g.front.finish.moves.find((m) => m.kind === 2 && m.target === id)
export function paused(g: World, id: number) {
  const m = challenged(g, id)
  return m && !m.closed && m.at + r.freeze > g.month ? m : null
}
export function partner(g: World, id: number) {
  const m = used(g, id)
  if (!m || m.kind !== 1 || m.at + r.duration <= g.month) return
  const ally = g.labs[m.lab === id ? m.target : m.lab]!
  return ally.cash >= 0 ? ally : undefined
}
export function racing(g: Game, id: number) {
  const m = g.front?.finish.moves.find((m) => m.lab === id && m.kind === 0)
  return !!m && m.at + r.duration > g.month
}
export const attention = (g: Game, id: number) => (racing(g, id) ? r.attention : 1)
export function recordPublication(g: World, review: Review) {
  if (review.open) g.front.finish.counts[review.id]!.opens++
  const hold = paused(g, review.id)
  if (hold && review.metrics[hold.metric]! >= hold.bar) {
    hold.closed = true
    headline(
      g,
      labs[review.id]!.name + ' 在' + metrics[hold.metric] + '上回应挑战，终局计时恢复',
      review.id,
    )
  }
}
const fraction = (n: number, d: number) => Math.max(0, Math.min(1, n / d))
export function standing(g: World, id: number, table: Table, bill = delivery(g, g.labs[id]!)) {
  const l = g.labs[id]!,
    f = g.front.finish,
    record = f.counts[id]!,
    review = g.front.studio.recent[id]
  const ledger = g.front.clients.ledgers[id]!,
    finance = table[id]!
  const ally = partner(g, id),
    friend = ally && g.front.studio.recent[ally.id]
  const quality = Math.max(review?.metrics[2] ?? 0, friend?.metrics[2] ?? 0)
  const efficiency = review?.metrics[3] ?? 0
  const adoption = finance.share + (ally && friend?.open ? table[ally.id]!.share * r.reach : 0)
  const accounts = bill.rows.filter((row) => !row.issue).length
  const research = l.known.includes('tools')
  const ready = [
    l.score >= r.score,
    !!review?.open &&
      !review.lite &&
      review.metrics[2]! >= r.trust &&
      research &&
      record.opens >= r.editions &&
      adoption >= r.adoption,
    l.price === 0 &&
      efficiency >= r.efficiency &&
      ledger.delivered >= r.invoices &&
      accounts >= r.accounts &&
      finance.net >= 0,
    finance.share >= r.control,
  ]
  const hold = paused(g, id)
  const proceeds = 1 + Number(quality >= r.quality) + Number(racing(g, id))
  const progress = [
    fraction(l.score, r.score),
    (fraction(record.opens, r.editions) +
      Number(!!review?.open && !review.lite && (review?.metrics[2] ?? 0) >= r.trust) +
      Number(research) +
      fraction(adoption, r.adoption)) /
      4,
    (fraction(ledger.delivered, r.invoices) +
      fraction(efficiency, r.efficiency) +
      fraction(accounts, r.accounts) +
      Number(l.price === 0) +
      Number(finance.net >= 0)) /
      5,
    (fraction(finance.share, r.control) + fraction(l.cash, r.reserve)) / 2,
  ]
  const routes = paths.map(({ need }, kind) => {
    const points = record.points[kind]!,
      ok = ready[kind]!,
      add = kind === 0 ? proceeds : 1
    const qualified = kind !== 3 || l.cash >= r.reserve
    const eta =
      ok && qualified && l.cash >= 0
        ? Math.max(1, Math.ceil((need - points) / add)) + (hold ? hold.at + r.freeze - g.month : 0)
        : Infinity
    return {
      kind,
      points,
      ok,
      need,
      qualified,
      add,
      eta,
      percent: Math.floor(45 * progress[kind]! + (55 * points) / need),
    }
  })
  const best = routes.reduce((a, b) =>
    b.eta < a.eta || (b.eta === a.eta && b.percent > a.percent) ? b : a,
  )
  return {
    l,
    record,
    review,
    ledger,
    finance,
    ally,
    quality,
    efficiency,
    adoption,
    accounts,
    research,
    routes,
    best,
    hold,
  }
}
export type Standing = ReturnType<typeof standing>
// Both the forecast and the settled result put the strongest eligible lab
// first. A progress estimate only orders labs without a projected date.
export function tieBreak(a: Lab, b: Lab, shares: readonly number[]) {
  if (a.score !== b.score) return { order: b.score - a.score, criterion: '模型能力' }
  if (shares[a.id] !== shares[b.id])
    return { order: shares[b.id]! - shares[a.id]!, criterion: '市场份额' }
  if (a.cash !== b.cash) return { order: b.cash - a.cash, criterion: '现金储备' }
  return { order: a.id - b.id, criterion: '阵营顺序' }
}
export function finishBoard(g: World, table: Table) {
  const shares = table.map((t) => t.share)
  return g.labs
    .filter((l) => l.cash >= 0)
    .map((l) => standing(g, l.id, table))
    .sort(
      (a, b) =>
        a.best.eta - b.best.eta ||
        (!Number.isFinite(a.best.eta) ? b.best.percent - a.best.percent : 0) ||
        tieBreak(a.l, b.l, shares).order,
    )
}

export function quoteFinal(g: World, kind: number, target: number, id = g.player) {
  const a = g.labs[id]!,
    b = g.labs[target],
    plan = finalPlays[kind],
    f = g.front.finish
  const self = g.front.studio.recent[id],
    opposite = g.front.studio.recent[target]
  const best =
    self && opposite
      ? self.metrics
          .map((bar, metric) => ({ bar, metric, diff: bar - opposite.metrics[metric]! }))
          .sort((a, b) => b.diff - a.diff)[0]
      : undefined
  const issue =
    !plan || !Number.isInteger(kind) || !Number.isInteger(target) || !b || (kind === 0 && target !== id)
      ? '方案无效'
      : !f.start
        ? '尚未进入决胜阶段'
        : used(g, id)
          ? '已经行动'
          : a.cash < plan.cost
            ? '资金不足'
            : kind === 0
              ? null
              : target === id
                ? '请选择同行'
                : b.cash < 0
                  ? '已退出'
                  : kind === 1
                    ? used(g, target)
                      ? '对方已有计划'
                      : b.score >= r.score
                        ? '对方正在独立验证'
                        : null
                    : challenged(g, target)
                      ? '已接受过挑战'
                      : !best
                        ? '双方都需要发布模型'
                        : best.diff < r.advantage
                          ? '没有足够领先的评测项'
                          : null
  return { cost: plan?.cost ?? 0, issue, best }
}
function commit(g: World, kind: number, target: number, id = g.player) {
  const q = quoteFinal(g, kind, target, id)
  if (q.issue) return false
  const a = g.labs[id]!,
    b = g.labs[target]!,
    who = labs[id]!.name,
    other = labs[target]!.name
  const m: FinalMove = {
    kind,
    lab: id,
    target,
    at: g.month,
    metric: kind === 2 ? q.best!.metric : 0,
    bar: kind === 2 ? q.best!.bar : 0,
    closed: false,
  }
  a.cash -= q.cost
  g.front.finish.moves.push(m)
  if (kind === 0) {
    a.progress = Math.min(100, a.progress + r.boost)
    headline(g, who + ' 全力冲刺，暂时缩减产品推广', id)
  } else if (kind === 1) {
    b.cash += q.cost
    for (const l of [a, b]) l.progress = Math.min(100, l.progress + r.benefit)
    headline(g, who + ' 与 ' + other + ' 签下互认联盟', id)
  } else
    headline(
      g,
      who +
        ' 用' +
        metrics[m.metric] +
        m.bar +
        ' 分挑战 ' +
        other +
        '，对方终局暂停 ' +
        r.freeze +
        ' 个月',
      id,
    )
  return true
}
export function actFinal(g: World, a: EndAction) {
  if (a.type === 'goal') {
    if (!Number.isInteger(a.path) || !paths[a.path] || g.front.finish.focus === a.path) return false
    g.front.finish.focus = a.path
    return true
  }
  return commit(g, a.move, a.target)
}
function startSignal(g: World, table: Table) {
  const f = g.front.finish
  if (f.start) return
  const triggers = g.labs
    .filter((l) => l.cash >= 0)
    .map((l) => {
      const shares = table[l.id]!.share
      const thresholds = [
        l.score / r.signalScore,
        f.counts[l.id]!.opens / r.signalOpen,
        g.front.clients.ledgers[l.id]!.delivered / r.signalDeliver,
        l.tier >= 5 || shares >= r.control ? shares / r.signalShare : 0,
      ]
      const value = Math.max(...thresholds)
      return { id: l.id, kind: thresholds.indexOf(value), value }
    })
    .sort((a, b) => b.value - a.value)
  const lead = triggers[0]
  if (!lead || lead.value < 1) return
  const { id, kind } = lead
  f.start = { id, kind, month: g.month }
  headline(g, labs[id]!.name + ' 拉开决胜阶段 · ' + paths[kind]!.name + '，每家仅有一次终局行动', id)
}
// Apply a single month of evidence using the model, price and invoices that were
// actually in force. Publications and research later in this turn count next month.
export function advanceFinal(g: World, table: Table, settled: ReturnType<typeof delivery>[]) {
  startSignal(g, table)
  for (const l of g.labs) {
    if (l.cash < 0) continue
    const record = g.front.finish.counts[l.id]!
    const row = standing(g, l.id, table, settled[l.id])
    for (const route of row.routes) {
      const { kind, ok, points, add, need } = route
      const next = !ok ? 0 : row.hold ? points : Math.min(need, points + add)
      record.points[kind] = next
      record.peak[kind] = Math.max(record.peak[kind]!, next)
      if (!points && next > 0) headline(g, labs[l.id]!.name + ' 开始争夺' + paths[kind]!.name, l.id)
      if (points && !next && l.id === g.player)
        headline(g, paths[kind]!.name + ' 条件中断，需重新连续达标', l.id)
    }
  }
}
function finalRivals(g: World, table: Table) {
  const f = g.front.finish
  if (!f.start || g.month <= f.start.month + 1 || (g.month - f.start.month) % 2) return
  const board = finishBoard(g, table)
  const fastest = board[0]!
  for (const { l } of board) {
    const id = l.id
    if (id === g.player || l.cash < 22 || used(g, id)) continue
    const draw = mix(g.seed, id, 71) % 5
    if (fastest.l.id !== id && fastest.best.eta <= 5 && draw !== 0 && commit(g, 2, fastest.l.id, id))
      return
    if (ambition(g, id).expanding) {
      if (ambition(g, id).route === 2 && l.cash >= 30) {
        const ally = board.find(
          (x) => x.l.id !== g.player && x.review?.open && !quoteFinal(g, 1, x.l.id, id).issue,
        )
        if (ally && commit(g, 1, ally.l.id, id)) return
      }
      continue
    }
    if (l.score >= r.signalScore && l.cash > 34 && l.progress <= 82 && commit(g, 0, id, id)) return
    if (draw === 1 && l.score < r.score && l.cash > 34) {
      const peer = board.find((b) => b.l.id !== g.player && !quoteFinal(g, 1, b.l.id, id).issue)
      if (peer && commit(g, 1, peer.l.id, id)) return
    }
  }
}
export function finalists(g: World, shares: readonly number[]) {
  const f = g.front.finish
  return g.labs
    .filter((l) => l.cash >= 0)
    .map((l) => {
      const record = f.counts[l.id]!
      const path = paths.findIndex(
        ({ need }, j) =>
          !paused(g, l.id) && record.points[j]! >= need && (j !== 3 || l.cash >= r.reserve),
      )
      return { l, path }
    })
    .filter((x) => x.path >= 0)
    .sort((a, b) => tieBreak(a.l, b.l, shares).order)
}
export function decide(g: World, table: Table) {
  const f = g.front.finish
  startSignal(g, table)
  const first = finalists(
    g,
    table.map((t) => t.share),
  )[0]
  if (first) {
    f.result = first.path
    g.end = { winner: first.l.id, reason: paths[first.path]!.result }
    return
  }
  if (g.month >= 120) {
    const ranked = g.labs
      .filter((l) => l.cash >= 0)
      .map((l) => ({
        l,
        score:
          Math.min(l.score, 100) +
          Math.min(table[l.id]!.share, 40) +
          Math.min(f.counts[l.id]!.opens * 4, 20) +
          Math.min(g.front.clients.ledgers[l.id]!.delivered / 5, 20),
      }))
      .sort(
        (a, b) => b.score - a.score || b.l.score - a.l.score || b.l.cash - a.l.cash || a.l.id - b.l.id,
      )
    f.result = 4
    g.end = { winner: ranked[0]!.l.id, reason: '十年期满，能力、份额、开源和交付综合得分领先' }
    return
  }
  finalRivals(g, table)
}

export function validFinish(g: World) {
  const f = g.front.finish
  if ((f.start?.month ?? 0) > g.month || (!f.start && f.moves.length)) return false
  if (f.result !== null && (!g.end || g.end.winner < 0 || (f.result === 4 && g.month !== 120)))
    return false
  if (f.result !== null) {
    const last = g.history.at(-1)
    if (!last) return false
    const top = finalists(g, last.shares)[0]
    if (f.result === 4 ? !!top : !top || g.end?.winner !== top.l.id || top.path !== f.result)
      return false
  }
  if (
    !f.counts.every(
      (row, id) =>
        row.opens <= g.labs[id]!.tier &&
        row.points.every(
          (n, i) =>
            n <= row.peak[i]! && row.peak[i]! <= Math.min(paths[i]!.need, g.month * (i === 0 ? 3 : 1)),
        ),
    )
  )
    return false
  if (f.counts[g.player]!.opens !== g.front.studio.archive.filter((x) => x.open).length) return false
  const spent = new Set<number>(),
    seen = new Set<number>()
  return f.moves.every((m, i) => {
    if (
      !f.start ||
      m.at < f.start.month ||
      m.at > g.month ||
      spent.has(m.lab) ||
      (i && m.at < f.moves[i - 1]!.at)
    )
      return false
    if ((m.kind === 0) !== (m.lab === m.target)) return false
    if (m.kind !== 2 && (m.closed || m.metric || m.bar)) return false
    spent.add(m.lab)
    if (m.kind === 1) {
      if (spent.has(m.target)) return false
      spent.add(m.target)
    }
    if (m.kind === 2) {
      if (seen.has(m.target) || m.bar <= r.advantage) return false
      seen.add(m.target)
    }
    return true
  })
}
