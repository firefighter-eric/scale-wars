// A short, chaptered recording of a real test game. All timing follows the in-game score.
import { mkdir, writeFile } from 'node:fs/promises'
import { signal } from '../packages/game-client/instruments.ts'
import { pulse, type Cue } from '../content/score.ts'
import { mixdown, waveFile } from './score.ts'

export const chapters = [
  [0, '海湾园区', '从 2017 年开始，经营一家前沿 AI 实验室。'],
  [10, '十家实验室', '选择实验室，和另外九家团队争夺优势。'],
  [14, '科技树', '沿着前置关系，规划混合专家架构的研究路线。'],
  [19, '科研实验台', '拆开展品，试算多招六名研究员能节省多久。'],
  [27, '人才面谈', '面谈推理工程师凯，和 Mistral AI 竞聘。'],
  [36, '集群扩建', '预览机柜投运后的供电和散热，再决定扩建。'],
  [43, '全球竞争', '在地图上关注对手，比较下一代模型的发布时间。'],
  [49, '首次发布', '让新签下的凯主持第一场发布会。'],
  [56, '实战挑战', '换到 2022 年的 Meta AI，接手 Llama-6 发布会。'],
  [61, '双线推演', '先试算两种选择。公开权重会让 GLM 提前完成训练。'],
  [71, '冲刺下一代', '选择商业发布，再把训练占比调到 90%。'],
  [77, '发布竞赛', '十二个月后，下一代模型率先突破目标。'],
  [81, '扩建后的海湾', '从另一关进入扩建后的园区。每座楼都记录着经营成果。'],
  [89, '入夜', '暂停竞赛，在夜色中巡览园区。'],
] as const
export const beats = 96
export const beat = 2 * pulse
export const fps = 24
export const frames = (beats: number) => Math.round(beats * beat * fps)
export function chaptersText() {
  const ms = (value: number) => Math.round(value * beat * 1000)
  const stamp = (value: number) => new Date(ms(value)).toISOString().slice(11, 23).replace('.', ',')
  let metadata = ';FFMETADATA1\ntitle=Scale Wars · 海湾来信\n'
  let captions = ''
  for (const [i, [at, title, body]] of chapters.entries()) {
    const stop = chapters[i + 1]?.[0] ?? beats
    metadata +=
      '[CHAPTER]\nTIMEBASE=1/1000\nSTART=' + ms(at) + '\nEND=' + ms(stop) + '\ntitle=' + title + '\n'
    captions +=
      i +
      1 +
      '\n' +
      stamp(at + 0.2) +
      ' --> ' +
      stamp(Math.min(at + 6, stop - 0.15)) +
      '\n' +
      body +
      '\n\n'
  }
  return { metadata, captions }
}
export function demoScore() {
  const cues: [number, Cue][] = [
    [6, 'start'],
    [17, 'study'],
    [25, 'tap'],
    [34.5, 'purchase'],
    [36, 'hire'],
    [41, 'purchase'],
    [49, 'release'],
    [56, 'tap'],
    [61, 'tap'],
    [71, 'release'],
    [77, 'win'],
  ]
  const extras = cues.flatMap(([time, cue]) => signal(cue).map((note) => ({ at: time * beat, note })))
  return mixdown((bar) => (bar < 8 ? 'day' : bar < 16 ? 'map' : 'night'), beats / 4, extras)
}

if (import.meta.main) {
  const path = '.cache/reel/'
  await mkdir(path, { recursive: true })
  const { metadata, captions } = chaptersText()
  await writeFile(path + 'chapters.txt', metadata)
  await writeFile(path + 'captions.srt', captions)
  await writeFile(path + 'timing.json', JSON.stringify({ fps, beat, beats, chapters }))
  await writeFile(path + 'sound.wav', waveFile(demoScore()))
}
