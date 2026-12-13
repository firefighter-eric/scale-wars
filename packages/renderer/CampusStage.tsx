import { Tour } from './Tour.tsx'
import { viewpoint } from './viewpoints.ts'
import { landmarks, site } from './development.ts'
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from 'react'
import {
  Atom,
  Camera,
  Cpu,
  Focus,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Telescope,
  UsersRound,
} from 'lucide-react'
import { posterPoint, placePins } from './pins.ts'
import nightPoster from '../../assets/runtime/campus-night.webp'
import tallPoster from '../../assets/runtime/campus-tall.webp'
import nightTallPoster from '../../assets/runtime/campus-night-tall.webp'
import { initialRig, zoomAt } from './rig.ts'
import type { SceneProps } from './Scene.tsx'
import type { Lab } from '../simulation/game.ts'
import poster from '../../assets/runtime/campus.webp'

const Scene = lazy(() => import('./Scene.tsx'))
class SceneError extends Component<{ children: ReactNode; fail: () => void }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  componentDidCatch() {
    this.props.fail()
  }
  render() {
    return this.state.error ? null : this.props.children
  }
}

const icons = [Atom, Telescope, Cpu, UsersRound] as const

function supports3D() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl && typeof WebAssembly !== 'undefined'
  } catch {
    return false
  }
}

type Props = {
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
  function rotate(step: number) {
    rig.azimuth += step
    repaint.current?.()
  }
  function scale(factor: number) {
    zoomAt(rig, factor)
    repaint.current?.()
  }
  function visit(value: number) {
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
  }, [dynamic, touring])
  useEffect(() => {
    if (!active || !dynamic) return
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return
      if (e.code === 'KeyP' && !e.repeat) touring ? exit() : enter()
      if (touring) {
        if (e.code === 'Escape') clean ? hide(false) : exit()
        if (e.code === 'ArrowLeft') visit(slide - 1)
        if (e.code === 'ArrowRight') visit(slide + 1)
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
  }, [dynamic, rig, active, status, touring, slide, clean, growth])
  return (
    <div
      ref={frame}
      className="campusStage"
      data-render={status}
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
            <div className="viewport">
              <Scene
                show={show}
                rig={rig}
                touring={touring}
                capture={capture}
                pins={pins}
                onReady={loaded}
                onFailure={fallback}
                site={growth}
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
          const Icon = icons[i]!
          return (
            <button
              key={id}
              className="anchor"
              style={{ '--signal': color } as CSSProperties}
              onClick={() => show(id)}
              ref={(el) => {
                pins[i]!.element = el
              }}
              aria-label={'进入' + title}
            >
              <span>
                <Icon size={16} />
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
