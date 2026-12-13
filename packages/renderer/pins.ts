import { buildings } from './development.ts'

export type Pin = { element: HTMLElement | null; point: readonly [number, number, number] }
type Placement = { x: number; y: number }

// The poster uses the same orthographic camera in Blender for landscape and portrait.
// Compensate for the center crop from object-fit: cover, always using the starting roofs.
export function posterPoint(index: number, width: number, height: number) {
  const [x, y, z] = buildings[index]!.point
  const tall = width <= height
  const scale = tall ? Math.max(width / 55, height / 110) : Math.max(width / 71, height / 44.375)
  const azimuth = Math.atan2(0.534, 0.846)
  const pitch = Math.atan2(0.711, Math.hypot(0.534, 0.846))
  const right = x * Math.cos(azimuth) - z * Math.sin(azimuth)
  const near = x * Math.sin(azimuth) + z * Math.cos(azimuth)
  const up = (y - 1.62) * Math.cos(pitch) - near * Math.sin(pitch)
  return { x: width / 2 + scale * right, y: height / 2 - scale * up }
}

export function placePins(
  pins: Pin[],
  width: number,
  height: number,
  zoom: number,
  project: (pin: Pin, index: number) => Placement,
) {
  const visible: Placement[] = []
  const compact = width <= 830 && height <= 740
  const top =
    height < 541 ? 100 : width <= 830 ? (compact || width <= 620 ? 211 : 224) : height <= 670 ? 131 : 147
  const narrow = compact || width <= 620 || height < 541
  pins.forEach((pin, index) => {
    const el = pin.element
    if (!el) return
    const { x, y: projectedY } = project(pin, index)
    const y = Math.max(projectedY, top)
    const outside =
      x < (narrow ? 20 : 46) ||
      x > width - (narrow ? 20 : 46) ||
      projectedY < top - (zoom <= 1.06 ? 135 : 42) ||
      y > height - (height < 541 ? 63 : narrow ? 155 : 90)
    const covered = visible.some(
      (v) => Math.abs(v.x - x) < (narrow ? 53 : 108) && Math.abs(v.y - y) < 49,
    )
    if (!outside && !covered) visible.push({ x, y })
    el.style.visibility = outside || covered ? 'hidden' : 'visible'
    el.style.transform =
      'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-100%)'
  })
}
