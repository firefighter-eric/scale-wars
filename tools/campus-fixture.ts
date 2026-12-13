// Earn every visible floor through the same public actions as a player, then save mid-construction.
import { mkdir, writeFile } from 'node:fs/promises'
import { portable } from '../packages/persistence/portable.ts'
import { restore } from '../packages/simulation/save.ts'
import { site } from '../packages/renderer/development.ts'
import { matureCampusGame } from '../packages/simulation/checkpoints.ts'

export function matureCampus() {
  return restore(JSON.stringify(matureCampusGame()))
}

if (import.meta.main) {
  const g = matureCampus()
  await mkdir('.cache', { recursive: true })
  await writeFile('.cache/campus-game.json', JSON.stringify(g))
  await mkdir('output', { recursive: true })
  await writeFile('output/Scale-Wars-Campus.json', await portable(g).blob.text())
  console.log('Campus fixture', g.month, site(g.labs[g.player]!))
}
