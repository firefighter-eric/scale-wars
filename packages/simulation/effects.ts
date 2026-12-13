import { byId, type Effect } from '../../content/tech.ts'
import type { Lab } from './game.ts'

export const bonus = (l: Lab, key: Effect) =>
  l.known.reduce((v, id) => {
    const t = byId.get(id)!
    return v + (t.effect === key ? t.value : 0)
  }, 0)

// Percentage points held back while the research project is active.
export const researchLoad = (l: Lab) => Math.max(5, 20 - bonus(l, 'reserve'))
export const availability = (l: Lab) => (l.project ? 1 - researchLoad(l) / 100 : 1)
