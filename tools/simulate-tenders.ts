// Match paired seeds and count only leases that were actually resolved.
import { leaseForecast } from '../packages/simulation/lease-preview.ts'
import { simulate } from './simulate.ts'
import { labs } from '../content/labs.ts'
import { tender, activeLease } from '../packages/simulation/tenders.ts'
import { terms, type Region } from '../content/regions.ts'
import type { Game, Action } from '../packages/simulation/game.ts'

const seeds = [0, 6, 12, 18, 24, 30, 36, 42]
const targeted = process.argv.includes('--timed')
const table = []
for (const strategy of ['tech', 'market'] as const) {
  for (const region of ['pass', 'reykjavik', 'singapore', 'saopaulo'] as const) {
    for (const premium of region === 'pass' ? [0] : [1, 3, 5]) {
      let wins = 0,
        losses = 0,
        success = 0,
        signed = 0,
        months = 0,
        cash = 0
      for (const id of labs.keys())
        for (const seed of seeds) {
          let last = -1
          function quote(g: Game, place: Region): Action | undefined {
            const current = activeLease(g)
            if (current && current.lease.signed !== last) {
              signed++
              if (current.owner === g.player) success++
              last = current.lease.signed
            }
            if (
              current ||
              (!targeted && g.month % terms.period !== 0) ||
              g.labs[g.player]!.cash < (targeted ? 35 : 49)
            )
              return
            const lot = tender(g, place)
            if (!lot.open) return
            const amount = Math.min(lot.maximum, lot.floor + premium)
            if (targeted) {
              if (g.month < 30 || g.labs[g.player]!.cash - amount < 20) return
              const p = leaseForecast(g, place, amount)!
              if (p.after >= p.before || p.cash + p.next.net * p.after < 0) return
            }
            return { type: 'tender', region: place, amount }
          }
          const game = simulate(
            id,
            seed,
            strategy,
            undefined,
            1,
            region === 'pass' ? undefined : (g) => quote(g, region),
          )
          if (game.end?.winner === id) wins++
          if (game.end?.winner === -1) losses++
          cash += game.labs[id]!.cash
          months += game.month
        }
      const count = labs.length * seeds.length
      table.push({
        strategy,
        region,
        premium,
        count,
        wins,
        failed: losses,
        months: Math.round(months / count),
        cash: Math.round(cash / count),
        signed,
        success,
      })
    }
  }
}
console.table(table)
