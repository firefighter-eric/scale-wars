import { useState } from 'react'
import {
  ArrowRight,
  Atom,
  LineChart,
  Wallet,
  Award,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  Dices,
  Flag,
  Play,
  Target,
  TriangleAlert,
  Trophy,
} from 'lucide-react'
import { labs, openings, victory } from '../../content/labs.ts'
import { start, stamp, money, type Game } from '../simulation/game.ts'
import { advice, forecast } from '../simulation/outlook.ts'
import { openingPlan, type OpeningFocus, type Exercise } from '../simulation/opening.ts'
import { Logo } from './Logo.tsx'
import { Field, Illustration, Meter, percent, signed, tone } from './DecisionKit.tsx'

const randomSeed = () => String(Math.floor(Math.random() * 1000000))
export function NewGame({
  initial,
  previous,
  play,
}: {
  initial: number
  previous: Game
  play: (game: Game) => void
}) {
  const [pick, select] = useState(initial)
  const [scenario, choose] = useState(previous.opening)
  const [seed, edit] = useState(randomSeed)
  const valid = /^\d{1,6}$/.test(seed)
  const lab = labs[pick]!
  const mode = openings[scenario]!
  const preview = forecast(start(pick, valid ? Number(seed) : 42, scenario))
  return (
    <div className="decisions opening" style={tone(lab.color)}>
      <section className="decisionStage">
        <div className="labBanner">
          <Logo id={pick} />
          <small>2017.01 · Transformer</small>
          <h2>{lab.name}</h2>
          <b>
            {lab.style} · {lab.line} 系列
          </b>
        </div>
        <div className="decisionStats">
          <h3>
            <Flag size={18} /> {lab.bonus}
          </h3>
          <div className="miniStrip">
            <Field name="初始能力">{preview.lab.score}</Field>
            <Field name="团队人数">{preview.team}</Field>
            <Field name="预计月净额">{signed(preview.net)}</Field>
          </div>
          <div className="labSummary">
            <b>启动资金</b>
            <span>{money(mode.cash)}</span>
          </div>
          <div className="splitButtons">
            {openings.map((o, i) => (
              <button key={o.name} aria-pressed={i === scenario} onClick={() => choose(i)}>
                {o.name}
              </button>
            ))}
          </div>
          <p>{mode.hint}</p>
          <div className="seedRow">
            <label>
              对局种子
              <input
                inputMode="numeric"
                aria-invalid={!valid}
                placeholder="0–999999"
                maxLength={6}
                value={seed}
                onChange={(e) => edit(e.target.value)}
              />
            </label>
            <button aria-label="随机种子" title="随机种子" onClick={() => edit(randomSeed())}>
              <Dices size={20} />
            </button>
            {previous.seed >= 0 && previous.seed <= 999999 && (
              <button className="repeatSeed" onClick={() => edit(String(previous.seed))}>
                沿用 #{previous.seed}
              </button>
            )}
          </div>
          <p className={valid ? '' : 'warningText'}>
            {valid ? '现实品牌仅供识别，数据与事件均为游戏设定。' : '请输入一至六位数字。'}
          </p>
        </div>
      </section>
      <section className="decisionDesk">
        <h3>
          <Trophy />
          十家实验室 · 选择你的阵营
        </h3>
        <div className="labOptions">
          {labs.map((l, i) => (
            <button
              key={l.name}
              aria-label={'选择 ' + l.name}
              style={tone(l.color)}
              className="optionTile"
              aria-pressed={i === pick}
              onClick={() => select(i)}
            >
              <Logo id={i} />
              <span>
                <b>{l.name}</b>
                <small>{l.style}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="decisionActions">
          <p>新局会替换当前自动档，保留三个手动存档。</p>
          <button
            className="main"
            disabled={!valid}
            onClick={() => play(start(pick, Number(seed), scenario))}
          >
            确认新游戏 · {lab.name}
            <ArrowRight size={18} />
          </button>
        </div>
      </section>
    </div>
  )
}

type Props = {
  game: Game
  enabled: boolean
  toggle: () => void
  go: (n: number) => void
  resume: (hold: boolean) => void
  route: OpeningFocus
  changeRoute: (route: OpeningFocus) => void
  practice: (index: number, step: Exercise) => void
  scheduled: boolean
}
export function Playbook({
  game,
  enabled,
  toggle,
  go,
  resume,
  practice,
  route,
  changeRoute,
  scheduled,
}: Props) {
  const me = game.labs[game.player]!
  const lab = labs[me.id]!
  const { tasks, done, total, remaining } = openingPlan(game, route)
  const early = !game.end && me.tier === 0
  const hold = early && !scheduled && me.allocation > 0
  const next = advice(game)
  const [rules, tab] = useState(!!game.end)
  const m = forecast(game)
  return (
    <div className="decisions playbook">
      <section className="decisionStage">
        <div className="ribbon">
          <small>
            {stamp(game.month)} · {openings[game.opening]!.name}
          </small>
          <h2>
            <Logo id={me.id} />
            {lab.name}
          </h2>
          <span className="underLabel">{lab.bonus}</span>
        </div>
        <Illustration name={early ? (route === 'science' ? 'training' : 'product') : 'event'} />
        <div className="decisionStats">
          <div className="labSummary">
            <b>技术胜利</b>
            <span>
              能力 {me.score} / {victory.score}
            </span>
          </div>
          <Meter value={me.score} />
          <p>抢先发布能力达到 {victory.score} 的模型，同行也能在月末抢先发布。</p>
          <div className="labSummary">
            <b>市场胜利</b>
            <span>
              {percent(m.share)} · 连续 {me.streak} 个月
            </span>
          </div>
          <Meter value={m.share} max={victory.share} color="#ffcb76" />
          <p>
            连续 {victory.streak} 个月守住 {victory.share}% 份额，结算后现金至少 ${victory.cash}
            M。现金为负出局。十年期满比模型能力，同分比现金。
          </p>
        </div>
      </section>
      <section className="decisionDesk">
        <div className="deskTabs">
          <button aria-pressed={!rules} onClick={() => tab(false)}>
            <Compass />
            行动建议
          </button>
          <button className="openMedals" aria-label="战役里程碑" onClick={() => go(16)}>
            <Award />
            里程碑
          </button>
          <button aria-pressed={rules} onClick={() => tab(true)}>
            <BookOpen />
            操作指南
          </button>
        </div>
        {rules ? (
          <div className="guideText">
            <h3>先分配算力</h3>
            <p>
              训练推动下一代模型，推理为已有用户提供服务。在研发中心拖动滑杆，先看完成月份与净额，再应用。科技项目与训练同时推进。
            </p>
            <h3>抢人或买卡</h3>
            <p>每季度一次竞聘，同时可以直接扩招研究员。设备下单后需要交付。供电与散热不足会导致降频。</p>
            <h3>区域算力</h3>
            <p>
              在算力中心或全球地图发起竞价。每半年头三个月可签一份，到期归还。同价对手优先，未中标不扣费。可同时短租云算力。
            </p>
            <h3>看对手再发布</h3>
            <p>点排名或地图看同行。商业发布一次性收取授权费。开源吸引用户，也能加快落后团队的训练。</p>
            <h3>操作</h3>
            <p>
              空格或播放键开始和暂停，句号键推进一个月。按 C
              打开经营日历，选择一个月份推进，到达时自动暂停。1× 约 2.6
              秒一个月。打开管理面板暂停计时。数字键 1 至 6 管理实验室，G 切换地图，M
              查看本局里程碑。拖动或 Q、E 旋转，双指或滚轮缩放，Home 复位。动态园区按 P
              暂停巡览，左右箭头切换建筑，H 隐藏界面，Esc 返回。
            </p>
            <h3>键盘与标准手柄</h3>
            <p>
              用方向键移动，Enter 确认。输入框内正常打字，Tab 移到下一项。手柄用方向键或左摇杆选中，A
              确认，B 返回，左右肩键依次切换。滑杆用左右键调整。
            </p>
            <p>
              Y 切换模拟，X
              切换地图，视图键单步推进，菜单键进入设置。右摇杆旋转与缩放，按下右摇杆进入巡览。扳机上下滚动面板。
            </p>
          </div>
        ) : (
          <>
            {next && next.kind !== 'start' && (
              <button className={'advisorMessage ' + next.kind} onClick={() => go(next.to)}>
                {next.kind === 'urgent' ? <TriangleAlert /> : <Target />}
                <span>
                  <b>{next.title}</b>
                  <small>{next.detail}</small>
                  <em>{next.cta} →</em>
                </span>
              </button>
            )}
            <div className="labSummary guideProgress">
              <b>开局练习 · 顺序自选</b>
              <span>
                {done} / {tasks.length}
              </span>
            </div>
            {early && (
              <div className="guideRoutes" aria-label="开局方向">
                <button aria-pressed={route === 'science'} onClick={() => changeRoute('science')}>
                  <Atom size={18} />
                  技术优先
                </button>
                <button aria-pressed={route === 'market'} onClick={() => changeRoute('market')}>
                  <LineChart size={17} />
                  市场优先
                </button>
              </div>
            )}
            <div className="guideList">
              {tasks.map((t, i) => (
                <button
                  disabled={!!game.end}
                  key={t.name}
                  onClick={() => (early ? practice(i, t) : go(t.to))}
                  className={t.done ? 'done' : ''}
                >
                  <i>{t.done ? <Check size={15} /> : i + 1}</i>
                  <span>
                    <b>{t.name}</b>
                    <small>{t.detail}</small>
                  </span>
                  {early && t.cost > 0 && <strong className="guideCost">{money(t.cost)}</strong>}
                  <ChevronRight size={15} />
                </button>
              ))}
            </div>
            {early && (
              <div className="guideBudget">
                <div>
                  <Wallet size={16} /> <b>可用 {money(me.cash)}</b>
                  <strong className={remaining < 0 ? 'loss' : ''}>
                    {remaining < 0 ? '还差 ' + money(-remaining) : '预计剩余 ' + money(remaining)}
                  </strong>
                </div>
                <small>
                  {total > 0
                    ? '仅扣除上方未完成项的预估费用。点开查看，每项单独确认。'
                    : '未计入下一月收支。推进期间遇到事件会先暂停，请亲自决策。'}
                </small>
              </div>
            )}
          </>
        )}
        <div className="decisionActions">
          <button aria-pressed={enabled} className="tipToggle" onClick={toggle}>
            日常建议 · {enabled ? '开' : '关'}
          </button>
          {!game.end && (
            <button className="main" onClick={() => resume(hold)}>
              <Play size={16} />
              {hold ? '开始模拟 · 首次发布后暂停' : '继续竞赛'}
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
