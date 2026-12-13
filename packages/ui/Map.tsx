import { LeaseLayer, LeaseMap } from './LeaseMap.tsx'
import type { Region } from '../../content/regions.ts'
import { useRef, useEffect, useState, memo, type CSSProperties } from 'react'
import { geoEquirectangular, geoPath } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import type { Topology, GeometryObject } from 'topojson-specification'
import atlas from 'world-atlas/countries-50m.json?url'
import { releaseProjection } from '../simulation/competition.ts'
import { Star, Crosshair, Minus, Plus, Layers3, Check, ChevronDown } from 'lucide-react'
import { labs } from '../../content/labs.ts'
import type { Game } from '../simulation/game.ts'
import { Logo } from './Logo.tsx'

function geometry(topology: Topology) {
  const shape = topology.objects.countries as GeometryObject<{}>
  const land = feature(topology, shape)
  const border = mesh(topology, shape, (a, b) => a !== b)
  const coast = mesh(topology, shape, (a, b) => a === b)
  return { coast, border, land }
}
let atlasData: Promise<ReturnType<typeof geometry>> | undefined
const shapes = () =>
  (atlasData ??= fetch(atlas)
    .then((r) => r.json())
    .then(geometry))
const cities = [
  [169, 245],
  [309, 246],
  [605, 181],
  [1003, 226],
  [1025, 265],
  [431, 493],
  [920, 390],
  [873, 318],
  [693, 505],
  [1132, 529],
  [125, 157],
  [773, 289],
  [635, 350],
  [346, 190],
  [1094, 257],
]
const routes = [
  [0, 2],
  [0, 5],
  [0, 1],
  [1, 13],
  [13, 2],
  [1, 5],
  [1, 12],
  [2, 3],
  [2, 4],
  [2, 11],
  [11, 4],
  [11, 6],
  [3, 4],
  [3, 14],
  [4, 6],
  [4, 9],
  [6, 9],
  [6, 8],
  [5, 8],
  [5, 12],
  [8, 12],
  [2, 12],
  [7, 6],
  [7, 2],
  [10, 0],
  [14, 9],
]
const connections = routes.map(([a, b]) => {
  const [x, y] = cities[a!]!,
    [u, v] = cities[b!]!
  return `M${x} ${y} Q${(x! + u!) / 2 - (v! - y!) * 0.16} ${(y! + v!) / 2 - Math.abs(u! - x!) * 0.235} ${u} ${v}`
})

function draw(canvas: HTMLCanvasElement, { land, border, coast }: ReturnType<typeof geometry>) {
  const ctx = canvas.getContext('2d')!
  ctx.scale(2, 2)
  const projection = geoEquirectangular()
    .scale(1200 / ((340 * Math.PI) / 180))
    .translate([600, 394])
  ctx.translate(0, 394)
  ctx.scale(1, 1.17)
  ctx.translate(0, -394)
  const path = geoPath(projection, ctx)
  ctx.beginPath()
  path(land)
  ctx.fillStyle = '#1c3751'
  ctx.shadowColor = '#1771b0'
  ctx.shadowBlur = 35
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.save()
  ctx.clip()
  let seed = 93
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  for (let x = 0; x < 1200; x += 3.2)
    for (let y = 60; y < 710; y += 3.2) {
      ctx.fillStyle = 'rgba(119,184,234,' + (random() * 0.3 + 0.04) + ')'
      ctx.fillRect(x, y, 1.35, 1.1)
    }
  // Point clusters around the simulated network, clipped to continental outlines.
  for (const [lng, lat] of [
    [-122, 37],
    [-118, 34],
    [-87, 41],
    [-78, 39],
    [-95, 31],
    [-98, 20],
    [-45, -21],
    [-58, -34],
    [-2, 52],
    [11, 49],
    [27, 46],
    [32, 30],
    [5, 7],
    [28, -25],
    [45, 32],
    [76, 22],
    [88, 23],
    [111, 31],
    [117, 36],
    [130, 35],
    [103, 11],
    [108, -6],
    [148, -32],
    [37, 55],
    [-73, 3],
  ]) {
    const [cx, cy] = projection([lng!, lat!])!
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 68)
    glow.addColorStop(0, '#50a4eb3d')
    glow.addColorStop(1, '#4cabff00')
    ctx.fillStyle = glow
    ctx.fillRect(cx - 68, cy - 68, 136, 136)
    for (let n = 0; n < 510; n++) {
      const r = Math.pow(random(), 0.7) * 60,
        a = random() * 6.283
      ctx.fillStyle = random() > 0.87 ? '#d0e7ff' : '#66b5ff'
      ctx.globalAlpha = random() * 0.82
      ctx.fillRect(
        cx + Math.cos(a) * r * 1.24,
        cy + Math.sin(a) * r * 0.64,
        random() * 1.65 + 0.25,
        1.05,
      )
    }
    ctx.globalAlpha = 1
  }
  ctx.restore()
  ctx.beginPath()
  path(border)
  ctx.strokeStyle = '#52779a'
  ctx.lineWidth = 0.65
  ctx.stroke()
  ctx.beginPath()
  path(coast)
  ctx.strokeStyle = '#6396bc'
  ctx.lineWidth = 0.85
  ctx.stroke()
}
const Geography = memo(function Geography() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    shapes()
      .then((data) => {
        if (ref.current) draw(ref.current, data)
      })
      .catch(() => setError(true))
  }, [])
  if (error) return <div className="warn">底图加载失败，请刷新重试</div>
  return <canvas ref={ref} width={2400} height={1440} />
})

const modes = ['实验室分布', '模型能力', '市场份额', '发布预估']
// Pins and their leader lines share the same layout. Offset labels from the hubs on narrow screens.
const compactPins = [
  [10, 40],
  [18, 16],
  [32, 42],
  [46, 15],
  [89, 40],
  [65, 64],
  [73, 18],
  [88, 64],
  [23, 64],
  [54, 43],
] as const
const landscapePins = [
  [10, 47],
  [27.5, 24],
  [34, 47],
  [47, 15],
  [90, 30],
  [68, 56],
  [71, 20],
  [86, 59],
  [20, 68],
  [53, 43],
] as const
const defaultPins = labs.map(({ x, y }) => [x, y] as const)
function positions() {
  if (window.innerHeight <= 540) return landscapePins
  return window.innerWidth <= 620 ? compactPins : defaultPins
}
export function World({
  trade,
  watch,
  game,
  inspect,
  shares,
}: {
  game: Game
  trade: (region: Region) => void
  watch: number | null
  inspect: (id: number) => void
  shares: number[]
}) {
  const [pins, locate] = useState(positions)
  useEffect(() => {
    const update = () => locate(positions())
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  const [lease, leases] = useState(false)
  const [mode, setMode] = useState(0)
  const [menu, showMenu] = useState(false)
  const [scale, zoom] = useState(1)
  const [pos, move] = useState([0, 0])
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<number[] | null>(null)
  const adjust = (v: number) => {
    zoom(Math.max(1, Math.min(2.5, v)))
    move([0, 0])
  }
  const focus = labs[game.player]!.hub
  function tag(id: number) {
    const lab = game.labs[id]!
    if (lab.cash < 0) return '退出'
    if (mode === 1) return lab.score
    if (mode === 2) return shares[id]!.toFixed(1) + '%'
    const due = releaseProjection(game, lab)
    return due ? due.months + ' 个月' : '–'
  }
  return (
    <div
      className="map"
      ref={box}
      onPointerDown={(e) => {
        if ((e.target as Element).closest('button')) return
        showMenu(false)
        if (scale === 1) return
        drag.current = [e.clientX - pos[0]!, e.clientY - pos[1]!]
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!drag.current) return
        const limit = (x: number, w: number) =>
          Math.max((-w * (scale - 1)) / 2, Math.min(x, (w * (scale - 1)) / 2))
        move([
          limit(e.clientX - drag.current[0]!, box.current!.clientWidth),
          limit(e.clientY - drag.current[1]!, box.current!.clientHeight),
        ])
      }}
      onLostPointerCapture={() => (drag.current = null)}
    >
      <div
        className="geography"
        style={{
          transform: `translate(${pos[0]}px,${pos[1]}px) scale(${scale})`,
          cursor: scale > 1 ? 'grab' : 'default',
        }}
      >
        <Geography />
        {lease ? (
          <LeaseMap game={game} scale={scale} trade={trade} cities={cities} />
        ) : (
          <>
            <svg className="routes" viewBox="0 0 1200 720" preserveAspectRatio="none" fill="none">
              {connections.map((d, i) => {
                const active = routes[i]!.includes(focus)
                return (
                  <g key={d}>
                    <path
                      d={d}
                      stroke={active ? '#49eac0' : '#6abaff'}
                      strokeWidth={active ? 1.6 : 1.1}
                      strokeDasharray="5 5"
                      opacity={active ? 0.78 : 0.45}
                    />
                    <circle
                      className="packet"
                      r={active ? 3.2 : 2}
                      fill={active ? '#86ffe3' : '#a2d5ff'}
                    >
                      <animateMotion
                        path={d}
                        dur={5 + (i % 6) + 's'}
                        begin={-i * 1.3 + 's'}
                        repeatCount="indefinite"
                      />
                    </circle>
                  </g>
                )
              })}
              {labs.map((l, i) => (
                <path
                  key={i}
                  d={`M${cities[l.hub]!.join(' ')} L${pins[i]![0] * 12} ${pins[i]![1] * 7.2}`}
                  stroke={l.color}
                  strokeWidth="1.35"
                  opacity=".8"
                />
              ))}
              {cities.map(([cx, cy], i) => (
                <g key={i} fill={focus === i ? '#52ffd2' : '#83ceff'}>
                  <circle cx={cx} cy={cy} r={i < 5 ? 10 : 6} opacity=".22" />
                  <circle className="node" cx={cx} cy={cy} r={i < 5 ? 4 : 2.4} />
                </g>
              ))}
            </svg>
            {labs.map((l, i) => (
              <button
                key={i}
                aria-label={'地图 · ' + l.name}
                className={
                  'marker ' + (i === game.player ? 'mine' : '') + (game.labs[i]!.cash < 0 ? ' out' : '')
                }
                style={
                  {
                    left: pins[i]![0] + '%',
                    top: pins[i]![1] + '%',
                    '--tone': l.color,
                    transform: 'translate(-50%,-50%) scale(' + 1 / scale + ')',
                  } as CSSProperties
                }
                onClick={() => inspect(i)}
              >
                <span>
                  <Logo id={i} />
                  {watch === i && <Star className="watchedStar" size={15} fill="#ffcf7a" />}
                </span>
                <strong>
                  {l.name}
                  {mode > 0 && <em>{tag(i)}</em>}
                </strong>
              </button>
            ))}
          </>
        )}
      </div>
      <LeaseLayer
        game={game}
        on={lease}
        change={() => {
          leases(!lease)
          showMenu(false)
          adjust(1)
        }}
      />
      <div className="layers">
        <button
          className="glass"
          aria-expanded={menu}
          aria-label="地图图层"
          onClick={() => showMenu(!menu)}
        >
          <Layers3 size={16} />
          {lease ? '区域租约' : modes[mode]}
          <ChevronDown size={14} />
        </button>
        {menu && (
          <div className="glass">
            {modes.map((label, i) => (
              <button
                key={label}
                onClick={() => {
                  leases(false)
                  setMode(i)
                  showMenu(false)
                }}
              >
                {label}
                {!lease && mode === i && <Check size={14} />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="zoom glass">
        <button aria-label="放大" disabled={scale >= 2.5} onClick={() => adjust(scale + 0.5)}>
          <Plus />
        </button>
        <button aria-label="缩小" disabled={scale <= 1} onClick={() => adjust(scale - 0.5)}>
          <Minus />
        </button>
        <button aria-label="地图复位" onClick={() => adjust(1)}>
          <Crosshair />
        </button>
      </div>
    </div>
  )
}
