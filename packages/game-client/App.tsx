import { Chronicle } from '../ui/frontier/Chronicle.tsx'
import { Finale } from '../ui/frontier/FinalDesk.tsx'
import { paused } from '../simulation/frontier/finale.ts'
import { IndustryDesk } from '../ui/frontier/IndustryDesk.tsx'
import '../ui/frontier/industry.css'
import { markFocus } from '../ui/focus.ts'
import { focusDialog, navigation } from './navigation.ts'
import type { Region } from '../../content/regions.ts'
import { Calendar } from '../ui/Calendar.tsx'
import { horizon, type CalendarEntry } from '../simulation/calendar.ts'
import { MedalRoom } from '../ui/MedalRoom.tsx'
import { Tenders } from '../ui/Tenders.tsx'
import '../ui/tenders.css'
import { Recap } from '../ui/Recap.tsx'
import { Training } from '../ui/Training.tsx'
import { Product, Capital } from '../ui/Operations.tsx'
import { Playbook, NewGame } from '../ui/Start.tsx'
import { TurningPoint } from '../ui/TurningPoint.tsx'
import { Talent } from '../ui/Talent.tsx'
import { watchTriggered } from '../simulation/competition.ts'
import '../ui/talent.css'
import { Intelligence } from '../ui/Intelligence.tsx'
import { Compute } from '../ui/Compute.tsx'
import '../ui/compute.css'
import { Research } from '../ui/Research.tsx'
import { useState, useEffect, useLayoutEffect, useRef, useCallback, type ReactNode } from 'react'
import { useStore } from 'zustand'
import { practiceSession, type Session } from './session.ts'
import { challenges, type Challenge } from '../../content/challenges.ts'
import { challengeResult, scenario } from '../simulation/challenges.ts'
import { bests, record } from '../persistence/records.ts'
import { Challenges, ChallengeStatus } from '../ui/Challenges.tsx'
import { Settings } from './Settings.tsx'
import '../ui/settings.css'
import { X, CheckCircle2, ArrowLeft, Flag, Star } from 'lucide-react'
import { agenda } from '../simulation/outlook.ts'
import type { OpeningFocus, Exercise } from '../simulation/opening.ts'
import { Hud } from './Hud.tsx'
import { usePreferences } from './preferences.ts'
import { outcome } from './instruments.ts'
import { playCue, useScore } from './sound.ts'
import { market, type Action, type Game } from '../simulation/game.ts'
import '@fontsource/space-grotesk/latin-700.css'
import './style.css'
import './hud.css'
import './navigation.css'
import '../ui/research.css'
import '../ui/workbench.css'
import '../ui/decisions.css'
import '../ui/launch.css'
import '../ui/intelligence.css'
import '../ui/challenges.css'
import './palette.css'
import { live } from '../simulation/frontier/race.ts'
import { MarketDesk } from '../ui/frontier/MarketDesk.tsx'
import { CrewDesk } from '../ui/frontier/CrewDesk.tsx'
import { Studio, ReleaseDay } from '../ui/frontier/Studio.tsx'
import { SupplyDesk } from '../ui/frontier/SupplyDesk.tsx'
import { RaceDesk } from '../ui/frontier/RaceDesk.tsx'
import '../ui/frontier/front.css'
import '../ui/frontier/supply.css'
import '../ui/frontier/studio.css'
import '../ui/frontier/people.css'
import '../ui/frontier/markets.css'
import '../ui/frontier/finale.css'

const titles = [
  '模型研发',
  '算力中心',
  '人才招募',
  '产品运营',
  '资本融资',
  '竞赛情报',
  '竞赛情报',
  '竞赛指南',
  '游戏设置',
  '选择实验室',
  '发布模型',
  '战略决策',
  '竞赛结算',
  '竞赛情报',
  '科技树',
  '区域算力竞价',
  '战役里程碑',
  '经营日历',
  '实战挑战',
  '挑战目标',
  '挑战结算',
  '全球竞赛',
  '芯片竞价',
  '模型工坊',
  '发布日评测',
  '人才争夺',
  '全球客户',
  '技术革命',
  '决胜路线',
]
function Dialog({
  title,
  children,
  close,
  guide,
  branded,
}: {
  branded: boolean
  title: string
  children: ReactNode
  close?: () => void
  guide?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    focusDialog(dialog)
    return () => {
      dialog.close()
      markFocus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        const back = e.currentTarget.querySelector<HTMLButtonElement>('[data-back]')
        if (back) back.click()
        else close?.()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close?.()
      }}
    >
      <div className="box">
        <header>
          <h2>{title}</h2>
          {branded && (
            <span className="wordmark">
              <img
                alt=""
                width="30"
                height="30"
                src={document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.href}
              />
              SCALE WARS
            </span>
          )}
          {guide}
          {close && (
            <button aria-label="关闭" className="dismissPanel" onClick={close}>
              <X />
            </button>
          )}
        </header>
        <div className="body">{children}</div>
      </div>
    </dialog>
  )
}
type Attempt = {
  item: Challenge
  session: Session
  saved: { world: boolean; speed: number; until: number | null; hold: boolean }
}
export function App({ session: campaign, brief }: { session: Session; brief?: Challenge }) {
  const [choice, choose] = useState<Challenge>(brief ?? challenges[0])
  const [attempt, openAttempt] = useState<Attempt>()
  const [records, update] = useState(() => bests())
  const [volatile, localOnly] = useState(false)
  const session = attempt?.session ?? campaign
  const { game, blocked, manual, save, replace, notice, dismiss, dispatch } = useStore(session.store)
  const result = attempt ? challengeResult(attempt.item, game) : null
  const score = result?.stars
  useEffect(() => {
    if (!attempt || !score) return
    const { id } = attempt.item
    const best = record(id, score)
    if (best === null) localOnly(true)
    update((prior) => ({ ...prior, [id]: Math.max(best ?? score, prior[id] ?? 0) }))
  }, [attempt, score])
  const send = useCallback(
    (action: Action) => {
      const before = session.store.getState().game
      dispatch(action)
      const after = session.store.getState().game
      if (before === after) return
      const progress = attempt && challengeResult(attempt.item, after)
      const event = progress?.over ? (progress.won ? 'win' : 'finish') : outcome(before, after)
      if (event) playCue(event)
      else if (action.type !== 'tick' && action.type !== 'allocate') playCue('purchase')
    },
    [session, dispatch, attempt],
  )
  useEffect(navigation, [])
  const { prefs, change } = usePreferences()
  const [world, setWorld] = useState(false)
  const theme = world ? 'map' : prefs.night ? 'night' : 'day'
  const appearance = prefs.appearance === 'auto' ? (prefs.night ? 'night' : 'day') : prefs.appearance
  useLayoutEffect(() => {
    const main = document.querySelector('main')
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (main && meta) meta.content = getComputedStyle(main).getPropertyValue('--paper').trim()
  }, [appearance])
  useScore(prefs, theme)
  const [running, run] = useState(false)
  const [touring, tour] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [until, setUntil] = useState<number | null>(null)
  const [person, highlight] = useState<string>()
  const [panel, setPanel] = useState(brief ? 18 : -1)
  const [route, changeRoute] = useState<OpeningFocus>('science')
  const [exercise, teach] = useState<{ index: number; step: Exercise }>()
  const [hold, setHold] = useState(false)
  const show = useCallback(
    (page: number) => {
      teach(undefined)
      setPanel(attempt && [7, 9, 18].includes(page) ? 19 : page)
    },
    [attempt],
  )
  const practice = (index: number, step: Exercise) => {
    run(false)
    target(step.tech)
    highlight(step.person)
    recommend(step.allocation)
    teach({ index, step })
    setPanel(step.to)
  }
  const [area, setArea] = useState<number>()
  const sell = (i?: number) => {
    setArea(i)
    show(26)
  }
  const [region, setRegion] = useState<Region>()
  const trade = (selected?: Region) => {
    setRegion(selected)
    show(15)
  }
  const [targetTech, target] = useState<string>()
  const [other, focus] = useState(0)
  const [suggested, recommend] = useState<number>()
  const watch = prefs.watch === game.player ? null : prefs.watch
  const [pick, select] = useState(game.player)
  const me = game.labs[game.player]!
  const stats = market(game),
    finance = stats[me.id]!
  const ready = me.progress >= 100
  const special = game.front?.studio.receipt
    ? 24
    : game.end
      ? 12
      : game.event !== null
        ? 11
        : ready
          ? 10
          : -1
  const page = result?.over ? 20 : panel >= 0 ? panel : special
  const active = running && page < 0 && !touring
  const inspect = (id: number) => {
    focus(id)
    show(6)
  }
  const action = (a: Action) => {
    send(a)
    if (a.type === 'release' && hold) {
      run(false)
      setHold(false)
    }
    show(exercise ? 7 : -1)
    highlight(undefined)
    target(undefined)
    recommend(undefined)
  }
  const close = () => {
    show(-1)
    highlight(undefined)
    target(undefined)
    recommend(undefined)
  }
  const tick = useCallback(() => {
    const before = session.store.getState().game
    send({ type: 'tick' })
    const after = session.store.getState().game
    if (!after.end && after.front) {
      if (after.front.crew.incoming && !before.front?.crew.incoming) {
        run(false)
        if (after.event === null) show(25)
      } else if (
        live(after) &&
        live(before) &&
        ((after.front.finish.start && !before.front.finish.start) ||
          (paused(after, after.player) && !paused(before, before.player)))
      ) {
        run(false)
        if (after.event === null && after.labs[after.player]!.progress < 100) show(28)
      } else if (after.front.cycles.length !== before.front?.cycles.length) {
        run(false)
        if (after.event === null && after.labs[after.player]!.progress < 100) show(27)
      }
    }
    if (
      after.end ||
      (attempt && challengeResult(attempt.item, after).over) ||
      (until !== null && after.month >= until)
    ) {
      run(false)
      setUntil(null)
    } else if (prefs.halt && watchTriggered(before, after, watch)) run(false)
  }, [send, session, until, prefs.halt, watch, attempt, show])
  const oneMonth = useCallback(() => {
    if (page >= 0) return
    run(false)
    tick()
  }, [page, tick])
  const plan = (date: number | null) => {
    if (date !== null && (date <= game.month || date > horizon(game))) return
    setHold(false)
    setUntil(date)
    run(date !== null)
    if (date !== null) {
      close()
      playCue('start')
    }
  }
  const study = (id?: string) => {
    target(id)
    show(14)
  }
  const load = (g: Game) => {
    replace(g)
    setWorld(false)
    setArea(undefined)
    setHold(false)
    changeRoute('science')
    setUntil(null)
    run(false)
    setSpeed(1)
    close()
  }
  const begin = (item: Challenge) => {
    const saved = attempt?.saved ?? { world, speed, until, hold }
    openAttempt({ item, session: practiceSession(campaign.platform, scenario(item)), saved })
    run(false)
    setUntil(null)
    setHold(false)
    setWorld(false)
    setSpeed(1)
    close()
    setRegion(undefined)
    // The challenge can be played from any department. Start at the relevant one.
    if (item.id === 'offer') highlight('kai')
    if (item.id === 'moe') target('moe')
    if (item.id !== 'launch') setPanel(item.panel)
  }
  const leave = (list: boolean) => {
    if (!attempt) return
    run(false)
    const { world, speed, until, hold } = attempt.saved
    setWorld(world)
    setSpeed(speed)
    setUntil(until)
    setHold(hold)
    setRegion(undefined)
    close()
    openAttempt(undefined)
    if (list) setPanel(18)
  }
  const access = () => {
    if (special >= 0) return close()
    if (attempt?.item.id === 'offer') highlight('kai')
    if (attempt?.item.id === 'moe') target('moe')
    if (attempt) show(attempt.item.panel)
  }
  const newGame = () => {
    select(game.player)
    show(9)
  }
  useEffect(() => {
    if (!active) return
    const timer = setInterval(tick, 2600 / speed)
    return () => clearInterval(timer)
  }, [active, speed, tick])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        page >= 0 ||
        touring ||
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement
      )
        return
      if (e.code === 'KeyF' && game.front) show(21)
      if (e.code === 'KeyI' && game.front) show(27)
      if (e.code === 'KeyV' && game.front) show(28)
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
  }, [page, oneMonth, touring, game.front, show])
  useEffect(() => {
    if (!notice) return
    if (page === 16 || game.end) return dismiss()
    if (page >= 0 || touring) return
    const timer = window.setTimeout(dismiss, 5400)
    return () => window.clearTimeout(timer)
  }, [notice, page, game.end, touring, dismiss])
  const atRisk = me.cash + finance.net < 0
  useEffect(() => {
    // Pause once upon entering a month with no cash runway. The player can still advance manually.
    if (atRisk) run(false)
  }, [game.month, atRisk])
  function visit(entry: CalendarEntry) {
    switch (entry.kind) {
      case 'science':
        return study(entry.tech)
      case 'lease':
        return trade()
      case 'peer':
        return inspect(entry.lab)
      case 'industry':
        return show(27)
      case 'clients':
        return sell()
      case 'crew':
        return show(25)
      case 'team':
        highlight(entry.person ?? 'market')
        return show(2)
      case 'supply':
        return show(22)
      case 'plant':
        return show(1)
      case 'model':
        return show(0)
      case 'capital':
        return show(4)
      case 'finish':
        return show(game.front ? 28 : 13)
    }
  }
  function dialogContent() {
    switch (page) {
      case 28:
        return live(game) && <Finale game={game} go={show} inspect={inspect} send={send} study={study} />
      case 27:
        return (
          live(game) && (
            <IndustryDesk game={game} go={show} send={send} inspect={inspect} study={study} />
          )
        )
      case 26:
        return (
          live(game) && (
            <MarketDesk
              game={game}
              initial={area}
              go={show}
              send={send}
              inspect={inspect}
              study={study}
            />
          )
        )
      case 25:
        return (
          live(game) && <CrewDesk game={game} go={show} send={send} inspect={inspect} study={study} />
        )
      case 23:
        return live(game) && <Studio game={game} act={action} send={send} go={show} />
      case 24:
      case 10:
        if (live(game))
          return (
            <ReleaseDay
              receipt={page === 24}
              game={game}
              prefs={prefs}
              send={send}
              act={action}
              go={show}
            />
          )
        return <TurningPoint game={game} act={action} prefs={prefs} />
      case 22:
        return (
          live(game) && <SupplyDesk game={game} go={show} inspect={inspect} study={study} send={send} />
        )
      case 21:
        return (
          live(game) && <RaceDesk game={game} go={show} inspect={inspect} study={study} send={send} />
        )
      case 18:
        return (
          <Challenges
            initial={choice}
            choose={choose}
            records={records}
            volatile={volatile}
            begin={begin}
          />
        )
      case 19:
      case 20:
        return (
          attempt &&
          result && (
            <ChallengeStatus
              item={attempt.item}
              game={game}
              result={result}
              best={Math.max(records[attempt.item.id] ?? 0, result.stars)}
              volatile={volatile}
              access={access}
              restart={() => begin(attempt.item)}
              exit={() => leave(false)}
              select={() => leave(true)}
            />
          )
        )
      case 17:
        return (
          <Calendar game={game} speed={speed} watch={watch} until={until} plan={plan} visit={visit} />
        )
      case 16:
        return <MedalRoom game={game} go={show} study={study} exit={close} trade={trade} />
      case 15:
        return (
          <Tenders game={game} initial={region} go={show} inspect={inspect} study={study} send={send} />
        )
      case 14:
        return <Research game={game} act={action} send={send} prefs={prefs} initial={targetTech} />
      case 0:
        return (
          <Training
            studio={() => show(23)}
            suggested={suggested}
            game={game}
            act={action}
            study={study}
          />
        )
      case 1:
        return (
          <Compute
            supply={() => show(22)}
            prefs={prefs}
            game={game}
            trade={() => trade()}
            send={send}
            study={study}
          />
        )
      case 2:
        return (
          <Talent
            people={() => show(25)}
            game={game}
            send={send}
            initial={person}
            initialPremium={exercise?.step.premium}
            prefs={prefs}
          />
        )
      case 3:
        return <Product game={game} sell={() => sell()} act={action} go={show} />
      case 4:
        return <Capital game={game} act={action} go={show} />
      case 5:
      case 6:
      case 13:
        return (
          <Intelligence
            game={game}
            stats={stats}
            initial={other}
            source={page === 5 ? 'news' : page === 6 ? 'profile' : 'board'}
            watch={watch}
            pause={prefs.halt}
            setWatch={(watch) => change({ watch })}
            setPause={(halt) => change({ halt })}
            recruit={(id) => {
              select(id)
              show(9)
            }}
            train={(v) => {
              recommend(v)
              show(0)
            }}
            study={study}
            go={show}
          />
        )
      case 7:
        return (
          <Playbook
            game={game}
            enabled={prefs.tips}
            toggle={() => change({ tips: !prefs.tips })}
            go={show}
            route={route}
            changeRoute={changeRoute}
            practice={practice}
            scheduled={until !== null}
            resume={(pauseOnRelease) => {
              setHold(pauseOnRelease)
              close()
              run(true)
            }}
          />
        )
      case 8:
        return (
          <Settings
            challenge={attempt?.item}
            theme={theme}
            game={game}
            manual={manual}
            save={save}
            load={load}
            blocked={blocked}
            prefs={prefs}
            change={change}
            platform={session.platform.name}
            guide={() => show(7)}
            newGame={newGame}
          />
        )
      case 9:
        return <NewGame previous={game} initial={pick} play={load} />
      case 11:
        return <TurningPoint game={game} act={action} prefs={prefs} />
      case 12:
        if (live(game) && (game.front.finish.result !== null || game.end!.winner < 0))
          return (
            <Chronicle
              game={game}
              restart={load}
              newGame={newGame}
              slots={() => show(8)}
              medals={() => show(16)}
            />
          )
        return <Recap game={game} newGame={newGame} slots={() => show(8)} medals={() => show(16)} />
    }
  }
  const practiced = exercise && agenda(game)[exercise.index]!.done
  const backToGuide = () => {
    target(undefined)
    highlight(undefined)
    recommend(undefined)
    show(7)
  }
  const guide =
    attempt && page !== 19 && page !== 20 ? (
      <button className="briefLink" aria-label="挑战目标" onClick={() => show(19)}>
        <Flag size={15} />
        挑战 · 剩 {result!.left} 月
      </button>
    ) : !attempt && [7, 8, 9].includes(page) ? (
      <button className="briefLink" aria-label="实战挑战" onClick={() => show(18)}>
        <Star size={15} />
        实战挑战
      </button>
    ) : (
      exercise && (
        <button
          className="lesson"
          aria-label="返回开局指南"
          title="返回开局指南"
          onClick={backToGuide}
          data-complete={practiced}
        >
          {practiced ? <CheckCircle2 size={16} /> : <ArrowLeft size={16} />}
          {practiced ? '已完成 · 返回指南' : '开局指南 ' + (exercise.index + 1) + '/4'}
          {!practiced && <small>{exercise.step.hint}</small>}
        </button>
      )
    )
  return (
    <main
      data-night={prefs.night}
      data-appearance={appearance}
      data-motion={prefs.motion}
      onClickCapture={(e) => {
        if (!prefs.sound) return
        const target = (e.target as Element).closest('button')
        if (target && !target.disabled && !target.classList.contains('main'))
          playCue(target.classList.contains('play') ? (running ? 'pause' : 'start') : 'tap')
      }}
    >
      <Hud
        sell={sell}
        appearance={appearance}
        challenge={attempt?.item}
        result={result}
        theme={theme}
        setWorld={setWorld}
        award={notice?.id}
        trade={trade}
        touring={touring}
        tour={tour}
        game={game}
        oneMonth={oneMonth}
        stats={stats}
        newGame={newGame}
        inspect={inspect}
        show={show}
        running={running}
        run={run}
        speed={speed}
        until={until}
        hold={hold}
        setSpeed={setSpeed}
        prefs={prefs}
        change={change}
        modal={page >= 0}
      />
      {blocked && <div className="warn">本机存档不可用，当前仅在内存运行</div>}
      {page >= 0 && (
        <Dialog
          key={page}
          title={titles[page]!}
          branded={page === 8 || page === 9}
          close={panel >= 0 && page !== 20 ? close : undefined}
          guide={guide}
        >
          {dialogContent()}
        </Dialog>
      )}
    </main>
  )
}
