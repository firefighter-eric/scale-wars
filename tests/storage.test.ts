import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { database, type StoragePort } from '../packages/persistence/archive.ts'
import { openSession } from '../packages/game-client/session.ts'
import { start } from '../packages/simulation/game.ts'
import { restore } from '../packages/simulation/save.ts'

const session = (storage: StoragePort, legacy = () => null as string | null) =>
  openSession({ name: 'Web', legacy, feedback: () => {}, storage })

test('旧本地存档迁入 IndexedDB，三个手动档和自动档独立，重启后可读', async () => {
  const name = 'migration'
  const original = start(6, 543)
  const db = database(name)
  const s = await session(db.port, () => JSON.stringify(original))
  const api = s.store.getState()
  assert.deepEqual(api.game, original)
  await api.save('I')
  api.dispatch({ type: 'tick' })
  await api.save('II')
  api.replace(start(4))
  await api.save('III')
  api.dispatch({ type: 'fund' })
  await s.flush()
  db.close()
  const second = database(name)
  const restored = await session(second.port, () => {
    throw Error('必须优先读新存档')
  })
  const { game, manual } = restored.store.getState()
  assert.equal(game.player, 4)
  assert.equal(game.labs[4]!.cash, 115)
  assert.deepEqual(manual[0], original)
  assert.deepEqual(manual[2], start(4))
  assert.equal(manual[1] && manual[1] !== 'damaged' && manual[1].month, 1)
  await restored.flush()
  second.close()
})

test('自动档损坏不会静默覆盖，手动档可恢复，明确替换后恢复写入', async () => {
  const db = database('corrupt')
  await db.port.write('auto', '{')
  await db.port.write('I', '')
  await db.port.write('II', JSON.stringify(start(7)))
  const s = await session(db.port)
  const state = s.store.getState()
  assert.equal(state.blocked, true)
  assert.equal(state.manual[0], 'damaged')
  assert.deepEqual(state.manual[1], start(7))
  state.dispatch({ type: 'tick' })
  await s.flush()
  assert.equal(await db.port.read('auto'), '{')
  state.replace(start(7))
  await s.flush()
  assert.equal(restore(await db.port.read('auto')).player, 7)
  assert.equal(s.store.getState().blocked, false)
  db.close()
})

test('写入串行化，失败后仍可保存，未完成的旧写入不会回退状态', async () => {
  let writing = false,
    capacity = false
  const months: number[] = []
  const s = await session({
    async read() {
      return null
    },
    async write(_key, value) {
      assert.equal(writing, false)
      writing = true
      await new Promise<void>((resolve) => setImmediate(resolve))
      writing = false
      if (!capacity) throw Error('quota')
      months.push(restore(value).month)
    },
  })
  await s.flush()
  const state = s.store.getState()
  assert.ok(state.blocked)
  await assert.rejects(state.save('I'))
  assert.equal(s.store.getState().manual[0], null)
  capacity = true
  state.replace(start())
  state.dispatch({ type: 'tick' })
  state.dispatch({ type: 'tick' })
  await s.flush()
  assert.deepEqual(months, [0, 1, 2])
})

test('存档校验拒绝不可用的运营数据和未知依赖', () => {
  for (const invalid of [
    { funding: 4 },
    { tier: -1 },
    { facility: { racks: [] } },
    { score: -2 },
    { known: ['constructor'] },
    { price: 10 },
  ]) {
    const game = start()
    Object.assign(game.labs[0]!, invalid)
    assert.throws(() => restore(JSON.stringify(game)))
  }
  assert.throws(() => restore(''))
})
