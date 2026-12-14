import { z } from 'zod/mini'
import { chips, type Chip } from '../../../content/compute.ts'
import { supplyRules } from '../../../content/frontier/supply.ts'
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
export const frontSchema = z.object({
  revision: z.literal(3),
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
