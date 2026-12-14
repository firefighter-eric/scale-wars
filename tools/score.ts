// Offline reference mix for reviewing the score without a speaker or a web session.
import { mkdir, writeFile } from 'node:fs/promises'
import { pulse, bars, reference, score, type Voice, type Theme, type Note } from '../content/score.ts'
import { synthesize, sampleRate, transpose } from '../packages/game-client/instruments.ts'

export function mixdown(
  select: (bar: number) => Theme,
  count: number = bars,
  extras: { at: number; note: Note }[] = [],
) {
  const length = Math.round(pulse * 8 * count * sampleRate)
  const channels = [new Float32Array(length), new Float32Array(length)] as const
  const samples = new Map<Voice, Float32Array>()
  function render(note: Note, at: number, echo = true) {
    const { pitch, gain, pan, offset, voice } = note
    if (!samples.has(voice)) samples.set(voice, synthesize(voice))
    const data = samples.get(voice)!
    const rate = transpose(pitch - reference[voice])
    const start = Math.round((at + offset) * sampleRate)
    const angle = ((pan + 1) * Math.PI) / 4
    const left = Math.cos(angle) * gain
    const right = Math.sin(angle) * gain
    let i = start
    for (let j = 0; j < data.length - 1 && i < length; j += rate, i++) {
      const n = Math.floor(j)
      const value = data[n]! + (data[n + 1]! - data[n]!) * (j - n)
      channels[0][i]! += value * left
      channels[1][i]! += value * right
    }
    if (echo && (voice === 'piano' || voice === 'glass'))
      render({ ...note, gain: gain * 0.21 }, at + pulse * 1.5, false)
  }
  for (let tick = 0; tick < count * 8; tick++) {
    for (const note of score(select(Math.floor(tick / 8)), tick)) render(note, tick * pulse)
  }
  for (const { at, note } of extras) render(note, at, false)
  return channels
}
export function levels(wave: Float32Array) {
  let peak = 0,
    sum = 0
  for (const v of wave) {
    peak = Math.max(peak, Math.abs(v))
    sum += v * v
  }
  return { peak, rms: Math.sqrt(sum / wave.length) }
}
export function waveFile([left, right]: ReturnType<typeof mixdown>) {
  const bytes = left.length * 4
  const out = Buffer.alloc(44 + bytes)
  out.write('RIFF')
  out.writeUInt32LE(bytes + 36, 4)
  out.write('WAVEfmt ', 8)
  out.writeUInt32LE(16, 16)
  out.writeUInt16LE(1, 20)
  out.writeUInt16LE(2, 22)
  out.writeUInt32LE(sampleRate, 24)
  out.writeUInt32LE(sampleRate * 4, 28)
  out.writeUInt16LE(4, 32)
  out.writeUInt16LE(16, 34)
  out.write('data', 36)
  out.writeUInt32LE(bytes, 40)
  // Normalise the listening copy and fade its last two bars.
  const scale = (0.86 * 32767) / Math.max(levels(left).peak, levels(right).peak)
  for (let i = 0; i < left.length; i++) {
    const gain = scale * Math.min(1, (left.length - i - 1) / (16 * pulse * sampleRate))
    out.writeInt16LE(Math.round(left[i]! * gain), 44 + i * 4)
    out.writeInt16LE(Math.round(right[i]! * gain), 46 + i * 4)
  }
  return out
}
if (import.meta.main) {
  const selection = mixdown((bar) => (bar < 8 ? 'day' : bar < 16 ? 'night' : bar < 24 ? 'map' : 'day'))
  await mkdir('output', { recursive: true })
  await writeFile('output/Scale-Wars-Bay.wav', waveFile(selection))
  console.log('试听混音已导出', selection[0].length / sampleRate, selection.map(levels))
}
