import { Dexie } from 'dexie'
import { restore } from '../simulation/save.ts'
import { campaign, type Game } from '../simulation/game.ts'

export const slots = ['I', 'II', 'III'] as const
export type Slot = (typeof slots)[number]
export type SaveKey = Slot | 'auto'
export interface StoragePort {
  read(key: SaveKey): Promise<string | null>
  write(key: SaveKey, value: string): Promise<void>
}

export function database(name = 'scale-wars') {
  const db = new Dexie(name)
  db.version(1).stores({ runs: '' })
  const runs = db.table<string, SaveKey>('runs')
  const port: StoragePort = {
    async read(key) {
      return (await runs.get(key)) ?? null
    },
    async write(key, value) {
      await runs.put(value, key)
    },
  }
  return { port, close: () => db.close() }
}

export type Snapshot = Game | 'damaged' | null
export async function openArchive(port: StoragePort, legacy: () => string | null) {
  const read = async (key: SaveKey): Promise<Snapshot> => {
    try {
      const raw = (await port.read(key)) ?? (key === 'auto' ? legacy() : null)
      if (raw === null) return null
      return restore(raw)
    } catch {
      // A failed read must never turn into a write of a blank game.
      return 'damaged'
    }
  }
  const [auto, ...manual] = await Promise.all([read('auto'), ...slots.map(read)] as const)
  // Keep native writes in input order, including quick slider updates followed by a load.
  let pending = Promise.resolve()
  function write(key: SaveKey, game: Game) {
    const raw = JSON.stringify(game)
    const attempt = pending.then(() => port.write(key, raw))
    pending = attempt.catch(() => {})
    return attempt
  }
  return {
    game: auto && auto !== 'damaged' ? auto : campaign(),
    blocked: auto === 'damaged',
    manual,
    write,
    flush: () => pending,
  }
}
