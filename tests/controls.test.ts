import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readPad, pulse } from '../packages/platform/gamepad.ts'
import { focusDistance } from '../packages/ui/focus.ts'

test('方向导航以屏幕位置和相邻边为准，宽按钮可从两端抵达', () => {
  const tile = { left: 100, top: 100, width: 80, height: 40 }
  const right = { ...tile, left: 200 }
  const slant = { ...tile, left: 190, top: 151 }
  const wide = { ...tile, left: 8, top: 156, width: 275 }
  assert.equal(focusDistance(tile, right, 'left'), Infinity)
  assert.ok(focusDistance(tile, right, 'right') < focusDistance(tile, slant, 'right'))
  assert.ok(focusDistance(tile, wide, 'down') < focusDistance(tile, slant, 'down'))
  assert.ok(Number.isFinite(focusDistance(right, wide, 'down')))
  assert.equal(focusDistance(tile, tile, 'up'), Infinity)
})

test('只读取已连接的标准手柄，滤除摇杆漂移，选择主方向', () => {
  const base = { buttons: [{ pressed: false }], mapping: 'standard', connected: true, axes: [0.2, -0.3] }
  assert.equal(readPad(base), null)
  assert.equal(readPad({ ...base, buttons: [{ pressed: true }] }), 'accept')
  assert.equal(readPad({ ...base, mapping: '', axes: [1, 1] }), null)
  assert.equal(readPad({ ...base, connected: false, axes: [1, 1] }), null)
  for (const [axes, cmd] of [
    [[1, 0.6], 'right'],
    [[-0.66, 0.94], 'down'],
    [[0, 0, 0, 1], 'zoomOut'],
  ] as const) {
    assert.equal(readPad({ ...base, axes }), cmd)
  }
  assert.equal(readPad({ ...base, axes: [0, 0, 0.88, -1] }), 'zoomIn')
  assert.equal(readPad({ ...base, axes: [0, 0, -0.96, 0.2] }), 'rotateLeft')
})

test('连接先回中，方向可连发，按住确认、单步或返回不会重复触发', () => {
  const fire = pulse()
  assert.equal(fire('accept', 0), null)
  assert.equal(fire('accept', 500), null)
  assert.equal(fire(null, 510), null)
  assert.equal(fire('right', 600), 'right')
  assert.equal(fire('right', 900), null)
  assert.equal(fire('right', 970), 'right')
  assert.equal(fire('right', 1000), null)
  assert.equal(fire('right', 1240), 'right')
  assert.equal(fire('accept', 1600), null)
  assert.equal(fire('accept', 2200), null)
  for (const cmd of ['accept', 'back', 'month', 'play', 'map', 'menu', 'tour'] as const) {
    fire(null, 2300)
    assert.equal(fire(cmd, 2400), cmd)
    assert.equal(fire(cmd, 5200), null)
  }
})
