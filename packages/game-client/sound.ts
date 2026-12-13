import { useEffect } from 'react'
import {
  pulse,
  reference,
  score,
  type Cue,
  type Theme,
  type Voice,
  type Note,
} from '../../content/score.ts'
import { signal, sampleRate, synthesize, transpose } from './instruments.ts'
import type { PreferencesControl } from './preferences.ts'

type Mix = Pick<PreferencesControl['prefs'], 'sound' | 'music' | 'volume' | 'muted'> & { theme: Theme }

function engine(ctx: AudioContext) {
  const music = ctx.createGain(),
    effects = ctx.createGain()
  const delay = ctx.createDelay(),
    reflection = ctx.createGain()
  delay.delayTime.value = pulse * 1.5
  reflection.gain.value = 0.21
  music.gain.value = 0
  music.connect(ctx.destination)
  effects.connect(ctx.destination)
  delay.connect(reflection).connect(music)
  const samples = new Map<Voice, AudioBuffer>()
  function instrument(voice: Voice) {
    let buffer = samples.get(voice)
    if (!buffer) {
      const wave = synthesize(voice)
      buffer = ctx.createBuffer(1, wave.length, sampleRate)
      buffer.copyToChannel(wave, 0)
      samples.set(voice, buffer)
    }
    return buffer
  }
  const cues = new Set<AudioBufferSourceNode>()
  function play({ voice, pitch, gain, pan, offset }: Note, start: number, bus: GainNode) {
    const source = ctx.createBufferSource()
    source.buffer = instrument(voice)
    source.playbackRate.value = transpose(pitch - reference[voice])
    const level = ctx.createGain()
    level.gain.value = gain
    const location = ctx.createStereoPanner()
    location.pan.value = pan
    source.connect(level).connect(location).connect(bus)
    if (bus === effects) {
      cues.add(source)
      source.onended = () => cues.delete(source)
    } else if (voice === 'piano' || voice === 'glass') location.connect(delay)
    source.start(start + offset)
  }
  let tick = 0,
    next = 0,
    timer: number | undefined
  let current: Theme = 'day'
  function schedule() {
    if (ctx.state !== 'running') return
    const now = ctx.currentTime
    // If the UI was busy, start at the next note. Never play through a backlog.
    if (next < now) next = now + 0.035
    while (next < now + 0.18) {
      for (const note of score(current, tick)) play(note, next, music)
      tick++
      next += pulse
    }
  }
  function stop() {
    if (timer !== undefined) window.clearInterval(timer)
    timer = undefined
  }
  function silence() {
    for (const source of cues) source.stop()
    cues.clear()
  }
  let paused = false
  function mix(settings: Mix, active: boolean) {
    const live = active && !settings.muted
    const withMusic = live && settings.music && settings.volume > 0
    const withEffects = live && settings.sound
    current = settings.theme
    music.gain.setTargetAtTime(
      withMusic ? settings.volume / 100 : 0,
      ctx.currentTime,
      withMusic ? 0.13 : 0.027,
    )
    if (!withEffects) silence()
    if (withMusic && timer === undefined) {
      // The Web Audio clock retains sub-frame timing, even when the scene runs on demand.
      for (const voice of Object.keys(reference) as Voice[]) instrument(voice)
      schedule()
      timer = window.setInterval(schedule, 85)
    }
    if (!withMusic) stop()
    if (!withMusic && !withEffects) {
      if (!paused) void ctx.suspend().catch(() => {})
      paused = true
    } else if (paused || ctx.state !== 'running') {
      paused = false
      void ctx.resume().catch(() => {})
    }
  }
  return {
    mix,
    wake() {
      if (!paused && ctx.state !== 'running') void ctx.resume().catch(() => {})
    },
    cue(name: Cue) {
      if (cues.size > 20) silence()
      const at = ctx.currentTime + 0.01
      for (const note of signal(name)) play(note, at, effects)
    },
    close() {
      stop()
      void ctx.close().catch(() => {})
    },
  }
}

// One owner per game window. A stored preference never starts sound before interaction.
let audio: ReturnType<typeof engine> | undefined
let unlocked = false,
  foreground = false
let config: Mix
function apply() {
  if (!config || !unlocked) return
  try {
    if (!audio && foreground && !config.muted && (config.music || config.sound)) {
      audio = engine(new AudioContext())
    }
    audio?.mix(config, foreground)
  } catch {
    // Unsupported contexts or denied playback leave the simulation and UI available.
    audio?.close()
    audio = undefined
  }
}
export function playCue(cue: Cue) {
  if (!foreground || !config?.sound || config.muted) return
  try {
    audio?.cue(cue)
  } catch {
    /* Sound is optional. */
  }
}

export function useScore({ sound, music, volume, muted }: PreferencesControl['prefs'], theme: Theme) {
  useEffect(() => {
    config = { sound, music, volume, muted, theme }
    apply()
  }, [sound, music, volume, muted, theme])
  useEffect(() => {
    function activate() {
      if (document.hidden || !document.hasFocus()) return
      if (unlocked && foreground && audio) return audio.wake()
      unlocked = true
      foreground = true
      apply()
    }
    function background() {
      foreground = false
      apply()
    }
    function refresh() {
      foreground = !document.hidden && document.hasFocus()
      apply()
    }
    const input = ['pointerdown', 'keydown', 'click'] as const
    for (const type of input) window.addEventListener(type, activate, true)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    window.addEventListener('blur', background)
    window.addEventListener('pagehide', background)
    window.addEventListener('pageshow', refresh)
    return () => {
      for (const type of input) window.removeEventListener(type, activate, true)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('blur', background)
      window.removeEventListener('pagehide', background)
      window.removeEventListener('pageshow', refresh)
      unlocked = false
      foreground = false
      audio?.close()
      audio = undefined
    }
  }, [])
}
