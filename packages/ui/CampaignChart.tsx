import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { labs, victory } from '../../content/labs.ts'
import { stamp, money, type Game } from '../simulation/game.ts'
import { level, recorded, milestones, type Metric } from '../simulation/recap.ts'
import { percent } from './DecisionKit.tsx'

const labels = {
  scores: '模型能力',
  shares: '市场份额',
  cash: '现金',
  net: '月净额',
  gpu: '装机',
  team: '人数',
  known: '科研',
}
const standard: Metric[] = ['scores', 'shares', 'cash']
export function CampaignChart({
  game,
  opponent,
  metrics = standard,
  initialMetric,
}: {
  game: Game
  opponent: number
  metrics?: Metric[]
  initialMetric?: Metric
}) {
  const [metric, choose] = useState<Metric>(initialMetric ?? metrics[0]!)
  const series = useMemo(() => recorded(game, metric), [game, metric])
  const [index, set] = useState(-1)
  const id = useId()
  const last = series.length - 1
  const cursor = index === -1 ? last : Math.min(last, index)
  const rivals = (metric === 'scores' || metric === 'shares') && opponent !== game.player
  const main = series.map((p) => level(p, metric, game.player))
  const secondary = rivals ? series.map((p) => level(p, metric, opponent)) : []
  const positive = Math.max(...main, ...secondary, 1)
  const negative = Math.min(...main, ...secondary, 0)
  const x = (i: number) => (last ? 10 + (i * 480) / last : 250)
  const y = (v: number) => 140 - ((v - negative) * 120) / (positive - negative)
  const path = (vs: number[]) =>
    vs.map((v, i) => (i === 0 ? 'M' : 'L') + x(i).toFixed(2) + ' ' + y(v).toFixed(2)).join('')
  const picked = series[cursor]!
  const format = (n: number) =>
    metric === 'shares' ? percent(n) : metric === 'cash' || metric === 'net' ? money(n) : String(n)
  const access =
    stamp(picked.month) +
    ' · ' +
    labs[game.player]!.name +
    ' ' +
    format(main[cursor]!) +
    (rivals ? ' · ' + labs[opponent]!.name + ' ' + format(secondary[cursor]!) : '')
  const moment = milestones(game, series, opponent, metric)
  function move(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const offset = ((e.clientX - rect.left) / rect.width) * 500 - 10
    set(Math.min(last, Math.max(0, Math.round((offset / 480) * last))))
  }
  function key(e: KeyboardEvent) {
    const next: Record<string, number> = {
      ArrowLeft: cursor - 1,
      ArrowRight: cursor + 1,
      ArrowUp: cursor + 1,
      ArrowDown: cursor - 1,
      Home: 0,
      End: last,
    }
    if (next[e.key] === undefined) return
    e.preventDefault()
    e.stopPropagation()
    set(Math.min(last, Math.max(0, next[e.key]!)))
  }
  return (
    <section className="campaignChart">
      <div className="chartTabs">
        {metrics.map((k) => (
          <button
            key={k}
            aria-pressed={metric === k}
            onClick={() => {
              choose(k)
              set(-1)
            }}
          >
            {labels[k]}
          </button>
        ))}
      </div>
      <div className="chartNames">
        <span>
          <i />
          {labs[game.player]!.name} <b>{format(main[cursor]!)}</b>
        </span>
        {rivals && (
          <span>
            <i />
            {labs[opponent]!.name} <b>{format(secondary[cursor]!)}</b>
          </span>
        )}
      </div>
      {last === 0 ? (
        <div className="noHistory">推进一个月后会显示变化曲线。</div>
      ) : (
        <>
          <svg
            className="chartPlot"
            viewBox="0 0 500 158"
            preserveAspectRatio="none"
            role="slider"
            aria-label={'查看' + labels[metric] + '历史'}
            tabIndex={0}
            aria-valuetext={access}
            aria-valuemin={series[0]!.month}
            aria-valuemax={series[last]!.month}
            aria-valuenow={picked.month}
            onKeyDown={key}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              move(e)
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) move(e)
            }}
          >
            <defs>
              <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0" stopColor="var(--gain)" stopOpacity=".33" />
                <stop offset="1" stopColor="var(--gain)" stopOpacity=".01" />
              </linearGradient>
            </defs>
            {[20, 60, 100, 140].map((v) => (
              <path
                key={v}
                d={'M10 ' + v + 'H490'}
                stroke="var(--line)"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            ))}
            {metric === 'shares' && initialMetric === 'shares' && (
              <g className="winningMonths">
                <rect
                  x={x(Math.max(0, last - victory.streak + 1))}
                  y="10"
                  width={490 - x(Math.max(0, last - victory.streak + 1))}
                  height="130"
                  fill="var(--gain)"
                  opacity="0.13"
                />
                <path
                  d={'M10 ' + y(victory.share) + 'H490'}
                  stroke="var(--gain)"
                  strokeDasharray="5 4"
                />
              </g>
            )}
            {negative < 0 && <path d={'M10 ' + y(0) + 'H490'} stroke="var(--muted)" strokeWidth={1} />}
            <path d={path(main) + 'L490 140H10Z'} fill={'url(#' + id + ')'} />
            {rivals && (
              <path
                d={path(secondary)}
                stroke="var(--ochre)"
                fill="none"
                strokeWidth={2.7}
                strokeDasharray="6 3"
              />
            )}
            <path
              d={path(main)}
              stroke="var(--gain)"
              strokeLinejoin="round"
              fill="none"
              strokeWidth={3.2}
            />
            <path d={'M' + x(cursor) + ' 6V150'} stroke="var(--muted)" strokeDasharray="4 3" />
            {rivals && (
              <circle
                cx={x(cursor)}
                cy={y(secondary[cursor]!)}
                r={5}
                fill="var(--ochre)"
                stroke="var(--paper)"
              />
            )}
            <circle
              cx={x(cursor)}
              cy={y(main[cursor]!)}
              r={5.5}
              fill="var(--gain)"
              stroke="var(--paper)"
            />
          </svg>
          <div className="chartDates">
            <span>{stamp(series[0]!.month)}</span>
            <div>
              <button aria-label="上个月" disabled={!cursor} onClick={() => set(cursor - 1)}>
                <ChevronLeft size={15} />
              </button>
              <b>{stamp(picked.month)}</b>
              <button aria-label="下个月" disabled={cursor === last} onClick={() => set(cursor + 1)}>
                <ChevronRight size={15} />
              </button>
            </div>
            <span>{stamp(series[last]!.month)}</span>
          </div>
          <div className="chartMoments">
            {moment.map((p) => (
              <button key={p.index} aria-pressed={cursor === p.index} onClick={() => set(p.index)}>
                {p.label} · {stamp(series[p.index]!.month)}
              </button>
            ))}
          </div>
          <p>
            拖动曲线或用方向键逐月查看。
            {series[0]!.month > 0 && '旧局从升级当月开始记录。'}
            {series === game.history
              ? '份额按实际结算月份记录。'
              : '每月结算前记录，最后一点为当前状态。'}
          </p>
        </>
      )}
    </section>
  )
}
