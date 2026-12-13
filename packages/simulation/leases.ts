import { regions, terms, type Region } from '../../content/regions.ts'
export type Lease = {
  region: Region
  signed: number
  left: number
  opponent: number | null
  offer: number
  counter: number | null
}
export const remaining = (month: number) => terms.period - (month % terms.period)
export const availableAt = (month: number) =>
  month % terms.period < terms.window ? month : month + remaining(month)
export function capacity(region: Region, signed: number) {
  const r = regions[region]
  const { units, fee } = terms.upgrades.findLast((t) => signed >= t.month)!
  return {
    train: Math.round(r.train * units),
    serve: Math.round(r.serve * units),
    floor: Math.ceil(((r.fee + fee) * remaining(signed)) / terms.period),
  }
}
