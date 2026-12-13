import { Research, ModelPlans } from './ui/Research.tsx'
import { byId } from '../content/tech.ts'
import { useState, useEffect, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity,
  Atom,
  Banknote,
  BookOpen,
  CalendarDays,
  ChevronRight,
  CircleDollarSign,
  CircleHelp,
  Cpu,
  FlaskConical,
  Globe2,
  Landmark,
  LineChart,
  Network,
  Newspaper,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Target,
  Trophy,
  UsersRound,
  X,
} from 'lucide-react'
import { labs, tracks, prices, events } from '../content/labs.ts'
import {
  market,
  model,
  gain,
  rate,
  money,
  start,
  stamp,
  step,
  burn,
  talentCost,
  capacityCost,
  operatingGPU,
  type Action,
} from './simulation/game.ts'
import { restore, saveKey } from './simulation/save.ts'
import { World } from './ui/Map.tsx'
import { Logo } from './ui/Logo.tsx'
import '@fontsource/space-grotesk/latin-700.css'
import './style.css'
import './ui/research.css'

const dock = [
  ['研发中心', FlaskConical],
  ['算力中心', Cpu],
  ['人才招募', UsersRound],
  ['产品运营', Globe2],
  ['资本融资', Landmark],
] as const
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
function initial() {
  try {
    return { game: restore(localStorage.getItem(saveKey)), blocked: false }
  } catch {
    return { game: start(), blocked: true }
  }
}
const saved = initial()
function App() {
  const [game, set] = useState(saved.game)
  const [blocked, block] = useState(saved.blocked)
  const [running, run] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [panel, show] = useState(-1)
  const [other, focus] = useState(0)
  const [metric, rank] = useState(0)
  const [pick, select] = useState(game.player)
  const [pending, confirmTrack] = useState(-1)
  const me = game.labs[game.player]!,
    lab = labs[game.player]!
  const stats = market(game),
    finance = stats[me.id]!
  const ready = me.progress >= 100
  const special = game.end ? 12 : game.event !== null ? 11 : ready ? 10 : -1
  const page = panel >= 0 ? panel : special
  const active = running && page < 0
  const send = (action: Action) => set((g) => step(g, action))
  const inspect = (id: number) => {
    focus(id)
    show(6)
  }
  const action = (a: Action) => {
    send(a)
    show(-1)
    confirmTrack(-1)
  }
  const close = () => {
    show(-1)
    confirmTrack(-1)
  }
  const left = rate(me) > 0 ? Math.ceil((100 - me.progress) / rate(me)) : '∞'
  const rows = [...game.labs].sort(
    (a, b) =>
      Number(b.cash >= 0) - Number(a.cash >= 0) ||
      (metric ? stats[b.id]!.share - stats[a.id]!.share : b.score - a.score),
  )
  const opponent = game.labs[other]!
  const event = events[game.event ?? 0]!
  const newGame = () => {
    select(game.player)
    show(9)
  }
  useEffect(() => {
    if (!blocked)
      try {
        localStorage.setItem(saveKey, JSON.stringify(game))
      } catch {
        block(true)
      }
  }, [game, blocked])
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => set((g) => step(g, { type: 'tick' })), 2600 / speed)
    return () => clearInterval(timer)
  }, [active, speed])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space' && page < 0 && !e.repeat) {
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
  }, [page])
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
  const training = (
    <>
      <div className="model">
        <h3>
          <Atom />
          {model(me, true)}
        </h3>
        <span>
          <i />
          {me.allocation ? '训练中' : '已暂停'}
        </span>
      </div>
      <div className="percent">
        <span>
          {tracks[me.track]!.title} · 约 {left} 个月
        </span>
        <b>{Math.floor(me.progress)}%</b>
      </div>
      <div className="progress">
        <i style={{ width: me.progress + '%' }} />
      </div>
      <div className="alloc">
        <span>
          训练 <b>{me.allocation}%</b>
        </span>
        <span>
          推理 <b>{100 - me.allocation}%</b>
        </span>
      </div>
      <input
        aria-label="训练算力占比"
        type="range"
        min={0}
        max={100}
        step={5}
        value={me.allocation}
        style={{
          background: `linear-gradient(90deg,#55e8bf ${me.allocation}%,#8b95fa ${me.allocation}%)`,
        }}
        onChange={(e) => send({ type: 'allocate', value: Number(e.target.value) })}
      />
    </>
  )
  const resources = [
    { label: '现金储备', value: money(me.cash), Icon: CircleDollarSign, p: 4 },
    { label: '算力', value: me.gpu + ' GPU', Icon: Cpu, p: 1 },
    { label: '研究员', value: me.team + ' 人', Icon: UsersRound, p: 2 },
    { label: '市场份额', value: finance.share.toFixed(1) + '%', Icon: LineChart, p: 3 },
  ]
  function dialogContent() {
    switch (page) {
      case 14:
        return <Research game={game} act={action} />
      case 0:
        return (
          <>
            {training}
            <p>
              每月进度 +{rate(me).toFixed(1)}% · 预计发布后能力 {me.score + gain(me)}
              。切换路线会清空当前进度。
            </p>
            <button className="choice" onClick={() => show(14)}>
              <b>
                <Network size={17} />
                科技树 · 已掌握 {me.known.length}/35
              </b>
              {me.project && (
                <span>
                  {byId.get(me.project.id)!.name} · 剩 {me.project.left} 个月
                </span>
              )}
            </button>
            {tracks.map((t, i) => (
              <button
                key={i}
                className={'choice ' + (i === me.track || pending === i ? 'chosen' : '')}
                onClick={() => confirmTrack(i === me.track ? -1 : i)}
              >
                <b>
                  {t.title} · 能力 +{gain({ ...me, track: i })} {me.track === i && ' · 当前'}
                </b>
                <span>
                  {t.detail} 速度 ×{t.speed}
                </span>
              </button>
            ))}
            {pending >= 0 && (
              <button className="main" onClick={() => action({ type: 'track', value: pending })}>
                确认清空进度并切换
              </button>
            )}
            <ModelPlans lab={me} act={action} />
          </>
        )
      case 1:
        return (
          <>
            {training}
            <p>调高训练比例会挤占推理算力。扩容后每月支出增加 $0.6M。</p>
            <Rows
              data={[
                ['当前集群', me.gpu + ' GPU'],
                ['科研预留', Math.round(me.gpu - operatingGPU(me)) + ' GPU'],
                ['训练算力', Math.round((operatingGPU(me) * me.allocation) / 100) + ' GPU'],
                ['每月净收入', money(finance.net)],
                ['现金', money(me.cash)],
              ]}
            />
            <button
              className="main"
              disabled={me.cash < capacityCost(me)}
              onClick={() => action({ type: 'gpu' })}
            >
              扩容 128 GPU · {'$'}
              {capacityCost(me)}M
            </button>
          </>
        )
      case 2:
        return (
          <>
            <p>扩大团队会加速所有后续模型的训练，也会增加固定开支。</p>
            <Rows
              data={[
                ['研究员', me.team + ' 人'],
                [
                  '每月训练进度',
                  rate(me).toFixed(1) + '% → ' + rate({ ...me, team: me.team + 6 }).toFixed(1) + '%',
                ],
                ['新增月薪', '$0.42M'],
                ['现金', money(me.cash)],
              ]}
            />
            <button
              className="main"
              disabled={me.cash < talentCost(me)}
              onClick={() => action({ type: 'team' })}
            >
              招募 6 人 · {'$'}
              {talentCost(me)}M
            </button>
          </>
        )
      case 3:
        return (
          <>
            <Rows
              data={[
                ['在售模型', me.tier ? model(me) : '初代 API'],
                ['份额达标', me.streak + ' / 6 个月'],
                ['市场份额', finance.share.toFixed(1) + '%'],
                ['市场吸引力', me.appeal.toFixed(2)],
                ['月收入', money(finance.income)],
              ]}
            />
            <p>所有实验室争夺同一个市场。模型能力、推理算力、吸引力与价格共同决定份额。</p>
            {prices.map((p, i) => (
              <button
                key={p.title}
                className={'choice ' + (me.price === i ? 'chosen' : '')}
                onClick={() => send({ type: 'price', value: i })}
              >
                <b>
                  {p.title}
                  {i === me.price && ' · 当前'}
                </b>
                <span>
                  需求 ×{p.demand}　单价 ×{p.price}
                </span>
              </button>
            ))}
          </>
        )
      case 4:
        return (
          <>
            <Rows
              data={[
                ['现金储备', money(me.cash)],
                ['服务月收入', money(finance.income)],
                ['运营月支出', money(burn(me))],
                ['月净收入', money(finance.net)],
                [
                  '现金可维持',
                  finance.net >= 0 ? '持续盈利' : Math.floor(me.cash / -finance.net) + ' 个月',
                ],
                ['已融资', me.funding + ' / 3 轮'],
              ]}
            />
            <p>每次融资增加 $35M，代价是永久让渡服务总收入的 12%。现金低于零将立即出局。</p>
            <button className="main" disabled={me.funding >= 3} onClick={() => action({ type: 'fund' })}>
              完成融资 · +$35M
            </button>
          </>
        )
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
                ['掌握科技', opponent.known.length + ' / 35'],
                ['已发布模型', opponent.tier ? model(opponent) : '初代 API'],
                ['模型能力', opponent.score + ' / 100'],
                ['市场份额', stats[other]!.share.toFixed(1) + '%'],
                ['训练进度', opponent.cash < 0 ? '已退出' : Math.floor(opponent.progress) + '%'],
                ['研究员', opponent.team + ' 人'],
                ['集群规模', opponent.gpu + ' GPU'],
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
          <>
            <h3>你执掌 {lab.name}</h3>
            <p>
              {lab.bonus}。点击顶部播放键，或按空格开始和暂停。1× 速度下每 2.6
              秒推进一个月。打开管理面板时暂停，关闭后恢复。
            </p>
            <h3>科技树</h3>
            <p>
              2017 年，十家实验室从 Transformer
              出发。选择一项科技立项，再点击播放推进。研发中心可以配置已解锁的模型方案。
            </p>
            <h3>技术胜利</h3>
            <p>
              抢先发布能力达到 100
              的模型。拖动右侧滑杆分配算力。提高训练占比会压缩推理收入，训练完成后选择商业发布或开源。
            </p>
            <h3>市场胜利</h3>
            <p>
              连续 6 个月保持至少 40% 份额，同时现金达到 $80M。份额达到 30% 时同行会跟进降价。你已保持{' '}
              {me.streak} 个月。
            </p>
            <h3>生存与终局</h3>
            <p>
              现金低于零即出局。十年后按已发布的模型能力决胜，平分比较现金。地图标记和排名可以查看同行情报。
            </p>
            <p>平行时间线 · 机构与模型名称用于识别阵营，开局年份、区域、事件和所有数值均属游戏设定。</p>
            <button
              className="main"
              onClick={() => {
                close()
                run(true)
              }}
            >
              继续竞赛
            </button>
          </>
        )
      case 8:
        return (
          <>
            <h3>
              <Logo id={me.id} />
              {lab.name} · {stamp(game.month)}
            </h3>
            <p>
              {blocked
                ? '自动存档不可用，当前仅在内存运行。'
                : '进度已自动保存在本机此浏览器，刷新后暂停。'}
            </p>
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
              Scale Wars v0.2 · 平行时间线 · 种子 {game.seed}
              。所有能力、事件及经营数据均为虚构模拟，与现实机构无关。
            </p>
          </>
        )
      case 9:
        return (
          <>
            <p>选择一家实验室，和另外九家竞争。确认开局会替换本机的当前进度。</p>
            <div className="pick">
              {labs.map((l, i) => (
                <button
                  key={i}
                  className={'choice ' + (pick === i ? 'chosen' : '')}
                  onClick={() => select(i)}
                >
                  <b>
                    <Logo id={i} />
                    {l.name}
                  </b>
                  <span>{l.bonus}</span>
                </button>
              ))}
            </div>
            <button
              className="main"
              onClick={() => {
                set(start(pick, Math.floor(Math.random() * 100000)))
                block(false)
                run(false)
                setSpeed(1)
                rank(0)
                close()
              }}
            >
              确认新游戏 · {labs[pick]!.name}
            </button>
          </>
        )
      case 10:
        return (
          <>
            <h2>{model(me, true)} 训练完成</h2>
            <p>
              模型能力 {me.score} → {me.score + gain(me)}。发布后将自动启动下一代训练。
            </p>
            <button className="choice" onClick={() => action({ type: 'release', open: false })}>
              <b>
                <Banknote />
                商业发布
              </b>
              <span>获得 $8M 授权费，保留模型权重。</span>
            </button>
            <button className="choice" onClick={() => action({ type: 'release', open: true })}>
              <b>
                <Network />
                开源发布
              </b>
              <span>
                市场吸引力 +{me.id === 8 ? '0.90' : '0.45'}，能力落后的对手训练进度 +16 个百分点。
              </span>
            </button>
          </>
        )
      case 11:
        return (
          <>
            <h2>{event.title}</h2>
            <p>{event.body}</p>
            {event.choices.map((c, i) => (
              <button
                className="choice"
                key={i}
                disabled={game.event === 2 && i === 0 && me.cash < 12}
                onClick={() => action({ type: 'choose', value: i })}
              >
                {c}
              </button>
            ))}
          </>
        )
      case 12:
        return (
          <>
            <h2>
              {game.end!.winner === me.id
                ? '你赢得了竞赛'
                : game.end!.winner === -1
                  ? '实验室破产'
                  : labs[game.end!.winner]!.name + ' 赢得竞赛'}
            </h2>
            <p>{game.end!.reason}</p>
            <Rows
              data={[
                ['你的实验室', lab.name],
                ['经营时间', game.month + ' 个月'],
                ['模型能力', me.score],
                ['市场份额', finance.share.toFixed(1) + '%'],
                ['现金', money(me.cash)],
              ]}
            />
            <button className="main" onClick={newGame}>
              再来一局
            </button>
          </>
        )
      case 13:
        return ranking
    }
  }
  return (
    <main>
      <header className="top">
        <div className="brand">
          <svg width="38" height="34" viewBox="0 0 40 34" fill="currentColor">
            <path d="M0 31 17 2h8L8 31zm12 0L27 6l4 7-11 18zm12 0 9-15 5 8-4 7z" />
          </svg>
          <b>
            SCALE <em>WARS</em>
          </b>
        </div>
        <div className="resources">
          {resources.map(({ label, Icon, p, value }) => (
            <button key={p} onClick={() => show(p)}>
              <Icon />
              <span>
                {label}
                <b>{value}</b>
              </span>
            </button>
          ))}
        </div>
        <div className="time">
          <CalendarDays size={17} />
          {stamp(game.month)}
        </div>
        <div className="speeds">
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
              className={speed === s ? 'current' : ''}
              onClick={() => {
                setSpeed(s)
                run(true)
              }}
            >
              {s}×
            </button>
          ))}
        </div>
        <button aria-label="游戏设置" onClick={() => show(8)}>
          <Settings2 />
        </button>
      </header>
      <section className="arena">
        <World key={game.seed} game={game} inspect={inspect} shares={stats.map((s) => s.share)} />
        <button className="guide glass" onClick={() => show(7)}>
          <Target size={17} />
          竞赛目标{' '}
          <span className="goal">{me.streak ? `市场 ${me.streak}/6` : `AGI ${me.score}/100`}</span>
          <CircleHelp size={15} />
        </button>
        <div className="feed" onClick={() => show(5)}>
          <button>
            <Activity size={17} />
            全球动态
            <ChevronRight size={14} />
          </button>
          {news()}
        </div>
        <nav className="glass">
          <button className="science" onClick={() => show(14)}>
            <Network />
            {me.project ? `科研 ${me.project.left}月` : '科技树'}
          </button>
          {dock.map(([s, Icon], i) => (
            <button key={s} onClick={() => show(i)}>
              <Icon />
              {s}
            </button>
          ))}
        </nav>
      </section>
      <aside>
        <div className="lab glass">
          <button className="cover" onClick={newGame} title="选择其他实验室">
            <div>
              <Logo id={me.id} />
              <b>{lab.name}</b>
              <ChevronRight size={19} />
            </div>
            <span>
              {lab.style} · {lab.bonus}
            </span>
          </button>
          <div className="train">
            {training}
            <button className="net" onClick={() => show(4)}>
              月净收入{' '}
              <b className={finance.net < 0 ? 'loss' : ''}>
                {finance.net >= 0 ? '+' : ''}
                {money(finance.net)}
              </b>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
        <div className="leader glass">{ranking}</div>
      </aside>
      <div className="mobileBar">
        <button onClick={() => show(5)}>
          <Newspaper />
          动态
        </button>
        <button onClick={() => show(13)}>
          <Trophy />
          排名
        </button>
        <button onClick={newGame}>
          <Logo id={me.id} />
          {lab.name}
        </button>
      </div>
      {blocked && <div className="warn">本机存档不可用，当前仅在内存运行</div>}
      {page >= 0 && (
        <Dialog key={page} title={titles[page]!} close={panel >= 0 ? close : undefined}>
          {dialogContent()}
        </Dialog>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
