export type Rig = { azimuth: number; pitch: number; zoom: number; x: number; y: number; z: number }
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
export const initialRig = (): Rig => ({ azimuth: 0.563, pitch: 0.618, zoom: 1, x: 0, y: 0, z: 0 })
export const fit = (w: number, h: number) =>
  Math.min(w / (w < h * 0.83 ? 48.4 : 62), h / (h < 530 ? 44 : 40.8))

export function pan(rig: Rig, dx: number, dy: number, scale: number) {
  const c = Math.cos(rig.azimuth),
    s = Math.sin(rig.azimuth)
  const u = dx / (scale * rig.zoom),
    v = dy / (scale * rig.zoom * Math.sin(rig.pitch))
  rig.x = clamp(rig.x - u * c - v * s, -19, 19)
  rig.z = clamp(rig.z + u * s - v * c, -13, 13)
}
export function zoomAt(rig: Rig, factor: number, dx = 0, dy = 0, scale = 1) {
  const next = clamp(rig.zoom * factor, 0.8, 2.72)
  // Maintain the point below the cursor when changing the orthographic scale.
  const offset = 1 - next / rig.zoom
  rig.zoom = next
  pan(rig, dx * offset, dy * offset, scale)
  if (next <= 1) {
    rig.x *= 0.82
    rig.z *= 0.82
  }
}

export function bindRig(el: HTMLElement, rig: Rig, repaint: () => void) {
  const touches = new Map<number, [number, number]>()
  let pinch = 0
  const span = () => {
    const [a, b] = [...touches.values()]
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0
  }
  function start(e: PointerEvent) {
    el.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, [e.clientX, e.clientY])
    pinch = span()
  }
  function move(e: PointerEvent) {
    const prev = touches.get(e.pointerId)
    if (!prev) return
    touches.set(e.pointerId, [e.clientX, e.clientY])
    if (touches.size === 2) {
      const length = span()
      if (pinch > 1) zoomAt(rig, length / pinch)
      pinch = length
      repaint()
      return
    }
    const dx = e.clientX - prev[0],
      dy = e.clientY - prev[1]
    if ((rig.zoom > 1.06 || e.shiftKey) && e.buttons !== 2)
      pan(rig, dx, dy, fit(el.clientWidth, el.clientHeight))
    else {
      rig.azimuth -= dx * 0.006
      rig.pitch = clamp(rig.pitch + dy * 0.003, 0.372, 1.06)
    }
    repaint()
  }
  function release(e: PointerEvent) {
    touches.delete(e.pointerId)
    pinch = 0
  }
  function zoom(e: WheelEvent) {
    if (e.ctrlKey || e.metaKey) return
    e.preventDefault()
    const bounds = el.getBoundingClientRect()
    const speed = e.deltaMode ? 0.089 : 0.0015
    zoomAt(
      rig,
      Math.exp(-clamp(e.deltaY * speed, -0.32, 0.32)),
      e.clientX - bounds.x - bounds.width / 2,
      e.clientY - bounds.y - bounds.height / 2,
      fit(bounds.width, bounds.height),
    )
    repaint()
  }
  const context = (e: MouseEvent) => e.preventDefault()
  el.addEventListener('contextmenu', context)
  el.addEventListener('pointerdown', start)
  el.addEventListener('pointermove', move)
  el.addEventListener('lostpointercapture', release)
  el.addEventListener('wheel', zoom, { passive: false })
  return () => {
    el.removeEventListener('contextmenu', context)
    el.removeEventListener('pointerdown', start)
    el.removeEventListener('pointermove', move)
    el.removeEventListener('lostpointercapture', release)
    el.removeEventListener('wheel', zoom)
  }
}
