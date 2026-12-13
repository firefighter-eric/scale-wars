import type { PreferencesControl } from '../game-client/preferences.ts'
import { Component, useState, useEffect, useCallback, useRef, type ReactNode } from 'react'
export class SceneError extends Component<{ children: ReactNode; fail: () => void }> {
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

export function supports3D() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl && typeof WebAssembly !== 'undefined'
  } catch {
    return false
  }
}

export type ScenePreferences = Pick<PreferencesControl['prefs'], 'motion' | 'night' | 'quality'>
export function usePanelScene(prefs: ScenePreferences) {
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
  return { ready, fallback, frame, dynamic, live, animate: prefs.motion && visible && inView }
}
