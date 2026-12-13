import { offset, type Site } from './development.ts'
import { initialRig, type Rig } from './rig.ts'

// Fixed orthographic lenses. The azimuth approaches the nearest equivalent angle.
export function viewpoint(slide: number, s: Site, azimuth: number): Rig {
  const lift = offset(s, 'gallery')
  const shots = [
    initialRig(),
    {
      x: -4.15,
      y: 3.65 - lift * 0.16,
      z: -4.28,
      azimuth: 0.52,
      pitch: 0.466,
      zoom: s.gallery === 2 ? 1.8 : 2.03,
    },
    {
      x: -15.68,
      y: 1.12 + offset(s, 'survey') * 0.53 - lift * 0.61,
      z: -5.08,
      azimuth: -1.233,
      pitch: 0.705,
      zoom: 2.17,
    },
    {
      x: s.order ? 12.8 : 11.5,
      y: (s.order ? 2.7 : 0.77) + offset(s, 'deck') * 0.51 - lift * 0.61,
      z: -5.26,
      azimuth: 0.696,
      pitch: 0.666,
      zoom: s.order ? 1.69 : 1.948,
    },
    {
      x: -10.39,
      y: 0.6 + offset(s, 'library') * 0.52 - lift * 0.61,
      z: 10.73,
      azimuth: 0.487,
      pitch: 0.5,
      zoom: 2.31,
    },
  ]
  const shot = shots[slide] ?? initialRig()
  const turn = Math.PI * 2
  shot.azimuth += turn * Math.round((azimuth - shot.azimuth) / turn)
  return shot
}
