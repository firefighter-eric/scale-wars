// Every checkpoint is reached using ordinary player actions. No edited saves or injected resources.
import { duelInputs } from '../../content/frontier/duel.ts'
import { campaign, start, step, stamp, type Action, type Game } from './game.ts'
import { labs } from '../../content/labs.ts'
export function matureCampusGame() {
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
    if (g.event !== null) act({ type: 'choose', value: g.event === 2 ? 1 : 0 })
    else if (l.progress >= 100) act({ type: 'release', open: true })
    else if (g.month === 52 && f.order) return g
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
export function launchDilemmaGame() {
  const player = labs.findIndex((l) => l.name === 'Meta AI')
  let g = step(start(player, 42, 1), { type: 'order', item: 'v100' })
  g = step(g, { type: 'schedule', id: 'moe', policy: 0, reserve: 10 })
  g = step(g, { type: 'allocate', value: 65 })
  for (let i = 0; i < 100 && !g.end; i++) {
    const me = g.labs[player]!
    if (g.event !== null) g = step(g, { type: 'choose', value: 1 })
    else if (me.progress >= 100) {
      if (stamp(g.month) === '2022.04') return g
      g = step(g, { type: 'release', open: false })
    } else g = step(g, { type: 'tick' })
  }
  throw Error('Release sample unavailable')
}

export function signingGame() {
  return step(start(0, 42), { type: 'tick' })
}

export function shortageGame() {
  let g = start(
    labs.findIndex((l) => l.name === 'DeepSeek'),
    42,
  )
  for (let i = 0; i < 3; i++) {
    g = step(g, { type: 'order', item: 'v100' })
    g = step(g, { type: 'tick' })
  }
  return g
}

export function researchersGame() {
  let g = start(
    labs.findIndex((l) => l.name === 'Google DeepMind'),
    42,
  )
  for (const id of ['decoder', 'rope', 'gqa', 'rms', 'swiglu']) {
    g = step(g, { type: 'research', id, policy: 0 })
    while (!g.end && g.labs[g.player]!.project) {
      g = step(g, { type: 'tick' })
      if (g.event !== null) g = step(g, { type: 'choose', value: 1 })
      if (g.labs[g.player]!.progress >= 100) g = step(g, { type: 'release', open: false })
    }
  }
  return g
}

export function duelGame() {
  let game: Game = campaign(9, 290, 1)
  for (const input of duelInputs) {
    if (typeof input === 'number') {
      for (let i = 0; i < input; i++) game = step(game, { type: 'tick' })
    } else game = step(game, input)
  }
  return step(game, { type: 'goal', path: 2 })
}
