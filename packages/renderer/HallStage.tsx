import { lazy, Suspense, useCallback, useRef, useState, useEffect, type CSSProperties } from 'react'
import { Maximize2, Minimize2, Eye, RotateCcw } from 'lucide-react'
import { SceneError, supports3D } from './SceneGuard.tsx'
import { rackX, outline, projectHall, type Room } from './hall.ts'
import type { Upgrade } from '../../content/compute.ts'
import type { PreferencesControl } from '../game-client/preferences.ts'

const Stage = lazy(() => import('./HallScene.tsx'))
const plates = import.meta.glob<string>('../../assets/runtime/hall/hall-*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
type Props = {
  room: Room
  prefs: Pick<PreferencesControl['prefs'], 'quality' | 'night' | 'motion'>
  expand: () => void
  compare: () => void
  large: boolean
  canPreview: boolean
  onRack: (i: number) => void
  onUtility: (u: Upgrade) => void
}

function TouchLayer({ room, onRack, onUtility, live }: Props & { live: boolean }) {
  const interactive = !room.installing && !room.preview
  const regions = [
    { key: 'power' as const, points: outline(-5.81, 0.15, -0.54, 1.06, 3, 3.1) },
    { key: 'cooling' as const, points: outline(5.42, 0.17, -0.39, 1.6, 1.83, 2.51) },
  ]
  return (
    <svg viewBox="0 0 1136 652" className="rackOverlay" aria-hidden="true">
      {regions.map(({ key, points }) => (
        <polygon
          key={key}
          data-service={key}
          points={points}
          className={(interactive ? 'interactive ' : '') + (room.utility === key ? 'highlight' : '')}
          onClick={() => interactive && onUtility(key)}
        />
      ))}
      {Array.from({ length: 4 }, (_, i) => {
        const x = rackX(i)
        const id = room.racks[i]
        const construction = i === room.construction
        const active = room.active === i && (room.replacing || room.preview || construction)
        const next = !id && i === room.next && !construction
        if (!id && !next && !construction) return null
        const enabled = interactive && (id || next)
        const center = projectHall(x, 0.32, -0.13)
        const points = outline(x, 0.19, -0.18, 2.07, id || construction ? 2.82 : 0.17, 2.12)
        const lamp = projectHall(x, 0.36, 0.86)
        return (
          <g
            key={i}
            data-bay={room.base + i + 1}
            data-chip={id ?? ''}
            data-installing={construction}
            style={
              { '--led': construction ? '#ffb559' : (room.lights[i] ?? '#80d5ff') } as CSSProperties
            }
          >
            <polygon
              points={points}
              className={
                (enabled ? 'interactive ' : '') +
                (active ? 'highlight ' : '') +
                (construction ? 'pending' : '')
              }
              onClick={() => enabled && onRack(room.base + i)}
            />
            {!live && id && (
              <rect
                x={lamp.x - 57}
                y={lamp.y - 4}
                width="114"
                height="10"
                rx="5"
                transform={'rotate(12 ' + lamp.x + ' ' + lamp.y + ')'}
                fill="var(--led)"
              />
            )}
            {next && enabled && (
              <g transform={'translate(' + center.x + ',' + center.y + ')'}>
                <circle r={33} fill="#081d31df" stroke="#9ee5ff" strokeWidth={3} />
                <path d="M-16 0H16M0-16V16" stroke="#a0efff" strokeWidth={6} strokeLinecap="round" />
              </g>
            )}
            {construction && !live && (
              <g transform={'translate(' + center.x + ',' + (center.y - 75) + ')'}>
                <rect
                  x="-58"
                  y="-34"
                  width="116"
                  height="68"
                  rx="12"
                  fill="#362417"
                  stroke="#ffc475"
                  strokeWidth={3}
                />
                <text y="12" fontSize="37" fontWeight="700" textAnchor="middle" fill="#ffcf79">
                  施工
                </text>
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}
export function HallStage(props: Props) {
  const { room, prefs, compare, expand, large, canPreview } = props
  const [failed, fail] = useState(() => prefs.quality !== 'static' && !supports3D())
  const [loaded, setReady] = useState(false)
  const [visible, setVisible] = useState(!document.hidden)
  const [inView, intersect] = useState(true)
  const frame = useRef<HTMLDivElement>(null)
  const ready = useCallback(() => setReady(true), [])
  const fallback = useCallback(() => fail(true), [])
  const dynamic = prefs.quality !== 'static' && !failed
  const live = dynamic && loaded
  useEffect(() => {
    const change = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', change)
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => intersect(!!entries[0]?.isIntersecting))
        : null
    observer?.observe(frame.current!)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', change)
    }
  }, [])
  return (
    <div
      className="rackStage"
      data-render={live ? 'live' : dynamic ? 'loading' : 'poster'}
      data-preview={room.preview}
      ref={frame}
    >
      <div className="rackView">
        <img
          src={plates['../../assets/runtime/hall/hall-' + room.racks.length + '.webp']}
          alt={
            '第 ' +
            (room.page + 1) +
            ' 间机房，' +
            (room.preview ? '预计装有' : '装有') +
            room.racks.length +
            ' 组设备'
          }
        />
        {dynamic && (
          <div className="hallLens">
            <SceneError fail={fallback}>
              <Suspense fallback={null}>
                <Stage
                  room={room}
                  night={prefs.night}
                  animate={prefs.motion && visible && inView}
                  detailed={prefs.quality === 'high'}
                  onReady={ready}
                  onFailure={fallback}
                />
              </Suspense>
            </SceneError>
          </div>
        )}
        <TouchLayer {...props} live={live} />
      </div>
      <button
        className="roomZoom"
        data-back={large || undefined}
        aria-label={large ? '收起机房' : '放大机房'}
        title={large ? '收起机房' : '放大机房'}
        onClick={expand}
      >
        {large ? (
          <>
            <Minimize2 size={16} />
            <span>收起机房</span>
          </>
        ) : (
          <Maximize2 size={16} />
        )}
      </button>
      <button
        className="roomForecast"
        data-back={(!large && room.preview) || undefined}
        aria-pressed={room.preview}
        aria-label="投运预览"
        disabled={!canPreview}
        onClick={compare}
      >
        {room.preview ? (
          <>
            <RotateCcw size={14} />
            返回现状
          </>
        ) : (
          <>
            <Eye size={14} />
            投运预览
          </>
        )}
      </button>
    </div>
  )
}
