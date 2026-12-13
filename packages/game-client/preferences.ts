import { labs } from '../../content/labs.ts'
import { useState } from 'react'
const prefsKey = 'scale-wars:settings'
type Preferences = {
  watch: number | null
  halt: boolean
  night: boolean
  tips: boolean
  labels: boolean
  motion: boolean
  sound: boolean
  quality: 'high' | 'low' | 'static'
}

function defaults(): Preferences {
  return {
    watch: null,
    halt: true,
    night: false,
    tips: true,
    labels: true,
    sound: true,
    motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    quality: window.innerWidth < 760 ? 'low' : 'high',
  }
}
function read() {
  const value = defaults()
  try {
    const stored = JSON.parse(localStorage.getItem(prefsKey) ?? '{}')
    for (const key of ['night', 'labels', 'motion', 'sound', 'tips', 'halt'] as const)
      if (typeof stored[key] === 'boolean') value[key] = stored[key]
    if (Number.isInteger(stored.watch) && labs[stored.watch]) value.watch = stored.watch
    if (['high', 'low', 'static'].includes(stored.quality)) value.quality = stored.quality
  } catch {
    /* Preferences are optional. */
  }
  return value
}
export function usePreferences() {
  const [prefs, set] = useState(read)
  function change(update: Partial<Preferences>) {
    const value = { ...prefs, ...update }
    try {
      localStorage.setItem(prefsKey, JSON.stringify(value))
    } catch {
      /* Keep the session settings. */
    }
    set(value)
  }
  return { prefs, change }
}
export type PreferencesControl = ReturnType<typeof usePreferences>
