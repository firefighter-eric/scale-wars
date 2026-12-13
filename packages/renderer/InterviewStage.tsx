import { lazy, Suspense, useRef, type ReactNode } from 'react'
import { SceneError, usePanelScene, type ScenePreferences } from './SceneGuard.tsx'
import windowPlate from '../../assets/runtime/interview/interview-1.webp'
import desk from '../../assets/runtime/interview/interview-2.webp'
const Scene = lazy(() => import('./InterviewScene.tsx'))

type Props = { prefs: ScenePreferences; art: number; name: string; portrait: ReactNode; cue: number }
export function InterviewStage({ prefs, art, name, portrait, cue }: Props) {
  const { ready, fallback, frame, dynamic, live, animate } = usePanelScene(prefs)
  const look = useRef(0)
  return (
    <div
      ref={frame}
      role="img"
      aria-label={'与' + name + '面谈'}
      data-render={live ? 'live' : dynamic ? 'loading' : 'poster'}
      className="meetingView"
      data-art={art}
      data-night={prefs.night}
      onPointerMove={(e) => {
        const bounds = e.currentTarget.getBoundingClientRect()
        look.current = clampLook(((e.clientX - bounds.x) / bounds.width - 0.5) * 2)
      }}
      onPointerLeave={() => {
        look.current = 0
      }}
    >
      <div className="meetingStill" aria-hidden="true">
        <img src={windowPlate} width="844" height="648" alt="" />
        {portrait}
        <img src={desk} width="844" height="648" alt="" />
      </div>
      {dynamic && (
        <div className="meetingCanvas">
          <SceneError fail={fallback}>
            <Suspense fallback={null}>
              <Scene
                art={art}
                look={look}
                cue={cue}
                animate={animate}
                night={prefs.night}
                detailed={prefs.quality === 'high'}
                onReady={ready}
                onFailure={fallback}
              />
            </Suspense>
          </SceneError>
        </div>
      )}
    </div>
  )
}

function clampLook(a: number) {
  return Math.max(-1, Math.min(1, a))
}
