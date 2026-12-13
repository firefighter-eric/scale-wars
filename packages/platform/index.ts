import { database, type StoragePort } from '../persistence/archive.ts'
import { saveKey } from '../simulation/save.ts'

export interface Platform {
  name: 'iOS' | 'Desktop' | 'Web'
  storage: StoragePort
  legacy(): string | null
  feedback?(): void
}
export const platform: Platform = {
  name: location.protocol === 'scalewars:' ? 'Desktop' : 'Web',
  storage: database().port,
  legacy: () => localStorage.getItem(saveKey),
}
