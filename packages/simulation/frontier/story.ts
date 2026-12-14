import type { World } from './race.ts'
import { labs } from '../../../content/labs.ts'
import { paths } from '../../../content/frontier/finale.ts'
import { shifts, agreement } from '../../../content/frontier/cycles.ts'
import { breakthroughs } from '../../../content/frontier/race.ts'
import { metrics, reviews } from '../../../content/frontier/release.ts'
import { finalists, tieBreak, used } from './finale.ts'
import type { FinalMove } from './schema.ts'
export function moveText(m: FinalMove) {
  const who = labs[m.lab]!.name,
    other = labs[m.target]!.name
  return m.kind === 0
    ? who + ' 全力冲刺'
    : m.kind === 1
      ? who + ' 与 ' + other + ' 互认'
      : who + ' 以' + metrics[m.metric] + m.bar + ' 分挑战 ' + other
}
export function closeFinish(g: World) {
  const shares = g.history.at(-1)?.shares
  if (!shares || !g.end || g.end.winner < 0 || g.front.finish.result === null) return null
  const contenders = finalists(g, shares)
  const [top, second] = contenders
  if (!top || !second) return null
  const rival = top.l.id === g.player ? second : contenders.find((c) => c.l.id === g.player)
  if (!rival) return null
  const { criterion } = tieBreak(top.l, rival.l, shares)
  return '双方同月达标。' + labs[top.l.id]!.name + ' 凭' + criterion + '优先获胜。'
}
export function legacy(g: World) {
  const p = g.player,
    l = g.labs[p]!,
    f = g.front,
    h = f.finish,
    book = f.clients.ledgers[p]!
  const moments: { month: number; title: string; detail: string }[] = []
  const add = (month: number, title: string, detail: string) => moments.push({ month, title, detail })
  const first = f.firsts[0]
  if (first)
    add(
      first.month,
      labs[first.id]!.name + ' 拿下全球首发',
      first.id === p ? '拿到第一笔奖金和推荐位。' : '下一代首发重新开放竞争。',
    )
  for (const [i, w] of f.honors.entries())
    if (w?.id === p) add(w.month, '首家突破 · ' + breakthroughs[i]!.title, breakthroughs[i]!.reason)
  for (const review of f.studio.archive) {
    add(
      review.month,
      labs[p]!.line + '-' + review.tier + ' · ' + reviews[review.verdict]!.tag,
      (review.lite ? '轻量' : '完整') +
        (review.open ? '开源' : '商业') +
        '版 · 能力 ' +
        review.prior +
        ' → ' +
        review.score +
        ' · 可靠性 ' +
        review.metrics[2] +
        (review.first ? ' · 全球首发' : ''),
    )
  }
  const peak = g.history.reduce<(typeof g.history)[number] | undefined>(
    (a, b) => (!a || a.shares[p]! < b.shares[p]! ? b : a),
    undefined,
  )
  if (peak)
    add(
      peak.month,
      '市场峰值 ' + peak.shares[p]!.toFixed(1) + '%',
      peak.net < 0 ? '份额最高的月份仍有经营亏损。' : '该月的服务收入覆盖了运营成本。',
    )
  for (const w of f.cycles) {
    const plan = w.plans[p]!
    add(
      w.month,
      shifts[w.kind]!.name,
      plan < 0 ? '尚未选择应对方案' : agreement[plan] + (w.catchup.includes(p) ? ' · 获得追赶加速' : ''),
    )
  }
  if (h.start)
    add(
      h.start.month,
      '决胜阶段开始',
      labs[h.start.id]!.name + ' 率先接近' + paths[h.start.kind]!.name + '。',
    )
  for (const m of h.moves)
    if (m.lab === p || m.target === p)
      add(
        m.at,
        moveText(m),
        m.closed ? '发布新模型，提前结束复核。' : '每家实验室仅能使用一次终局行动。',
      )
  const record = h.counts[p]!
  const near = paths
    .map((path, i) => ({ path, i, peak: record.peak[i]!, points: record.points[i]! }))
    .sort((a, b) => b.peak / b.path.need - a.peak / a.path.need)[0]!
  const almost =
    near.peak > 0
      ? near.path.name +
        '最高达到 ' +
        near.peak +
        '/' +
        near.path.need +
        ' ' +
        near.path.unit +
        (near.points < near.peak ? '，后来中断。' : '。')
      : '尚未开始累计终局进度。'
  const won = g.end?.winner === p,
    firsts = f.firsts.filter((x) => x.id === p).length
  const hint =
    closeFinish(g) ??
    (l.cash < 0
      ? '现金为负的月结会直接出局。提前检查固定支出、设备减值和交付义务。'
      : won
        ? '换一种发布许可或研发路线，观察同行如何改变策略。'
        : !used(g) && h.start
          ? '终局行动还没使用。下次可以拿领先的评测项公开挑战对手，争取四个月。'
          : book.lost
            ? '解约 ' + book.lost + ' 次。下次扩张前留足推理容量，先检查定价条款。'
            : near.i === 1
              ? '保持最新一代完整开源，提前盲测并留出补测时间。'
              : near.i === 2
                ? '下一轮客户提前投标，守住交付和正现金流。'
                : near.i === 3
                  ? '对手会跟进降价，接近门槛时把更多资源转给推理。'
                  : firsts
                    ? '已经拿到 ' + firsts + ' 次首发。后期可把抢跑的预算留给语料和验证。'
                    : '尽早投入研究，后训练与盲测都有助于提升可靠性。')
  return { moments: moments.sort((a, b) => a.month - b.month), firsts, peak, record, book, almost, hint }
}
