import { victory } from '../../content/labs.ts'
import { snapshot, type Game, type LedgerEntry } from './game.ts'

export type Metric = 'scores' | 'shares' | 'cash' | 'net' | 'gpu' | 'team' | 'known'
// The live snapshot is a forecast for the next settlement. A concluded campaign
// has no next month, so the market curve stops at the last actual transaction.
export const recorded = (g: Game, metric?: Metric) =>
  g.end && metric === 'shares' && g.history.length ? g.history : [...g.history, snapshot(g)]
export const level = (p: LedgerEntry, metric: Metric, lab: number) =>
  metric === 'scores' || metric === 'shares' ? p[metric][lab]! : p[metric]
export const highPoint = (values: number[]) => values.indexOf(Math.max(...values))
export const lowPoint = (values: number[]) => values.indexOf(Math.min(...values))
// Use the winning lab and the same precedence as the monthly settlement.
// Localized reason strings and the player's losing strategy cannot select the chart.
export function resultMetric(g: Game): 'scores' | 'cash' | 'shares' {
  if (!g.end) return 'scores'
  const winner = g.labs[g.end.winner]
  if (!winner) return 'cash'
  if (g.front && g.front.finish.result !== null) return g.front.finish.result === 3 ? 'shares' : 'scores'
  if (winner.score >= victory.score) return 'scores'
  return winner.streak >= victory.streak && winner.cash >= victory.cash ? 'shares' : 'scores'
}

export function closestPeer(g: Game) {
  if (g.end && g.end.winner >= 0 && g.end.winner !== g.player) return g.end.winner
  return g.labs
    .filter((l) => l.id !== g.player)
    .sort(
      (a, b) => Number(b.cash >= 0) - Number(a.cash >= 0) || b.score - a.score || b.cash - a.cash,
    )[0]!.id
}
export function milestones(g: Game, series: readonly LedgerEntry[], opponent: number, metric: Metric) {
  const mine = series.map((p) => level(p, metric, g.player))
  const theirs = series.map((p) => level(p, metric, opponent))
  const first = series.findIndex((p) => p.tier === 1)
  const lead = mine.map((v, i) => v > theirs[i]!)
  let change = -1
  if (metric === 'scores' || metric === 'shares') {
    // Trace the most recent change in the leader, ignoring tied samples.
    let prior = 0
    for (let i = 0; i < mine.length; i++) {
      const sign = Math.sign(mine[i]! - theirs[i]!)
      if (!sign) continue
      if (prior && sign !== prior) change = i
      prior = sign
    }
  }
  const points = [
    { label: '首次发布', index: first > 0 && series[first - 1]!.tier === 0 ? first : -1 },
    { label: lead[change] ? '反超对手' : '对手反超', index: change },
    {
      label:
        metric === 'shares'
          ? '份额峰值'
          : metric === 'cash'
            ? '现金峰值'
            : metric === 'net'
              ? '收支峰值'
              : '个人峰值',
      index: highPoint(mine),
    },
    {
      label: metric === 'cash' ? '现金低点' : '收支低点',
      index: metric === 'cash' || metric === 'net' ? lowPoint(mine) : -1,
    },
  ]
  return points.filter(({ index }, i) => index >= 0 && points.findIndex((p) => p.index === index) === i)
}
