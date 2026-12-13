import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Trophy, CalendarDays } from 'lucide-react'
import { labs } from '../../content/labs.ts'
import { rehearse, type Rehearsal } from '../simulation/launch.ts'
import { money, stamp, type Game } from '../simulation/game.ts'
import { percent } from './DecisionKit.tsx'
import { Logo } from './Logo.tsx'

type Scenario = Rehearsal['paid']
function Branch({ index, trial, player }: { index: number; trial: Scenario; player: number }) {
  const frame = trial.frames[index] ?? trial.last
  const end = frame.end
  const won = end?.winner === player
  return (
    <section
      className="fork"
      data-policy={trial.open ? 'open' : 'paid'}
      data-result={end ? (won ? 'won' : 'lost') : 'playing'}
    >
      <div>
        <b>{trial.open ? '开源发布' : '商业发布'}</b>
        <small>
          {stamp(frame.month)}
          {end ? ' 结算' : ''}
        </small>
      </div>
      <strong>
        {end ? (
          end.winner === -1 ? (
            '现金耗尽'
          ) : (
            <>
              <Trophy size={15} /> {won ? '你获胜' : labs[end.winner]!.name + ' 获胜'}
            </>
          )
        ) : (
          <>
            <CalendarDays size={14} />
            竞赛中
          </>
        )}
      </strong>
      <dl>
        <div>
          <dt>能力</dt>
          <dd>{frame.score}</dd>
        </div>
        <div>
          <dt>份额</dt>
          <dd>{percent(frame.share)}</dd>
        </div>
        <div>
          <dt>现金</dt>
          <dd>{money(frame.cash)}</dd>
        </div>
      </dl>
      <h4>{frame.releases.length ? '模型发布 · ' + frame.releases.length : '本月没有发布'}</h4>
      <ul>
        {frame.releases.map((item) => (
          <li key={item.id}>
            <Logo id={item.id} />
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
      {end && <p>{end.reason}</p>}
    </section>
  )
}
function Track({ trial, span }: { trial: Scenario; span: number }) {
  return (
    <div className="trialTrack" data-policy={trial.open ? 'open' : 'paid'} aria-hidden>
      <span>{trial.open ? '开源' : '商业'}</span>
      <div>
        <div style={{ width: ((trial.frames.length - 1) * 100) / Math.max(span, 1) + '%' }}>
          {trial.frames.map((frame) => (
            <i key={frame.month} data-news={!!frame.releases.length} data-end={!!frame.end} />
          ))}
        </div>
      </div>
    </div>
  )
}
export function Rehearse({ game }: { game: Game }) {
  const current = game.labs[game.player]!.allocation
  const [allocation, set] = useState(current)
  const [cursor, pick] = useState<number | null>(null)
  const result = useMemo(() => rehearse(game, allocation)!, [game, allocation])
  const { span, paid, shared } = result
  const index = Math.min(cursor ?? span, span)
  const select = (i: number) => pick(i === span ? null : i)
  return (
    <div className="trial">
      <div className="futureAllocation">
        <span>后续训练</span>
        {[...new Set([current, 50, 80])].map((r) => (
          <button
            key={r}
            aria-pressed={allocation === r}
            onClick={() => {
              set(r)
              pick(null)
            }}
          >
            {current === r ? '当前 ' : ''}
            {r}%
          </button>
        ))}
      </div>
      <p>保留科研计划，此后商业发布，事件选第二项，不再主动投资。训练占比仅用于推演。</p>
      <div className="forkClock">
        <button onClick={() => select(index - 1)} disabled={!index} aria-label="推演上月">
          <ChevronLeft size={16} />
        </button>
        <span>
          {stamp(game.month + index)}
          <b>{index === 0 ? '本月' : index + ' 个月后'}</b>
        </span>
        <button onClick={() => select(index + 1)} disabled={index === span} aria-label="推演下月">
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="forkTimeline">
        <Track trial={paid} span={span} />
        <Track trial={shared} span={span} />
        <input
          type="range"
          aria-label="推演月份"
          aria-valuetext={stamp(game.month + index)}
          value={index}
          min={0}
          max={span}
          onChange={(e) => select(e.currentTarget.valueAsNumber)}
        />
      </div>
      <div className="forkPair" aria-live="polite">
        <Branch trial={paid} index={index} player={game.player} />
        <Branch trial={shared} index={index} player={game.player} />
      </div>
      <p className="impactRule">
        亮点代表有发布，菱形代表结算。拖动查看每月动态。同行照常投资、调价和开源，实际操作会改变结果。
      </p>
    </div>
  )
}
