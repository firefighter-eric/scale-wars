import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { run } from './frontier.ts'
import { restore } from '../packages/simulation/save.ts'
import type { Game } from '../packages/simulation/game.ts'

// Only use a reachable game immediately before a decisive month. The native
// smoke test takes the last action and checks both the ceremony and the reset.
export const winningGames = [
  [0, 42, 'rush'],
  [2, 73, 'open'],
  [5, 73, 'sales'],
  [3, 42, 'market'],
] as const
if (import.meta.main) {
  await mkdir('.cache', { recursive: true })
  const games = [...winningGames, [0, 42, 'wait']] as const
  for (const [index, [player, seed, policy]] of games.entries()) {
    const capture: { before?: Game; action?: string } = {}
    const { g } = run(player, seed, policy, false, 1, (game, a) => {
      capture.before = game
      capture.action = a.type
    })
    assert.equal(capture.action, 'tick')
    assert.equal(g.end!.winner === player, index !== 4)
    if (index < 4) assert.equal(g.front.finish.result, index)
    const raw = JSON.stringify(capture.before)
    assert.deepEqual(restore(raw), capture.before)
    await writeFile('.cache/finale-' + index + '.json', raw)
  }
}
