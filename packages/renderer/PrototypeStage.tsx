import { lazy, Suspense, useState, useRef } from 'react'
import { Expand, FoldVertical, RotateCcw, RotateCw, Scan } from 'lucide-react'
import { branches } from '../../content/tech.ts'
import { SceneError, usePanelScene, type ScenePreferences } from './SceneGuard.tsx'

const Scene = lazy(() => import('./PrototypeScene.tsx'))
type Props = { branch: number; poster: string; prefs: ScenePreferences }
export function PrototypeStage({ branch, poster, prefs }: Props) {
  const { live, dynamic, frame, ready, fallback, animate } = usePanelScene(prefs)
  const [angle, turn] = useState(0)
  const [spread, separate] = useState(false)
  const drag = useRef<{ x: number; start: number; id: number } | null>(null)
  const name = branches[branch]!
  return (
    <div
      className="prototype"
      ref={frame}
      data-render={live ? 'live' : dynamic ? 'loading' : 'poster'}
      data-open={spread}
      data-branch={branch}
      data-angle={angle.toFixed(2)}
    >
      <div
        className="specimen"
        aria-label={name + '展品'}
        role="img"
        onPointerDown={(e) => {
          if (!live || e.button !== 0 || !e.isPrimary) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, start: angle, id: e.pointerId }
        }}
        onPointerMove={(e) => {
          const hold = drag.current
          if (hold && hold.id === e.pointerId) turn(hold.start + (e.clientX - hold.x) * 0.015)
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
      >
        <img src={poster} alt="" width="396" height="396" draggable="false" />
        {dynamic && (
          <div className="specimenCanvas">
            <SceneError fail={fallback}>
              <Suspense fallback={null}>
                <Scene
                  {...{ angle, spread, animate, branch, ready, fallback }}
                  night={prefs.night}
                  detailed={prefs.quality === 'high'}
                />
              </Suspense>
            </SceneError>
          </div>
        )}
      </div>
      {live ? (
        <div className="specimenTools" role="group" aria-label="观察展品">
          <button aria-label="展品向左旋转" title="向左旋转" onClick={() => turn(angle - Math.PI / 4)}>
            <RotateCcw />
          </button>
          <button
            aria-label="展品复位"
            title="复位"
            onClick={() => {
              turn(0)
              separate(false)
            }}
          >
            <Scan />
          </button>
          <button aria-label="展品向右旋转" title="向右旋转" onClick={() => turn(angle + Math.PI / 4)}>
            <RotateCw />
          </button>
          <button aria-pressed={spread} onClick={() => separate(!spread)}>
            {spread ? <FoldVertical /> : <Expand />}
            {spread ? '合拢模型' : '拆解模型'}
          </button>
        </div>
      ) : (
        <div className="specimenCaption">
          {name} · {dynamic ? '载入展品' : '科研展品'}
        </div>
      )}
    </div>
  )
}
