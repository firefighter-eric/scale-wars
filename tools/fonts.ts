// Rebuild only when new Chinese text is introduced. Normal builds use the committed WOFF2s.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

export function alphabet() {
  const characters = new Set<string>()
  for (const dir of ['content', 'packages', 'apps/web']) {
    for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
      if (!/\.(css|tsx?)$/.test(file) || file.includes('node_modules')) continue
      const source = readFileSync(join(dir, file), 'utf8')
      const selected = source.match(
        /[\p{Script=Han}\u3001-\u303f\uff01-\uff60\u2014\u2018-\u201d\u2026]/gu,
      )
      for (const glyph of selected ?? []) characters.add(glyph)
    }
  }
  return [...characters].sort().join('')
}

if (import.meta.main) {
  const cache = '.cache/fonts'
  const archive = join(cache, 'expo-google-fonts-noto-sans-sc-0.4.4.tgz')
  if (!existsSync(archive)) {
    mkdirSync(cache, { recursive: true })
    execFileSync(
      'npm',
      [
        'pack',
        '--ignore-scripts',
        '--silent',
        '--pack-destination=' + cache,
        '@expo-google-fonts/noto-sans-sc@0.4.4',
      ],
      { stdio: 'inherit' },
    )
  }
  const integrity = createHash('sha512').update(readFileSync(archive)).digest('base64')
  assert.equal(
    integrity,
    'LF4+p6xdtgUArufW0K+l9/FeDiXrW8FcEkEbOPIUC5ZnPupeFVA6yY9qCZ0sBrdAeLdlusDhv0R7q2x3onXo3w==',
    'Unexpected font source',
  )
  execFileSync('uv', ['run', '--script', 'assets/source/fonts/build.py', archive], {
    input: alphabet(),
    stdio: ['pipe', 'inherit', 'inherit'],
  })
}
