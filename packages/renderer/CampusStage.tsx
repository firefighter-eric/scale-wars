import { DockArt } from '../ui/DockArt.tsx'
import { ink } from '../ui/ink.ts'
import { SceneError, supports3D } from './SceneGuard.tsx'
import { Tour } from './Tour.tsx'
import { panorama } from './panorama.ts'
import { viewpoint } from './viewpoints.ts'
import { landmarks, site } from './development.ts'
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { Camera, Focus, Minus, Plus, RotateCcw, RotateCw } from 'lucide-react'
import { posterPoint, placePins } from './pins.ts'
import nightPoster from '../../assets/runtime/campus-night.webp'
import tallPoster from '../../assets/runtime/campus-tall.webp'
import nightTallPoster from '../../assets/runtime/campus-night-tall.webp'
import { initialRig, zoomAt } from './rig.ts'
import type { SceneProps } from './Scene.tsx'
import type { Lab } from '../simulation/game.ts'
import poster from '../../assets/runtime/campus.webp'

const Scene = lazy(() => import('./Scene.tsx'))

type Props = {
  cycles?: SceneProps['cycles']
  lab: Lab
  month: number
  touring: boolean
  tour: (on: boolean) => void
  toggleNight: () => void
  show: (page: number) => void
  night: boolean
  motion: boolean
  active: boolean
  labels: boolean
  quality: SceneProps['quality'] | 'static'
}
export function CampusStage({
  cycles,
  lab,
  month,
  show,
  night,
  motion,
  active,
  labels,
  quality,
  touring,
  tour,
  toggleNight,
}: Props) {
  const [ready, set] = useState(false)
  const [visible, visibleNow] = useState(!document.hidden)
  const frame = useRef<HTMLDivElement>(null)
  const repaint = useRef<(() => void) | null>(null)
  useEffect(() => {
    const changed = () => visibleNow(!document.hidden)
    document.addEventListener('visibilitychange', changed)
    return () => document.removeEventListener('visibilitychange', changed)
  }, [])
  const [failed, fail] = useState(() => quality !== 'static' && !supports3D())
  const rig = useRef(initialRig()).current
  const previous = useRef(initialRig())
  const capture = useRef<(() => Promise<Blob>) | null>(null)
  const [slide, select] = useState(0)
  const [clean, hide] = useState(false)
  const [automatic, setAutomatic] = useState(false)
  const cruise = useRef<ReturnType<typeof panorama> | null>(null)
  const tap = useRef<{ x: number; y: number; id: number } | null>(null)
  const growth = useMemo(() => site(lab), [lab])
  const anchors = useMemo(
    () => landmarks(growth),
    [growth.gallery, growth.library, growth.deck, growth.survey],
  )
  const pins = useMemo<SceneProps['pins']>(
    () => anchors.map((a) => ({ point: a.point, element: null })),
    [anchors],
  )
  const loaded = useCallback(() => set(true), [])
  const fallback = useCallback(() => fail(true), [])
  const dynamic = quality !== 'static' && !failed
  const status = !dynamic ? 'poster' : ready ? 'live' : 'loading'
  useLayoutEffect(() => {
    const el = frame.current
    if (status !== 'poster' || !el) return
    const place = () => {
      const w = el.clientWidth,
        h = el.clientHeight
      placePins(pins, w, h, 1, (_, i) => posterPoint(i, w, h))
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(el)
    return () => observer.disconnect()
  }, [status, pins])
  const initialNight = useRef(night)
  const showNight = status === 'live' ? initialNight.current : night
  function stop() {
    if (!cruise.current) return
    cruise.current = null
    setAutomatic(false)
  }
  function toggle() {
    if (!motion || !touring || status !== 'live') return
    if (cruise.current) return stop()
    cruise.current = panorama(rig, growth, slide, select)
    setAutomatic(true)
  }
  function rotate(step: number) {
    stop()
    rig.azimuth += step
    repaint.current?.()
  }
  function scale(factor: number) {
    stop()
    zoomAt(rig, factor)
    repaint.current?.()
  }
  function visit(value: number) {
    stop()
    const count = anchors.length + 1
    const index = (value + count) % count
    Object.assign(rig, viewpoint(index, growth, rig.azimuth))
    repaint.current?.()
    select(index)
  }
  function enter() {
    if (status !== 'live') return
    previous.current = { ...rig }
    hide(false)
    tour(true)
    visit(0)
  }
  function exit() {
    stop()
    tap.current = null
    const turn = Math.PI * 2
    const rotation = previous.current.azimuth
    Object.assign(rig, previous.current, {
      azimuth: rotation + Math.round((rig.azimuth - rotation) / turn) * turn,
    })
    repaint.current?.()
    tour(false)
    hide(false)
  }
  const reset = () => visit(touring ? slide : 0)
  useEffect(() => {
    if (!dynamic && touring) exit()
    else if (!motion) stop()
  }, [dynamic, touring, motion])
  useEffect(() => {
    if (!active || !dynamic) return
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return
      if (e.code === 'KeyP' && !e.repeat) touring ? exit() : enter()
      if (touring) {
        if (e.code === 'Escape') clean ? hide(false) : exit()
        if (e.code === 'ArrowLeft') visit(slide - 1)
        if (e.code === 'ArrowRight') visit(slide + 1)
        if (e.code === 'KeyR' && !e.repeat) toggle()
        if (e.code === 'KeyH' && !e.repeat) hide(!clean)
      }
      if (e.code === 'KeyQ') rotate(-0.24)
      if (e.code === 'KeyE') rotate(0.24)
      if (e.code === 'Home') reset()
      if (e.code === 'Equal') scale(1.15)
      if (e.code === 'Minus') scale(0.87)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [dynamic, rig, active, status, touring, motion, slide, clean, growth])
  return (
    <div
      ref={frame}
      className="campusStage"
      data-render={status}
      data-cruise={automatic}
      data-view={touring ? slide : undefined}
      data-growth={[growth.gallery, growth.survey, growth.deck, growth.library].join('-')}
      data-construction={growth.order}
    >
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={showNight ? nightTallPoster : tallPoster} />
        <img
          className="campusPoster"
          src={showNight ? nightPoster : poster}
          alt="海湾实验室园区"
          draggable={false}
        />
      </picture>
      {dynamic && (
        <SceneError fail={fallback}>
          <Suspense fallback={null}>
            <div
              className="viewport"
              onWheelCapture={stop}
              onPointerDownCapture={(event) => {
                if (!touring) return
                if (!event.isPrimary || event.button !== 0) stop()
                tap.current =
                  event.isPrimary && event.button === 0
                    ? { x: event.clientX, y: event.clientY, id: event.pointerId }
                    : null
              }}
              onPointerMoveCapture={(event) => {
                const origin = tap.current
                if (!origin || event.pointerId !== origin.id) return
                if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 5) {
                  tap.current = null
                  stop()
                }
              }}
              onPointerCancelCapture={() => {
                tap.current = null
              }}
              onPointerUpCapture={(event) => {
                const origin = tap.current
                tap.current = null
                if (
                  clean &&
                  origin?.id === event.pointerId &&
                  Math.hypot(event.clientX - origin.x, event.clientY - origin.y) <= 5
                )
                  hide(false)
              }}
            >
              <Scene
                show={show}
                rig={rig}
                cruise={cruise}
                touring={touring}
                capture={capture}
                pins={pins}
                onReady={loaded}
                onFailure={fallback}
                site={growth}
                cycles={cycles}
                month={month}
                buildings={anchors}
                night={night}
                motion={motion}
                active={active && visible}
                warming={!ready && visible}
                repaint={repaint}
                quality={quality}
              />
            </div>
          </Suspense>
        </SceneError>
      )}
      {!touring && <div className="lens" />}
      <div className="pins" hidden={touring || !labels || status === 'loading'}>
        {anchors.map(({ id, title, color }, i) => {
          return (
            <button
              key={id}
              className="anchor"
              style={{ '--signal': ink(color) } as CSSProperties}
              onClick={() => show(id)}
              ref={(el) => {
                pins[i]!.element = el
              }}
              aria-label={'进入' + title}
            >
              <span>
                <DockArt id={id} />
                <b>{title}</b>
              </span>
              <i />
            </button>
          )
        })}
      </div>
      {status === 'loading' && (
        <span className="stageNote" role="status">
          正在加载园区
        </span>
      )}
      {failed && (
        <span className="stageNote" role="status">
          已切换为静态场景
        </span>
      )}
      {status === 'live' &&
        touring &&
        (clean ? (
          <button className="tourRestore" aria-label="恢复界面" onClick={() => hide(false)} />
        ) : (
          <Tour
            lab={lab}
            month={month}
            slide={slide}
            automatic={automatic}
            toggle={motion ? toggle : undefined}
            visit={visit}
            exit={exit}
            night={night}
            toggleNight={toggleNight}
            hide={() => hide(true)}
            open={(id) => {
              exit()
              show(id)
            }}
            capture={() => capture.current?.() ?? Promise.reject()}
          />
        ))}
      {status === 'live' && !touring && (
        <div className="cameraControls glass">
          <button aria-label="向左旋转" title="向左旋转 (Q)" onClick={() => rotate(-Math.PI / 4)}>
            <RotateCcw />
          </button>
          <button aria-label="向右旋转" title="向右旋转 (E)" onClick={() => rotate(Math.PI / 4)}>
            <RotateCw />
          </button>
          <button aria-label="放大园区" onClick={() => scale(1.25)}>
            <Plus />
          </button>
          <button aria-label="缩小园区" onClick={() => scale(0.8)}>
            <Minus />
          </button>
          <button aria-label="镜头复位" title="镜头复位 (Home)" onClick={reset}>
            <Focus />
          </button>
          <button className="tourBtn" aria-label="园区巡览" title="巡览与拍照 (P)" onClick={enter}>
            <Camera />
          </button>
        </div>
      )}
    </div>
  )
}
