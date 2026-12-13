import { modes } from '../../content/compute.ts'
import { recruitment } from '../../content/talent.ts'
import type { Tech } from '../../content/tech.ts'
import { cloudAvailable, cluster } from './compute.ts'
import { estimate } from './research.ts'
import { limit, rate, researchBudget, type Game } from './game.ts'
import { prepare, type Preparation } from './preparation.ts'
import { staff, wages } from './talent.ts'

export function previewSetup(g: Game, target: Tech, policy: number, setup: Preparation) {
  const me = g.labs[g.player]!
  const prepared = prepare(me, setup)
  if (!prepared) return null
  const { lab } = prepared
  const path = estimate(g, lab, target, policy)
  const first = path.stages[0]
  const settled = lab.known.includes(target.id)
  const expected = settled ? 0 : path.months
  const entry = lab.project ? undefined : first
  const cash = lab.cash - (entry?.cost ?? 0)
  // A negative balance would remove this lab from the market. Never report that as a feasible plan.
  const model = { ...g, labs: g.labs.map((l) => (l.id === me.id ? lab : l)) }
  const budget = researchBudget(model, entry)
  const active = entry
    ? { ...lab, project: { id: entry.tech.id, policy, total: entry.months, left: entry.months } }
    : lab
  const working = cluster(active)
  return {
    ...prepared,
    path,
    cash,
    entry,
    costToStart: entry?.cost ?? 0,
    elapsed: expected,
    due: g.month + expected,
    within: g.month + expected <= limit,
    staff: staff(lab),
    pay: wages(lab),
    rate: rate(active),
    training: working.training,
    bottleneck: working.bottleneck,
    net: cash < 0 ? null : budget.net,
    runway: budget.runway,
    fixed: lab.project?.left ?? 0,
    settled,
  }
}
export type Projection = NonNullable<ReturnType<typeof previewSetup>>

// Find a shorter, immediately affordable route, with minimum new cash outlay.
// For equal prices prefer the faster option, then higher monthly net revenue.
// Retain manual staffing choices. A trial must never remove a mentor implicitly.
export function fasterSetup(g: Game, target: Tech, policy: number, reserve: number, recall: string[]) {
  const me = g.labs[g.player]!
  if (me.known.includes(target.id) || me.project?.id === target.id) return null
  const baseline = estimate(g, me, target, policy).months
  const choices: { setup: Preparation; result: Projection }[] = []
  for (const [mode] of modes.entries()) {
    for (const cloud of cloudAvailable(me) ? [false, true] : [false]) {
      for (let groups = 0; groups <= recruitment.labGroups; groups++) {
        const setup = { groups, mode, cloud, recall }
        const result = previewSetup(g, target, policy, setup)
        if (
          !result ||
          result.elapsed >= baseline ||
          !result.within ||
          result.cash < reserve ||
          result.net === null ||
          result.runway < (result.fixed || result.entry?.months || 0)
        )
          continue
        choices.push({ setup, result })
      }
    }
  }
  return (
    choices.sort(
      (a, b) =>
        a.result.cost - b.result.cost ||
        a.result.elapsed - b.result.elapsed ||
        b.result.net! - a.result.net! ||
        Number(a.setup.mode !== me.facility.mode) - Number(b.setup.mode !== me.facility.mode),
    )[0] ?? null
  )
}
