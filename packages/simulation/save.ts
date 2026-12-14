import { newFinish, validFinish } from './frontier/finale.ts'
import { validCycles } from './frontier/cycles.ts'
import { clientBook, validClients } from './frontier/markets.ts'
import { newCrew, validCrew } from './frontier/people.ts'
import { newStudio, validStudio } from './frontier/release.ts'
import { newLot, validSupply } from './frontier/supply.ts'
import { frontSchema } from './frontier/schema.ts'
import { live, validRace } from './frontier/race.ts'
import { medals } from '../../content/medals.ts'
import { recordMedals } from './medals.ts'
import { regionIds, terms } from '../../content/regions.ts'
import { validLease } from './tenders.ts'
import { hiring } from './talent.ts'
import { expertById, recruitment } from '../../content/talent.ts'
import { chips, upgrades, blockSize, maxLevel, rental } from '../../content/compute.ts'
import { facility, isChip, canReplace, hasAccess } from './compute.ts'
import { z } from 'zod/mini'
import { byId, plans, reserves } from '../../content/tech.ts'
import { emptyResearch } from './research.ts'
import { start, limit, type Game } from './game.ts'
import { events, labs, openings } from '../../content/labs.ts'

// Read-only legacy key used to migrate browsers from v0.1 and v0.2.
export const saveKey = 'scale-wars:v1'
const integer = (max: number, min = 0) => z.int().check(z.minimum(min), z.maximum(max))
export const maxSaveChars = 1_000_000
const amount = z.number().check(z.minimum(-1e9), z.maximum(1e9))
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
  lease: z.nullable(
    z.object({
      region: z.enum(regionIds),
      signed: month,
      left: integer(terms.period, 1),
      opponent: z.nullable(labId),
      offer: integer(100, 1),
      counter: z.nullable(integer(100, 1)),
    }),
  ),
  order: z.nullable(
    z.object({
      item: z.union([chip, z.enum(Object.keys(upgrades) as (keyof typeof upgrades)[])]),
      lot: z.optional(integer(123, 1)),
      replace: z.nullable(integer(8191)),
      cost: z.number().check(z.positive(), z.maximum(1000)),
      left: integer(12, 1),
      total: integer(12, 1),
    }),
  ),
})
const candidate = z.string().check(z.refine((id) => expertById.has(id)))
const schema = z.object({
  version: z.union([z.literal(8), z.literal(9)]),
  front: z.optional(frontSchema),
  awards: z
    .array(z.object({ id: z.enum(medals.map((m) => m.id)), month }))
    .check(z.maxLength(medals.length)),
  opening: integer(openings.length - 1),
  history: z
    .array(
      z.object({
        month,
        scores: z.array(integer(1000, 1)).check(z.length(labs.length)),
        shares: z.array(z.number().check(z.minimum(0), z.maximum(100))).check(z.length(labs.length)),
        cash: amount.check(z.minimum(0)),
        net: amount,
        team: integer(100000 + recruitment.slots, 1),
        gpu: integer(blockSize * 8192, blockSize).check(z.refine((n) => n % blockSize === 0)),
        known: integer(byId.size),
        tier: month,
      }),
    )
    .check(z.maxLength(limit)),
  hiring: z.object({
    pool: z.array(candidate).check(z.maxLength(recruitment.list)),
    bids: z
      .array(z.object({ lab: labId, id: candidate, premium: integer(recruitment.maxPremium) }))
      .check(z.maxLength(labs.length)),
  }),
  player: labId,
  seed: z.int(),
  month,
  event: z.nullable(integer(events.length - 1)),
  end: z.nullable(z.object({ winner: integer(labs.length - 1, -1), reason: label })),
  disclosures: z.record(technology, z.object({ owner: labId, policy })),
  news: z
    .array(
      z.object({
        id: integer(labs.length - 1, -1),
        month,
        text: label,
        kind: z.optional(z.enum(['release', 'fleet', 'talent', 'science', 'economy'])),
      }),
    )
    .check(z.maxLength(100)),
  labs: z
    .array(
      z.object({
        id: labId,
        cash: amount,
        facility: facilitySchema,
        team: integer(100_000, 1),
        leads: z
          .array(
            z.object({
              id: candidate,
              months: month,
              left: integer(recruitment.term + recruitment.renewWindow, 1),
              mentor: z.boolean(),
              coached: integer(recruitment.training - 1),
            }),
          )
          .check(z.maxLength(recruitment.slots)),
        tier: integer(limit),
        score: integer(1000, 1),
        progress: z.number().check(z.minimum(0), z.maximum(100)),
        appeal: z.number().check(z.positive(), z.maximum(1e5)),
        funding: integer(3),
        streak: month,
        allocation: integer(100),
        price: integer(2),
        track: integer(2),
        plan: integer(plans.length - 1, -1),
        agenda: z.nullable(
          z.object({
            target: technology,
            policy,
            reserve: z.int().check(z.refine((v) => reserves.includes(v))),
          }),
        ),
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
  if (raw.length > maxSaveChars) throw Error('存档过大')
  const data = JSON.parse(raw)
  // Check the roster before expanding any legacy GPU counts into arrays.
  if (!Array.isArray(data?.labs) || data.labs.length !== labs.length) throw Error('阵营数量不兼容')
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
  if (data?.version === 3 && Array.isArray(data.labs)) {
    data.hiring = hiring(data.seed, data.month)
    for (const l of data.labs) l.leads = []
    data.version = 4
  }
  if (data?.version === 4 && Array.isArray(data.labs)) {
    for (const l of data.labs) l.agenda = null
    data.version = 5
  }
  if (data?.version === 5) {
    data.version = 6
    data.opening = 1
    data.history = []
  }
  if (data?.version === 6 && Array.isArray(data.labs)) {
    data.version = 7
    for (const l of data.labs) l.facility.lease = null
  }
  const migrateAwards = data.version === 7
  if (migrateAwards) {
    data.version = 8
    data.awards = []
  }
  // A migrated campaign joins the next round without any retroactive charges.
  if (
    data.version === 9 &&
    data.front?.revision === 1 &&
    Number.isSafeInteger(data.seed) &&
    Number.isInteger(data.month)
  ) {
    data.front.supply = newLot(data.seed, data.month)
    data.front.revision = 2
  }
  if (data.version === 9 && data.front?.revision === 2) {
    data.front.studio = newStudio()
    data.front.revision = 3
  }
  if (data.version === 9 && data.front?.revision === 3) {
    data.front.crew = newCrew()
    data.front.revision = 4
  }
  if (data.version === 9 && data.front?.revision === 4) {
    data.front.clients = clientBook()
    data.front.revision = 5
  }
  if (data.version === 9 && data.front?.revision === 5) {
    data.front.cycles = []
    data.front.revision = 6
  }
  if (data.version === 9 && data.front?.revision === 6) {
    data.front.finish = newFinish(data.player, data.front.studio)
    data.front.revision = 7
  }
  const g: Game = schema.parse(data)
  if (
    new Set(g.awards.map((a) => a.id)).size !== g.awards.length ||
    g.awards.some(
      (a, i) =>
        a.month > g.month ||
        (i > 0 && g.awards[i - 1]!.month > a.month) ||
        (a.id === 'champion' && (a.month !== g.month || g.end?.winner !== g.player)),
    )
  )
    throw Error('战役里程碑不兼容')
  if (
    (!g.end && (g.month === limit || g.labs[g.player]!.cash < 0)) ||
    (g.event !== null && (g.end || events[g.event]!.month !== g.month))
  )
    throw Error('战役进度不兼容')
  if (g.labs.filter((l) => l.facility.lease).length > 1 || !g.labs.every((l) => validLease(g, l)))
    throw Error('区域租约不兼容')
  if (
    g.history.some((entry, i) => {
      const total = entry.shares.reduce((n, s) => n + s, 0)
      return (
        entry.month !== g.month - g.history.length + i || (total > 0 && Math.abs(total - 100) > 1e-6)
      )
    })
  )
    throw Error('月度记录不兼容')
  const { pool, bids } = g.hiring
  const signed = g.labs.flatMap((l) => l.leads)
  const excluded = g.front?.crew.startups.map((s) => s.id) ?? []
  const identities = [...pool, ...signed.map((c) => c.id), ...excluded]
  if (
    pool.length !== Math.min(recruitment.list, expertById.size - signed.length - excluded.length) ||
    new Set(identities).size !== identities.length ||
    new Set(bids.map((b) => b.lab)).size !== bids.length ||
    bids.some((b) => !pool.includes(b.id) || g.labs[b.lab]!.leads.length >= recruitment.slots) ||
    signed.some(
      (c) => c.months > g.month || (c.months + c.left) % recruitment.term !== 0 || c.coached > c.months,
    )
  )
    throw Error('人才合约不兼容')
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
        (o.lot !== undefined && (!g.front || !isChip(o.item) || o.lot > g.front.supply.deadline)) ||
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
        (!l.agenda || (l.id === g.player && !l.known.includes(l.agenda.target))) &&
        (!l.project ||
          (l.project.left <= l.project.total &&
            byId.get(l.project.id)!.needs.every((n) => l.known.includes(n)) &&
            !l.known.includes(l.project.id))),
    )
  )
    throw Error('存档数据不兼容')
  if (
    (g.version === 9) !== live(g) ||
    (live(g) &&
      (!validRace(g) ||
        !validSupply(g) ||
        !validStudio(g) ||
        !validCrew(g) ||
        !validClients(g) ||
        !validCycles(g) ||
        !validFinish(g)))
  )
    throw Error('全球竞赛记录不兼容')
  if (migrateAwards) recordMedals(g)
  return g
}
