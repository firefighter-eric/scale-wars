// Earn every visible floor through the same public actions as a player, then save mid-construction.
import { mkdir, writeFile } from 'node:fs/promises'
import { start, step, type Action } from '../packages/simulation/game.ts'
import { portable } from '../packages/persistence/portable.ts'
import { restore } from '../packages/simulation/save.ts'
import { site } from '../packages/renderer/development.ts'
import { labs } from '../content/labs.ts'

export function matureCampus() {
  const player = labs.findIndex((lab) => lab.name === 'Meta AI')
  let g = start(player, 42, 0)
  function act(action: Action) {
    g = step(g, action)
  }
  act({ type: 'order', item: 'v100' })
  act({ type: 'track', value: 2 })
  act({ type: 'allocate', value: 50 })
  act({ type: 'plan', value: -1 })
  act({ type: 'price', value: 0 })
  act({ type: 'schedule', id: 'cascade', policy: 2, reserve: 20 })
  for (let n = 0; n < 190 && !g.end; n++) {
    const l = g.labs[player]!
    const f = l.facility
    const s = site(l)
    if (g.event !== null) act({ type: 'choose', value: g.event === 2 ? 1 : 0 })
    else if (l.progress >= 100) act({ type: 'release', open: true })
    else if (s.gallery === 2 && s.survey === 2 && s.library === 2 && s.deck === 2 && s.order)
      return restore(JSON.stringify(g))
    else if (g.month >= 43 && l.price === 0) act({ type: 'price', value: 2 })
    else if (l.cash > 80 && !f.order && g.month >= 32) {
      const item =
        f.power < 2 && f.racks.length >= 4
          ? 'power'
          : f.cooling < 3 && f.racks.length >= 4
            ? 'cooling'
            : f.racks.length < 5
              ? 'v100'
              : g.month >= 60 && f.racks.length % 2 === 0
                ? 'h100'
                : 'a100'
      act({ type: 'order', item })
    } else if (l.cash > 75 && l.team < 54 && g.month > 34) act({ type: 'team' })
    else act({ type: 'tick' })
  }
  const l = g.labs[player]!
  throw Error(
    'Incomplete fixture ' +
      JSON.stringify([g.month, l.cash, l.team, l.tier, l.known.length, l.facility, g.end]),
  )
}
if (import.meta.main) {
  const g = matureCampus()
  await mkdir('.cache', { recursive: true })
  await writeFile('.cache/campus-game.json', JSON.stringify(g))
  await mkdir('output', { recursive: true })
  await writeFile('output/Scale-Wars-Campus.json', await portable(g).blob.text())
  console.log('Campus fixture', g.month, site(g.labs[g.player]!))
}
