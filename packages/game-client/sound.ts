// A tiny synthesized score for local UI events. Create the context only on a player gesture.
let synth: AudioContext | undefined
const notes = {
  tap: [620],
  start: [330, 494, 660],
  pause: [494, 370],
  purchase: [440, 554, 659],
  milestone: [523, 659, 784, 1047],
  alert: [392, 294],
}
export function playCue(cue: keyof typeof notes) {
  try {
    const ctx = (synth ??= new AudioContext())
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    const tap = cue === 'tap'
    notes[cue].forEach((hz, i) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      const start = ctx.currentTime + 0.085 * i
      const end = start + (tap ? 0.058 : 0.36)
      osc.type = 'sine'
      osc.frequency.value = hz
      osc.frequency.exponentialRampToValueAtTime(hz * (tap ? 0.79 : 0.99), end)
      env.gain.setValueAtTime(0.00001, start)
      env.gain.exponentialRampToValueAtTime(tap ? 0.022 : 0.044, start + 0.009)
      env.gain.exponentialRampToValueAtTime(0.00001, end)
      osc.connect(env).connect(ctx.destination)
      osc.start(start)
      osc.stop(end + 0.006)
    })
  } catch {
    /* Muted and unavailable audio contexts never block gameplay. */
  }
}
