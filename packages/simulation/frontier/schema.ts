import { z } from 'zod/mini'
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
export const frontSchema = z.object({
  revision: z.literal(1),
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
