import { useState } from 'react'
import {
  ArrowRight,
  Atom,
  CalendarDays,
  CalendarClock,
  ChevronRight,
  CircleDollarSign,
  Cpu,
  Flag,
  Globe2,
  List,
  Pause,
  ScanEye,
  Telescope,
  UsersRound,
  X,
} from 'lucide-react'
import { calendar, horizon, type CalendarEntry } from '../simulation/calendar.ts'
import { stamp, type Game } from '../simulation/game.ts'
import desk from '../../assets/runtime/calendar/calendar-1.webp'
import { tone } from './DecisionKit.tsx'
import { Logo } from './Logo.tsx'
import './calendar.css'

const themes = {
  science: [Telescope, '#68ecbd', '科技树'],
  industry: [Atom, '#dd8444', '技术革命'],
  clients: [Globe2, '#73ac67', '全球客户'],
  crew: [UsersRound, '#ffcb76', '人才争夺'],
  supply: [Cpu, '#ffcb76', '芯片竞价'],
  plant: [Cpu, '#b9a0ff', '算力中心'],
  lease: [Globe2, '#7dcbee', '区域竞价'],
  model: [Atom, '#66e2f2', '模型研发'],
  team: [UsersRound, '#ffbc73', '人才招募'],
  peer: [ScanEye, '#ff90ac', '竞赛情报'],
  capital: [CircleDollarSign, '#ff9a79', '资本融资'],
  finish: [Flag, '#ffda7a', '实验室排名'],
} as const
type Props = {
  game: Game
  speed: number
  watch: number | null
  until: number | null
  plan: (month: number | null) => void
  visit: (item: CalendarEntry) => void
}

export function Calendar({ game, speed, watch, until, plan, visit }: Props) {
  const [filter, select] = useState<number | null>(null)
  const rows = calendar(game, watch)
  const now = game.month
  const dates = Array.from({ length: horizon(game) - now }, (_, i) => now + i + 1)
  const matters = filter === null ? rows : rows.filter((e) => e.month === filter)
  const next = rows.find((e) => e.month > (filter ?? now))?.month
  const goal = filter ?? until ?? next ?? horizon(game)
  return (
    <div className="calendar">
      <section className="planner">
        <div className="plannerNow">
          <div>
            <small>
              <CalendarDays size={15} />
              当前月份
            </small>
            <strong>{stamp(now)}</strong>
          </div>
          <img src={desk} alt="" width="688" height="512" />
        </div>
        <div className="plannerTop">
          <b>
            {until ? (
              <>
                <CalendarClock size={17} />
                {stamp(until)} 暂停
              </>
            ) : (
              '点选月份'
            )}
          </b>
          {until !== null && (
            <button className="cancelStop" onClick={() => plan(null)}>
              <X size={14} />
              取消计划
            </button>
          )}
        </div>
        <div className="plannerGrid" role="group" aria-label="选择停止月份">
          {dates.map((month) => {
            const due = rows.filter((e) => e.month === month)
            const types = Array.from(new Set(due.map((e) => e.kind)))
            return (
              <button
                key={month}
                data-month={month}
                aria-pressed={filter === month}
                aria-label={
                  stamp(month) + ' · ' + due.length + ' 项' + (month === until ? ' · 计划暂停' : '')
                }
                data-upcoming={due.length > 0}
                onClick={() => select(month === filter ? null : month)}
              >
                <b>{stamp(month)}</b>
                <span>
                  {types.map((k) => (
                    <i key={k} style={tone(themes[k][1])} />
                  ))}
                  {month === until && <Pause size={10} fill="currentColor" />}
                </span>
              </button>
            )
          })}
        </div>
        <div className="plannerAction">
          <button className="main" data-goal={goal} onClick={() => plan(goal)}>
            <span>{speed}×</span>推进至 {stamp(goal)}
            <ArrowRight size={18} />
          </button>
          <small>到月自动暂停。沿途的发布与决策仍需你处理。</small>
        </div>
      </section>
      <section className="timetable">
        <div className="eventsTop">
          <h3 aria-live="polite">
            <List size={18} />
            {filter === null ? '全部日程' : stamp(filter)}
            <span>{matters.length}</span>
          </h3>
          {filter !== null && (
            <button onClick={() => select(null)} className="clearDate">
              全部日程
            </button>
          )}
        </div>
        <div className="dateRows" key={filter ?? 'all'}>
          {matters.map((item, i) => {
            const [Icon, color, name] = themes[item.kind]
            const panel = item.kind === 'finish' && game.front ? '决胜路线' : name
            const month = item.month
            const same = matters[i - 1]?.month === month
            return (
              <button
                key={i}
                data-when={month}
                data-kind={item.kind}
                style={tone(color)}
                aria-label={
                  stamp(month) + ' ' + item.title + (item.estimated ? ' · 预估' : '') + ' · 打开' + panel
                }
                title={'打开' + panel}
                onClick={() => visit(item)}
              >
                <time aria-hidden="true" data-now={month === now}>
                  {same ? '' : month === now ? '本月' : stamp(month)}
                </time>
                <span className="eventSymbol">
                  {item.kind === 'peer' ? <Logo id={item.lab} /> : <Icon size={18} />}
                </span>
                <span className="eventSummary">
                  <b>
                    {item.title}
                    {item.estimated && <em>预估</em>}
                  </b>
                  <small>{item.note}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            )
          })}
          {!matters.length && (
            <div className="quietMonth">
              <CalendarDays size={36} />
              <b>本月没有已知日程</b>
              {next !== undefined && (
                <button onClick={() => select(next)}>
                  下个日程 · {stamp(next)} <ChevronRight size={15} />
                </button>
              )}
            </div>
          )}
        </div>
        <small>按现有安排推算。预估会随配置、资金和同行行动改变。</small>
      </section>
    </div>
  )
}
