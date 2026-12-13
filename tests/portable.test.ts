import { test } from 'node:test'
import assert from 'node:assert/strict'
import { limit, start, step } from '../packages/simulation/game.ts'
import { checksum, maxBytes, portable, readPortable } from '../packages/persistence/portable.ts'
import { matureCampus } from '../tools/campus-fixture.ts'

function envelope(state: unknown) {
  const campaign = JSON.stringify(state)
  return new Blob([JSON.stringify({ format: 'scale-wars/1', crc: checksum(campaign), campaign })])
}

test('便携档只包含对局及校验信息，中文战报和扩建中的园区恢复后可继续', async () => {
  assert.equal(checksum('123456789'), 'cbf43926')
  for (const g of [start(3, -166), matureCampus()]) {
    const { blob, filename } = portable(g)
    assert.match(filename, /^Scale-Wars-[A-Za-z0-9-]+-20\d\d\.\d\d-[\da-f]{8}\.json$/)
    assert.equal(blob.type, 'application/json')
    const doc = JSON.parse(await blob.text())
    assert.deepEqual(Object.keys(doc).sort(), ['campaign', 'crc', 'format'])
    assert.equal(doc.crc, checksum(doc.campaign))
    assert.equal(doc.campaign, JSON.stringify(g))
    const imported = await readPortable(blob)
    assert.deepEqual(imported, g)
    assert.deepEqual(step(imported, { type: 'tick' }), step(g, { type: 'tick' }))
  }
})
test('导入遵循旧版本迁移，事件、发布和结算节点完整恢复', async () => {
  const { history, opening, ...previous } = start(2)
  assert.deepEqual(await readPortable(envelope({ ...previous, version: 5 })), start(2))
  let g = start()
  let event = false,
    release = false
  for (let i = 0; i < 240 && !g.end; i++) {
    if (g.event !== null) {
      event = true
      g = step(await readPortable(portable(g).blob), { type: 'choose', value: 0 })
    } else if (g.labs[g.player]!.progress === 100) {
      release = true
      g = step(await readPortable(portable(g).blob), { type: 'release', open: false })
    } else g = step(g, { type: 'tick' })
  }
  assert.ok(event && release && g.end)
  assert.deepEqual(await readPortable(portable(g).blob), g)
})
test('损坏、超限、错误格式和内容不兼容的文件不进入对局', async () => {
  const game = start()
  const raw = await portable(game).blob.text()
  await assert.rejects(readPortable(new Blob([raw.replace('全球', '全局')])), /校验失败/)
  await assert.rejects(readPortable(new Blob([raw.slice(0, -1)])), /无法读取/)
  await assert.rejects(readPortable(new Blob([JSON.stringify(game)])), /无法识别/)
  await assert.rejects(readPortable(new Blob([raw.replace('scale-wars/1', 'scale-wars/2')])), /无法识别/)
  const oversized = new Blob([new Uint8Array(maxBytes + 1)])
  oversized.text = () => {
    throw Error('不应读取过大的文件')
  }
  await assert.rejects(readPortable(oversized), /2 MB/)
  for (const changes of [
    { version: 9 },
    { event: 0 },
    { month: limit },
    { version: 2, labs: Array(40).fill({ gpu: 1048576 }) },
  ]) {
    await assert.rejects(readPortable(envelope({ ...game, ...changes })), /不兼容/)
  }
  for (const changes of [{ cash: -1 }, { cash: 1e307 }, { appeal: 1e306 }, { id: 4 }]) {
    const g = start()
    Object.assign(g.labs[0]!, changes)
    await assert.rejects(readPortable(envelope(g)), /不兼容/)
  }
})
