import { useState } from 'react'
import { Archive, FolderOpen, Save } from 'lucide-react'
import { labs } from '../../content/labs.ts'
import { stamp, type Game } from '../simulation/game.ts'
import { slots, type Slot, type Snapshot } from '../persistence/archive.ts'

export function SaveSlots({
  manual,
  save,
  load,
}: {
  manual: Snapshot[]
  save: (slot: Slot) => Promise<void>
  load: (game: Game) => void
}) {
  const [confirm, ask] = useState<{ slot: Slot; read: boolean }>()
  const [status, notify] = useState('')
  const [busy, wait] = useState(false)
  async function write(slot: Slot) {
    wait(true)
    try {
      await save(slot)
      notify('进度已写入存档 ' + slot)
    } catch {
      notify('保存失败，请检查本机可用空间和存储权限。')
    } finally {
      wait(false)
      ask(undefined)
    }
  }
  return (
    <section className="saveSlots">
      <h3>
        <Archive />
        手动存档
      </h3>
      {slots.map((slot, i) => {
        const saved = manual[i]
        const readable = saved && saved !== 'damaged' ? saved : null
        return (
          <div key={slot} className="saveRow">
            <strong>{slot}</strong>
            {confirm?.slot === slot ? (
              <>
                <span>{confirm.read ? '读取将替换当前进度' : '覆盖此存档？'}</span>
                <button disabled={busy} onClick={() => ask(undefined)}>
                  取消
                </button>
                <button
                  disabled={busy}
                  onClick={() => (confirm.read && readable ? load(readable) : void write(slot))}
                >
                  确认
                </button>
              </>
            ) : (
              <>
                <span>
                  {readable ? (
                    <>
                      {labs[readable.player]!.name}
                      <small>
                        {stamp(readable.month)} · 能力 {readable.labs[readable.player]!.score}
                      </small>
                    </>
                  ) : saved ? (
                    '无法读取'
                  ) : (
                    '空存档'
                  )}
                </span>
                <button
                  disabled={busy}
                  aria-label={'保存到 ' + slot}
                  onClick={() => (saved ? ask({ slot, read: false }) : void write(slot))}
                >
                  <Save size={15} />
                  保存
                </button>
                <button
                  disabled={busy || !readable}
                  aria-label={'读取 ' + slot}
                  onClick={() => ask({ slot, read: true })}
                >
                  <FolderOpen size={15} />
                  读取
                </button>
              </>
            )}
          </div>
        )
      })}
      {status && <p role="status">{status}</p>}
    </section>
  )
}
