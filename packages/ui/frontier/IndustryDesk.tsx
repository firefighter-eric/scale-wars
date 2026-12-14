import { useState, type CSSProperties } from 'react'
import {
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  ChartNoAxesCombined,
  ChevronRight,
  Coins,
  Cpu,
  FolderGit2,
  Gauge,
  HandCoins,
  History,
  Lightbulb,
  MessageSquareText,
  Orbit,
  Telescope,
  TrendingDown,
  Workflow,
} from 'lucide-react'
import { shifts, cycleRules as rules, agreement } from '../../../content/frontier/cycles.ts'
import { labs } from '../../../content/labs.ts'
import {
  activation,
  current,
  expiration,
  pending,
  qualifies,
  readings,
} from '../../simulation/frontier/cycles.ts'
import type { Wave } from '../../simulation/frontier/schema.ts'
import { money, market, stamp } from '../../simulation/game.ts'
import { Logo } from '../Logo.tsx'
import { Tabs, type DeskProps } from './RaceDesk.tsx'
const icons = [MessageSquareText, FolderGit2, Cpu, TrendingDown, Lightbulb, Workflow]
function badge(kind: number) {
  return { '--signal': shifts[kind]!.hue } as CSSProperties
}
const labels = (w: Wave) => [agreement[0], shifts[w.kind]!.offer, shifts[w.kind]!.shield]
export function IndustryLink({ game: g, go }: Pick<DeskProps, 'game' | 'go'>) {
  const w = current(g)
  return (
    <button className="supplyLink industryLink" onClick={() => go(27)} aria-label="技术革命">
      <Orbit size={19} />
      <b>技术革命</b>
      <span>
        {w
          ? shifts[w.kind]!.name +
            ' · ' +
            (pending(g) ? '还剩 ' + (activation(w) - g.month) + ' 个月' : '进行中')
          : g.front.cycles.length + ' / ' + shifts.length + ' · 查看行业信号'}
      </span>
      <ChevronRight size={16} />
    </button>
  )
}
function Spotlight({ kind, status }: { kind: number; status: string }) {
  const s = shifts[kind]!,
    Icon = icons[kind]!
  return (
    <div className="edition" style={badge(kind)}>
      <div>
        <small>{status}</small>
        <h2>{s.name}</h2>
        <p>{s.line}</p>
      </div>
      <div className="seal" aria-hidden="true">
        <Icon size={38} strokeWidth={1.6} />
      </div>
    </div>
  )
}
function Brief(props: DeskProps & { wave: Wave }) {
  const { game: g, wave: w, send, go, study, inspect } = props
  const me = g.labs[g.player]!,
    s = shifts[w.kind]!,
    plan = w.plans[g.player]!,
    soon = !!pending(g)
  const [choice, set] = useState(1)
  const a = qualifies(g, w.kind, me),
    paid = plan === 1 && w.met.includes(g.player)
  const due = activation(w),
    left = soon ? due - g.month : expiration(w) - g.month
  const alt = { ...g, front: { ...g.front, cycles: g.front.cycles.slice(0, -1) } }
  const extra = market(g)[g.player]!.net - market(alt)[g.player]!.net
  const target = [23, 23, 1, 3, 23, 26][w.kind]!
  const show = ['磨炼易用性', '安排开源发布', '调整运行模式', '检查定价', '调整推理路线', '争夺客户'][
    w.kind
  ]!
  const elapsed = soon ? '预告 · ' + stamp(due) + ' 启动' : stamp(due) + ' 起 · 生效中'
  return (
    <>
      <div className="frontGrid cycleBrief">
        <section>
          <Spotlight kind={w.kind} status={elapsed} />
          <div>
            <h3>
              为什么现在发生<small>还剩 {left} 个月</small>
            </h3>
            <p>
              {s.signal}达到{' '}
              <b>
                {w.value}
                {s.unit}
              </b>
              ，触发线 {s.target}
              {s.unit}。
            </p>
          </div>
          <p>{s.impact}</p>
          <div className={'eligibility ' + (a ? 'ready' : '')}>
            <BadgeCheck size={18} />
            <div>
              <b>{a ? '目前达标' : '目前未达标'}</b>
              <p>{s.test}</p>
            </div>
          </div>
          <div className="cycleLinks">
            <button onClick={() => go(target)}>
              {show}
              <ArrowUpRight size={15} />
            </button>
            {w.kind !== 1 && (
              <button onClick={() => study(s.tech)}>
                相关研究
                <ArrowUpRight size={15} />
              </button>
            )}
          </div>
        </section>
        <section>
          {soon && plan === -1 ? (
            <>
              <h3>
                怎么应对<small>可用 {money(me.cash)}</small>
              </h3>
              <div className="frontChoices cycleChoices">
                {[1, 2, 0].map((n) => {
                  const Icon = [Telescope, ChartNoAxesCombined, HandCoins][n]!
                  return (
                    <button key={n} aria-pressed={choice === n} onClick={() => set(n)}>
                      <span>
                        <strong>
                          <Icon size={16} />
                          {labels(w)[n]}
                        </strong>
                        <b>
                          {n === 1
                            ? '−' + money(s.stake)
                            : n === 2
                              ? '+' + money(rules.stipend)
                              : '免费'}
                        </b>
                      </span>
                      <small>
                        {n === 1
                          ? '立刻付款。启动时达标，获 ' +
                            money(rules.payout) +
                            ' 和 65% 额外需求。失手则需求减少 10%。'
                          : n === 2
                            ? '启动时领保底金，免受行业惩罚，代价是让出 18% 需求。'
                            : '不签协议。保留现金，直接承受行业变化。'}
                      </small>
                    </button>
                  )
                })}
              </div>
              <button
                className="main confirmCycle"
                disabled={choice === 1 && me.cash < s.stake}
                onClick={() => send({ type: 'respond', plan: choice })}
              >
                {choice === 1 && me.cash < s.stake ? '现金不足' : '确认 · ' + labels(w)[choice]}
              </button>
              <p className="frontNote">
                签下即锁定。到期未选则独立经营，行业影响持续 {rules.duration} 个月。
              </p>
            </>
          ) : (
            <>
              <h3>
                {soon ? '已锁定应对' : '本期结果'}
                <small>
                  {stamp(soon ? due : expiration(w))} {soon ? '启动' : '结束'}
                </small>
              </h3>
              <div className="pressClip cycleResult">
                <small>我方行动</small>
                <h2>{labels(w)[plan]}</h2>
                <p>
                  {soon
                    ? '启动时按当时条件结算奖励。'
                    : plan === 1
                      ? paid
                        ? '如约达标，已收到推广款。额外需求 +65%。'
                        : '未达标，额外需求 −10%。'
                      : plan === 2
                        ? '保底金已到账，需求 −18%。'
                        : '按行业规则经营。'}
                </p>
                {w.catchup.includes(me.id) && <b>获得追赶机会 · 训练加速</b>}
              </div>
              {!soon && (
                <div className="cycleDelta">
                  <Coins size={19} />
                  <span>
                    行业对本月净收入的影响<small>保持阵容和定价不变，扣除一次性款项后估算</small>
                  </span>
                  <strong style={{ color: extra >= 0 ? 'var(--gain)' : 'var(--loss)' }}>
                    {extra >= 0 ? '+' : ''}
                    {money(extra)}
                  </strong>
                </div>
              )}
              <p className="frontNote">推广资格在启动时确定，行业加成随产品和经营状态逐月变化。</p>
            </>
          )}
          <div className="otherPlans">
            {w.plans
              .map((plan, id) => ({ plan, id }))
              .filter((r) => r.id !== g.player && r.plan > 0)
              .map(({ plan, id }) => (
                <button
                  key={id}
                  title={labs[id]!.name + ' · ' + labels(w)[plan]}
                  onClick={() => inspect(id)}
                >
                  <Logo id={id} />
                  {agreement[plan]}
                </button>
              ))}
          </div>
        </section>
      </div>
    </>
  )
}

function Signals({ game: g, study, go }: DeskProps) {
  const rows = readings(g)
  const [index, set] = useState(rows.find((r) => !r.previous)?.kind ?? 0)
  const s = shifts[index]!,
    r = rows[index]!
  return (
    <div className="frontGrid">
      <section>
        <h3>
          行业信号<small>{stamp(g.month)}</small>
        </h3>
        <div className="signals">
          {rows.map(({ kind, value, previous, ratio }) => {
            const Icon = icons[kind]!,
              s = shifts[kind]!
            return (
              <button
                key={kind}
                style={badge(kind)}
                aria-pressed={index === kind}
                onClick={() => set(kind)}
              >
                <Icon size={22} />
                <div>
                  <b>{s.name}</b>
                  <i>
                    <i style={{ width: Math.min(100, ratio * 100) + '%' }} />
                  </i>
                </div>
                <small>{previous ? '已触发' : value + ' / ' + s.target}</small>
              </button>
            )
          })}
        </div>
      </section>
      <section>
        <Spotlight
          kind={index}
          status={
            r.previous ? stamp(r.previous.month) + ' 预告' : r.ratio >= 1 ? '已过触发线' : '尚未触发'
          }
        />
        <p>
          {s.signal}需要达到 {s.target}
          {s.unit}，目前 {r.value}
          {s.unit}。
        </p>
        <p>{s.impact}</p>
        <p>
          <b>达标要求</b>　{s.test}
        </p>
        <button className="supplyLink" onClick={() => (index === 1 ? go(23) : study(s.tech))}>
          {index === 1 ? '模型工坊' : '查看相关研究'}
          <ChevronRight size={17} />
        </button>
        <p className="frontNote">
          从 {stamp(rules.first)}{' '}
          起，每次只发生一种变化。同月过线时优先选择超出比例最大的信号，每项仅一次。预告后有{' '}
          {rules.notice} 个月准备。
        </p>
      </section>
    </div>
  )
}
export function IndustryDesk(props: DeskProps) {
  const { game: g } = props,
    w = current(g),
    story = g.front.cycles
  const [tab, set] = useState(w ? 0 : 1)
  return (
    <div className="frontDesk cycleDesk">
      <Tabs
        tabs={[
          <>
            <BookOpen size={16} />
            本期特刊
          </>,
          <>
            <Gauge size={16} />
            行业信号
          </>,
          <>
            <History size={16} />
            大事记
          </>,
        ]}
        index={tab}
        select={set}
      />
      {tab === 0 ? (
        w ? (
          <Brief {...props} wave={w} />
        ) : (
          <div className="quietEdition">
            <Telescope size={38} />
            <h3>行业平稳</h3>
            <p>关注新模型的评测、开放程度与全球机房规模。越过触发线的信号会改变所有实验室的经营环境。</p>
            <button className="main" onClick={() => set(1)}>
              追踪行业信号
            </button>
          </div>
        )
      ) : tab === 1 ? (
        <Signals {...props} />
      ) : (
        <div className="cycleArchive">
          {story.length === 0 && (
            <p>还没有行业变化。信号达到触发线后，广场将为每次变化点亮一座纪念碑。</p>
          )}
          {[...story].reverse().map((x) => {
            const s = shifts[x.kind]!,
              Icon = icons[x.kind]!,
              pre = g.month < activation(x)
            return (
              <article key={x.kind} style={badge(x.kind)}>
                <Icon size={24} />
                <div>
                  <small>
                    {stamp(x.month)} · {s.signal} {x.value}
                    {s.unit}
                  </small>
                  <h3>{s.name}</h3>
                  <p>
                    {x.plans[g.player] === -1 ? '待决策' : labels(x)[x.plans[g.player]!]} ·{' '}
                    {pre
                      ? '预告中'
                      : (x.met.includes(g.player) ? '启动时达标' : '未达标') +
                        ' · ' +
                        x.met.length +
                        ' 家达标'}
                  </p>
                </div>
                <button onClick={() => props.inspect(x.source)} title="代表实验室">
                  <Logo id={x.source} />
                  {labs[x.source]!.name}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
