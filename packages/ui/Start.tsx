import { useState } from 'react'
import {
  ArrowRight,
  Atom,
  LineChart,
  Wallet,
  Award,
  BookOpen,
  Keyboard,
  Gamepad2,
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
import { campaign, start, stamp, money, type Game } from '../simulation/game.ts'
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
  const [modern, selectMode] = useState(true)
  const launch = modern ? campaign : start
  const [pick, select] = useState(initial)
  const [scenario, choose] = useState(previous.opening)
  const [seed, edit] = useState(randomSeed)
  const valid = /^\d{1,6}$/.test(seed)
  const lab = labs[pick]!
  const mode = openings[scenario]!
  const preview = forecast(launch(pick, valid ? Number(seed) : 42, scenario))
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
          <div role="group" aria-label="战役模式" className="campaignModes">
            <button aria-pressed={modern} onClick={() => selectMode(true)}>
              全球竞赛
            </button>
            <button aria-pressed={!modern} onClick={() => selectMode(false)}>
              经典战役
            </button>
          </div>
          <p>
            {modern ? '争夺首发与科研突破，对手会反击。' : '沿用经典规则。'}
            新局替换自动档，保留手动存档。
          </p>
          <button
            className="main"
            disabled={!valid}
            onClick={() => play(launch(pick, Number(seed), scenario))}
          >
            确认新游戏 · {lab.name}
            <ArrowRight size={18} />
          </button>
        </div>
      </section>
    </div>
  )
}

const keyboard = [
  ['空格', '开始或暂停'],
  ['.', '推进一月'],
  ['1–6', '管理入口'],
  ['C', '经营日历'],
  ['G', '全球地图'],
  ['M', '里程碑'],
  ['?', '竞赛指南'],
  ['J', '实战挑战'],
  ['Q / E', '旋转镜头'],
  ['Home', '镜头复位'],
  ['P', '园区巡览'],
  ['← / →', '切换建筑'],
  ['R', '自动巡览'],
  ['H', '隐藏界面'],
] as const
const gamepad = [
  ['方向键', '移动焦点'],
  ['左摇杆', '移动焦点'],
  ['A', '确认'],
  ['B', '返回'],
  ['LB / RB', '轮换选项'],
  ['LT / RT', '上下滚动'],
  ['Y', '开始或暂停'],
  ['视图键', '推进一月'],
  ['X', '全球地图'],
  ['菜单键', '游戏设置'],
  ['右摇杆', '旋转缩放'],
  ['按左杆', '复位镜头'],
  ['按右杆', '园区巡览'],
  ['巡览 Y', '自动巡览'],
  ['巡览 X', '隐藏界面'],
  ['巡览 B', '返回'],
] as const

const frontierKeys = [
  ['F', '全球竞赛'],
  ['I', '技术革命'],
  ['V', '决胜路线'],
] as const
function Reference({ modern }: { modern: boolean }) {
  const [pad, select] = useState(() => document.documentElement.dataset.navigation === 'gamepad')
  return (
    <div className="reference">
      <div className="inputChoice" role="group" aria-label="操作方式">
        <button aria-pressed={!pad} onClick={() => select(false)}>
          <Keyboard />
          键盘与鼠标
        </button>
        <button aria-pressed={pad} onClick={() => select(true)}>
          <Gamepad2 />
          标准手柄
        </button>
      </div>
      <dl className="bindings">
        {(pad ? gamepad : modern ? [...keyboard, ...frontierKeys] : keyboard).map(([key, action]) => (
          <div key={key}>
            <dt>
              <kbd>{key}</kbd>
            </dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
      <p>1× 时每月约 2.6 秒，打开管理面板时暂停。经营日历可设定暂停月份。</p>
      {pad ? (
        <p>左摇杆或方向键左右调节滑杆。右摇杆左右旋转、上下缩放。按 B 先恢复界面，再退出巡览。</p>
      ) : (
        <p>方向键移动，Enter 确认，Tab 到下一项。滚轮或双指缩放，拖动旋转，放大后拖动平移。Esc 返回。</p>
      )}
      <p>巡览时暂停经营。开启动画后可自动巡览，拖动接手镜头。隐藏界面后轻点即可恢复。</p>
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
        {rules ? (
          <div className="guideText">
            <h3>先分配算力</h3>
            <p>模型研发可调整训练与推理比例。训练加快发布，推理带来收入。科技项目与训练同时推进。</p>
            <h3>抢人或买卡</h3>
            <p>每季度一次竞聘，同时可以直接扩招研究员。设备下单后需要交付。供电与散热不足会导致降频。</p>
            <h3>区域算力</h3>
            <p>
              在算力中心或全球地图竞价。每半年头三个月可签一份。同价对手优先，未中标不扣费。可同时短租云算力。
            </p>
            <h3>看对手再发布</h3>
            <p>点排名或地图看同行。商业发布一次性收取授权费。开源吸引用户，也能加快落后团队的训练。</p>
          </div>
        ) : (
          <div className="decisionStats">
            <div className="labSummary">
              <b>技术胜利</b>
              <span>
                能力 {me.score} / {victory.score}
              </span>
            </div>
            <Meter value={me.score} />
            <p>
              {game.front
                ? '发布能力达到 100 的模型后，继续完成 14 点验证。还可以凭开放生态、普惠算力或市场主导胜出。'
                : '抢先发布能力达到 ' + victory.score + ' 的模型，同行也能在月末抢先发布。'}
            </p>
            <div className="labSummary">
              <b>市场胜利</b>
              <span>
                {percent(m.share)} · 连续 {game.front?.finish.counts[me.id]?.points[3] ?? me.streak} 个月
              </span>
            </div>
            <Meter value={m.share} max={victory.share} color="#ffcb76" />
            <p>
              连续 {victory.streak} 个月守住 {victory.share}% 份额，结算后现金至少 ${victory.cash}
              M。现金为负出局。{game.front ? '十年期满比综合得分。' : '十年期满比模型能力，同分比现金。'}
            </p>
          </div>
        )}
      </section>
      <section className="decisionDesk">
        {game.front && !game.end && (
          <>
            <button className="openFront" onClick={() => go(28)}>
              <Trophy size={16} />
              决胜路线 · 四种胜利与终局行动
              <ChevronRight size={16} />
            </button>
            <button className="openFront" onClick={() => go(21)}>
              <Flag size={16} />
              全球竞赛 · 争夺首发与科研突破
              <ChevronRight size={16} />
            </button>
          </>
        )}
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
          <Reference modern={!!game.front} />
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
                    ? '逐项确认后才会花钱。直接推进时间不会自动执行建议。'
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
