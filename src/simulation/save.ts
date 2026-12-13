import { byId, plans } from '../../content/tech.ts'
import { emptyResearch } from './research.ts'
import { start, limit, type Game } from './game.ts'
import { events, labs } from '../../content/labs.ts'

export const saveKey = 'scale-wars:v1'
export function restore(raw: string | null): Game {
  if (!raw) return start()
  const data = JSON.parse(raw)
  if (data.version === 1 && Array.isArray(data.labs)) {
    data.version = 2
    data.disclosures = {}
    for (const l of data.labs) {
      l.streak ??= 0
      Object.assign(l, emptyResearch())
    }
  }
  const g: Game = data
  const index = (x: number, n: number) => Number.isInteger(x) && x >= 0 && x < n

  if (
    g.version !== 2 ||
    !g.disclosures ||
    typeof g.disclosures !== 'object' ||
    Array.isArray(g.disclosures) ||
    !Object.entries(g.disclosures).every(
      ([id, d]) =>
        byId.has(id) &&
        index(d.owner, labs.length) &&
        index(d.policy, 4) &&
        g.labs[d.owner]?.known.includes(id),
    ) ||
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
        Array.isArray(l.known) &&
        new Set(l.known).size === l.known.length &&
        l.known.every((id) => byId.get(id)?.needs.every((n) => l.known.includes(n))) &&
        (l.plan === -1 ||
          l.plan === 0 ||
          (index(l.plan, plans.length) && l.known.includes(plans[l.plan]!.need))) &&
        (l.project === null ||
          (byId.get(l.project.id)?.needs.every((n) => l.known.includes(n)) &&
            !l.known.includes(l.project.id) &&
            index(l.project.policy, 4) &&
            index(l.project.total, 121) &&
            index(l.project.left - 1, l.project.total))) &&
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
