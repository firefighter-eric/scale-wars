import { useEffect, useRef, useState } from 'react'
import { Archive, Download, FileCheck2, FolderOpen, Save, Upload } from 'lucide-react'
import { labs } from '../../content/labs.ts'
import { money, stamp, type Game } from '../simulation/game.ts'
import { staff } from '../simulation/talent.ts'
import { installed } from '../simulation/compute.ts'
import { slots, type Slot, type Snapshot } from '../persistence/archive.ts'
import { portable, readPortable } from '../persistence/portable.ts'
import { download } from '../platform/download.ts'
import { Logo } from './Logo.tsx'

const phase = (g: Game) =>
  g.end
    ? '已结算'
    : g.event !== null
      ? '待决策'
      : g.labs[g.player]!.progress === 100
        ? '待发布'
        : '进行中'
function Preview({
  game,
  blocked,
  cancel,
  confirm,
}: {
  game: Game
  blocked: boolean
  cancel: () => void
  confirm: () => void
}) {
  const me = game.labs[game.player]!
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    ref.current?.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <div className="importPreview" tabIndex={-1} ref={ref}>
      <h3>
        <FileCheck2 />
        导入预览
      </h3>
      <div className="incoming">
        <b>
          <Logo id={game.player} />
          {labs[game.player]!.name}
        </b>
        <span>
          {stamp(game.month)} · {phase(game)}
        </span>
      </div>
      <dl>
        {[
          ['种子', game.seed],
          ['现金', money(me.cash)],
          ['模型能力', me.score],
          ['科技', me.known.length + ' 项'],
          ['团队', staff(me) + ' 人'],
          ['GPU', installed(me) + ' 张'],
        ].map(([label, n]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <p>
        确认后将替换当前战役{blocked ? '并尝试重新写入自动档' : '和自动档'}，保留三个手动档和设备设置。
      </p>
      <div className="transferButtons">
        <button onClick={cancel}>取消导入</button>
        <button className="acceptFile" onClick={confirm}>
          确认导入
        </button>
      </div>
    </div>
  )
}
export function SaveSlots({
  game,
  blocked,
  manual,
  save,
  load,
}: {
  game: Game
  blocked: boolean
  manual: Snapshot[]
  save: (slot: Slot) => Promise<void>
  load: (game: Game) => void
}) {
  const [confirm, ask] = useState<{ slot: Slot; read: boolean }>()
  const [status, notify] = useState('')
  const [busy, wait] = useState(false)
  const [preview, see] = useState<Game>()
  const input = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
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
  const backup = () => {
    ask(undefined)
    try {
      const { blob, filename } = portable(game)
      download(blob, filename)
      notify('已请求下载，请在下载目录确认文件。')
    } catch {
      notify('导出失败，请检查下载权限和可用空间。')
    }
  }
  async function inspect(file: File) {
    wait(true)
    notify('')
    try {
      see(await readPortable(file))
    } catch (error) {
      notify((error instanceof Error ? error.message : '无法读取文件') + '。当前战役已保留。')
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    if (!preview && returnFocus.current) {
      returnFocus.current = false
      trigger.current?.focus()
    }
  }, [preview])
  return (
    <section className="saveSlots">
      {preview ? (
        <Preview
          game={preview}
          blocked={blocked}
          cancel={() => {
            returnFocus.current = true
            see(undefined)
            notify('已取消导入，当前战役已保留。')
          }}
          confirm={() => load(preview)}
        />
      ) : (
        <>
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
                    {readable && <Logo id={readable.player} />}
                    <span>
                      {readable ? (
                        <>
                          {labs[readable.player]!.name}
                          <small>
                            {stamp(readable.month)} · {phase(readable)}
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
                      onClick={() => {
                        notify('')
                        if (saved) ask({ slot, read: false })
                        else void write(slot)
                      }}
                    >
                      <Save size={15} />
                      保存
                    </button>
                    <button
                      disabled={busy || !readable}
                      aria-label={'读取 ' + slot}
                      onClick={() => {
                        notify('')
                        ask({ slot, read: true })
                      }}
                    >
                      <FolderOpen size={15} />
                      读取
                    </button>
                  </>
                )}
              </div>
            )
          })}
          <div className="transferButtons">
            <button disabled={busy} onClick={backup}>
              <Download size={17} />
              导出当前战役
            </button>
            <button
              disabled={busy}
              ref={trigger}
              onClick={() => {
                ask(undefined)
                input.current?.click()
              }}
            >
              <Upload size={17} />
              导入存档
            </button>
          </div>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            hidden
            aria-label="选择存档文件"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              if (file) void inspect(file)
            }}
          />
          <p role="status">{status || '使用 JSON 文件在网页、单文件版和桌面版之间转移进度。'}</p>
        </>
      )}
    </section>
  )
}
