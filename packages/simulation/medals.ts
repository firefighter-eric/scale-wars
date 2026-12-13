import { medals, type MedalId } from '../../content/medals.ts'
import { byId } from '../../content/tech.ts'
import { recruitment } from '../../content/talent.ts'
import { cluster, installed } from './compute.ts'
import { expert, staff } from './talent.ts'
import type { Game } from './game.ts'

export type Award = { id: MedalId; month: number }

export function progress(g: Game) {
  const l = g.labs[g.player]!
  const research = l.known.map((id) => byId.get(id)!)
  const contacts = l.leads.map((c) => expert(c.id).role)
  const power = installed(l)
  return {
    discovery: research.length,
    interdisciplinary: new Set(research.map((t) => t.branch)).size,
    commons: Object.values(g.disclosures).filter((d) => d.policy === 2 && d.owner === g.player).length,
    frontier: Math.max(0, ...research.map((t) => t.level)),
    contract: l.leads.length,
    mentor: Math.max(0, ...l.leads.map((c) => c.coached)),
    trio: new Set(contacts).size,
    community: staff(l),
    online: power,
    regional: Number(!!l.facility.lease),
    upgrade: l.facility.racks.filter((chip) => chip !== 'v100').length,
    kilo: power,
    launch: l.tier,
    series: l.tier,
    market: l.streak,
    champion: Number(g.end?.winner === g.player),
  } satisfies Record<MedalId, number>
}

// Append once to the next state. Never price, grant or report anything into the economic simulation.
export function recordMedals(g: Game, previous?: Game) {
  const counts = progress(g)
  const known = new Set(g.awards.map((a) => a.id))
  let baseline: ReturnType<typeof progress> | undefined
  if (
    previous &&
    g.month !== previous.month &&
    g.labs[g.player]!.cash >= 0 &&
    previous.labs[previous.player]!.leads.some((c) => c.mentor && c.coached + 1 === recruitment.training)
  ) {
    // A completed course resets coached to zero, even if that contract expires this month.
    counts.mentor = recruitment.training
  }
  for (const { id, goal } of medals) {
    if (known.has(id) || counts[id] < goal) continue
    if (id === 'kilo' && cluster(g.labs[g.player]!).bottleneck) continue
    if (previous) {
      baseline ??= progress(previous)
      const met =
        baseline[id] >= goal && (id !== 'kilo' || !cluster(previous.labs[previous.player]!).bottleneck)
      if (met) continue
    }
    g.awards.push({ id, month: g.month })
  }
}
