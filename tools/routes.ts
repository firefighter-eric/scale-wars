// End-to-end stress test of research agendas under identical staffing and financing decisions.
import { labs } from '../content/labs.ts'
import { fields, branches, branchOrder, policies } from '../content/tech.ts'
import { simulate } from './simulate.ts'
import { start } from '../packages/simulation/game.ts'
import { pathway } from '../packages/simulation/research.ts'

const fresh = start().labs[0]!
const targets = branchOrder.flatMap((id) => fields[id]!.filter((t) => t.level === 6))
const policy = Number(process.argv[2] ?? 1)
if (!Number.isInteger(policy) || !policies[policy]) throw Error('请选择 0 至 3 的成果策略')
const rows = targets.map((t) => {
  const games = labs.flatMap((_, i) =>
    [0, 6, 12, 18, 24, 30, 36, 42].map((seed) => simulate(i, seed, 'tech', t.id, policy)),
  )
  const reached = games.filter((g) => g.labs[g.player]!.known.includes(t.id))
  return {
    分支: branches[t.branch],
    目标: t.name,
    项数: pathway(fresh, t).length,
    完成: reached.length,
    胜局: games.filter((g) => g.end?.winner === g.player).length,
    完成且获胜: reached.filter((g) => g.end?.winner === g.player).length,
    破产: games.filter((g) => g.end?.winner === -1).length,
  }
})
console.log('各目标由十家实验室各跑八个种子。首月规划、留 $20M、' + policies[policy] + '、自动选型。')
console.table(rows)
