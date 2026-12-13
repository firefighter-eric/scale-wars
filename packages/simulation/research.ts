import { staff, contribution, wages, contractMonth } from './talent.ts'
import { cluster, finishLease, runFacility } from './compute.ts'
import { bonus } from './effects.ts'
export { bonus } from './effects.ts'
import { tracks } from '../../content/labs.ts'
import {
  byId,
  plans,
  policies,
  publication,
  fields,
  reserves,
  techs,
  type Tech,
} from '../../content/tech.ts'
import type { Lab, Game } from './game.ts'

export type Research = {
  known: string[]
  agenda: null | { target: string; policy: number; reserve: number }
  project: null | { id: string; left: number; total: number; policy: number }
  plan: number
}
export type Disclosure = Record<string, { owner: number; policy: number }>
export const emptyResearch = (): Research => ({ known: [], agenda: null, project: null, plan: 0 })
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
export function openImpact(g: Game, l: Lab) {
  const prior = Object.values(g.disclosures).filter((d) => d.owner === l.id && d.policy === 2).length
  return publication.appeal / (1 + prior * publication.diminishing)
}
export function progressResearch(g: Game, l: Lab) {
  const p = l.project
  if (!p || --p.left > 0) return
  l.project = null
  l.known.push(p.id)
  if (l.agenda?.target === p.id) l.agenda = null
  const prior = g.disclosures[p.id]
  // The first discovery sets the terms; independent work can supersede secrecy.
  if (!prior || (prior.policy === 0 && p.policy !== 0)) {
    if (p.policy === 1) {
      l.team += publication.hires
      l.cash += publication.grant
    }
    if (p.policy === 2) l.appeal += openImpact(g, l)
    g.disclosures[p.id] = { policy: p.policy, owner: l.id }
    if (p.policy === 0) l.cash += 2
    return p.policy
  }
  return -1
}
export function recommend(l: Lab, preferred: number) {
  const branch = fields[preferred]?.find((t) => !l.known.includes(t.id))
  function first(t: Tech): Tech {
    const need = t.needs.find((id) => !l.known.includes(id))
    return need ? first(byId.get(need)!) : t
  }
  const target = branch ?? techs.find((t) => !l.known.includes(t.id))
  return target ? first(target) : undefined
}
const interests = [0, 2, 4, 1, 3, 1, 2, 3, 3, 4]
const secondary = [9, 8, 7, 5, 6, 9, 5, 6, 7, 8]
export function opponentResearch(g: Game, l: Lab, pressure: boolean) {
  if (l.project || l.cash < 30 || (g.month + l.id) % 6 !== 0) return
  // Consolidate the lab's core field before branching out to a second specialization.
  const field = l.known.length >= 8 ? secondary[l.id]! : interests[l.id]!
  const t = recommend(l, pressure ? 3 : field)
  if (t) begin(g, l, t, [0, 1, 3, 1, 2, 2, 1, 3, 2, 0][l.id]!)
}

// Prerequisites are emitted once in topological order. The active project always finishes first.
export function pathway(l: Lab, target: Tech) {
  const scheduled = new Set(l.known)
  if (l.project) scheduled.add(l.project.id)
  const path: Tech[] = []
  function visit(t: Tech) {
    if (scheduled.has(t.id)) return
    scheduled.add(t.id)
    for (const need of t.needs) visit(byId.get(need)!)
    path.push(t)
  }
  visit(target)
  return path
}
export function estimate(g: Game, l: Lab, target: Tech, policy = l.agenda?.policy ?? 0) {
  const after: Lab = {
    ...l,
    project: null,
    known: [...l.known],
    facility: structuredClone(l.facility),
    leads: l.leads.map((c) => ({ ...c })),
  }
  let newStaff = 0,
    graduates = 0,
    cost = 0,
    months = 0
  // A project's duration is fixed at its start. Only subsequent projects see these changes.
  // Do not speculate about rivals, future renewals, recruitment results or cash delays.
  function advance(id: string, duration: number, choice: number) {
    months += duration
    after.known.push(id)
    if (choice === 1 && !g.disclosures[id]?.policy) {
      after.team += publication.hires
      newStaff += publication.hires
    }
    const f = after.facility
    for (let i = 0; i < duration; i++) {
      if (!after.leads.length && !f.order && !f.cloud && !f.lease) break
      runFacility(after)
      finishLease(f)
      for (const contract of after.leads) {
        const count = contractMonth(contract)
        graduates += count
        after.team += count
      }
      if (after.leads.some((c) => !c.left)) after.leads = after.leads.filter((c) => c.left > 0)
    }
  }
  if (l.project) advance(l.project.id, l.project.left, l.project.policy)
  const stages = pathway(l, target).map((t) => {
    const q = quote(g, after, t)
    cost += q.cost
    const start = months
    advance(t.id, q.months, policy)
    return { tech: t, start, months: q.months, cost: q.cost }
  })
  // This line in the route budget describes publication hires only.
  const payroll = wages({ ...l, team: l.team + newStaff }) - wages(l)
  return { stages, cost, months, newStaff, graduates, payroll }
}
export function proceed(g: Game, l: Lab) {
  const a = l.agenda
  if (!a || l.project) return
  if (l.known.includes(a.target)) {
    l.agenda = null
    return
  }
  const next = pathway(l, byId.get(a.target)!)[0]!
  const q = quote(g, l, next)
  if (q.cost > 0 && l.cash - q.cost < a.reserve) return
  begin(g, l, next, a.policy)
  return l.project ? next : undefined
}
export function schedule(g: Game, l: Lab, target: Tech, policy: number, reserve: number) {
  if (
    l.known.includes(target.id) ||
    target.id === l.project?.id ||
    !reserves.includes(reserve) ||
    !Number.isInteger(policy) ||
    !policies[policy]
  )
    return false
  l.agenda = { target: target.id, policy, reserve }
  proceed(g, l)
  return true
}
