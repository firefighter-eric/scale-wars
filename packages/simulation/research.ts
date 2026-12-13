import { staff, contribution } from './talent.ts'
import { cluster } from './compute.ts'
import { bonus } from './effects.ts'
export { bonus } from './effects.ts'
import { tracks } from '../../content/labs.ts'
import { byId, plans, techs, type Tech } from '../../content/tech.ts'
import type { Lab, Game } from './game.ts'

export type Research = {
  known: string[]
  project: null | { id: string; left: number; total: number; policy: number }
  plan: number
}
export type Disclosure = Record<string, { owner: number; policy: number }>
export const emptyResearch = (): Research => ({ known: [], project: null, plan: 0 })
export const availablePlans = (l: Lab) => plans.filter((p) => !p.need || l.known.includes(p.need))
export function blueprint(l: Lab) {
  if (l.plan >= 0) return plans[l.plan]!
  const utility = (p: (typeof plans)[number]) => (tracks[l.track]!.gain + p.gain) * p.speed
  return availablePlans(l).reduce((best, p) => (utility(p) > utility(best) ? p : best))
}
export function quote(g: Game, l: Lab, t: Tech) {
  const record = g.disclosures[t.id]
  const policy = record?.policy ?? 0
  const missing = t.needs.filter((id) => !l.known.includes(id))
  const cost = policy === 2 ? 0 : policy === 3 ? 3 : 2 + t.level
  const work = policy === 1 ? 0.6 : policy === 2 ? 0.25 : policy === 3 ? 0.4 : 1
  const months = Math.max(
    1,
    Math.ceil(
      ((2 + t.level) * work) /
        (Math.sqrt(staff(l) / 24) *
          Math.pow(cluster(l).training / 256, 0.25) *
          (1 + bonus(l, 'lab') / 100) *
          (1 + contribution(l, 'lab') / 100)),
    ),
  )
  return {
    missing,
    cost,
    months,
    record,
    eligible: !missing.length && !l.project && !l.known.includes(t.id) && l.cash >= cost,
  }
}
export function begin(g: Game, l: Lab, t: Tech, policy: number) {
  const q = quote(g, l, t)
  if (!q.eligible || ![0, 1, 2, 3].includes(policy)) return
  l.cash -= q.cost
  if (q.record?.policy === 3) {
    const owner = g.labs[q.record.owner]!
    if (owner.cash >= 0) owner.cash += q.cost
  }
  l.project = { id: t.id, left: q.months, total: q.months, policy }
}
export function progressResearch(g: Game, l: Lab) {
  const p = l.project
  if (!p || --p.left > 0) return
  l.project = null
  l.known.push(p.id)
  const prior = g.disclosures[p.id]
  // The first discovery sets the terms; independent work can supersede secrecy.
  if (!prior || (prior.policy === 0 && p.policy !== 0)) {
    g.disclosures[p.id] = { policy: p.policy, owner: l.id }
    if (p.policy === 1) l.team += 2
    if (p.policy === 2) l.appeal += 0.22
    if (p.policy === 0) l.cash += 2
    return p.policy
  }
  return -1
}
export function recommend(l: Lab, preferred: number) {
  const branch = techs.filter((t) => t.branch === preferred && !l.known.includes(t.id))
  function first(t: Tech): Tech {
    const need = t.needs.find((id) => !l.known.includes(id))
    return need ? first(byId.get(need)!) : t
  }
  const target = branch[0] ?? techs.find((t) => !l.known.includes(t.id))
  return target ? first(target) : undefined
}
const interests = [0, 2, 4, 1, 3, 1, 2, 3, 3, 4]
export function opponentResearch(g: Game, l: Lab, pressure: boolean) {
  if (l.project || l.cash < 30 || (g.month + l.id) % 6 !== 0) return
  const t = recommend(l, pressure ? 3 : interests[l.id]!)
  if (t) begin(g, l, t, [0, 1, 3, 1, 2, 2, 1, 3, 2, 0][l.id]!)
}
