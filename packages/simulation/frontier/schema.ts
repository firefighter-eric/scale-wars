import { shifts } from '../../../content/frontier/cycles.ts'
import { z } from 'zod/mini'
import { chips, type Chip } from '../../../content/compute.ts'
import { supplyRules } from '../../../content/frontier/supply.ts'
import { experts, expertById } from '../../../content/talent.ts'
import { labs } from '../../../content/labs.ts'
import { breakthroughs, maneuvers, triggers } from '../../../content/frontier/race.ts'
export const whole = (max: number, min = 0) => z.int().check(z.minimum(min), z.maximum(max))
export const id = whole(labs.length - 1)
export const date = whole(120)
export const name = z.string().check(z.minLength(1), z.maxLength(256))
export const line = z.object({
  month: date,
  id: whole(labs.length - 1, -1),
  text: name,
  kind: z.enum(['release', 'science', 'fleet', 'talent', 'economy']),
})
const first = z.object({ id, month: date })
const chip = z.enum(Object.keys(chips) as Chip[])
const lot = z.object({
  deadline: whole(123, 1),
  situation: whole(2),
  goods: chip,
  stock: z.object({ v100: whole(3), a100: whole(3), h100: whole(3), mi300x: whole(3), b200: whole(3) }),
  bids: z.array(z.object({ id, level: whole(supplyRules.increments) })).check(z.maxLength(labs.length)),
  transit: z
    .array(z.object({ id, goods: chip, due: whole(121), paid: whole(100, 1) }))
    .check(z.maxLength(labs.length)),
})
export type Lot = z.infer<typeof lot>
const run = z.object({
  corpus: whole(2),
  tested: z.boolean(),
  fine: z.boolean(),
  lite: z.boolean(),
  repair: date,
})
const review = z.object({
  id,
  month: date,
  tier: whole(120, 1),
  open: z.boolean(),
  verdict: whole(2),
  prior: whole(1000),
  score: whole(1000),
  track: whole(2),
  corpus: whole(2),
  risk: whole(100),
  metrics: z.array(whole(100, 1)).check(z.length(5)),
  income: whole(100),
  first: z.boolean(),
  lite: z.boolean(),
  tested: z.boolean(),
  fine: z.boolean(),
  repaired: z.boolean(),
})
const studio = z.object({
  runs: z.array(run).check(z.length(labs.length)),
  recent: z.array(z.nullable(review)).check(z.length(labs.length)),
  archive: z.array(review).check(z.maxLength(120)),
  receipt: z.boolean(),
})
export type Review = z.infer<typeof review>
export type Run = z.infer<typeof run>
export type Studio = z.infer<typeof studio>
const expert = z.string().check(z.refine((id) => expertById.has(id)))
const approach = z.object({ id: expert, lab: id, price: whole(50, 1), due: whole(122, 1) })
const crew = z.object({
  careers: z
    .array(z.object({ trust: whole(100), influence: whole(100), protected: whole(132), lastMove: date }))
    .check(z.length(experts.length)),
  incoming: z.nullable(approach),
  search: z.nullable(
    z.object({ id: expert, lab: id, price: whole(50, 1), due: whole(122, 1), premium: whole(2) }),
  ),
  promises: z
    .array(z.object({ id: expert, due: whole(126), baseline: whole(100000) }))
    .check(z.maxLength(3)),
  pair: z.nullable(z.object({ a: expert, b: expert, until: whole(126) })),
  startups: z
    .array(z.object({ id: expert, until: whole(128), backed: z.boolean(), count: whole(8) }))
    .check(z.maxLength(experts.length)),
  cool: whole(132),
})
export type Crew = z.infer<typeof crew>
const area = whole(6)
const tender = z.object({ lab: id, area, deal: whole(2) })
const account = z.object({ lab: id, area, deal: whole(2), sector: area, signed: date, missed: whole(1) })
const clients = z.object({
  offices: z.array(z.array(area).check(z.maxLength(3))).check(z.length(labs.length)),
  requests: z.array(tender).check(z.maxLength(labs.length)),
  active: z.array(account).check(z.maxLength(7)),
  ledgers: z
    .array(z.object({ won: whole(60), lost: whole(60), delivered: whole(400), income: whole(250000) }))
    .check(z.length(labs.length)),
})
export type Pitch = z.infer<typeof tender>
export type Account = z.infer<typeof account>
export type Clients = z.infer<typeof clients>
const wave = z.object({
  kind: whole(shifts.length - 1),
  month: date,
  source: id,
  value: whole(100000, 1),
  plans: z.array(whole(2, -1)).check(z.length(labs.length)),
  met: z.array(id).check(z.maxLength(labs.length)),
  catchup: z.array(id).check(z.maxLength(labs.length)),
})
export type Wave = z.infer<typeof wave>
const move = z.object({
  kind: whole(2),
  lab: id,
  target: id,
  at: date,
  metric: whole(4),
  bar: whole(100),
  closed: z.boolean(),
})
const finish = z.object({
  start: z.nullable(z.object({ id, month: date, kind: whole(3) })),
  counts: z
    .array(
      z.object({
        opens: date,
        points: z.array(whole(14)).check(z.length(4)),
        peak: z.array(whole(14)).check(z.length(4)),
      }),
    )
    .check(z.length(labs.length)),
  moves: z.array(move).check(z.maxLength(labs.length)),
  focus: whole(3),
  result: z.nullable(whole(4)),
})
export type Finish = z.infer<typeof finish>
export type FinalMove = z.infer<typeof move>
export const frontSchema = z.object({
  revision: z.literal(7),
  finish,
  cycles: z.array(wave).check(z.maxLength(shifts.length)),
  clients,
  crew,
  studio,
  supply: lot,
  rival: id,
  response: z.nullable(z.object({ id, at: whole(122), cause: whole(triggers.length - 1) })),
  coolUntil: whole(128),
  tactics: z.array(z.object({ until: whole(132), hits: whole(120) })).check(z.length(labs.length)),
  firsts: z.array(first).check(z.maxLength(120)),
  honors: z.array(z.nullable(first)).check(z.length(breakthroughs.length)),
  move: z.nullable(whole(maneuvers.length - 1)),
  log: z.array(line).check(z.maxLength(100)),
})
export type Frontier = z.infer<typeof frontSchema>
