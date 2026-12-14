// Presentation-independent projections. All previews use the same reducers as a confirmed decision.
import { live } from './frontier/race.ts'
import { finishBoard, paused } from './frontier/finale.ts'
import { paths } from '../../content/frontier/finale.ts'
import { estimatedScore } from './frontier/release.ts'
import { financing, labs, victory } from '../../content/labs.ts'
import { recruitment } from '../../content/talent.ts'
import { byId } from '../../content/tech.ts'
import { afterRentals, cluster, installed, nameOf } from './compute.ts'
import { contenders, deadline, expert, myBid, staff } from './talent.ts'
import { market, step, rate, type Action, type Game, type Lab } from './game.ts'

export function monthsToRelease(l: Lab, threshold = 100) {
  if (l.progress >= threshold) return 0
  let elapsed = 0
  let remaining = threshold - l.progress
  let current = l
  while (current.facility.cloud || current.facility.lease) {
    const f = current.facility
    const span = Math.min(f.cloud || Infinity, f.lease?.left ?? Infinity)
    const speed = rate(current)
    if (speed * span >= remaining) return elapsed + Math.ceil(remaining / speed)
    remaining -= span * speed
    elapsed += span
    current = afterRentals(current, span)
  }
  const speed = rate(current)
  return speed > 0 ? elapsed + Math.ceil(remaining / speed) : Infinity
}
export function runway(cash: number, net: number) {
  return cash < 0 ? 0 : net < 0 ? Math.floor(cash / -net) : Infinity
}
export function forecast(g: Game, a?: Action) {
  const after = a ? step(g, a) : g
  const l = after.labs[g.player]!
  const economy = market(after)[g.player]!
  return {
    ...economy,
    lab: l,
    months: monthsToRelease(l),
    nextScore: estimatedScore(after, l),
    monthly: rate(l),
    runway: runway(l.cash, economy.net),
    capacity: cluster(l),
    team: staff(l),
    catchup: after.labs.filter((r) => r.id !== g.player && r.progress > g.labs[r.id]!.progress).length,
  }
}
export function agenda(g: Game) {
  const l = g.labs[g.player]!
  const h = g.history
  const openingTeam = l.id === 3 ? 30 : 24
  return [
    {
      to: 14,
      name: '启动一项研究',
      done: !!l.project || l.known.length > 0,
      detail: l.project
        ? byId.get(l.project.id)!.name + ' · 剩 ' + l.project.left + ' 个月'
        : l.known.length
          ? '已掌握 ' + l.known.length + ' 项科技'
          : '先看模型架构的 Decoder-only，或在后训练中立项指令微调。',
    },
    {
      to: 1,
      name: '给机房扩容',
      done:
        installed(l) > 256 ||
        !!g.front?.supply.transit.some((o) => o.id === l.id) ||
        !!l.facility.order ||
        l.facility.cloud > 0 ||
        !!l.facility.lease ||
        l.facility.cooling + l.facility.power > 0,
      detail: l.facility.order
        ? nameOf(l.facility.order.item) + ' · ' + l.facility.order.left + ' 个月后投运'
        : '查看新增 128 张 GPU 的费用、耗电和训练速度，按预算下单。',
    },
    {
      to: 2,
      name: '吸引新成员',
      done: staff(l) > openingTeam || !!myBid(g) || h.some((p) => p.team > openingTeam),
      detail: '直接扩招，或向一位专家递交意向。距离下一次签约还有 ' + deadline(g.month) + ' 个月。',
    },
    {
      to: 0,
      name: '发布第一代模型',
      done: l.tier > 0,
      detail: l.tier
        ? '已发布 ' + l.tier + ' 代模型。'
        : '按播放或逐月推进。进度达到 100% 后选择商业或开源发布。',
    },
  ]
}
export type Advisory = {
  kind: 'urgent' | 'advice' | 'start'
  title: string
  detail: string
  to: number
  cta: string
}
export function advice(g: Game, stats = market(g)): Advisory | null {
  if (g.end || g.event !== null) return null
  const me = g.labs[g.player]!
  const cash = stats[me.id]!
  const left = runway(me.cash, cash.net)
  const plant = cluster(me)
  const offer = myBid(g)
  const expiring = me.leads.find((c) => c.left <= recruitment.renewWindow)
  const threat = g.labs
    .filter((l) => l.id !== me.id && l.cash >= 0)
    .sort((a, b) => b.score - a.score)
    .find((l) => estimatedScore(g, l) >= victory.score && monthsToRelease(l) <= 3)
  const leader = g.labs.find((l) => l.id !== me.id && l.cash >= 0 && l.streak >= 4)
  const issue = (
    title: string,
    detail: string,
    to: number,
    cta: string,
    kind: Advisory['kind'] = 'urgent',
  ) => ({ title, detail, to, cta, kind })
  if (left <= 3)
    return me.funding < financing.max
      ? issue(
          left === 0 ? '下月有破产风险' : '现金仅够 ' + left + ' 个月',
          '目前月收支为负。可融资补充现金，或降低训练占比来增加收入。',
          4,
          '比较融资成本',
        )
      : issue(
          '现金告急 · 融资已用完',
          '按当前收支仅够 ' + left + ' 个月。尝试调高推理比例，保留服务收入。',
          0,
          '调整算力分配',
        )
  if (me.allocation === 0)
    return issue(
      '模型训练已暂停',
      '当前算力全部用于推理。恢复一部分训练算力才能继续研发新模型。',
      0,
      '恢复训练',
    )
  if (live(g) && g.front.finish.start) {
    const hold = paused(g, g.player)
    const best = finishBoard(g, stats)[0]
    if (hold) return issue('公开挑战 · 进度暂停', '发布新模型回应挑战，或等待复核结束。', 28, '查看挑战')
    if (best && best.best.eta <= 4) {
      return issue(
        (best.l.id === g.player ? '我方' : labs[best.l.id]!.name) +
          ' · 预计 ' +
          best.best.eta +
          ' 个月胜出',
        paths[best.best.kind]!.name + ' 按本月状态推算，变化会影响时间。',
        28,
        '决胜路线',
      )
    }
  }
  if (threat && !g.front)
    return issue(
      labs[threat.id]!.name + ' 即将冲线',
      '按目前的训练速度，对方可能在 ' + monthsToRelease(threat) + ' 个月内发布能力达标的模型。',
      13,
      '查看全球排名',
    )
  if (leader && !g.front)
    return issue(
      '对手接近市场胜利',
      labs[leader.id]!.name + ' 已守住 ' + leader.streak + ' 个月。可降价争夺份额，或调高推理算力。',
      3,
      '预演价格战',
    )
  if (plant.bottleneck)
    return issue(
      '集群降频至 ' + Math.round(plant.ratio * 100) + '%',
      (plant.bottleneck === 'power' ? '供电' : '散热') + '容量不足。尝试节能模式，或为机房升级配套。',
      1,
      '检查集群',
    )
  if (offer && contenders(g, offer.id)[0]?.lab !== me.id)
    return issue(
      '竞聘报价落后',
      expert(offer.id).name + ' 正考虑别家。还有 ' + deadline(g.month) + ' 个月可以调整签约金。',
      2,
      '检查竞聘',
    )
  if (expiring)
    return issue(
      '专家合约即将到期',
      expert(expiring.id).name + ' 的合约还剩 ' + expiring.left + ' 个月，可在团队内续约。',
      2,
      '管理合约',
      'advice',
    )
  if (me.agenda && !me.project)
    return issue(
      '路线等待自动立项',
      '每月重试。检查现金门槛和下一个项目的费用。',
      14,
      '检查路线',
      'advice',
    )
  if (!g.front && (me.streak >= 1 || cash.share >= 30))
    return issue(
      '守住市场份额',
      '当前已连续达标 ' + me.streak + ' 个月。每月守住 40%，并确保结算时至少有 $80M。',
      3,
      '查看价格策略',
      'advice',
    )
  if (me.tier === 0 && g.month < 15) {
    const task = agenda(g).find((t) => !t.done)
    if (task)
      return issue(
        task.to === 0 ? '推进时间，等待发布' : task.name,
        task.detail,
        task.to,
        task.to === 0 ? '检查训练设置' : '前往管理',
        'start',
      )
  }
  if (!me.project && !me.agenda && me.cash >= 28 && me.known.length < byId.size)
    return issue(
      '科研团队待命',
      '保留足够周转资金后，可安排下一项研究或规划长期路线。',
      14,
      '查看可研项目',
      'advice',
    )
  return null
}
