import { challenges, type ChallengeId } from '../../content/challenges.ts'
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>
export type PersonalBests = Partial<Record<ChallengeId, number>>
const key = (id: ChallengeId) => 'scale-wars:challenges:v1:' + id
const stars = (value: string | null) => (/^[1-3]$/.test(value ?? '') ? Number(value) : 0)

export function bests(port?: Storage) {
  const results: PersonalBests = {}
  try {
    const storage = port ?? localStorage
    for (const c of challenges) results[c.id] = stars(storage.getItem(key(c.id)))
  } catch {
    /* Progress still works in memory when storage is unavailable. */
  }
  return results
}

export function record(id: ChallengeId, score: number, port?: Storage) {
  if (!Number.isInteger(score) || score < 1 || score > 3) return null
  try {
    const storage = port ?? localStorage
    const prior = stars(storage.getItem(key(id)))
    const best = Math.max(prior, score)
    if (best > prior) storage.setItem(key(id), String(best))
    return best
  } catch {
    return null
  }
}
