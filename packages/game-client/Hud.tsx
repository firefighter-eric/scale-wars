import type { Challenge } from '../../content/challenges.ts'
import type { ChallengeResult } from '../simulation/challenges.ts'
import type { MedalId } from '../../content/medals.ts'
import type { Theme } from '../../content/score.ts'
import { Earned } from '../ui/MedalRoom.tsx'
import type { Region } from '../../content/regions.ts'
import { hasReleased, releaseProjection } from '../simulation/competition.ts'
import { advice, agenda, monthsToRelease } from '../simulation/outlook.ts'
import { myBid, staff, contenders, deadline } from '../simulation/talent.ts'
import { recruitment } from '../../content/talent.ts'
import { installed, cluster } from '../simulation/compute.ts'
import { useEffect } from 'react'
import {
  CalendarDays,
  CalendarClock,
  ArrowUpRight,
  StepForward,
  Lightbulb,
  TriangleAlert,
  Atom,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Cpu,
  Globe2,
  Landmark,
  LineChart,
  Moon,
  Newspaper,
  Pause,
  Play,
  Settings2,
  Sun,
  Target,
  Star,
  Flag,
  Trophy,
  UsersRound,
  MapPin,
  MapPinOff,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { labs, tracks } from '../../content/labs.ts'
import { model, money, rate, stamp, type Game, type market } from '../simulation/game.ts'
import { CampusStage } from '../renderer/CampusStage.tsx'
import { World } from '../ui/Map.tsx'
import { DockArt } from '../ui/DockArt.tsx'
import { Logo } from '../ui/Logo.tsx'
import type { PreferencesControl } from './preferences.ts'

const dock = [
  [14, '科技树'],
  [0, '研发中心'],
  [1, '算力中心'],
  [2, '人才招募'],
  [3, '产品运营'],
  [4, '资本融资'],
] as const

type Props = PreferencesControl & {
  challenge?: Challenge
  result: ChallengeResult | null
  theme: Theme
  setWorld: (value: boolean) => void
  game: Game
  award?: MedalId
  stats: ReturnType<typeof market>
  show: (page: number) => void
  inspect: (id: number) => void
  newGame: () => void
  until: number | null
  hold: boolean
  speed: number
  setSpeed: (n: number) => void
  oneMonth: () => void
  running: boolean
  run: (v: boolean) => void
  trade: (region?: Region) => void
  modal: boolean
  touring: boolean
  tour: (on: boolean) => void
}
export function Hud({
  challenge,
  result,
  theme,
  setWorld,
  game,
  award,
  stats,
  show,
  inspect,
  newGame,
  speed,
  until,
  hold,
  setSpeed,
  oneMonth,
  running,
  run,
  prefs,
  change,
  modal,
  trade,
  touring,
  tour,
}: Props) {
  const world = theme === 'map'
  const audible = !prefs.muted && (prefs.sound || (prefs.music && prefs.volume > 0))
  const me = game.labs[game.player]!
  const lab = labs[game.player]!
  const finance = stats[game.player]!
  const rank = 1 + game.labs.filter((l) => l.cash >= 0 && l.score > me.score).length
  const left = rate(me) > 0 ? monthsToRelease(me) : null
  const resources = [
    { label: '现金储备', value: money(me.cash), Icon: CircleDollarSign, p: 4 },
    {
      label: cluster(me).bottleneck ? '集群降频' : me.facility.order ? '集群建设中' : '集群算力',
      value: installed(me) + ' GPU',
      Icon: Cpu,
      p: 1,
    },
    { label: '研究团队', value: staff(me) + ' 人', Icon: UsersRound, p: 2 },
    { label: '市场份额', value: finance.share.toFixed(1) + '%', Icon: LineChart, p: 3 },
  ]
  const offer = myBid(game)
  const teamNote = offer
    ? contenders(game, offer.id)[0]?.lab === me.id
      ? deadline(game.month) + '月'
      : '落后'
    : me.leads.some((c) => c.months === 0)
      ? '入职'
      : me.leads.some((c) => c.left <= recruitment.renewWindow)
        ? '续约'
        : ''
  const tip = advice(game, stats)
  const lessons = tip?.kind === 'start' ? agenda(game) : null
  const nextSpeed = speed === 4 ? 1 : speed * 2
  const watch = prefs.watch === null || prefs.watch === game.player ? null : game.labs[prefs.watch]
  const release = watch ? releaseProjection(game, watch) : null
  const published = watch && hasReleased(game, watch.id)
  const last = game.news[0]
  const toggle = () => setWorld(!world)
  useEffect(() => {
    if (modal || touring) return
    function shortcut(event: KeyboardEvent) {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.repeat ||
        event.target instanceof HTMLInputElement
      )
        return
      if (event.code === 'KeyG') toggle()
      if (event.code === 'KeyM') show(16)
      if (event.key === '?') show(7)
      if (event.code === 'KeyC') show(17)
      if (event.code === 'KeyJ') show(18)
      if (event.code === 'Escape') setWorld(false)
      const choice = dock[Number(event.key) - 1]
      if (choice) show(choice[0])
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [modal, show, touring, world, setWorld])
  return (
    <>
      <section className="arena" data-theme={theme} aria-label={world ? '全球竞争地图' : '实验室园区'}>
        <div aria-hidden={world} inert={world}>
          <CampusStage
            key={prefs.quality}
            lab={me}
            month={game.month}
            touring={touring}
            tour={(on) => {
              if (on) run(false)
              tour(on)
            }}
            toggleNight={() => change({ night: !prefs.night })}
            active={!world && !modal}
            show={show}
            quality={prefs.quality}
            motion={prefs.motion}
            night={prefs.night}
            labels={prefs.labels}
          />
        </div>
        {world && (
          <World
            trade={trade}
            watch={watch?.id ?? null}
            key={game.seed}
            game={game}
            inspect={inspect}
            shares={stats.map((s) => s.share)}
          />
        )}
      </section>
      <div hidden={touring}>
        <header className="commandBar">
          <div className="identity glass">
            <div className="brand" aria-label="Scale Wars">
              <svg width="32" height="28" viewBox="0 0 40 34" fill="currentColor">
                <path d="M0 31 17 2h8L8 31zm12 0L27 6l4 7-11 18zm12 0 9-15 5 8-4 7z" />
              </svg>
              <b>
                SCALE <em>WARS</em>
              </b>
            </div>
            <button
              className="currentLab"
              onClick={newGame}
              aria-label={'当前实验室 ' + lab.name + (challenge ? '，挑战目标' : '，选择其他实验室')}
              title={challenge ? '挑战目标' : '选择其他实验室'}
            >
              <Logo id={me.id} />
              <strong>{lab.name}</strong>
              <ChevronDown size={14} />
            </button>
          </div>
          <div className="resources glass">
            {resources.map(({ label, value, Icon, p }) => (
              <button key={p} onClick={() => show(p)} title={label}>
                <Icon />
                <span>
                  {label}
                  <b>{value}</b>
                </span>
              </button>
            ))}
          </div>
          <div className="clockBar glass">
            <button
              className="stepMonth"
              title="向前推进一个月并暂停（句号键）"
              aria-label="推进一个月"
              onClick={oneMonth}
            >
              <time>
                {stamp(game.month)}
                {until !== null && running && !modal ? (
                  <small className="scheduled">至 {stamp(until)}</small>
                ) : (
                  <small>{running && !modal ? (hold ? '至首发' : '模拟中') : '已暂停'}</small>
                )}
              </time>
              <StepForward size={15} />
            </button>
            <button
              className="play"
              title={running ? '暂停 (空格)' : '开始模拟 (空格)'}
              aria-label={running ? '暂停' : '开始模拟'}
              onClick={() => run(!running)}
            >
              {running ? <Pause /> : <Play />}
            </button>
            {[1, 2, 4].map((s) => (
              <button
                key={s}
                className={speed === s ? 'speed current' : 'speed'}
                aria-pressed={speed === s}
                onClick={() => {
                  setSpeed(s)
                  run(true)
                }}
              >
                {s}×
              </button>
            ))}
            <button
              className="cycleSpeed"
              title={'切换至 ' + nextSpeed + ' 倍速并播放'}
              aria-label={'当前 ' + speed + ' 倍速，切换至 ' + nextSpeed + ' 倍速并播放'}
              onClick={() => {
                setSpeed(nextSpeed)
                run(true)
              }}
            >
              {speed}×
            </button>
            <button
              className="openCalendar"
              aria-label="经营日历"
              data-scheduled={until ?? undefined}
              title={until !== null ? '计划在 ' + stamp(until) + ' 暂停（C）' : '经营日历（C）'}
              onClick={() => show(17)}
            >
              {until === null ? <CalendarDays /> : <CalendarClock />}
            </button>
            <button className="setting" aria-label="游戏设置" title="游戏设置" onClick={() => show(8)}>
              <Settings2 />
            </button>
          </div>
        </header>
        <div className="mission glass">
          <button
            onClick={() => show(7)}
            aria-label={challenge ? '挑战进度' : '竞赛目标'}
            title={challenge ? '查看挑战目标和进度' : '竞赛目标'}
          >
            {challenge ? <Flag size={16} /> : <Target size={17} />}
            <span>{challenge?.name ?? 'AGI 竞赛'}</span>
            <b>{result ? '剩 ' + result.left + ' 月' : me.score + '/100'}</b>
          </button>
          <button onClick={() => show(13)} aria-label="实验室排名">
            <Trophy size={16} />
            <b>#{rank}</b>
          </button>
          {!challenge && !world && !watch && (
            <button
              className="challengeNav"
              aria-label="打开实战挑战"
              title="实战挑战 (J)"
              onClick={() => show(18)}
            >
              <Star size={15} />
              挑战
            </button>
          )}
          {watch && (
            <button
              className={'rivalWatch' + (published ? ' recent' : '')}
              onClick={() => inspect(watch.id)}
              aria-label={'追踪 ' + labs[watch.id]!.name}
              title={
                labs[watch.id]!.name +
                ' · ' +
                (published
                  ? '已发布 ' + model(watch)
                  : release
                    ? '预计 ' + stamp(release.due) + ' 发布'
                    : watch.cash < 0
                      ? '已退出'
                      : '暂无预估')
              }
            >
              <Logo id={watch.id} />
              <span>
                {published
                  ? '已发布'
                  : release
                    ? release.months + ' 个月'
                    : watch.cash < 0
                      ? '退出'
                      : '–'}
              </span>
            </button>
          )}
        </div>
        {result && !world && !modal && tip?.kind !== 'urgent' ? (
          <button
            className="headsUp glass challengeNote"
            onClick={() => show(19)}
            aria-label="查看本关目标"
          >
            <Flag size={15} />
            <span>{result.detail}</span>
            <ChevronRight size={14} />
          </button>
        ) : award && prefs.tips && tip?.kind !== 'urgent' && !world && !modal ? (
          <Earned key={award} id={award} open={() => show(16)} />
        ) : (
          tip &&
          !world &&
          !modal &&
          (prefs.tips || tip.kind === 'urgent') && (
            <button
              key={tip.title}
              title={tip.detail}
              className={'headsUp glass ' + tip.kind}
              onClick={() => show(lessons ? 7 : tip.to)}
            >
              {tip.kind === 'urgent' ? <TriangleAlert size={16} /> : <Lightbulb size={16} />}
              <span>{lessons ? '开局指南' : tip.title}</span>
              {lessons && (
                <b>
                  {lessons.filter((t) => t.done).length}/{lessons.length}
                </b>
              )}
              <ChevronRight size={14} />
            </button>
          )
        )}
        <div className="toolRail glass">
          {!world && (
            <>
              <button
                onClick={() => change({ night: !prefs.night })}
                title={prefs.night ? '切换日景' : '切换夜景'}
                aria-label={prefs.night ? '切换日景' : '切换夜景'}
              >
                {prefs.night ? <Sun /> : <Moon />}
              </button>
              <button
                onClick={() => change({ labels: !prefs.labels })}
                title="建筑标签"
                aria-label="建筑标签"
                aria-pressed={prefs.labels}
              >
                {prefs.labels ? <MapPin /> : <MapPinOff />}
              </button>
            </>
          )}
          <button
            onClick={() =>
              change(
                audible
                  ? { muted: true }
                  : { muted: false, sound: prefs.sound || !prefs.music || !prefs.volume },
              )
            }
            title={audible ? '全部静音' : '恢复声音'}
            aria-label="全部静音"
            aria-pressed={!audible}
          >
            {audible ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
        <div className="manage">
          <div className="brief glass">
            <button className="bulletin" onClick={() => show(5)} aria-label="全球动态">
              <Newspaper size={15} />
              <span>{last?.text ?? '全球动态'}</span>
              <ChevronRight size={14} />
            </button>
            <button className="report" onClick={() => show(0)} title="调整训练路线">
              <strong>
                <Atom size={18} />
                {model(me, true)}
                <small>{left === null ? '训练暂停' : tracks[me.track]!.title}</small>
              </strong>
              <span className="progress">
                <i style={{ width: me.progress + '%' }} />
              </span>
              <span>
                <small>{left === null ? '请分配训练算力' : '预计 ' + left + ' 个月完成'}</small>
                <b>{Math.floor(me.progress)}%</b>
              </span>
            </button>
            <button className="cashFlow" onClick={() => show(4)}>
              月净收入
              <b className={finance.net < 0 ? 'loss' : ''}>
                {finance.net >= 0 ? '+' : ''}
                {money(finance.net)}
              </b>
              <ArrowUpRight size={13} />
            </button>
          </div>
          <nav className="gameDock glass" aria-label="经营管理">
            {dock.map(([id, label], i) => (
              <button
                key={id}
                title={label + ' (' + (i + 1) + ')'}
                aria-label={label}
                onClick={() => show(id)}
              >
                <DockArt id={id} />
                <span>{label}</span>
                {id === 2 && teamNote && <small>{teamNote}</small>}
                {id === 1 && me.facility.order && <small>{me.facility.order.left}月</small>}
                {id === 14 && !me.project && me.agenda && <small>待款</small>}
                {id === 14 && me.project && <small>{me.project.left}月</small>}
              </button>
            ))}
          </nav>
          <button
            className="switchView glass"
            aria-label={world ? '返回总部' : '全球地图'}
            title={world ? '返回实验室总部' : '查看全球地图'}
            onClick={toggle}
          >
            <div className={'minimap ' + (world ? 'local' : '')}>
              {!world && (
                <svg viewBox="0 0 160 62" fill="none">
                  <path
                    fill="#4481aa"
                    d="M4 8l14-3 16 2 15-3 17 7-10 3-4 9-12 4-9 8-6-7-6-11-11-3ZM36 31l12 2 10 6-4 9-6 3-2 9-5-8-1-9-6-4ZM70 19l10-9 12 1 9-6 26 4 20-1 7 4-15 6-6 12-10 5-5-7-10 9-4-9-10-5-6 2 6 10-10 19-6-8-3-8-9-3 3-9 11-2-6-4ZM125 47l9-7 9 3 2 9-10 3-9-2Z"
                  />
                  <path
                    stroke="#70f7de"
                    d="M25 20Q62-12 82 17T125 23M25 20Q82 54 125 23M82 17Q111 3 125 23"
                    strokeDasharray="2 2"
                  />
                  {[
                    [25, 20],
                    [82, 17],
                    [125, 23],
                    [47, 41],
                    [112, 29],
                    [136, 48],
                    [96, 14],
                  ].map(([cx, cy], i) => (
                    <circle key={i} cx={cx} cy={cy} r="2.4" fill={i <= 2 ? '#69ffd6' : '#c9edff'} />
                  ))}
                </svg>
              )}
            </div>
            <span>
              {world ? <Landmark /> : <Globe2 />}
              {world ? '返回总部' : '全球地图'}
              <ChevronRight size={15} />
            </span>
          </button>
        </div>
      </div>
    </>
  )
}
