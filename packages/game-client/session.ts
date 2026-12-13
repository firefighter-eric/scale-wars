import type { Award } from '../simulation/medals.ts'
import { createStore } from 'zustand/vanilla'
import type { Platform } from '../platform/index.ts'
import { openArchive, slots, type Slot, type Snapshot } from '../persistence/archive.ts'
import { step, type Action, type Game } from '../simulation/game.ts'

interface State {
  game: Game
  blocked: boolean
  notice?: Award
  dismiss: () => void
  manual: Snapshot[]
  dispatch(action: Action): void
  replace(game: Game): void
  save(slot: Slot): Promise<void>
}

type Archive = Awaited<ReturnType<typeof openArchive>>
function matchStore(platform: Platform, game: Game, archive?: Archive) {
  return createStore<State>((set, get) => ({
    game,
    blocked: archive?.blocked ?? false,
    manual: archive?.manual ?? [],
    dismiss: () => set({ notice: undefined }),
    dispatch: (action) => {
      const current = get().game
      const next = step(current, action)
      if (next.awards.length > current.awards.length) set({ game: next, notice: next.awards.at(-1) })
      else if (next !== current) set({ game: next })
      if (!['tick', 'allocate'].includes(action.type)) platform.feedback?.()
    },
    replace: (game) => {
      if (!archive) return
      platform.feedback?.()
      set({ game, blocked: false, notice: undefined })
    },
    async save(slot) {
      if (!archive) throw new Error('挑战不占用战役存档')
      const { game } = get()
      await archive.write(slot, game)
      platform.feedback?.()
      set(({ manual }) => ({ manual: manual.map((v, i) => (slots[i] === slot ? game : v)) }))
    },
  }))
}
// Challenge actions share the same reducer without exposing a campaign archive or autosave path.
export function practiceSession(platform: Platform, game: Game): Session {
  return { store: matchStore(platform, game), platform, flush: async () => {} }
}
export async function openSession(platform: Platform) {
  const archive = await openArchive(platform.storage, platform.legacy)
  const store = matchStore(platform, archive.game, archive)
  const autosave = ({ game, blocked }: State, previous?: State) => {
    if (blocked || (game === previous?.game && !previous.blocked)) return
    void archive.write('auto', game).catch(() => {
      if (store.getState().game === game) store.setState({ blocked: true })
    })
  }
  store.subscribe(autosave)
  autosave(store.getState())
  return { store, platform, flush: archive.flush }
}
export type Session = Awaited<ReturnType<typeof openSession>>
