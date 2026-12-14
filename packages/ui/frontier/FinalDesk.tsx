import { useState } from 'react'
import {
  ArrowUpRight,
  Atom,
  Check,
  ChevronRight,
  Circle,
  Clock3,
  Flag,
  Gauge,
  Handshake,
  Landmark,
  Medal,
  Network,
  Radio,
  Telescope,
  Trophy,
  Zap,
} from 'lucide-react'
import { finalRules as r, paths, finalPlays } from '../../../content/frontier/finale.ts'
import { metrics } from '../../../content/frontier/release.ts'
import { labs } from '../../../content/labs.ts'
import { market, money, stamp } from '../../simulation/game.ts'
import {
  finishBoard,
  standing,
  tieBreak,
  used,
  quoteFinal,
  type Standing,
} from '../../simulation/frontier/finale.ts'
import { moveText } from '../../simulation/frontier/story.ts'
import { percent, signed } from '../DecisionKit.tsx'
import { Tabs, type DeskProps } from './RaceDesk.tsx'
import { Logo } from '../Logo.tsx'
const icons = [Atom, Network, Gauge, Landmark]
const launches = [Zap, Handshake, Radio]
const name = (id: number) => labs[id]!.name
const eta = (n: number) => (Number.isFinite(n) ? '预计 ' + n + ' 个月' : '准备中')
type Checkpoint = [string, string, boolean, number]
function steps(row: Standing, kind: number): Checkpoint[] {
  const { l, record, quality, review, adoption, research, efficiency, accounts, ledger, finance } = row
  switch (kind) {
    case 0:
      return [
        ['已发布能力', l.score + ' / ' + r.score, l.score >= r.score, 23],
        ['复现加速 · 非必需', quality + ' / ' + r.quality, quality >= r.quality, 23],
      ]
    case 1:
      return [
        ['累计开源', record.opens + ' / ' + r.editions + ' 代', record.opens >= r.editions, 23],
        [
          '最新完整版开源',
          !review ? '尚未发布' : review.lite ? '轻量版' : review.open ? '已开放' : '商业版',
          !!review?.open && !review.lite,
          23,
        ],
        [
          '本代可靠性',
          (review?.metrics[2] ?? 0) + ' / ' + r.trust,
          (review?.metrics[2] ?? 0) >= r.trust,
          23,
        ],
        ['工具调用', research ? '已研究' : '查看路线', research, 14],
        ['有效覆盖', percent(adoption) + ' / ' + r.adoption + '%', adoption >= r.adoption, 3],
      ]
    case 2:
      return [
        ['累计交付', ledger.delivered + ' / ' + r.invoices, ledger.delivered >= r.invoices, 26],
        ['当前可交付', accounts + ' / ' + r.accounts + ' 单', accounts >= r.accounts, 26],
        ['模型效率', efficiency + ' / ' + r.efficiency, efficiency >= r.efficiency, 23],
        ['低价普及', l.price === 0 ? '已采用' : '需调价', l.price === 0, 3],
        ['月净额非负', signed(finance.net), finance.net >= 0, 4],
      ]
    default:
      return [
        ['市场份额', percent(finance.share) + ' / ' + r.control + '%', finance.share >= r.control, 3],
        ['结算现金', money(l.cash) + ' / $' + r.reserve + 'M', l.cash >= r.reserve, 4],
      ]
  }
}
type Props = DeskProps & { me: Standing; board: Standing[] }
function Route({ me, game: g, go, study, send, actions }: Props & { actions: () => void }) {
  const focus = g.front.finish.focus
  const [selected, pick] = useState(focus)
  const path = paths[selected]!,
    row = me.routes[selected]!,
    clock = row.points + ' / ' + row.need + ' ' + path.unit
  const jump = (n: number) => (n === 14 ? study('tools') : go(n))
  return (
    <div className="frontGrid routePicker">
      <section>
        <h3>
          四条胜利路线<small>完成任意一条即可</small>
        </h3>
        <div className="routeCards">
          {me.routes.map(({ kind, points, need, ok, eta: n }) => {
            const Icon = icons[kind]!,
              p = paths[kind]!
            return (
              <button key={kind} aria-pressed={kind === selected} onClick={() => pick(kind)}>
                <Icon size={21} />
                <span>
                  <b>
                    {p.name}{' '}
                    {kind === focus && <Flag size={13} fill="currentColor" aria-label="正在追踪" />}
                  </b>
                  <small>{ok ? eta(n) : p.story}</small>
                  <span className="finalMeter">
                    {Array.from({ length: need }, (_, i) => (
                      <i key={i} className={points > i ? 'earned' : ''} />
                    ))}
                  </span>
                </span>
                <strong>
                  {points}/{need}
                </strong>
              </button>
            )
          })}
        </div>
        <p className="frontNote">所有路线同时计算，追踪只改变总部提示。月结核算，连续目标中断会归零。</p>
        <div className="cycleLinks">
          <button onClick={() => go(7)}>
            开局指南
            <ArrowUpRight size={15} />
          </button>
          <button onClick={() => go(21)}>
            全球竞赛
            <ArrowUpRight size={15} />
          </button>
        </div>
      </section>
      <section>
        <div className="pressClip">
          <small>{clock}</small>
          <h2>{path.name}</h2>
          <p>{path.objective}</p>
        </div>
        <div className="checkGoals">
          {steps(me, selected).map(([title, v, ok, to]) => (
            <button key={title} onClick={() => jump(to)}>
              {ok ? <Check size={16} /> : <Circle size={13} />}
              <span>{title}</span>
              <b>{v}</b>
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
        <p className="frontNote">
          {me.hold
            ? '受公开挑战影响，暂不增加进度。'
            : !row.ok
              ? '点任一条件可直接前往调整。'
              : !row.qualified
                ? '份额已达标，尚需储备现金。'
                : '下月预计推进 ' + row.add + ' ' + path.unit + '。'}
          {selected === 1 && me.ally ? '已计入盟友的开放覆盖。' : ''}
        </p>
        <div className="finalButtons">
          <button className="main" onClick={() => jump(path.page)}>
            {path.cta}
            <ArrowUpRight size={17} />
          </button>
          <button
            className="pinRoute"
            disabled={selected === focus}
            onClick={() => send({ type: 'goal', path: selected })}
          >
            <Flag size={16} />
            {selected === focus ? '已追踪' : '追踪路线'}
          </button>
        </div>
        {g.front.finish.start && (
          <button className="supplyLink" onClick={actions}>
            查看终局行动
            <ChevronRight size={16} />
          </button>
        )}
      </section>
    </div>
  )
}
function Rivals({ game: g, board, inspect }: Props) {
  const f = g.front.finish
  return (
    <div className="frontGrid finalBoard">
      <section>
        <h3>
          谁最接近胜利<small>按本月条件估算</small>
        </h3>
        <div className="countdown">
          {board.map(({ l, best, hold }) => {
            const p = paths[best.kind]!
            return (
              <button key={l.id} data-own={g.player === l.id} onClick={() => inspect(l.id)}>
                <Logo id={l.id} />
                <span>
                  <b>{name(l.id)}</b>
                  <small>
                    {hold ? '复核中' : p.name} · {best.points}/{best.need}
                  </small>
                </span>
                <strong>{eta(best.eta)}</strong>
                <ChevronRight size={14} />
              </button>
            )
          })}
        </div>
      </section>
      <section>
        <h3>
          终局动态<small>{stamp(g.month)}</small>
        </h3>
        <div className="finishLog">
          {f.moves.length ? (
            [...f.moves].reverse().map((m) => (
              <article key={m.lab}>
                <small>
                  {stamp(m.at)} ·{' '}
                  {m.kind === 2
                    ? m.closed
                      ? '回应成功'
                      : g.month < m.at + r.freeze
                        ? '复核中'
                        : '复核结束'
                    : g.month < m.at + r.duration
                      ? '生效中'
                      : '已结束'}
                </small>
                <p>{moveText(m)}</p>
              </article>
            ))
          ) : (
            <p>暂无实验室使用终局行动。</p>
          )}
        </div>
        <h3>同月达标如何裁决</h3>
        <p>先比较模型能力，其次比较当月结算份额、现金。完全相同按阵营顺序。多线达标只记第一项。</p>
        <p className="frontNote">
          十年期满若仍无人胜出，按能力（最多 100 分）、份额（最多 40 分）、开源（每代 4 分，上限
          20）、交付（每 5 单 1 分，上限 20）相加。再比较能力、现金和阵营顺序。
        </p>
      </section>
    </div>
  )
}

function Moves({ game: g, me, board, send, go }: Props) {
  const f = g.front.finish,
    own = used(g),
    s = f.start
  const [choice, choose] = useState(0)
  const [pick, set] = useState(-1)
  const play = finalPlays[choice]!
  const peers = board.filter((row) => row.l.id !== g.player)
  const candidate = peers.find((row) => !quoteFinal(g, choice, row.l.id).issue)
  const other = pick >= 0 ? pick : (candidate?.l.id ?? peers[0]?.l.id ?? g.player)
  const target = choice === 0 ? g.player : other
  const q = quoteFinal(g, choice, target),
    peer = board.find((x) => x.l.id === target)
  const ally = me.ally
  return (
    <div className="frontGrid finalMoves">
      <section>
        {own ? (
          <>
            <div className="pressClip">
              <small>{stamp(own.at)} · 终局行动已使用</small>
              <h2>{finalPlays[own.kind]!.name}</h2>
              <p>{moveText(own)}</p>
            </div>
            <p>{finalPlays[own.kind]!.detail}</p>
            {own.kind === 1 ? (
              <p>
                {ally
                  ? '合作伙伴 ' + name(ally.id) + ' · 至 ' + stamp(own.at + r.duration)
                  : '联盟已到期或盟友已退出。'}
              </p>
            ) : own.kind === 2 ? (
              <p>
                {own.closed
                  ? '对方已发布新模型回应。'
                  : g.month >= own.at + r.freeze
                    ? '复核已经结束。'
                    : '最晚于 ' + stamp(own.at + r.freeze) + ' 恢复计时。'}
              </p>
            ) : (
              <p>
                {g.month >= own.at + r.duration
                  ? '冲刺已结束。'
                  : '截至 ' + stamp(own.at + r.duration) + ' 的月结生效。'}
              </p>
            )}
            <button className="supplyLink" onClick={() => go(23)}>
              查看模型评测
              <ChevronRight size={16} />
            </button>
          </>
        ) : (
          <>
            <h3>
              一局仅一次<small>可用 {money(me.l.cash)}</small>
            </h3>
            <div className="frontChoices finishingOptions">
              {finalPlays.map((p, i) => {
                const Icon = launches[i]!
                return (
                  <button
                    key={i}
                    aria-pressed={choice === i}
                    onClick={() => {
                      choose(i)
                      set(-1)
                    }}
                  >
                    <span>
                      <strong>
                        <Icon size={17} />
                        {p.name}
                      </strong>
                      <b>{money(p.cost)}</b>
                    </span>
                    <small>{p.detail}</small>
                  </button>
                )
              })}
            </div>
            {!s && (
              <p className="frontNote">
                任一实验室能力达 {r.signalScore}、累计开源 {r.signalOpen} 代、交付 {r.signalDeliver}{' '}
                次、发布五代且份额达 {r.signalShare}%，或直接达成 {r.control}%
                份额，即于月结进入决胜阶段。
              </p>
            )}
          </>
        )}
      </section>
      <section>
        {own ? (
          <>
            <h3>其他实验室</h3>
            <div className="finishLog">
              {f.moves.length === 1 ? (
                <p>同行暂未行动。</p>
              ) : (
                f.moves
                  .filter((m) => m !== own)
                  .map((m) => (
                    <article key={m.lab}>
                      <small>{stamp(m.at)}</small>
                      <b>{moveText(m)}</b>
                    </article>
                  ))
              )}
            </div>
          </>
        ) : (
          <>
            {choice === 0 ? (
              <>
                <div className="pressClip">
                  <small>全力冲刺 · 立刻生效</small>
                  <h2>
                    训练 {Math.floor(me.l.progress)}% →{' '}
                    {Math.min(100, Math.floor(me.l.progress) + r.boost)}%
                  </h2>
                  <p>
                    当前能力 {me.l.score}。能力跨过 {r.score}{' '}
                    之后，冲刺才提供额外验证。把握时机，避免过早消耗。
                  </p>
                </div>
                <p>冲刺期间更难守住用户份额。提前发布还可能撞上另一家实验室的挑战。</p>
              </>
            ) : (
              <>
                <h3>
                  {choice === 1 ? '选择盟友' : '选择挑战对象'}
                  <small>按当前胜出时间排序</small>
                </h3>
                <div className="opponentPicks">
                  {peers.map((row) => {
                    const id = row.l.id,
                      quote = quoteFinal(g, choice, id)
                    return (
                      <button
                        key={id}
                        data-target={id}
                        aria-pressed={target === id}
                        onClick={() => set(id)}
                      >
                        <Logo id={id} />
                        <span>
                          <b>{name(id)}</b>
                          <small>{quote.issue ?? eta(row.best.eta)}</small>
                        </span>
                      </button>
                    )
                  })}
                </div>
                {peer && (
                  <div className="targetSummary">
                    <h3>
                      {name(target)}
                      <small>能力 {peer.l.score}</small>
                    </h3>
                    <p>
                      {choice === 1
                        ? '可靠性 ' +
                          (peer.review?.metrics[2] ?? 0) +
                          ' · ' +
                          (peer.review?.open
                            ? '可贡献 ' + percent(peer.finance.share * r.reach) + ' 有效覆盖'
                            : '目前未开放模型，暂不贡献覆盖') +
                          '。对方也将获得你的支持。'
                        : q.best
                          ? '最佳对比项为' +
                            metrics[q.best.metric] +
                            '。我方 ' +
                            q.best.bar +
                            ' 分，对方 ' +
                            (q.best.bar - q.best.diff) +
                            ' 分。'
                          : '需要双方的公开评测。'}
                    </p>
                  </div>
                )}
              </>
            )}
            <button
              className="main signFinal"
              disabled={!!q.issue}
              onClick={() => send({ type: 'final', move: choice, target })}
            >
              {q.issue ?? '支付 ' + money(play.cost) + ' · 确认' + play.name}
            </button>
            <p className="frontNote">
              行动不可撤回。联盟占用双方的行动机会。即使已行动，也可在受挑战时用新一代成绩回应。
            </p>
          </>
        )}
      </section>
    </div>
  )
}
export function Finale(props: DeskProps) {
  const { game: g, go } = props,
    table = market(g),
    board = finishBoard(g, table),
    f = g.front.finish
  const me = board.find((row) => row.l.id === g.player) ?? standing(g, g.player, table)
  const leader = board[0] ?? me
  const [tab, set] = useState(0)
  const all = { ...props, me, board }
  const hold = me.hold
  const first = f.start
  const rival = board.find((row) => row.l.id !== g.player)
  const tie =
    rival && Number.isFinite(me.best.eta) && me.best.eta === rival.best.eta
      ? tieBreak(
          me.l,
          rival.l,
          table.map((row) => row.share),
        )
      : null
  return (
    <div className="frontDesk finalDesk">
      <div className="finishHeadline">
        <div className="finishAvatar">{first ? <Logo id={leader.l.id} /> : <Telescope size={26} />}</div>
        <span>
          <small>
            {first
              ? '决胜阶段 · ' + stamp(first.month) + ' 由 ' + name(first.id) + ' 触发'
              : '从 2017 年出发 · 十年限时竞赛'}
          </small>
          <h2>
            {first ? name(leader.l.id) + ' · ' + paths[leader.best.kind]!.name : '选择一家实验室的未来'}
          </h2>
        </span>
        <button onClick={() => set(2)}>
          <Clock3 size={17} />
          {first ? eta(leader.best.eta) : '还剩 ' + (120 - g.month) + ' 个月'}
          <ChevronRight size={14} />
        </button>
      </div>
      {tie && rival && tab === 0 && (
        <button className="onTrial photoFinish" onClick={() => set(used(g) ? 2 : 1)}>
          <span>
            预计与 {name(rival.l.id)} 同月达标。按当前{tie.criterion}，{tie.order < 0 ? '我方' : '对方'}
            优先
            {tie.criterion === '模型能力'
              ? '（我方 ' + me.l.score + '，对方 ' + rival.l.score + '）'
              : ''}
            。
          </span>
          <b>
            {used(g) ? '查看预估' : '终局行动'}
            <ChevronRight size={16} />
          </b>
        </button>
      )}
      {hold && (
        <button className="onTrial" onClick={() => go(23)}>
          {name(hold.lab)} 发起挑战。{hold.at + r.freeze - g.month} 个月后恢复进度，提前发布
          {metrics[hold.metric]}至少 {hold.bar} 分的模型可立即解除。
          <ChevronRight size={16} />
        </button>
      )}
      <Tabs
        tabs={[
          <>
            <Trophy size={16} />
            胜利路线
          </>,
          <>
            <Zap size={16} />
            终局行动
          </>,
          <>
            <Medal size={16} />
            胜负预估
          </>,
        ]}
        index={tab}
        select={set}
      />
      {tab === 0 ? (
        <Route {...all} actions={() => set(1)} />
      ) : tab === 1 ? (
        <Moves {...all} />
      ) : (
        <Rivals {...all} />
      )}
    </div>
  )
}
export function FinishLink({ game: g, go }: Pick<DeskProps, 'game' | 'go'>) {
  const f = g.front.finish,
    p = paths[f.focus]!
  return (
    <button className="supplyLink finishLink" onClick={() => go(28)}>
      <Trophy size={16} />
      <b>决胜路线</b>
      <span>
        {p.name} · {f.counts[g.player]!.points[f.focus]}/{p.need} {p.unit}
      </span>
      <ChevronRight size={16} />
    </button>
  )
}
