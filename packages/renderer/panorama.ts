import { type Site, buildings } from './development.ts'
import { type Rig } from './rig.ts'
import { viewpoint } from './viewpoints.ts'

const smooth = (x: number) => x * x * (3 - 2 * x)
const sweep = 5.6
const travel = 2.8
const count = buildings.length + 1
export const tourLeadIn = 1.6
export const tourDuration = (sweep + travel) * count

// Start from the operator's exact pose. Each stop drifts through a small arc,
// then cranes up and pulls back to cross over the roofs on the way to the next one.
export function panorama(rig: Rig, site: Site, first: number, selected: (slide: number) => void) {
  let index = first
  let last = first
  let from = { ...rig }
  let initial = true
  let elapsed = 0
  let target = viewpoint(index, site, from.azimuth)
  function pose(t: number) {
    const u = smooth(t)
    const arc = index === 0 ? 0.4 : 0.26
    const direction = index === 1 || index === 3 ? -1 : 1
    return {
      ...target,
      azimuth: target.azimuth + (u - 0.5) * arc * direction,
      zoom: target.zoom * (1 + 0.04 * u),
      pitch: target.pitch + (0.5 - u) * 0.042,
    }
  }
  function frame(seconds: number) {
    elapsed += seconds
    let crossing = initial ? tourLeadIn : travel
    while (elapsed >= crossing + sweep) {
      elapsed -= crossing + sweep
      from = pose(1)
      initial = false
      crossing = travel
      index = (index + 1) % count
      target = viewpoint(index, site, from.azimuth)
    }
    if (elapsed >= crossing) Object.assign(rig, pose((elapsed - crossing) / sweep))
    else {
      const p = smooth(elapsed / crossing)
      const next = pose(0)
      const crane = initial ? 0 : 4 * p * (1 - p)
      for (const k of ['x', 'y', 'z', 'pitch', 'azimuth', 'zoom'] as const)
        rig[k] = from[k] + (next[k] - from[k]) * p
      rig.pitch += crane * 0.105
      rig.zoom = Math.max(0.8, rig.zoom * (1 - crane * 0.28))
    }
    if (last !== index && elapsed >= crossing * 0.5) {
      last = index
      selected(index)
    }
  }
  return frame
}
