// Reproduce both sides of an actual release dilemma with ordinary player actions.
import { mkdir, writeFile } from 'node:fs/promises'
import { start, step, model, stamp } from '../packages/simulation/game.ts'
import { restore } from '../packages/simulation/save.ts'
import { portable } from '../packages/persistence/portable.ts'
import { labs } from '../content/labs.ts'

export function launchDilemma() {
  const player = labs.findIndex((l) => l.name === 'Meta AI')
  let g = step(start(player, 42, 1), { type: 'order', item: 'v100' })
  g = step(g, { type: 'schedule', id: 'moe', policy: 0, reserve: 10 })
  g = step(g, { type: 'allocate', value: 65 })
  for (let i = 0; i < 100 && !g.end; i++) {
    const me = g.labs[player]!
    if (g.event !== null) g = step(g, { type: 'choose', value: 1 })
    else if (me.progress >= 100) {
      if (stamp(g.month) === '2022.04') return restore(JSON.stringify(g))
      g = step(g, { type: 'release', open: false })
    } else g = step(g, { type: 'tick' })
  }
  throw Error('Release sample unavailable')
}
if (import.meta.main) {
  const g = launchDilemma()
  await mkdir('output', { recursive: true })
  await writeFile('output/Scale-Wars-Launch.json', await portable(g).blob.text())
  console.log('Launch fixture', stamp(g.month), model(g.labs[g.player]!, true))
}
