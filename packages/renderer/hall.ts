import { chips, type Chip, type Upgrade } from '../../content/compute.ts'
import { isChip, type Facility, type Order } from '../simulation/compute.ts'

export const rackX = (i: number) => -3.91 + i * 2.425
export const hallLens = { x: 0.455, y: 0.615, z: 1, height: 1.32, span: 15.45, width: 1136, pixels: 652 }
const yaw = Math.atan2(hallLens.x, hallLens.z)
const pitch = Math.atan2(hallLens.y, Math.hypot(hallLens.x, hallLens.z))
// Same orthographic camera for Cycles, Three and the SVG interaction layer. Y is up.
export function projectHall(x: number, y: number, z: number) {
  const scale = hallLens.width / hallLens.span
  const right = x * Math.cos(yaw) - z * Math.sin(yaw)
  const near = x * Math.sin(yaw) + z * Math.cos(yaw)
  const up = (y - hallLens.height) * Math.cos(pitch) - near * Math.sin(pitch)
  return { x: hallLens.width / 2 + scale * right, y: hallLens.pixels / 2 - scale * up }
}
export function outline(x: number, y: number, z: number, w: number, h: number, d: number) {
  const left = x - w / 2,
    right = x + w / 2,
    back = z - d / 2,
    front = z + d / 2
  return [
    projectHall(left, y, front),
    projectHall(left, y + h, front),
    projectHall(left, y + h, back),
    projectHall(right, y + h, back),
    projectHall(right, y, back),
    projectHall(right, y, front),
  ]
    .map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1))
    .join(' ')
}
export const targetIndex = (facility: Facility, order: Order) =>
  isChip(order.item) ? (order.replace ?? facility.racks.length) : null

export function roomView(
  facility: Facility,
  order: Order,
  after: Facility,
  floor: number,
  preview: boolean,
) {
  const target = targetIndex(facility, order)
  const room = preview ? after : facility
  const installing = !preview && !!facility.order
  const count = room.racks.length + (installing && target === room.racks.length ? 1 : 0)
  const pages = Math.ceil(count / 4)
  const page = Math.min(pages - 1, Math.max(0, floor))
  const base = page * 4
  const racks = room.racks.slice(base, base + 4)
  const active = target !== null && target >= base && target < base + 4 ? target - base : null
  const utility: Upgrade | null = isChip(order.item) ? null : order.item
  return {
    base,
    page,
    pages,
    racks,
    active,
    utility,
    power: room.power,
    cooling: room.cooling,
    mode: room.mode,
    lights: racks.map((id: Chip) => chips[id].tint),
    next: room.racks.length - base,
    construction: installing ? active : null,
    freight: installing && target === room.racks.length,
    installing,
    preview,
    replacing: target !== null && order.replace !== null,
  }
}
export type Room = ReturnType<typeof roomView>
