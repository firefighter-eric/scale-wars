import { Recap } from '../ui/Recap.tsx'
import { Training } from '../ui/Training.tsx'
import { Product, Capital } from '../ui/Operations.tsx'
import { Playbook, NewGame } from '../ui/Start.tsx'
import { TurningPoint } from '../ui/TurningPoint.tsx'
import { Talent } from '../ui/Talent.tsx'
import { expert, staff } from '../simulation/talent.ts'
import '../ui/talent.css'
import { installed, cluster } from '../simulation/compute.ts'
import { Compute } from '../ui/Compute.tsx'
import '../ui/compute.css'
import { Research } from '../ui/Research.tsx'
import { techs } from '../../content/tech.ts'
import { useState, useEffect, useRef, type ReactNode } from 'react'
import { useStore } from 'zustand'
import type { Session } from './session.ts'
import { SaveSlots } from '../ui/SaveSlots.tsx'
import { BookOpen, RotateCcw, SlidersHorizontal, Trophy, X } from 'lucide-react'
import { Hud } from './Hud.tsx'
import { usePreferences } from './preferences.ts'
import { playCue } from './sound.ts'
import { labs } from '../../content/labs.ts'
import { market, model, money, stamp, type Action } from '../simulation/game.ts'
import { Logo } from '../ui/Logo.tsx'
import '@fontsource/space-grotesk/latin-700.css'
import './style.css'
import './hud.css'
import '../ui/research.css'
import '../ui/decisions.css'

const metrics = ['模型能力', '市场份额'] as const
const titles = [
  '研发中心',
  '算力中心',
  '人才招募',
  '产品运营',
  '资本融资',
  '全球动态',
  '实验室情报',
  '竞赛指南',
  '游戏设置',
  '选择实验室',
  '发布模型',
  '战略决策',
  '竞赛结算',
  '实验室排名',
  '科技树',
]
function Dialog({ title, children, close }: { title: string; children: ReactNode; close?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close?.()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close?.()
      }}
    >
      <div className="box">
        <header>
          <h2>{title}</h2>
          {close && (
            <button aria-label="关闭" onClick={close}>
              <X />
            </button>
          )}
        </header>
        <div className="body">{children}</div>
      </div>
    </dialog>
  )
}
function Rows({ data }: { data: (string | number)[][] }) {
  return (
    <div className="rows">
      {data.map(([k, v]) => (
        <div key={k}>
          <span>{k}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  )
}
export function App({ session }: { session: Session }) {
  const { game, blocked, manual, save, replace, dispatch: send } = useStore(session.store)
  const { prefs, change } = usePreferences()
  const [running, run] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [panel, show] = useState(-1)
  const [targetTech, target] = useState<string>()
  const [other, focus] = useState(0)
  const [metric, rank] = useState(0)
  const [pick, select] = useState(game.player)
  const me = game.labs[game.player]!,
    lab = labs[game.player]!
  const stats = market(game),
    finance = stats[me.id]!
  const ready = me.progress >= 100
  const special = game.end ? 12 : game.event !== null ? 11 : ready ? 10 : -1
  const page = panel >= 0 ? panel : special
  const active = running && page < 0
  const inspect = (id: number) => {
    focus(id)
    show(6)
  }
  const action = (a: Action) => {
    if (prefs.sound) playCue(a.type === 'release' ? 'milestone' : 'purchase')
    send(a)
    show(-1)
    target(undefined)
  }
  const close = () => {
    show(-1)
    target(undefined)
  }
  const oneMonth = () => {
    if (page >= 0) return
    run(false)
    send({ type: 'tick' })
  }
  const study = (id?: string) => {
    target(id)
    show(14)
  }
  const rows = [...game.labs].sort(
    (a, b) =>
      Number(b.cash >= 0) - Number(a.cash >= 0) ||
      (metric ? stats[b.id]!.share - stats[a.id]!.share : b.score - a.score),
  )
  const opponent = game.labs[other]!
  const newGame = () => {
    select(game.player)
    show(9)
  }
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => send({ type: 'tick' }), 2600 / speed)
    return () => clearInterval(timer)
  }, [active, speed, send])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        page >= 0 ||
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement
      )
        return
      if (e.code === 'Period') {
        e.preventDefault()
        oneMonth()
      }
      if (e.code === 'Space') {
        e.preventDefault()
        run((r) => !r)
      }
    }
    const pause = () => {
      if (document.hidden) run(false)
    }
    document.addEventListener('visibilitychange', pause)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [page, send])
  const atRisk = me.cash + finance.net < 0
  useEffect(() => {
    // Pause once upon entering a month with no cash runway. The player can still advance manually.
    if (atRisk) run(false)
  }, [game.month, atRisk])
  const news = (all = false) =>
    game.news.slice(0, all ? 100 : 3).map((n, i) => (
      <div key={i} className="headline">
        <time>{stamp(n.month)}</time>
        <i style={{ background: labs[n.id]?.color ?? '#ffd676' }} />
        {n.text}
      </div>
    ))
  const ranking = (
    <>
      <div className="rankTitle">
        <h3>
          <Trophy />
          全球排名
        </h3>
        <button onClick={() => rank(1 - metric)}>
          {metrics[metric]}
          <SlidersHorizontal size={14} />
        </button>
      </div>
      <div className="ranks">
        {rows.map(({ id, cash, score }, i) => {
          const value = metric ? stats[id]!.share : score
          return (
            <button className={id === game.player ? 'self' : ''} key={id} onClick={() => inspect(id)}>
              <small>{i + 1}</small>
              <Logo id={id} />
              <b>{labs[id]!.name}</b>
              <span>
                <i
                  style={{
                    width:
                      Math.min(
                        100,
                        (value / Math.max(1, metric ? stats[rows[0]!.id]!.share : rows[0]!.score)) * 100,
                      ) + '%',
                    background: labs[id]!.color,
                  }}
                />
              </span>
              <strong>{cash < 0 ? '退出' : metric ? value.toFixed(1) + '%' : score}</strong>
            </button>
          )
        })}
      </div>
    </>
  )
  function dialogContent() {
    switch (page) {
      case 14:
        return <Research game={game} act={action} initial={targetTech} />
      case 0:
        return <Training game={game} act={action} study={study} />
      case 1:
        return (
          <Compute
            game={game}
            send={send}
            study={study}
            onPurchase={() => {
              if (prefs.sound) playCue('purchase')
            }}
          />
        )
      case 2:
        return (
          <Talent
            game={game}
            send={send}
            onPurchase={() => {
              if (prefs.sound) playCue('purchase')
            }}
          />
        )
      case 3:
        return <Product game={game} act={action} go={show} />
      case 4:
        return <Capital game={game} act={action} go={show} />
      case 5:
        return <div className="archive">{news(true)}</div>
      case 6:
        return (
          <>
            <h2>
              <Logo id={other} />
              {labs[other]!.name}
            </h2>
            <p>
              {labs[other]!.style} · {labs[other]!.bonus}
            </p>
            <Rows
              data={[
                ['掌握科技', opponent.known.length + ' / ' + techs.length],
                ['已发布模型', opponent.tier ? model(opponent) : '初代 API'],
                ['模型能力', opponent.score + ' / 100'],
                ['市场份额', stats[other]!.share.toFixed(1) + '%'],
                ['训练进度', opponent.cash < 0 ? '已退出' : Math.floor(opponent.progress) + '%'],
                ['团队规模', staff(opponent) + ' 人'],
                ['签约专家', opponent.leads.map((c) => expert(c.id).name).join(' · ') || '无'],
                ['集群规模', installed(opponent) + ' GPU'],
                ['有效训练算力', Math.round(cluster(opponent).training) + ' 等效卡'],
                ['现金', money(opponent.cash)],
              ]}
            />
            <p>以上均为游戏模拟数据。可在新游戏中执掌任一实验室。</p>
            <button
              className="main"
              onClick={() => {
                if (me.id === other) show(0)
                else {
                  select(other)
                  show(9)
                }
              }}
            >
              {me.id === other ? '管理研发' : '以该阵营新开一局'}
            </button>
          </>
        )
      case 7:
        return (
          <Playbook
            game={game}
            enabled={prefs.tips}
            toggle={() => change({ tips: !prefs.tips })}
            go={show}
            resume={() => {
              close()
              run(true)
            }}
          />
        )
      case 8:
        return (
          <>
            <h3>
              <Logo id={me.id} />
              {lab.name} · {stamp(game.month)}
            </h3>
            <p>{blocked ? '自动存档不可用，当前仅在内存运行。' : '本机已开启自动存档，恢复时暂停。'}</p>
            <section className="preferences">
              <h3>园区画质</h3>
              <div>
                {(
                  [
                    ['high', '精细'],
                    ['low', '流畅'],
                    ['static', '静态'],
                  ] as const
                ).map(([id, name]) => (
                  <button
                    key={id}
                    aria-pressed={id === prefs.quality}
                    onClick={() => change({ quality: id })}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div>
                <button aria-pressed={prefs.motion} onClick={() => change({ motion: !prefs.motion })}>
                  场景动画 · {prefs.motion ? '开' : '关'}
                </button>
                <button aria-pressed={prefs.sound} onClick={() => change({ sound: !prefs.sound })}>
                  音效 · {prefs.sound ? '开' : '关'}
                </button>
              </div>
            </section>
            <SaveSlots
              manual={manual}
              save={save}
              load={(g) => {
                replace(g)
                run(false)
                setSpeed(1)
                close()
              }}
            />
            <button className="choice" onClick={() => show(7)}>
              <b>
                <BookOpen />
                竞赛指南
              </b>
            </button>
            <button className="choice" onClick={newGame}>
              <b>
                <RotateCcw />
                新游戏 · 更换实验室
              </b>
            </button>
            <p>
              Scale Wars v{__VERSION__} · {session.platform.name} · 平行时间线 · 种子 {game.seed}
              。所有能力、事件及经营数据均为虚构模拟，与现实机构无关。
            </p>
          </>
        )
      case 9:
        return (
          <NewGame
            previous={game}
            initial={pick}
            play={(g) => {
              replace(g)
              run(false)
              setSpeed(1)
              rank(0)
              close()
            }}
          />
        )
      case 10:
      case 11:
        return <TurningPoint game={game} act={action} />
      case 12:
        return <Recap game={game} newGame={newGame} slots={() => show(8)} />
      case 13:
        return ranking
    }
  }
  return (
    <main
      data-night={prefs.night}
      data-motion={prefs.motion}
      onClickCapture={(e) => {
        if (!prefs.sound) return
        const target = (e.target as Element).closest('button')
        if (target && !target.disabled && !target.classList.contains('main'))
          playCue(target.classList.contains('play') ? (running ? 'pause' : 'start') : 'tap')
      }}
    >
      <Hud
        game={game}
        oneMonth={oneMonth}
        stats={stats}
        newGame={newGame}
        inspect={inspect}
        show={show}
        running={running}
        run={run}
        speed={speed}
        setSpeed={setSpeed}
        prefs={prefs}
        change={change}
        modal={page >= 0}
      />
      {blocked && <div className="warn">本机存档不可用，当前仅在内存运行</div>}
      {page >= 0 && (
        <Dialog key={page} title={titles[page]!} close={panel >= 0 ? close : undefined}>
          {dialogContent()}
        </Dialog>
      )}
    </main>
  )
}
