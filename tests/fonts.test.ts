import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { alphabet } from '../tools/fonts.ts'
import registry from '../assets/registry/han.json' with { type: 'json' }

test('离线字体覆盖当前游戏的汉字和标点，两种字重保留署名并和字形记录一致', () => {
  const missing = [...alphabet()].filter((c) => !registry.characters.includes(c))
  assert.deepEqual(missing, [], '缺少字形 ' + missing.join('') + '，运行 npm run art:fonts 重建')
  for (const weight of ['400', '700'] as const) {
    const file = readFileSync('assets/runtime/fonts/han-' + weight + '.woff2')
    assert.equal(file.toString('ascii', 0, 4), 'wOF2')
    assert.equal(createHash('sha256').update(file).digest('hex'), registry[weight])
  }
  const license = readFileSync('public/Scale-Wars-Han-OFL.txt', 'utf8')
  assert.match(license, /Copyright 2014-2021 Adobe/)
  assert.match(license, /SIL OPEN FONT LICENSE Version 1.1/)
})
