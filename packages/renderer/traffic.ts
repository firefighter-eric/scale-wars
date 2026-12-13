// Approach the outside of the roundabout, turn on a constant radius and merge on the return lane.
export const rotary = { x: 16.544, z: 4.87, radius: 2.076 }
const bridge = -56
const run = rotary.x - bridge
const bend = Math.PI * rotary.radius
export const length = 2 * run + bend
export function route(distance: number) {
  const t = distance % length
  if (t > run && t < run + bend) {
    const a = (t - run) / rotary.radius
    return {
      x: rotary.x + Math.sin(a) * rotary.radius,
      z: rotary.z + Math.cos(a) * rotary.radius,
      angle: a,
    }
  }
  const east = t <= run
  const x = bridge + (east ? t : length - t)
  const s = Math.max(0, (x - 11.5) / (rotary.x - 11.5))
  const lane = east ? 5.026 : 3.576
  const offset = rotary.z + (east ? 1 : -1) * rotary.radius - lane
  const z = lane + offset * s * s * (3 - 2 * s)
  const tangent = (offset * 6 * s * (1 - s)) / (rotary.x - 11.5)
  return { x, z, angle: (east ? 0 : Math.PI) - Math.atan(tangent) }
}
