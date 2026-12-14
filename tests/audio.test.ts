import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  bars,
  chimes,
  score,
  themes,
  pulse,
  reference,
  type Cue,
  type Theme,
  type Voice,
} from '../content/score.ts'
import { beat, beats, chapters, chaptersText, demoScore, frames, fps } from '../tools/reel.ts'
import { synthesize, outcome, signal, sampleRate } from '../packages/game-client/instruments.ts'
import { levels, mixdown } from '../tools/score.ts'
import { start, step } from '../packages/simulation/game.ts'
import { simulate } from '../tools/simulate.ts'

test('同一小节位置可切换三套编曲，循环和音色可复现，音符和声像均在有效范围', () => {
  const all = Object.keys(themes) as Theme[]
  for (const id of Object.keys(reference) as Voice[]) {
    const sample = synthesize(id)
    const { peak, rms } = levels(sample)
    assert(peak < 1 && rms > 0.01, id)
    assert.deepEqual(synthesize(id), sample)
    assert(Math.abs(sample[0]!) < 0.0001 && Math.abs(sample.at(-1)!) < 0.001)
  }
  for (const theme of all) {
    const loop = Array.from({ length: bars * 8 }, (_, tick) => score(theme, tick))
    assert.deepEqual(
      loop,
      loop.map((_, tick) => score(theme, tick + 8 * bars)),
    )
    const notes = loop.flat()
    assert(notes.length > 160)
    for (const { pitch, pan, gain, offset } of notes) {
      assert(Number.isInteger(pitch) && pitch >= 24 && pitch < 100)
      assert(pan >= -1 && pan <= 1 && gain > 0 && gain < 0.3 && offset >= 0 && offset < pulse)
    }
  }
  assert.notDeepEqual(score('night', 0), score('day', 0))
  assert.notDeepEqual(score('map', 0), score('day', 0))
})
test('三个谱面的完整立体声参考混音和结算音型保留幅度余量', () => {
  const extras = (Object.keys(chimes) as Cue[]).flatMap((cue, index) =>
    signal(cue).map((note) => ({ at: index * 4, note })),
  )
  for (const theme of Object.keys(themes) as Theme[]) {
    const [a, b] = mixdown(() => theme, bars + 1, extras)
    for (const frame of [a, b]) {
      const { rms, peak } = levels(frame)
      assert(peak > 0.1 && peak < 0.55 && rms > 0.015 && rms < 0.1)
    }
    assert.notDeepEqual(a, b)
  }
})
test('签约、科研、设备投运、发布和终局只提示本次最高优先级的变化', () => {
  let current = start(8, 42, 0)
  current = step(current, { type: 'order', item: 'v100' })
  current = step(current, { type: 'research', id: 'decoder', policy: 0 })
  current = step(current, { type: 'bid', id: 'kai', premium: 5 })
  const results = []
  for (let i = 0; i < 20 && !current.end; i++) {
    const before = current
    const me = before.labs[8]!
    current = step(
      before,
      before.event !== null
        ? { type: 'choose', value: 0 }
        : me.progress >= 100
          ? { type: 'release', open: true }
          : { type: 'tick' },
    )
    const motif = outcome(before, current)
    if (motif) results.push(motif)
    assert.equal(outcome(current, current), undefined)
  }
  assert(results.includes('hire'))
  assert(results.includes('medal'))
  assert(results.includes('release'))
  const lab = step(start(), { type: 'research', id: 'decoder', policy: 0 })
  let g = lab
  for (let i = 0; i < 3; i++) g = step(g, { type: 'tick' })
  assert.equal(outcome(lab, g), 'study')
  assert.equal(outcome(start(8), simulate(8, 42, 'market')), 'win')
  assert.equal(outcome(start(), simulate(0, 42, 'baseline')), 'finish')
})
test('实机演示的分章和字幕与乐谱对齐，音画长度相差小于一帧', () => {
  const { metadata, captions } = chaptersText()
  assert.equal(chapters.length, 14)
  assert.equal(metadata.split('[CHAPTER]').length - 1, chapters.length)
  const cues = captions.trim().split('\n\n')
  assert.equal(cues.length, chapters.length)
  const parse = (time: string) => Date.parse('1970-01-01T' + time.replace(',', '.') + 'Z') / 1000
  for (const [i, [at, name, body]] of chapters.entries()) {
    const stop = chapters[i + 1]?.[0] ?? beats
    assert(frames(stop) > frames(at))
    assert(
      metadata.includes(
        'START=' +
          Math.round(at * beat * 1000) +
          '\nEND=' +
          Math.round(stop * beat * 1000) +
          '\ntitle=' +
          name +
          '\n',
      ),
    )
    const [index, range, caption] = cues[i]!.split('\n')
    const [from, to] = range!.split(' --> ').map(parse)
    assert.equal(Number(index), i + 1)
    assert.equal(caption, body)
    assert(at * beat < from! && from! < to! && to! < stop * beat)
  }
  assert.equal(frames(beats), 1646)
  for (const track of demoScore()) {
    assert.equal(track.length, Math.round(beats * beat * sampleRate))
    assert(Math.abs(frames(beats) / fps - track.length / sampleRate) < 1 / fps)
    const { peak, rms } = levels(track)
    assert(peak > 0.15 && peak < 0.55 && rms > 0.015 && rms < 0.1)
  }
})
