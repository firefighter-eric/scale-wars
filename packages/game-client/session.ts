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

export async function openSession(platform: Platform) {
  const archive = await openArchive(platform.storage, platform.legacy)
  const store = createStore<State>((set, get) => ({
    game: archive.game,
    blocked: archive.blocked,
    manual: archive.manual,
    dismiss: () => set({ notice: undefined }),
    dispatch: (action) => {
      const current = get().game
      const next = step(current, action)
      if (next.awards.length > current.awards.length) set({ game: next, notice: next.awards.at(-1) })
      else if (next !== current) set({ game: next })
      if (!['tick', 'allocate'].includes(action.type)) platform.feedback?.()
    },
    replace: (game) => {
      platform.feedback?.()
      set({ game, blocked: false, notice: undefined })
    },
    async save(slot) {
      const { game } = get()
      await archive.write(slot, game)
      platform.feedback?.()
      set(({ manual }) => ({ manual: manual.map((v, i) => (slots[i] === slot ? game : v)) }))
    },
  }))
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
