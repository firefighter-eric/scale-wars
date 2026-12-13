import { start, limit, type Game } from './game.ts'
import { events, labs } from '../../content/labs.ts'

export const saveKey = 'scale-wars:v1'
export function restore(raw: string | null): Game {
  if (!raw) return start()
  const g: Game = JSON.parse(raw)
  const index = (x: number, n: number) => Number.isInteger(x) && x >= 0 && x < n
  if (g.version === 1 && Array.isArray(g.labs)) for (const l of g.labs) l.streak ??= 0
  if (
    g.version !== 1 ||
    !index(g.player, labs.length) ||
    !index(g.month, limit + 1) ||
    !(g.event === null || index(g.event, events.length)) ||
    !(
      g.end === null ||
      (index(g.end.winner + 1, labs.length + 1) && typeof g.end.reason === 'string')
    ) ||
    !Array.isArray(g.news) ||
    !g.news.every(
      (n) => typeof n.text === 'string' && index(n.id + 1, labs.length + 1) && index(n.month, limit + 1),
    ) ||
    !Array.isArray(g.labs) ||
    g.labs.length !== labs.length ||
    !g.labs.every(
      (l, i) =>
        l.id === i &&
        index(l.price, 3) &&
        index(l.track, 3) &&
        index(l.allocation, 101) &&
        index(l.streak, limit + 1) &&
        [l.cash, l.gpu, l.team, l.tier, l.score, l.progress, l.appeal, l.funding].every(
          Number.isFinite,
        ) &&
        l.gpu > 0 &&
        l.team > 0 &&
        l.progress >= 0 &&
        l.progress <= 100,
    )
  )
    throw Error('存档数据不兼容')
  return g
}
