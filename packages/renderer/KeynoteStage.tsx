import { lazy, Suspense, useRef, useEffect, useState } from 'react'
import { Scan, ScanFace } from 'lucide-react'
import { SceneError, usePanelScene, type ScenePreferences } from './SceneGuard.tsx'
import type { DisplayCopy } from './pressScreen.ts'
import poster from '../../assets/runtime/keynote/keynote-1.webp'

const Scene = lazy(() => import('./KeynoteScene.tsx'))
type Props = { prefs: ScenePreferences; copy: DisplayCopy; art?: number; host?: string }

export function KeynoteStage({ prefs, copy, art, host }: Props) {
  const { frame, dynamic, live, animate, ready, fallback } = usePanelScene(prefs)
  const [closer, zoom] = useState(false)
  const [stay, mount] = useState(false)
  const look = useRef(0)
  useEffect(() => {
    if (!dynamic) return
    // A quick release need not create a rendering context or load the hall.
    const timer = window.setTimeout(() => mount(true), 205)
    return () => clearTimeout(timer)
  }, [dynamic])
  return (
    <div
      className="keynote"
      ref={frame}
      data-render={live ? 'live' : dynamic ? 'loading' : 'poster'}
      data-art={art ?? 0}
      data-camera={live && closer ? 'close' : 'wide'}
      onPointerMove={(event) => {
        const b = event.currentTarget.getBoundingClientRect()
        look.current = Math.max(-1, Math.min(1, ((event.clientX - b.left) * 2) / b.width - 1))
      }}
      onPointerLeave={() => {
        look.current = 0
      }}
    >
      <div
        className="keynoteFrame"
        role="img"
        aria-label={
          copy.brand + ' · ' + copy.model + ' 发布会，' + (live && host ? host : '研发团队') + '主讲'
        }
      >
        <img src={poster} className="storyArt" alt="" width="1072" height="664" />
        {stay && dynamic && (
          <div className="stageCanvas">
            <SceneError fail={fallback}>
              <Suspense fallback={null}>
                <Scene
                  {...{ art, copy, look, closer, animate, ready, fallback }}
                  detailed={prefs.quality === 'high'}
                  night={prefs.night}
                />
              </Suspense>
            </SceneError>
          </div>
        )}
      </div>
      <div className="stageCaption">
        <span>主讲 · {live && host ? host : '研发团队'}</span>
        {live && (
          <button
            aria-label={closer ? '切换发布会全景' : '切换发布会近景'}
            onClick={() => zoom(!closer)}
          >
            {closer ? <Scan size={15} /> : <ScanFace size={15} />} {closer ? '全景' : '近景'}
          </button>
        )}
      </div>
    </div>
  )
}
