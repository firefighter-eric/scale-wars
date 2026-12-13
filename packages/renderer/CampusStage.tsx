import { staff } from '../simulation/talent.ts'
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from 'react'
import { Atom, Cpu, Focus, Minus, Plus, RotateCcw, RotateCw, Telescope, UsersRound } from 'lucide-react'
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

const anchors = [
  { id: 0, title: '模型研发', icon: Atom, color: '#6dffd3', point: [-4.3, 12.67, -5.6] },
  { id: 14, title: '科研中心', icon: Telescope, color: '#a2dfff', point: [-16.94, 6.05, -3.45] },
  { id: 1, title: '计算集群', icon: Cpu, color: '#c2adff', point: [12.91, 5.39, -8.03] },
  { id: 2, title: '人才中心', icon: UsersRound, color: '#ffc080', point: [-12.913, 4.92, 10.96] },
] as const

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
  show: (page: number) => void
  night: boolean
  motion: boolean
  active: boolean
  labels: boolean
  quality: SceneProps['quality'] | 'static'
}
export function CampusStage({ lab, show, night, motion, active, labels, quality }: Props) {
  const [ready, set] = useState(false)
  const [failed, fail] = useState(() => quality !== 'static' && !supports3D())
  const rig = useRef(initialRig()).current
  const pins = useMemo<SceneProps['pins']>(
    () => anchors.map((a) => ({ point: a.point, element: null })),
    [],
  )
  const loaded = useCallback(() => set(true), [])
  const fallback = useCallback(() => fail(true), [])
  const dynamic = quality !== 'static' && !failed
  const status = !dynamic ? 'poster' : ready ? 'live' : 'loading'
  const reset = () => {
    Object.assign(rig, initialRig())
  }
  useEffect(() => {
    if (!active || !dynamic) return
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'KeyQ') rig.azimuth -= 0.24
      if (e.code === 'KeyE') rig.azimuth += 0.24
      if (e.code === 'Home') Object.assign(rig, initialRig())
      if (e.code === 'Equal') zoomAt(rig, 1.15)
      if (e.code === 'Minus') zoomAt(rig, 0.87)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [dynamic, rig, active])
  return (
    <div className="campusStage" data-render={status}>
      <img className="campusPoster" src={poster} alt="海湾实验室园区" draggable={false} />
      {dynamic && (
        <SceneError fail={fallback}>
          <Suspense fallback={null}>
            <div className="viewport">
              <Scene
                show={show}
                rig={rig}
                pins={pins}
                onReady={loaded}
                onFailure={fallback}
                banks={Math.min(4, lab.facility.racks.length)}
                staff={Math.min(4, Math.floor(staff(lab) / 10))}
                night={night}
                motion={motion}
                active={active || !ready}
                quality={quality}
              />
            </div>
          </Suspense>
        </SceneError>
      )}
      <div className="lens" />
      <div className="pins" hidden={!labels || status !== 'live'}>
        {anchors.map(({ id, title, icon: Icon, color }, i) => (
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
        ))}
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
      {status === 'live' && (
        <div className="cameraControls glass">
          <button
            aria-label="向左旋转"
            title="向左旋转 (Q)"
            onClick={() => (rig.azimuth -= Math.PI / 4)}
          >
            <RotateCcw />
          </button>
          <button
            aria-label="向右旋转"
            title="向右旋转 (E)"
            onClick={() => (rig.azimuth += Math.PI / 4)}
          >
            <RotateCw />
          </button>
          <button aria-label="放大园区" onClick={() => zoomAt(rig, 1.25)}>
            <Plus />
          </button>
          <button aria-label="缩小园区" onClick={() => zoomAt(rig, 0.8)}>
            <Minus />
          </button>
          <button aria-label="镜头复位" title="镜头复位 (Home)" onClick={reset}>
            <Focus />
          </button>
        </div>
      )}
    </div>
  )
}
