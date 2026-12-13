import { chimes, reference, type Cue, type Note, type Voice } from '../../content/score.ts'
import type { Game } from '../simulation/game.ts'

export const sampleRate = 24000
export const transpose = (semitones: number) => 2 ** (semitones / 12)
const lengths = { piano: 2.8, bass: 2.13, choir: 2.04, glass: 2.38, click: 0.075, felt: 0.32 } as const

// One short mono sample per instrument. Build lazily and reuse it across all octaves.
export function synthesize(voice: Voice) {
  const duration = lengths[voice]
  const result = new Float32Array(Math.round(sampleRate * duration))
  const angular = 2 * Math.PI * 440 * transpose(reference[voice] - 69)
  const { sin, exp } = Math
  let seed = 6521
  for (let i = 0; i < result.length; i++) {
    const t = i / sampleRate
    const p = t * angular
    const edge = Math.min(1, t * 600, (duration - t) * 105)
    let wave = 0
    switch (voice) {
      case 'piano': {
        // Hammer attack, two slightly detuned wires, quicker decay on high partials.
        const attack = 1 - exp(-t * 150)
        wave =
          attack *
          ((0.49 * sin(p) + 0.33 * sin(p * 1.0017)) * exp(-t * 1.92) +
            0.21 * sin(p * 2.0006) * exp(-t * 3.3) +
            0.121 * sin(p * 3.002) * exp(-t * 4.1) +
            0.094 * sin(p * 5.011) * exp(-t * 9) +
            0.046 * sin(p * 7.031) * exp(-t * 13))
        break
      }
      case 'choir': {
        const bow = sin((Math.PI * t) / duration) ** 1.35
        const drift = 0.085 * sin(t * 28)
        wave =
          bow *
          (0.4 * sin(p * 0.996 + drift) +
            0.36 * sin(p * 1.0048 - drift) +
            0.15 * sin(p * 2) +
            0.06 * sin(p * 3))
        break
      }
      case 'glass':
        wave =
          (1 - exp(-t * 205)) *
          (0.73 * sin(p) * exp(-t * 2) +
            0.18 * sin(2.003 * p) * exp(-t * 4.2) +
            0.15 * sin(4.018 * p) * exp(-t * 5) +
            0.078 * sin(6.93 * p) * exp(-t * 9.5))
        break
      case 'bass':
        wave =
          (1 - exp(-t * 28)) *
          exp(-t * 1.75) *
          (0.78 * sin(p) + 0.24 * sin(p * 2.001) + 0.06 * sin(p * 3))
        break
      case 'felt':
        wave = sin(2 * Math.PI * (45 * t + 1.76 * (1 - exp(-34 * t)))) * exp(-15 * t)
        break
      case 'click':
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
        wave = (0.43 * sin(3.91 * p) + 0.39 * (seed / 2147483648 - 1)) * exp(-77 * t)
    }
    result[i] = edge * wave
  }
  return result
}
export function signal(cue: Cue): Note[] {
  return chimes[cue].map((pitch, i) => ({
    voice:
      cue === 'tap'
        ? 'click'
        : cue === 'win' || cue === 'finish' || cue === 'purchase'
          ? 'piano'
          : 'glass',
    pitch,
    gain: cue === 'tap' ? 0.065 : cue === 'win' ? 0.114 : 0.089,
    offset: i * (cue === 'finish' ? 0.178 : cue === 'win' ? 0.126 : 0.084),
    pan: i % 2 ? 0.125 : -0.125,
  }))
}

// Select one motif per transition. Replay and replacing the whole campaign do not fire this function.
export function outcome(before: Game, after: Game): Cue | undefined {
  const old = before.labs[before.player]!
  const me = after.labs[after.player]!
  if (after.end && !before.end) return after.end.winner === after.player ? 'win' : 'finish'
  if (me.tier > old.tier) return 'release'
  if (me.leads.some((c) => !old.leads.some((prev) => prev.id === c.id))) return 'hire'
  if (me.known.length > old.known.length) return 'study'
  if (after.awards.length > before.awards.length) return 'medal'
  if (after.event !== null && before.event === null) return 'warn'
}
