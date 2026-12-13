// Visible architecture is a pure projection of a campaign. No counters live in the scene.
import { labs } from '../../content/labs.ts'
import { chips, type Chip } from '../../content/compute.ts'
import { staff } from '../simulation/talent.ts'
import type { Lab } from '../simulation/game.ts'

export const lift = { gallery: 1.74, library: 1.823, survey: 1.48, deck: 1.75 }
export const floors = {
  gallery: [2, 5],
  library: [36, 54],
  survey: [4, 12],
  deck: [5, 9],
}
export const buildings = [
  {
    id: 0,
    title: '模型研发',
    color: '#6dffd3',
    key: 'gallery',
    point: [-4.3, 12.67, -5.6],
    volume: [-3.92, 5.68, -4.52, 11.85, 11.52, 8.91],
  },
  {
    id: 14,
    title: '科研中心',
    color: '#a2dfff',
    key: 'survey',
    point: [-16.94, 6.05, -3.45],
    volume: [-15.73, 3.42, -3.03, 7.68, 6.82, 7.51],
  },
  {
    id: 1,
    title: '计算集群',
    color: '#c2adff',
    key: 'deck',
    point: [12.91, 5.39, -8.03],
    volume: [11.47, 2.61, -5.68, 14.2, 5.27, 13.64],
  },
  {
    id: 2,
    title: '人才中心',
    color: '#ffc080',
    key: 'library',
    point: [-12.913, 4.92, 10.96],
    volume: [-9.61, 2.12, 10.86, 12.57, 4.25, 7.19],
  },
] as const
export type Building = (typeof buildings)[number]
export type Site = ReturnType<typeof site>
export function site(lab: Lab) {
  const people = staff(lab)
  const f = lab.facility
  const stage = (count: number, thresholds: number[]) => thresholds.filter((t) => count >= t).length
  // The visible floor shows up to four most recent physical banks. Leases do not occupy a slot.
  const banks: Chip[] = f.racks.slice(-4)
  return {
    gallery: stage(lab.tier, floors.gallery),
    library: stage(people, floors.library),
    survey: stage(lab.known.length, floors.survey),
    deck: stage(f.racks.length, floors.deck),
    identity: labs[lab.id]!.color,
    technicians: Math.min(4, Math.floor(people / 10)),
    receiver: lab.known.length >= 8,
    research: !!lab.project,
    order: f.order !== null,
    power: f.mode,
    lamps: banks.map((id) => chips[id].tint),
  }
}
export function offset(current: Site, key: Building['key']) {
  return current[key] * lift[key]
}
export function landmarks(current: Site) {
  return buildings.map((b) => {
    const gain = offset(current, b.key)
    const [ax, ay, az] = b.point
    const [x, y, z, w, h, d] = b.volume
    return {
      ...b,
      point: [ax, ay + gain, az] as const,
      position: [x, y + gain / 2, z] as const,
      size: [w, h + gain, d] as const,
    }
  })
}
// The winch runs between the trolley and the lower pulley above the cargo. Leave a safety gap above the highest bank.
export function craneHeight(decks: number, seconds: number) {
  const cable = [1.61, 1.25, 0.55][decks]! + [0.75, 0.45, 0.19][decks]! * (1 + Math.sin(seconds * 1.42))
  return { cable, cargo: 11.569 - cable, yaw: -0.45 + 0.234 * Math.sin(seconds * 0.34) }
}

export function growthReport(lab: Lab) {
  const current = site(lab)
  const value = {
    gallery: lab.tier,
    library: staff(lab),
    survey: lab.known.length,
    deck: lab.facility.racks.length,
  }
  const units = { gallery: '代模型', library: '位成员', survey: '项技术', deck: '组机柜' }
  return buildings.map((b) => {
    const level = current[b.key]
    const next = floors[b.key][level]
    const count = value[b.key]
    return {
      ...b,
      level,
      metric: count + ' ' + units[b.key],
      goal: next
        ? { gallery: '再发布 ', library: '再招募 ', survey: '再完成 ', deck: '再安装 ' }[b.key] +
          (next - count) +
          ' ' +
          units[b.key] +
          ' 即扩建'
        : '两次扩建已完成',
    }
  })
}
