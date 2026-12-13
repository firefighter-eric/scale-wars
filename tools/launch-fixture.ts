// Reproduce both sides of an actual release dilemma with ordinary player actions.
import { mkdir, writeFile } from 'node:fs/promises'
import { model, stamp } from '../packages/simulation/game.ts'
import { restore } from '../packages/simulation/save.ts'
import { portable } from '../packages/persistence/portable.ts'
import { launchDilemmaGame } from '../packages/simulation/checkpoints.ts'

export function launchDilemma() {
  return restore(JSON.stringify(launchDilemmaGame()))
}

if (import.meta.main) {
  const g = launchDilemma()
  await mkdir('output', { recursive: true })
  await writeFile('output/Scale-Wars-Launch.json', await portable(g).blob.text())
  console.log('Launch fixture', stamp(g.month), model(g.labs[g.player]!, true))
}
