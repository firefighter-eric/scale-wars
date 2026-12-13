import { chips, upgrades, blockSize, maxLevel, rental } from '../../content/compute.ts'
import { facility, isChip, canReplace, hasAccess } from './compute.ts'
import { z } from 'zod/mini'
import { byId, plans } from '../../content/tech.ts'
import { emptyResearch } from './research.ts'
import { start, limit, type Game } from './game.ts'
import { events, labs } from '../../content/labs.ts'

// Read-only legacy key used to migrate browsers from v0.1 and v0.2.
export const saveKey = 'scale-wars:v1'
const integer = (max: number, min = 0) => z.int().check(z.minimum(min), z.maximum(max))
const month = integer(limit)
const labId = integer(labs.length - 1)
const label = z.string().check(z.minLength(1), z.maxLength(256))
const policy = integer(3)
const technology = z.string().check(z.refine((id) => byId.has(id)))
const chip = z.enum(Object.keys(chips) as (keyof typeof chips)[])
const facilitySchema = z.object({
  racks: z.array(chip).check(z.minLength(1), z.maxLength(8192)),
  power: integer(maxLevel),
  cooling: integer(maxLevel),
  legacyKW: integer(500000),
  mode: integer(2),
  cloud: integer(rental.months),
  order: z.nullable(
    z.object({
      item: z.union([chip, z.enum(Object.keys(upgrades) as (keyof typeof upgrades)[])]),
      replace: z.nullable(integer(8191)),
      cost: z.number().check(z.positive(), z.maximum(1000)),
      left: integer(12, 1),
      total: integer(12, 1),
    }),
  ),
})
const schema = z.object({
  version: z.literal(3),
  player: labId,
  seed: z.int(),
  month,
  event: z.nullable(integer(events.length - 1)),
  end: z.nullable(z.object({ winner: integer(labs.length - 1, -1), reason: label })),
  disclosures: z.record(technology, z.object({ owner: labId, policy })),
  news: z
    .array(z.object({ id: integer(labs.length - 1, -1), month, text: label }))
    .check(z.maxLength(100)),
  labs: z
    .array(
      z.object({
        id: labId,
        cash: z.number(),
        facility: facilitySchema,
        team: integer(100_000, 1),
        tier: integer(limit),
        score: integer(1000, 1),
        progress: z.number().check(z.minimum(0), z.maximum(100)),
        appeal: z.number().check(z.positive()),
        funding: integer(3),
        streak: month,
        allocation: integer(100),
        price: integer(2),
        track: integer(2),
        plan: integer(plans.length - 1, -1),
        known: z.array(technology).check(z.maxLength(byId.size)),
        project: z.nullable(
          z.object({ id: technology, policy, total: integer(limit, 1), left: integer(limit, 1) }),
        ),
      }),
    )
    .check(z.length(labs.length)),
})

export function restore(raw: string | null): Game {
  if (raw === null) return start()
  if (raw.length > 1_000_000) throw Error('存档过大')
  const data = JSON.parse(raw)
  if (data?.version === 1 && Array.isArray(data.labs)) {
    data.version = 2
    data.disclosures = {}
    for (const l of data.labs) {
      l.streak ??= 0
      Object.assign(l, emptyResearch())
    }
  }
  if (data?.version === 2 && Array.isArray(data.labs)) {
    for (const l of data.labs) {
      const count = l.gpu / blockSize
      if (typeof l.gpu !== 'number' || !Number.isInteger(count) || count < 1 || count > 8192)
        throw Error('集群数据不兼容')
      l.facility = facility(count)
      delete l.gpu
    }
    data.version = 3
  }
  const g: Game = schema.parse(data)
  for (const l of g.labs) {
    const f = l.facility
    const o = f.order
    if (
      f.legacyKW > Math.max(0, f.racks.length - 4) * chips.v100.kw ||
      (f.cloud > 0 && !l.known.includes(rental.need))
    )
      throw Error('机房状态不兼容')
    if (
      o &&
      (o.left > o.total ||
        (isChip(o.item) && !hasAccess(g, l, o.item)) ||
        (o.replace !== null &&
          (!isChip(o.item) ||
            o.replace >= f.racks.length ||
            !canReplace(f.racks[o.replace]!, o.item))) ||
        (!isChip(o.item) && f[o.item] >= maxLevel))
    )
      throw Error('集群订单不兼容')
  }
  if (
    !Object.entries(g.disclosures).every(([id, d]) => g.labs[d.owner]!.known.includes(id)) ||
    !g.labs.every(
      (l, i) =>
        l.id === i &&
        new Set(l.known).size === l.known.length &&
        l.known.every((id) => byId.get(id)!.needs.every((n) => l.known.includes(n))) &&
        (l.plan <= 0 || l.known.includes(plans[l.plan]!.need)) &&
        (!l.project ||
          (l.project.left <= l.project.total &&
            byId.get(l.project.id)!.needs.every((n) => l.known.includes(n)) &&
            !l.known.includes(l.project.id))),
    )
  )
    throw Error('存档数据不兼容')
  return g
}
