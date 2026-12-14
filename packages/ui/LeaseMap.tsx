import { ink } from './ink.ts'
import { Globe2, RadioTower } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { activeLease, availableAt, remaining } from '../simulation/tenders.ts'
import { limit, stamp, type Game } from '../simulation/game.ts'
import { labs } from '../../content/labs.ts'
import { regions, regionIds, type Region } from '../../content/regions.ts'
import { regionArt } from './Tenders.tsx'

export function LeaseLayer({ game, on, change }: { game: Game; on: boolean; change: () => void }) {
  const lease = activeLease(game)
  const open = availableAt(game.month) === game.month
  return (
    <button
      className="leaseLayer glass"
      aria-label={on ? '实验室图层' : '区域租约图层'}
      title={on ? '查看各实验室' : '按地区竞价算力'}
      onClick={change}
    >
      {on ? <Globe2 size={17} /> : <RadioTower size={17} />}
      <span>{on ? '实验室' : '区域租约'}</span>
      {!on && <small>{lease ? '剩 ' + lease.lease.left + ' 个月' : open ? '开放' : '休市'}</small>}
    </button>
  )
}
function pinLayout() {
  const width = window.innerWidth,
    height = window.innerHeight
  const compact = height <= 665 && width <= 830
  const landscape = height <= 540
  const mobile = width <= 500
  return {
    reykjavik: [compact ? 44 : mobile ? 42 : regions.reykjavik.x / 12, landscape ? 35 : 25],
    singapore: [mobile ? 72 : 77, mobile ? 52 : regions.singapore.y / 7.2],
    saopaulo: landscape
      ? [23, 61]
      : compact
        ? [25, 71]
        : mobile
          ? [23, 67]
          : [regions.saopaulo.x / 12, regions.saopaulo.y / 7.2],
  } as const
}
export function LeaseMap({
  game,
  scale,
  trade,
  cities,
}: {
  game: Game
  scale: number
  trade: (region: Region) => void
  cities: number[][]
}) {
  const [pins, place] = useState(pinLayout)
  useEffect(() => {
    const resize = () => place(pinLayout())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const active = activeLease(game)
  const next = availableAt(game.month)
  const owner = active?.owner ?? game.player
  const [x, y] = cities[labs[owner]!.hub]!
  return (
    <>
      <svg className="routes" viewBox="0 0 1200 720" preserveAspectRatio="none" fill="none">
        {regionIds.map((id) => {
          const region = regions[id]
          if (active && active.lease.region !== id) return null
          const path =
            'M' +
            x +
            ' ' +
            y +
            ' Q' +
            (region.x + x!) / 2 +
            ' ' +
            Math.max(60, Math.min(y!, region.y) - 125) +
            ' ' +
            region.x +
            ' ' +
            region.y
          return (
            <g key={id}>
              <line
                x1={region.x}
                y1={region.y}
                x2={pins[id][0] * 12}
                y2={pins[id][1] * 7.2}
                stroke={ink(region.color)}
                strokeWidth={1.5}
              />
              <circle cx={region.x} cy={region.y} r={4} fill={ink(region.color)} />
              <path
                d={path}
                stroke={ink(region.color)}
                strokeWidth={active ? 3.3 : 1.95}
                strokeDasharray={active ? 'none' : '6 5'}
              />
              <circle className="packet" r="4" fill={ink(region.color)}>
                <animateMotion path={path} dur="3s" repeatCount="indefinite" />
              </circle>
            </g>
          )
        })}
        <circle cx={x} cy={y} r="12" fill={ink(labs[owner]!.color)} fillOpacity=".31" />
        <circle cx={x} cy={y} r="4" fill={ink(labs[owner]!.color)} />
      </svg>
      {regionIds.map((id) => {
        const r = regions[id]
        const won = active?.lease.region === id
        const unavailable = !!active && !won
        const text = won
          ? labs[owner]!.name + ' · 剩 ' + active.lease.left + ' 月'
          : unavailable
            ? '本期已关闭'
            : next >= limit
              ? '本局已截止'
              : next > game.month
                ? stamp(next) + ' 开放'
                : r.role + ' · ' + remaining(game.month) + ' 个月'
        return (
          <button
            key={id}
            aria-label={'区域 · ' + r.name}
            disabled={unavailable}
            className={'leasePin ' + id + (won ? ' held' : '')}
            onClick={() => trade(id)}
            style={
              {
                '--accent': ink(r.color),
                '--scale': 1 / scale,
                '--u': pins[id][0] + '%',
                '--v': pins[id][1] + '%',
              } as CSSProperties
            }
          >
            <img src={regionArt[id]} alt="" draggable={false} />
            <strong>{r.name}</strong>
            <small>{text}</small>
          </button>
        )
      })}
    </>
  )
}
