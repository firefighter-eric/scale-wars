// 《海湾来信》. MIDI pitches, eight divisions per bar. Day, night and map share a transport.
export const themes = { day: '晴湾', night: '星潮', map: '长波' } as const
export type Theme = keyof typeof themes
export const pulse = 60 / 84 / 2
export const reference = { piano: 62, glass: 76, bass: 38, choir: 60, click: 60, felt: 45 }
export type Voice = keyof typeof reference
export type Note = { voice: Voice; pitch: number; gain: number; pan: number; offset: number }

// Root and an open voicing. The last note is a colour tone, used by the answering voice.
const chords = {
  D: [38, 54, 57, 61, 64],
  A: [33, 52, 57, 59, 61],
  Bm: [35, 50, 54, 57, 61],
  G: [31, 50, 54, 57, 59],
  Em: [40, 52, 55, 59, 62],
  Fs: [42, 52, 57, 61, 66],
  Asus: [33, 52, 55, 59, 62],
  D6: [38, 54, 57, 59, 64],
} as const
const harmony = [
  'D',
  'A',
  'Bm',
  'G',
  'D6',
  'Em',
  'G',
  'Asus',
  'D',
  'Fs',
  'G',
  'Em',
  'Bm',
  'G',
  'Asus',
  'A',
  'Bm',
  'Fs',
  'G',
  'D6',
  'Em',
  'Bm',
  'G',
  'A',
  'D',
  'A',
  'G',
  'D6',
  'Em',
  'G',
  'Asus',
  'D6',
] as const
export const bars = harmony.length

// Pairs of eighth-note position and pitch. Space at the ends of phrases lets the echoes ring.
const phrase = [
  [
    [0, 69],
    [3, 73],
    [5, 76],
    [7, 78],
  ],
  [
    [1, 76],
    [4, 73],
  ],
  [
    [0, 71],
    [3, 69],
    [6, 66],
  ],
  [
    [0, 62],
    [5, 66],
  ],
  [
    [0, 69],
    [4, 71],
    [7, 76],
  ],
  [
    [1, 74],
    [3, 71],
    [6, 67],
  ],
  [
    [2, 66],
    [4, 62],
    [6, 64],
  ],
  [],
  [
    [0, 66],
    [1, 69],
    [3, 73],
    [6, 76],
  ],
  [
    [1, 73],
    [5, 69],
  ],
  [
    [0, 71],
    [2, 74],
    [5, 78],
    [7, 76],
  ],
  [
    [2, 74],
    [4, 71],
  ],
  [
    [0, 69],
    [3, 66],
    [6, 62],
  ],
  [
    [1, 59],
    [5, 62],
  ],
  [
    [0, 64],
    [2, 67],
    [5, 71],
    [7, 74],
  ],
  [
    [1, 73],
    [4, 69],
  ],
  [
    [0, 71],
    [2, 73],
    [3, 74],
    [6, 78],
  ],
  [
    [0, 76],
    [5, 73],
  ],
  [
    [0, 71],
    [3, 69],
    [5, 66],
  ],
  [
    [1, 64],
    [4, 62],
  ],
  [
    [0, 59],
    [3, 62],
    [7, 64],
  ],
  [
    [1, 66],
    [4, 69],
    [7, 71],
  ],
  [
    [0, 74],
    [3, 71],
    [5, 69],
  ],
  [
    [0, 64],
    [5, 61],
  ],
  [
    [0, 66],
    [3, 69],
    [5, 73],
    [6, 76],
  ],
  [
    [1, 78],
    [2, 76],
    [5, 73],
  ],
  [
    [0, 71],
    [3, 74],
    [6, 78],
  ],
  [
    [2, 76],
    [5, 74],
  ],
  [
    [0, 71],
    [2, 67],
    [5, 64],
  ],
  [
    [0, 62],
    [6, 59],
  ],
  [
    [0, 57],
    [3, 59],
    [6, 64],
  ],
  [[0, 62]],
] satisfies number[][][]

export function score(theme: Theme, tick: number): Note[] {
  const bar = Math.floor(tick / 8) % bars
  const beat = tick % 8
  const night = theme === 'night'
  const map = theme === 'map'
  const [root, a, b, c, d] = chords[harmony[bar]!]
  const notes: Note[] = []
  function add(voice: Voice, pitch: number, gain: number, pan = 0, offset = 0) {
    notes.push({ voice, pitch, gain, pan, offset })
  }
  if (beat === 0) {
    add('bass', root, night ? 0.12 : 0.155)
    add('choir', a, night ? 0.065 : 0.046, -0.38, 0.011)
    add('choir', c, night ? 0.063 : 0.041, 0.44, 0.038)
    if (!night) add('piano', b, 0.072, 0.2, 0.024)
  }
  if (beat === 4) {
    if (night) add('glass', d + 12, 0.052, 0.49)
    else add('piano', d, 0.083, -0.31)
  }
  if (map) {
    if (beat === 0 || beat === 4) add('felt', 45, beat === 0 ? 0.12 : 0.09)
    if (beat === 3 || beat === 6) add('click', beat === 3 ? 60 : 58, 0.036, beat === 3 ? -0.35 : 0.3)
    if (beat === 6) add('bass', root + 12, 0.065)
    const ostinato = [a, b, d, b, c, a, b, c]
    if (beat % 2 === 1) add('glass', ostinato[beat]! + 12, 0.052, beat % 4 === 1 ? -0.55 : 0.55)
  } else if (!night && bar >= 8 && bar < 28) {
    if (beat === 2 || beat === 6) add('piano', beat === 2 ? a : c, 0.067, beat === 2 ? -0.43 : 0.37)
    if (beat === 6) add('felt', 46, 0.046)
  }
  const index = phrase[bar]!.findIndex(([at]) => at === beat)
  if (index >= 0) {
    const pitch = phrase[bar]![index]![1]!
    if (night) {
      if (index % 2 === 0) add('piano', pitch - 12, 0.13, -0.08)
      if (index === 0 && bar % 2 === 0) add('glass', pitch, 0.058, 0.22, 0.12)
    } else {
      add('piano', pitch, map ? 0.094 : 0.145, -0.1, beat % 2 ? 0.018 : 0)
      if (index === 0 && !map) add('glass', pitch + 12, 0.034, 0.29, 0.032)
    }
  }
  return notes
}

// Interaction sounds use the same key so they sit in the accompaniment.
export const chimes = {
  tap: [81],
  start: [62, 69, 76],
  pause: [69, 64],
  purchase: [66, 69],
  release: [62, 66, 69, 76, 78],
  study: [69, 73, 78, 81],
  hire: [66, 71, 74],
  medal: [74, 78, 81, 86],
  warn: [62, 57],
  win: [50, 57, 62, 66, 69, 74, 78, 81],
  finish: [69, 66, 62, 59, 57],
} as const
export type Cue = keyof typeof chimes
