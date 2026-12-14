import { FinishLink } from './FinalDesk.tsx'
import { pending, activation } from '../../simulation/frontier/cycles.ts'
import { shifts } from '../../../content/frontier/cycles.ts'
import { IndustryLink } from './IndustryDesk.tsx'
import { nextRound, ownPitch } from '../../simulation/frontier/markets.ts'
import { expert } from '../../simulation/talent.ts'
import { SupplyLink } from './SupplyDesk.tsx'
import { useState, type ReactNode } from 'react'
import {
  Flag,
  ClipboardList,
  Trophy,
  FlaskConical,
  ArrowRight,
  Check,
  ChevronRight,
  Swords,
} from 'lucide-react'
import { labs } from '../../../content/labs.ts'
import { byId } from '../../../content/tech.ts'
import {
  breakthroughs,
  raceRules as rules,
  maneuvers,
  rivals,
  triggers,
} from '../../../content/frontier/race.ts'
import { stamp, money, type Action, type Game } from '../../simulation/game.ts'
import { estimate } from '../../simulation/research.ts'
import { releaseProjection } from '../../simulation/competition.ts'
import {
  ambition,
  expansion,
  spotlight,
  maneuverQuote,
  type World,
} from '../../simulation/frontier/race.ts'
import { Logo } from '../Logo.tsx'
import { Illustration } from '../DecisionKit.tsx'
export type DeskProps = {
  game: World
  send: (a: Action) => void
  go: (p: number) => void
  inspect: (id: number) => void
  study: (id: string) => void
}
const label = (id: number) => labs[id]!.name
function race(g: World) {
  const me = g.labs[g.player]!
  const result = g.front.firsts[me.tier]
  const rows = g.labs
    .filter((l) => l.cash >= 0)
    .map((l) => ({ l, eta: releaseProjection(g, l)?.months ?? Infinity }))
  const others = rows
    .filter(({ l }) => l.id !== me.id)
    .sort((a, b) => b.l.tier - a.l.tier || a.eta - b.eta || b.l.progress - a.l.progress)
  const mine = rows.find(({ l }) => l.id === me.id)!
  const best = others[0]
  const prize = me.tier ? rules.repeatAward : rules.award
  return { me, result, rows: [mine, ...others.slice(0, 3)], mine, best, prize }
}
const when = (v: number) => (Number.isFinite(v) ? (v ? v + ' 月' : '就绪') : '待定')
export function RaceTicket({ game: g, go }: { game: World; go: (p: number) => void }) {
  const { me, mine, best, result, prize } = race(g)
  const lot = g.front.supply
  const urgent = lot.deadline === g.month + 1 && lot.deadline < 118
  const p = g.front.response
  const lead = g.front.firsts.at(-1)
  const won = lead?.id === g.player && g.month - lead.month < 2
  const offer = g.front.crew.incoming
  const wave = pending(g)
  const plan = expansion(g)
  if (!offer && wave && wave.plans[g.player] === -1)
    return (
      <button className="headsUp glass raceTicket" aria-label="技术革命" onClick={() => go(27)}>
        <Flag size={17} />
        <span>
          <b>{shifts[wave.kind]!.name}</b>
          <small>还剩 {activation(wave) - g.month} 个月 · 选择应对方案</small>
        </span>
        <ChevronRight size={15} />
      </button>
    )
  if (!offer && nextRound(g.month) === g.month + 1 && g.month < 119)
    return (
      <button className="headsUp glass raceTicket" aria-label="全球客户" onClick={() => go(26)}>
        <Flag size={17} />
        <span>
          <b>全球客户 · 即将定标</b>
          <small>{ownPitch(g) ? '检查竞标排名和交付条件' : '本月最后提交机会'}</small>
        </span>
        <ChevronRight size={15} />
      </button>
    )
  if (!offer && !urgent && plan && g.month >= plan.month - 3 && g.month <= plan.month)
    return (
      <button className="headsUp glass raceTicket" aria-label="同行扩张" onClick={() => go(26)}>
        <Flag size={17} />
        <span>
          <b>
            {label(plan.id)} · {plan.name}
          </b>
          <small>
            {g.month === plan.month ? '本月开始扩张' : plan.month - g.month + ' 个月后扩张'} · 查看客户
          </small>
        </span>
        <ChevronRight size={15} />
      </button>
    )
  if (offer)
    return (
      <button className="headsUp glass raceTicket" aria-label="人才争夺" onClick={() => go(25)}>
        <Flag size={17} />
        <span>
          <b>{expert(offer.id).name} 收到邀约</b>
          <small>
            还剩 {offer.due - g.month} 个月 · {label(offer.lab)}
          </small>
        </span>
        <ChevronRight size={15} />
      </button>
    )
  return (
    <button
      className="headsUp glass raceTicket"
      aria-label="全球竞赛"
      title="查看全球竞赛、对手与首发行动 (F)"
      onClick={() => go(urgent ? 22 : 21)}
    >
      <Flag size={17} />
      <span>
        <b>
          {urgent
            ? '芯片竞价 · 即将截标'
            : p
              ? label(p.id) + ' 将反击'
              : won
                ? '拿下第 ' + me.tier + ' 代首发'
                : result
                  ? '追赶 ' + label(result.id)
                  : '第 ' + (me.tier + 1) + ' 代首发 · $' + prize + 'M'}
        </b>
        <small>
          {urgent
            ? '本月最后报价机会'
            : p
              ? p.at - g.month + ' 月后 · ' + rivals[p.id]!.title
              : result
                ? '追赶折扣 · 剩 ' + when(mine.eta)
                : '我方 ' +
                  when(mine.eta) +
                  (best && best.l.tier === me.tier
                    ? ' / ' + label(best.l.id) + ' ' + when(best.eta)
                    : ' · 保持领先')}
        </small>
      </span>
      <ChevronRight size={15} />
    </button>
  )
}
export function Tabs({
  tabs,
  index,
  select,
}: {
  tabs: ReactNode[]
  index: number
  select: (n: number) => void
}) {
  return (
    <div className="frontTabs" role="group" aria-label="查看章节">
      {tabs.map((tab, i) => (
        <button key={i} aria-pressed={index === i} onClick={() => select(i)}>
          {tab}
        </button>
      ))}
    </div>
  )
}
export function Honor({ game: g, id }: { game: Game; id: string }) {
  const i = breakthroughs.findIndex((b) => b.id === id)
  if (i === -1 || !g.front) return null
  const first = g.front.honors[i]
  return (
    <p className="honor">
      <Trophy size={16} />
      {first
        ? stamp(first.month) + ' · ' + label(first.id) + ' 率先突破'
        : '全球竞赛 · 首家完成获 $' + breakthroughs[i]!.prize + 'M 与 ' + rules.featured + ' 个月推荐'}
    </p>
  )
}
function Breakthroughs({ game: g, study }: DeskProps) {
  const me = g.labs[g.player]!
  return (
    <section>
      <p className="frontNote">
        点击查看科技路线。每项只奖励首家，若同月完成将按战役种子抽签。推荐期内市场吸引力逐月回落，多项取最高值。
      </p>
      <div className="frontRows">
        {breakthroughs.map((b, i) => {
          const winner = g.front.honors[i],
            t = byId.get(b.id)!
          const foe = g.labs
            .filter((l) => l.id !== g.player && l.cash >= 0 && l.project?.id === b.id)
            .sort((a, b) => a.project!.left - b.project!.left)[0]
          return (
            <button key={b.id} onClick={() => study(b.id)}>
              {winner ? <Logo id={winner.id} /> : <FlaskConical size={22} />}
              <span>
                <strong>{b.title}</strong>
                <small>
                  {t.name} · {b.reason}
                </small>
              </span>
              <span>
                <b>
                  {winner
                    ? label(winner.id)
                    : '首家 +$' + b.prize + 'M' + (b.gift ? ' · +' + b.gift + ' 人' : '')}
                </b>
                <small>
                  {winner
                    ? stamp(winner.month)
                    : foe
                      ? label(foe.id) + ' 还有 ' + foe.project!.left + ' 个月'
                      : '我方排期约 ' + estimate(g, me, t).months + ' 个月'}
                </small>
              </span>
              <ChevronRight size={15} />
            </button>
          )
        })}
      </div>
    </section>
  )
}
function Signals({ game: g, inspect }: DeskProps) {
  const f = g.front
  const plan = expansion(g)
  return (
    <div className="frontGrid">
      <section>
        <h3>同行策略</h3>
        {plan && (
          <button className="rivalMove" onClick={() => inspect(plan.id)}>
            <Logo id={plan.id} />
            <span>
              <b>
                {label(plan.id)} · {stamp(plan.month)} {g.month < plan.month ? '将扩张' : '起扩张'}
              </b>
              <small>{plan.detail}</small>
            </span>
            <ChevronRight size={15} />
          </button>
        )}
        <div className="frontRows">
          {rivals.map(
            (r, i) =>
              i !== g.player && (
                <button key={i} onClick={() => inspect(i)}>
                  <Logo id={i} />
                  <span>
                    <b>
                      {label(i)} · {r.title}
                    </b>
                    <small>
                      {g.labs[i]!.cash < 0 ? '已退出' : ambition(g, i).name + ' · ' + r.text}
                    </small>
                  </span>
                  <ChevronRight size={15} />
                </button>
              ),
          )}
        </div>
      </section>
      <section>
        <h3>竞赛实录</h3>
        <ol className="frontLog">
          {f.log.map((n, i) => (
            <li key={i}>
              <small>
                {stamp(n.month)}
                {n.id === g.player ? ' · 我方' : ''}
              </small>
              {n.text}
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
function First({ game: g, send, go, inspect }: DeskProps) {
  const { me, rows, result, prize } = race(g)
  const f = g.front,
    p = f.response,
    r = rivals[f.rival]!
  const [pick, choose] = useState(0)
  const quote = maneuverQuote(g, pick)
  const copy = [
    '训练进度立即 +' +
      rules.points +
      ' 个百分点。' +
      (result ? '追赶价，仅本代可用。' : '可赶在对手之前发布。'),
    '先收预付款。若同行抢先发布本代，立刻赔付 $' + rules.breach + 'M。',
    '牺牲 ' + rules.pivotPoints + ' 个百分点训练进度，在研时间最多缩短 ' + rules.pivotMonths + ' 个月。',
  ]
  const bonus = Math.round((spotlight(g, me.id) - 1) * 100)
  return (
    <div className="frontGrid">
      <section>
        <header className="frontHero">
          <Illustration name="launch" />
          <div>
            <small>第 {me.tier + 1} 代 · 全球竞赛</small>
            <h2>{result ? label(result.id) + ' 抢先发布' : '争夺 $' + prize + 'M 首发奖'}</h2>
            <p>
              {result
                ? '本代可低价追赶。完成发布后再战。'
                : '获 ' +
                  rules.featured +
                  ' 个月推荐，市场吸引力最高 +' +
                  Math.round(rules.reach * 100) +
                  '%。'}
            </p>
          </div>
        </header>
        <div className="runners">
          {rows.map(({ l, eta }) => (
            <button
              key={l.id}
              className={l.id === me.id ? 'myPace' : ''}
              onClick={() => (l.id === me.id ? go(0) : inspect(l.id))}
            >
              <Logo id={l.id} />
              <span>{label(l.id)}</span>
              <div>
                <i style={{ width: l.progress + '%' }} />
              </div>
              <small>{l.tier + 1} 代</small>
              <b>{when(eta)}</b>
            </button>
          ))}
        </div>
        <p className="frontNote">
          按当前训练速度估算。同行在月结先发布，同月追平也会错失首发。点击一行调整训练或侦察对手。
        </p>
        <button className="rivalMove" onClick={() => inspect(f.rival)}>
          <Logo id={f.rival} />
          <span>
            <b>
              {label(f.rival)} · {r.title}
            </b>
            <small>
              {p
                ? '因我方' + triggers[p.cause] + '，将在 ' + (p.at - g.month) + ' 个月后反击。'
                : f.coolUntil > g.month
                  ? '调整中，' + (f.coolUntil - g.month) + ' 个月后可再次反击。'
                  : '主要对手会根据你的决策反击。'}
              {r.text}
            </small>
          </span>
          <ChevronRight size={15} />
        </button>
      </section>
      <section>
        <h3>
          本代决策 <small>{money(me.cash)} 可用</small>
        </h3>
        {f.move === null ? (
          <>
            <p className="frontNote">每代只能选一次，也可以保留机会。抢跑可能引来反击。</p>
            <div className="frontChoices">
              {maneuvers.map((name, i) => {
                const { cost, issue } = maneuverQuote(g, i)
                return (
                  <button key={i} onClick={() => choose(i)} aria-pressed={i === pick}>
                    <span>
                      <strong>{name}</strong>
                      <b>{(cost < 0 ? '+' : '−') + money(Math.abs(cost))}</b>
                    </span>
                    <small>{copy[i]}</small>
                    {issue && <em>{issue}</em>}
                  </button>
                )
              })}
            </div>
            <button
              className="main frontConfirm"
              disabled={!!quote.issue}
              onClick={() => send({ type: 'maneuver', choice: pick })}
            >
              {quote.issue ?? '确定' + maneuvers[pick]}
              <ArrowRight size={17} />
            </button>
          </>
        ) : (
          <div className="frontDone" role="status">
            <b>
              <Check size={17} />已{maneuvers[f.move]}
            </b>
            <p>{f.move === 1 && result ? '首发失败，已赔付 $' + rules.breach + 'M。' : copy[f.move]}</p>
            <p>第 {me.tier + 2} 代重新开放决策。</p>
            <button className="main" onClick={() => go(f.move === 2 ? 14 : 0)}>
              {f.move === 2 ? '查看科研' : '调整训练'}
              <ArrowRight size={16} />
            </button>
          </div>
        )}
        <p className="frontNote">
          我方已有 {f.firsts.filter((x) => x.id === me.id).length} 次首发 ·{' '}
          {f.honors.filter((x) => x?.id === me.id).length} 项首创{bonus ? ' · 推荐 +' + bonus + '%' : ''}
        </p>
      </section>
    </div>
  )
}
export function RaceDesk(props: DeskProps) {
  const [tab, select] = useState(0)
  return (
    <div className="frontDesk">
      <Tabs
        tabs={[
          <>
            <Flag size={16} />
            首发争夺
          </>,
          <>
            <Trophy size={16} />
            科研突破
          </>,
          <>
            <ClipboardList size={16} />
            战报与对手
          </>,
        ]}
        index={tab}
        select={select}
      />
      {tab === 0 ? (
        <First {...props} />
      ) : tab === 1 ? (
        <Breakthroughs {...props} />
      ) : (
        <Signals {...props} />
      )}
      <FinishLink game={props.game} go={props.go} />
      <div className="industryRow">
        <SupplyLink game={props.game} open={() => props.go(22)} />
        <IndustryLink game={props.game} go={props.go} />
      </div>
      <div className="frontFoot">
        <Swords size={15} />
        架空推演 · 对手行动与赛事结果仅为游戏设定
      </div>
    </div>
  )
}
