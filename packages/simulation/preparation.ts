import { modes, rental } from '../../content/compute.ts'
import { recruitment } from '../../content/talent.ts'
import { cloudAvailable } from './compute.ts'
import { expert, talentCost } from './talent.ts'
import type { Lab } from './game.ts'

// A single setup transaction pays for staff and rental together. It never initiates a research project.
export type Preparation = { groups: number; mode: number; cloud: boolean; recall: string[] }
export function currentSetup(l: Lab): Preparation {
  return { groups: 0, mode: l.facility.mode, cloud: false, recall: [] }
}
export function prepare(l: Lab, setup: Preparation) {
  const { groups, mode, cloud, recall } = setup
  if (
    !Number.isInteger(groups) ||
    groups < 0 ||
    groups > recruitment.labGroups ||
    !Number.isInteger(mode) ||
    !modes[mode] ||
    typeof cloud !== 'boolean' ||
    (cloud && !cloudAvailable(l)) ||
    !Array.isArray(recall) ||
    new Set(recall).size !== recall.length ||
    recall.some((id) => !l.leads.some((c) => c.mentor && c.id === id))
  )
    return null
  const added = groups * recruitment.teamGroup
  const cost = groups * talentCost(l) + (cloud ? rental.cost : 0)
  const changes: string[] = []
  if (added) changes.push('扩招 ' + added + ' 人')
  if (mode !== l.facility.mode) changes.push(modes[mode]!.name + '模式')
  if (cloud) changes.push('云算力 ' + rental.months + ' 个月')
  const leads = l.leads.map((c) => {
    if (!recall.includes(c.id)) return c
    changes.push(expert(c.id).name + '回到专项')
    return { ...c, mentor: false }
  })
  const lab: Lab = {
    ...l,
    team: l.team + added,
    cash: l.cash - cost,
    leads,
    facility: { ...l.facility, mode, cloud: cloud ? rental.months : l.facility.cloud },
  }
  return { lab, cost, changes, changed: changes.length > 0 }
}
